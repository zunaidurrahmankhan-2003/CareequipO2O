'use strict';
/**
 * routes/catalog.js  -  PRODUCT CATALOG, SEARCH/FILTER/SORT, REVIEWS, QR PASSPORTS
 */
const router = require('express').Router();
const QRCode = require('qrcode');
const { db } = require('../db');
const { auth } = require('../middleware');
const { EQUIPMENT_SQL, withFlags } = require('../queries');

router.get('/categories', (req, res) => {
  res.json(db.prepare(`SELECT c.*, (SELECT COUNT(*) FROM equipment e WHERE e.category_id = c.id AND e.active = 1) AS item_count
                       FROM categories c ORDER BY c.id`).all());
});

router.get('/hubs', (req, res) => res.json(db.prepare('SELECT * FROM hubs ORDER BY distance_km').all()));

// Search, filter and sort. Every filter is optional and is added to the SQL only when supplied.
router.get('/equipment', (req, res) => {
  const q = req.query;
  const where = ['e.active = 1'];
  const params = [];
  const num = (v) => { const n = parseFloat(v); return Number.isFinite(n) ? n : null; };

  if (q.ids) {
    const ids = String(q.ids).split(',').map(Number).filter(Number.isInteger).slice(0, 20);
    if (!ids.length) return res.json([]);
    where.push(`e.id IN (${ids.map(() => '?').join(',')})`);
    params.push(...ids);
  }
  if (q.q && String(q.q).trim()) {
    const like = '%' + String(q.q).trim() + '%';
    where.push('(e.title LIKE ? OR e.description LIKE ? OR c.name LIKE ?)');
    params.push(like, like, like);
  }
  if (q.category) { where.push('c.slug = ?'); params.push(String(q.category)); }
  if (num(q.maxPrice) !== null) { where.push('e.daily_rate <= ?'); params.push(num(q.maxPrice)); }
  if (num(q.maxDistance) !== null) { where.push('h.distance_km <= ?'); params.push(num(q.maxDistance)); }
  if (q.available === '1') where.push('e.stock > 0');

  const orderBy = {
    featured: 'COALESCE(avg_rating,0) DESC, review_count DESC, id',
    price_asc: 'daily_rate ASC',
    price_desc: 'daily_rate DESC',
    rating: 'COALESCE(avg_rating,0) DESC, review_count DESC',
    nearest: 'distance_km ASC, id',
  }[q.sort] || 'COALESCE(avg_rating,0) DESC, review_count DESC, id';

  const sterile = q.sterilized === '1' ? 'WHERE passport IS NOT NULL' : '';
  const parsedLimit = parseInt(q.limit, 10);
  const limit = Math.min(Math.max(parsedLimit > 0 ? parsedLimit : 100, 1), 100);
  const sql = `SELECT * FROM (${EQUIPMENT_SQL} WHERE ${where.join(' AND ')}) t ${sterile} ORDER BY ${orderBy} LIMIT ${limit}`;
  res.json(db.prepare(sql).all(...params).map(withFlags));
});

// One product with its sterilization passport and reviews.
router.get('/equipment/:id', (req, res) => {
  const item = withFlags(db.prepare(EQUIPMENT_SQL + ' WHERE e.id = ?').get(req.params.id));
  if (!item || !item.active) return res.status(404).json({ error: 'Equipment not found.' });
  item.passport_detail = item.passport
    ? db.prepare(`SELECT s.*, u.name AS tech_name FROM sterilization_logs s
                  LEFT JOIN users u ON u.id = s.tech_id WHERE s.qr_passport_hash = ?`).get(item.passport)
    : null;
  item.reviews = db.prepare(`
    SELECT r.id, r.rating, r.hygiene_rating, r.comment, r.created_at, u.name AS user_name, r.user_id,
      EXISTS (SELECT 1 FROM order_items oi JOIN orders o ON o.id = oi.order_id
              WHERE oi.equipment_id = r.equipment_id AND o.user_id = r.user_id AND o.status IN ('delivered','returned')) AS verified
    FROM reviews r JOIN users u ON u.id = r.user_id
    WHERE r.equipment_id = ? ORDER BY r.created_at DESC, r.id DESC`).all(req.params.id)
    .map((r) => ({ ...r, user_name: shortName(r.user_name) }));
  res.json(item);
});

// Add or update my review (one per product per user).
router.post('/equipment/:id/reviews', auth, (req, res) => {
  const rating = parseInt(req.body?.rating, 10);
  const hygiene = parseInt(req.body?.hygiene_rating, 10);
  const comment = String(req.body?.comment || '').trim().slice(0, 500);
  if (!(rating >= 1 && rating <= 5) || !(hygiene >= 1 && hygiene <= 5)) {
    return res.status(400).json({ error: 'Please choose a star rating and a hygiene rating (1-5).' });
  }
  if (!db.prepare('SELECT id FROM equipment WHERE id = ? AND active = 1').get(req.params.id)) {
    return res.status(404).json({ error: 'Equipment not found.' });
  }
  db.prepare(`INSERT INTO reviews (equipment_id,user_id,rating,hygiene_rating,comment) VALUES (?,?,?,?,?)
              ON CONFLICT(equipment_id,user_id) DO UPDATE SET rating=excluded.rating, hygiene_rating=excluded.hygiene_rating,
              comment=excluded.comment, created_at=datetime('now')`)
    .run(req.params.id, req.user.id, rating, hygiene, comment);
  res.status(201).json({ ok: true });
});

// QR Sterilization Passport lookup (public so anyone scanning the QR can verify it).
router.get('/passport/:code', (req, res) => {
  const p = db.prepare(`
    SELECT s.qr_passport_hash AS code, s.sterilized_at, s.expiry_date, s.chemical_agent,
           e.id AS equipment_id, e.title, e.serial_no, e.image, h.name AS hub_name, u.name AS tech_name,
           (s.expiry_date >= date('now')) AS valid
    FROM sterilization_logs s
    JOIN equipment e ON e.id = s.equipment_id
    JOIN hubs h ON h.id = e.hub_id
    LEFT JOIN users u ON u.id = s.tech_id
    WHERE s.qr_passport_hash = ?`).get(String(req.params.code).trim().toUpperCase());
  if (!p) return res.status(404).json({ error: 'No passport found with that code.' });
  res.json({ ...p, valid: !!p.valid });
});

// The QR code image itself (SVG) - it encodes the link to the verification page.
router.get('/passport/:code/qr.svg', async (req, res) => {
  const code = String(req.params.code).trim().toUpperCase();
  const url = `${req.protocol}://${req.get('host')}/verify.html?code=${encodeURIComponent(code)}`;
  const svg = await QRCode.toString(url, { type: 'svg', margin: 1, color: { dark: '#0f2a47', light: '#ffffff' } });
  res.type('image/svg+xml').send(svg);
});

function shortName(full) {
  const parts = String(full || '').trim().split(/\s+/).filter(Boolean);
  return parts.length > 1 ? `${parts[0]} ${parts[1][0]}.` : (parts[0] || '');
}

module.exports = router;
