'use strict';
/**
 * routes/orders.js  -  CHECKOUT, ORDER PLACEMENT, ORDER HISTORY, TRACKING DATA
 * Placing an order:
 *   1. re-checks stock and sterilization passport on the SERVER (never trust the browser)
 *   2. works out prices itself
 *   3. saves order + items + payment and LOCKS stock - all in one transaction
 * Payment is a SANDBOX SIMULATION of bKash / Nagad / SSLCommerz (no real money moves).
 */
const router = require('express').Router();
const crypto = require('crypto');
const { db, tx } = require('../db');
const { auth } = require('../middleware');
const { validPassport, getOrderFull } = require('../queries');
const Rules = require('../public/js/rules.js');   // the SAME input rules the browser uses

const URGENT_SLOT = 'ASAP (within 45 min)';
const DELIVERY_FEE = 150;
const URGENT_FEE = 300;
const GATEWAYS = { bkash: 'BK', nagad: 'NG', sslcommerz: 'SSL' };

class Reject extends Error {}

router.post('/', auth, (req, res) => {
  try {
    const b = req.body || {};
    const urgent = !!b.urgent;
    const address = String(b.address || '').trim();
    const gateway = String(b.gateway || '');
    const wallet = (gateway === 'bkash' || gateway === 'nagad') ? Rules.normPhone(b.wallet_no) : '';
    const slotDate = urgent ? Rules.localToday() : String(b.slot_date || '').trim();
    const slotTime = urgent ? URGENT_SLOT : String(b.slot_time || '').trim();
    const signer = String(b.contract_name || '').trim();
    const contactPhone = Rules.normPhone(b.contact_phone);

    // Check every delivery / payment detail and tell the customer ALL problems at once
    const c = Rules.checker()
      .add('address', 'Delivery address', Rules.address(address))
      .add('contact_phone', 'Phone number for the courier', Rules.phone(b.contact_phone));
    if (!urgent) c.add('slot_date', 'Delivery date', Rules.date(slotDate)).add('slot_time', 'Time slot', Rules.slot(slotTime, slotDate));
    c.add('gateway', 'Payment method', Rules.gateway(gateway));
    if (gateway === 'bkash' || gateway === 'nagad') c.add('wallet_no', (gateway === 'bkash' ? 'bKash' : 'Nagad') + ' number', Rules.wallet(b.wallet_no));
    c.add('agree', 'Rental agreement', Rules.agree(!!b.agree)).add('contract_name', 'Signature', Rules.signer(signer));
    if (!c.ok) return res.status(400).json({ error: c.list[0].problem + ' ' + c.list[0].hint, problems: c.list });

    const wanted = Array.isArray(b.items) ? b.items : [];
    if (!wanted.length) throw new Reject('Your cart is empty.');
    if (wanted.length > 10) throw new Reject('You can rent up to 10 different items in one order.');

    const orderId = tx(() => {
      const lines = [];
      const seen = new Set();
      for (const w of wanted) {
        const id = parseInt(w.equipment_id, 10);
        const qty = parseInt(w.qty, 10);
        const days = parseInt(w.days, 10);
        if (!id || seen.has(id)) continue;
        seen.add(id);
        if (!(qty >= 1 && qty <= 5) || !(days >= 1 && days <= 90)) throw new Reject('Quantity must be 1-5 and rental days 1-90.');
        const e = db.prepare('SELECT * FROM equipment WHERE id = ? AND active = 1').get(id);
        if (!e) throw new Reject('One of the items is no longer available.');
        if (e.stock < qty) throw new Reject(`Sorry, only ${e.stock} of "${e.title}" left in stock.`);
        const passport = validPassport(id);
        if (!passport) throw new Reject(`"${e.title}" is awaiting sterilization and cannot be rented right now.`);
        lines.push({ e, qty, days, passport });
      }
      if (!lines.length) throw new Reject('Your cart is empty.');

      const rent = lines.reduce((s, l) => s + l.e.daily_rate * l.qty * l.days, 0);
      const deposit = lines.reduce((s, l) => s + l.e.deposit_amount * l.qty, 0);
      const fee = urgent ? URGENT_FEE : DELIVERY_FEE;
      const total = rent + fee;

      const oid = db.prepare(`INSERT INTO orders (user_id,address,contact_phone,slot_date,slot_time,urgent,delivery_fee,total_amount,total_deposit,contract_name,contract_signed_at)
                              VALUES (?,?,?,?,?,?,?,?,?,?,datetime('now'))`)
        .run(req.user.id, address, contactPhone, slotDate, slotTime, urgent ? 1 : 0, fee, total, deposit, signer).lastInsertRowid;

      for (const l of lines) {
        db.prepare('INSERT INTO order_items (order_id,equipment_id,qty,days,daily_rate,deposit_amount,qr_passport_hash) VALUES (?,?,?,?,?,?,?)')
          .run(oid, l.e.id, l.qty, l.days, l.e.daily_rate, l.e.deposit_amount, l.passport);
        // INVENTORY LOCK: reduce stock so the same unit cannot be booked twice
        db.prepare('UPDATE equipment SET stock = stock - ? WHERE id = ?').run(l.qty, l.e.id);
      }

      const masked = wallet ? wallet.slice(0, 3) + 'XXXXX' + wallet.slice(-3) : null;
      const txn = GATEWAYS[gateway] + crypto.randomBytes(4).toString('hex').toUpperCase();
      db.prepare('INSERT INTO payments (order_id,gateway,wallet_no,rental_fee_paid,deposit_preauth_hold,txn_id) VALUES (?,?,?,?,?,?)')
        .run(oid, gateway, masked, total, deposit, txn);
      return oid;
    });

    res.status(201).json({ id: orderId });
  } catch (err) {
    if (err instanceof Reject) return res.status(400).json({ error: err.message, problems: [{ field: '', label: 'Your order', problem: err.message, hint: 'Go back to your cart to change the items, or call our helpline if you need help.' }] });
    throw err;
  }
});

