'use strict';
/**
 * queries.js  -  SQL used in more than one place
 */
const { db } = require('./db');

/** Equipment + category + hub + rating averages + current valid sterilization passport (if any). */
const EQUIPMENT_SQL = `
SELECT e.*, c.name AS category_name, c.slug AS category_slug, c.icon AS category_icon,
       h.name AS hub_name, h.distance_km,
       (SELECT ROUND(AVG(r.rating),1)         FROM reviews r WHERE r.equipment_id = e.id) AS avg_rating,
       (SELECT COUNT(*)                       FROM reviews r WHERE r.equipment_id = e.id) AS review_count,
       (SELECT ROUND(AVG(r.hygiene_rating),1) FROM reviews r WHERE r.equipment_id = e.id) AS hygiene_avg,
       (SELECT s.qr_passport_hash FROM sterilization_logs s
         WHERE s.equipment_id = e.id AND s.expiry_date >= date('now')
         ORDER BY s.sterilized_at DESC, s.id DESC LIMIT 1) AS passport
FROM equipment e
JOIN categories c ON c.id = e.category_id
JOIN hubs h ON h.id = e.hub_id`;

const withFlags = (row) => (row ? { ...row, sterilized: !!row.passport } : row);

/** Return the valid (not expired) passport hash for an item, or null. */
function validPassport(equipmentId) {
  const row = db.prepare(`SELECT qr_passport_hash AS h FROM sterilization_logs
                          WHERE equipment_id = ? AND expiry_date >= date('now')
                          ORDER BY sterilized_at DESC, id DESC LIMIT 1`).get(equipmentId);
  return row ? row.h : null;
}

/** A complete order with its items and payment. */
function getOrderFull(id) {
  const order = db.prepare(`SELECT o.*, u.name AS customer_name, u.email AS customer_email, u.phone AS customer_phone
                            FROM orders o JOIN users u ON u.id = o.user_id WHERE o.id = ?`).get(id);
  if (!order) return null;
  order.items = db.prepare(`SELECT oi.*, e.title, e.image, h.name AS hub_name
                            FROM order_items oi JOIN equipment e ON e.id = oi.equipment_id
                            JOIN hubs h ON h.id = e.hub_id WHERE oi.order_id = ?`).all(id);
  order.payment = db.prepare('SELECT * FROM payments WHERE order_id = ?').get(id) || null;
  order.rent_subtotal = order.items.reduce((s, i) => s + i.daily_rate * i.qty * i.days, 0);
  return order;
}

module.exports = { EQUIPMENT_SQL, withFlags, validPassport, getOrderFull };
