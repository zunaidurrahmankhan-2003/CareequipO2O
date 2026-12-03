'use strict';
/**
 * routes/admin.js  -  ADMIN / STAFF DASHBOARD API
 *  - stats, product CRUD, IMAGE UPLOAD, order status updates, deposit escrow,
 *    sterilization logs (QR passports), users.
 * Admin-only except the sterilization endpoints, which sanitization technicians can use too.
 */
const router = require('express').Router();
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const { db, tx } = require('../db');
const { auth, role } = require('../middleware');
const { EQUIPMENT_SQL, withFlags, getOrderFull } = require('../queries');

const UPLOAD_DIR = path.join(__dirname, '..', 'public', 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// ---- image upload (multer) : saves the file into public/uploads and gives it a random name ----
const EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/gif': '.gif' };
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => cb(null, 'u-' + Date.now() + '-' + crypto.randomBytes(3).toString('hex') + EXT[file.mimetype]),
  }),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (req, file, cb) => (EXT[file.mimetype] ? cb(null, true) : cb(new Error('Only JPG, PNG, WEBP or GIF images are allowed.'))),
});

const removeOldImage = (url) => {
  // only delete files that were uploaded through the admin page (never the built-in sample pictures)
  if (url && url.startsWith('/uploads/u-')) fs.rm(path.join(UPLOAD_DIR, path.basename(url)), () => {});
};

// ---- picture from a LINK: the server downloads it, checks it really is an image, and keeps its own copy ----
class Bad extends Error { constructor(msg) { super(msg); this.name = 'BadRequest'; } }
const MAX_BYTES = 3 * 1024 * 1024;
const MAGIC = { 'image/jpeg': [0xff, 0xd8], 'image/png': [0x89, 0x50], 'image/gif': [0x47, 0x49], 'image/webp': [0x52, 0x49] }; // first bytes of each format