// My order history
router.get('/', auth, (req, res) => {
  const orders = db.prepare('SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC').all(req.user.id);
  const itemStmt = db.prepare(`SELECT oi.qty, oi.days, e.title, e.image FROM order_items oi
                               JOIN equipment e ON e.id = oi.equipment_id WHERE oi.order_id = ?`);
  res.json(orders.map((o) => ({ ...o, items: itemStmt.all(o.id) })));
});

// One order (mine, or any order if I am staff)
router.get('/:id', auth, (req, res) => {
  const order = getOrderFull(req.params.id);
  if (!order || (order.user_id !== req.user.id && req.user.role !== 'admin')) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  res.json(order);
});

// Cancel an order that has not been dispatched yet
router.post('/:id/cancel', auth, (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(req.params.id);
  if (!order || (order.user_id !== req.user.id && req.user.role !== 'admin')) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  if (order.status !== 'placed') return res.status(400).json({ error: 'Only orders that have not been dispatched can be cancelled.' });
  const cancelled = tx(() => {
    const upd = db.prepare("UPDATE orders SET status = 'cancelled' WHERE id = ? AND status = 'placed'").run(order.id);
    if (!upd.changes) return false;
    for (const it of db.prepare('SELECT * FROM order_items WHERE order_id = ?').all(order.id)) {
      db.prepare('UPDATE equipment SET stock = stock + ? WHERE id = ?').run(it.qty, it.equipment_id);
    }
    db.prepare("UPDATE payments SET escrow_status = 'released' WHERE order_id = ?").run(order.id);
    return true;
  });
  if (!cancelled) return res.status(400).json({ error: 'Only orders that have not been dispatched can be cancelled.' });
  res.json({ ok: true });
});

module.exports = router;