async function downloadImage(raw) {
  let url;
  try { url = new URL(String(raw).trim()); } catch (e) { throw new Bad('That is not a valid web address. It should start with https://'); }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Bad('The link must start with http:// or https://');
  let res;
  try {
    res = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'Mozilla/5.0 (CareEquip image import)', Accept: 'image/*' } });
  } catch (e) {
    throw new Bad('Could not reach that link. Check your internet connection and the address, or upload the picture as a file instead.');
  }
  if (!res.ok) throw new Bad(`That website refused the request (error ${res.status}). Save the picture to your computer and upload it instead.`);
  const type = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!EXT[type]) throw new Bad('That link is not a direct picture (JPG, PNG, WEBP or GIF). Right-click the picture on the website, choose “Copy image address”, and paste that link.');
  const chunks = [];
  let size = 0;
  if (!res.body) throw new Bad('That link did not return a real picture file.');
  const reader = res.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > MAX_BYTES) { await reader.cancel(); throw new Bad('That picture is too large (maximum 3 MB). Choose a smaller one.'); }
    chunks.push(value);
  }
  const buf = Buffer.concat(chunks);
  const sig = MAGIC[type];
  const validSig = buf.length >= 2 && buf[0] === sig[0] && buf[1] === sig[1] &&
    (type !== 'image/webp' || (buf.length >= 12 && buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP'));
  if (!validSig) throw new Bad('That link did not return a real picture file.');
  const name = 'u-' + Date.now() + '-' + crypto.randomBytes(3).toString('hex') + EXT[type];
  fs.writeFileSync(path.join(UPLOAD_DIR, name), buf);
  return '/uploads/' + name;
}

/** The picture sent with a request: an uploaded file, or a pasted link. Returns '/uploads/...' or null. */
async function pickImage(req) {
  if (req.file) return '/uploads/' + req.file.filename;
  const link = String(req.body?.image_url || '').trim();
  return link ? downloadImage(link) : null;
}

// ---------------------------------------------------------------- stats
router.get('/stats', auth, role('admin'), (req, res) => {
  const one = (sql) => db.prepare(sql).get();
  const byStatus = Object.fromEntries(db.prepare('SELECT status, COUNT(*) n FROM orders GROUP BY status').all().map((r) => [r.status, r.n]));
  res.json({
    revenue: one("SELECT COALESCE(SUM(p.rental_fee_paid),0) v FROM payments p JOIN orders o ON o.id=p.order_id WHERE o.status != 'cancelled'").v,
    orders: one('SELECT COUNT(*) v FROM orders').v,
    activeRentals: one("SELECT COUNT(*) v FROM orders WHERE status IN ('dispatched','delivered')").v,
    depositsHeld: one("SELECT COALESCE(SUM(deposit_preauth_hold),0) v FROM payments WHERE escrow_status='held'").v,
    customers: one("SELECT COUNT(*) v FROM users WHERE role='caregiver'").v,
    byStatus,
    lowStock: db.prepare('SELECT id,title,stock FROM equipment WHERE active=1 AND stock<=1 ORDER BY stock,title').all(),
    needSterilization: db.prepare(`SELECT id,title FROM equipment e WHERE active=1 AND NOT EXISTS
        (SELECT 1 FROM sterilization_logs s WHERE s.equipment_id=e.id AND s.expiry_date>=date('now'))`).all(),
    topItems: db.prepare(`SELECT e.title, SUM(oi.qty) AS rentals FROM order_items oi JOIN equipment e ON e.id=oi.equipment_id
                          JOIN orders o ON o.id=oi.order_id WHERE o.status!='cancelled' GROUP BY e.id ORDER BY rentals DESC LIMIT 5`).all(),
  });
});

// ---------------------------------------------------------------- equipment (products)
// Staff (admin + technician) may read the list; only admin may change it.
router.get('/equipment', auth, role('admin', 'technician'), (req, res) => {
  res.json(db.prepare(EQUIPMENT_SQL + ' ORDER BY e.id DESC').all().map(withFlags));
});

function readEquipmentForm(body) {
  const cat = parseInt(body.category_id, 10);
  const hub = parseInt(body.hub_id, 10);
  const rate = parseInt(body.daily_rate, 10);
  const dep = parseInt(body.deposit_amount, 10);
  const stock = parseInt(body.stock, 10);
  const title = String(body.title || '').trim();
  if (title.length < 3) return { error: 'Please enter a product title (at least 3 characters).' };
  if (!db.prepare('SELECT id FROM categories WHERE id=?').get(cat)) return { error: 'Please choose a category.' };
  if (!db.prepare('SELECT id FROM hubs WHERE id=?').get(hub)) return { error: 'Please choose a hub.' };
  if (!(rate > 0)) return { error: 'Daily rate must be more than 0.' };
  if (!(dep >= 0)) return { error: 'Deposit cannot be negative.' };
  if (!(stock >= 0)) return { error: 'Stock cannot be negative.' };
  return { v: { cat, hub, rate, dep, stock, title, desc: String(body.description || '').trim(), serial: String(body.serial_no || '').trim(), active: body.active === '0' || body.active === 'false' ? 0 : 1 } };
}

router.post('/equipment', auth, role('admin'), upload.single('image'), async (req, res) => {
  const { error, v } = readEquipmentForm(req.body || {});
  if (error) { if (req.file) removeOldImage('/uploads/' + req.file.filename); return res.status(400).json({ error }); }
  const image = (await pickImage(req)) || '/uploads/placeholder.svg';
  const id = db.prepare('INSERT INTO equipment (category_id,hub_id,title,description,serial_no,daily_rate,deposit_amount,stock,image,active) VALUES (?,?,?,?,?,?,?,?,?,?)')
    .run(v.cat, v.hub, v.title, v.desc, v.serial, v.rate, v.dep, v.stock, image, v.active).lastInsertRowid;
  res.status(201).json({ id });
});

router.put('/equipment/:id', auth, role('admin'), upload.single('image'), async (req, res) => {
  const old = db.prepare('SELECT * FROM equipment WHERE id=?').get(req.params.id);
  if (!old) { if (req.file) removeOldImage('/uploads/' + req.file.filename); return res.status(404).json({ error: 'Equipment not found.' }); }
  const { error, v } = readEquipmentForm(req.body || {});
  if (error) { if (req.file) removeOldImage('/uploads/' + req.file.filename); return res.status(400).json({ error }); }
  let image = old.image;
  const fresh = await pickImage(req);               // new file or link? (otherwise keep the current picture)
  if (fresh) { image = fresh; removeOldImage(old.image); }
  db.prepare('UPDATE equipment SET category_id=?,hub_id=?,title=?,description=?,serial_no=?,daily_rate=?,deposit_amount=?,stock=?,image=?,active=? WHERE id=?')
    .run(v.cat, v.hub, v.title, v.desc, v.serial, v.rate, v.dep, v.stock, image, v.active, old.id);
  res.json({ ok: true, image });
});

// Quick "change picture only" button on the products table
router.put('/equipment/:id/image', auth, role('admin'), upload.single('image'), async (req, res) => {
  const old = db.prepare('SELECT * FROM equipment WHERE id=?').get(req.params.id);
  if (!old) { if (req.file) removeOldImage('/uploads/' + req.file.filename); return res.status(404).json({ error: 'Equipment not found.' }); }
  const image = await pickImage(req);
  if (!image) return res.status(400).json({ error: 'Please choose a picture file or paste an image link.' });
  db.prepare('UPDATE equipment SET image=? WHERE id=?').run(image, old.id);
  removeOldImage(old.image);
  res.json({ ok: true, image });
});

router.delete('/equipment/:id', auth, role('admin'), (req, res) => {
  const e = db.prepare('SELECT * FROM equipment WHERE id=?').get(req.params.id);
  if (!e) return res.status(404).json({ error: 'Equipment not found.' });
  if (db.prepare('SELECT 1 FROM order_items WHERE equipment_id=?').get(e.id)) {
    db.prepare('UPDATE equipment SET active=0 WHERE id=?').run(e.id); // keep history intact
    return res.json({ deactivated: true });
  }
  db.prepare('DELETE FROM equipment WHERE id=?').run(e.id);
  removeOldImage(e.image);
  res.json({ deleted: true });
});

// ---------------------------------------------------------------- category pictures
router.put('/categories/:id/image', auth, role('admin'), upload.single('image'), async (req, res) => {
  const c = db.prepare('SELECT * FROM categories WHERE id=?').get(req.params.id);
  if (!c) { if (req.file) removeOldImage('/uploads/' + req.file.filename); return res.status(404).json({ error: 'Category not found.' }); }
  const image = await pickImage(req);
  if (!image) return res.status(400).json({ error: 'Please choose a picture file or paste an image link.' });
  db.prepare('UPDATE categories SET image=? WHERE id=?').run(image, c.id);
  removeOldImage(c.image);
  res.json({ ok: true, image });
});

router.delete('/categories/:id/image', auth, role('admin'), (req, res) => {
  const c = db.prepare('SELECT * FROM categories WHERE id=?').get(req.params.id);
  if (!c) return res.status(404).json({ error: 'Category not found.' });
  db.prepare('UPDATE categories SET image=NULL WHERE id=?').run(c.id);
  removeOldImage(c.image);
  res.json({ ok: true });
});

// ---------------------------------------------------------------- orders
router.get('/orders', auth, role('admin'), (req, res) => {
  const ids = db.prepare('SELECT id FROM orders ORDER BY id DESC').all();
  res.json(ids.map((r) => getOrderFull(r.id)));
});

const NEXT = { placed: ['dispatched', 'cancelled'], dispatched: ['delivered'], delivered: ['returned'] };

router.put('/orders/:id/status', auth, role('admin'), (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id=?').get(req.params.id);
  if (!order) return res.status(404).json({ error: 'Order not found.' });
  const to = String(req.body?.status || '');
  if (!(NEXT[order.status] || []).includes(to)) {
    return res.status(400).json({ error: `An order that is "${order.status}" cannot move to "${to}".` });
  }
  const updated = tx(() => {
    const stamp = { dispatched: 'dispatched_at', delivered: 'delivered_at', returned: 'returned_at' }[to];
    const upd = db.prepare(`UPDATE orders SET status=?${stamp ? `, ${stamp}=datetime('now')` : ''} WHERE id=? AND status=?`).run(to, order.id, order.status);
    if (!upd.changes) return false;
    if (to === 'returned' || to === 'cancelled') {
      for (const it of db.prepare('SELECT * FROM order_items WHERE order_id=?').all(order.id)) {
        db.prepare('UPDATE equipment SET stock = stock + ? WHERE id=?').run(it.qty, it.equipment_id); // back on the shelf
      }
    }
    if (to === 'cancelled') db.prepare("UPDATE payments SET escrow_status='released' WHERE order_id=?").run(order.id);
    return true;
  });
  if (!updated) return res.status(409).json({ error: 'Order status changed while updating. Please refresh and try again.' });
  res.json({ ok: true });
});

// Escrow: after the equipment is returned, release the deposit hold or claim it for damage.
router.put('/orders/:id/deposit', auth, role('admin'), (req, res) => {
  const order = db.prepare('SELECT * FROM orders WHERE id=?').get(req.params.id);
  const pay = db.prepare('SELECT * FROM payments WHERE order_id=?').get(req.params.id);
  if (!order || !pay) return res.status(404).json({ error: 'Order not found.' });
  const action = req.body?.action;
  if (!['release', 'claim'].includes(action)) return res.status(400).json({ error: 'Choose release or claim.' });
  if (order.status !== 'returned') return res.status(400).json({ error: 'The deposit can only be settled after the equipment is returned.' });
  if (pay.escrow_status !== 'held') return res.status(400).json({ error: 'This deposit has already been settled.' });
  db.prepare('UPDATE payments SET escrow_status=? WHERE id=?').run(action === 'release' ? 'released' : 'claimed', pay.id);
  res.json({ ok: true });
});

// ---------------------------------------------------------------- sterilization (QR passports)
router.get('/sterilization', auth, role('admin', 'technician'), (req, res) => {
  res.json(db.prepare(`SELECT s.*, e.title, u.name AS tech_name, (s.expiry_date >= date('now')) AS valid
                       FROM sterilization_logs s JOIN equipment e ON e.id=s.equipment_id
                       LEFT JOIN users u ON u.id=s.tech_id ORDER BY s.id DESC LIMIT 100`).all().map((r) => ({ ...r, valid: !!r.valid })));
});

router.post('/sterilization', auth, role('admin', 'technician'), (req, res) => {
  const eid = parseInt(req.body?.equipment_id, 10);
  const agent = String(req.body?.chemical_agent || '').trim();
  const rawDays = parseInt(req.body?.valid_days, 10);
  const days = Number.isNaN(rawDays) ? 30 : Math.min(Math.max(rawDays, 1), 90);
  if (!db.prepare('SELECT id FROM equipment WHERE id=?').get(eid)) return res.status(400).json({ error: 'Please choose the equipment you cleaned.' });
  if (agent.length < 3) return res.status(400).json({ error: 'Please record the chemical agent / method used.' });
  const code = 'CE-' + crypto.randomBytes(5).toString('hex').toUpperCase();
  db.prepare(`INSERT INTO sterilization_logs (equipment_id,tech_id,sterilized_at,expiry_date,chemical_agent,qr_passport_hash)
              VALUES (?,?,date('now'),date('now', ?),?,?)`).run(eid, req.user.id, `+${days} days`, agent, code);
  res.status(201).json({ code });
});

// ---------------------------------------------------------------- users
router.get('/users', auth, role('admin'), (req, res) => {
  res.json(db.prepare(`SELECT u.id,u.name,u.email,u.phone,u.role,u.created_at,
                       (SELECT COUNT(*) FROM orders o WHERE o.user_id=u.id) AS order_count
                       FROM users u ORDER BY u.id`).all());
});

module.exports = router;
