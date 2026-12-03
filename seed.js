'use strict';
/**
 * seed.js  -  SAMPLE DATA
 * Fills an empty database with categories, hubs, products, demo users,
 * sterilization passports, two sample orders and a few reviews.
 * Runs automatically the first time the server starts.
 * Run `npm run reset` to wipe everything and start again.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { illustration } = require('./illustrations');
const { db, initSchema, dropAll, tx } = require('./db');

const UPLOAD_DIR = path.join(__dirname, 'public', 'uploads');

const isoDate = (offsetDays) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
};
const passportCode = () => 'CE-' + crypto.randomBytes(5).toString('hex').toUpperCase();

/**
 * PRODUCT PICTURES: one entry per sample product, in the same order as the products list below.
 * [drawing type, colour 1, colour 2, caption]  ->  written to public/uploads/seed-1.svg, seed-2.svg ...
 * They are rewritten on every start, so existing databases get the pictures too.
 */
const ART = [
  ['concentrator', '#0e8f8a', '#0f2a47', 'OxyPure 5L Oxygen Concentrator'],
  ['concentrator', '#1b6ca8', '#0f2a47', 'OxyPure 10L High-Flow Concentrator'],
  ['bed_e', '#2a9d8f', '#264653', '3-Function Electric Hospital Bed'],
  ['bed_m', '#6c8ead', '#243b55', 'Manual 2-Crank Hospital Bed'],
  ['cpap', '#5b5ea6', '#1f1f3d', 'AutoCPAP Sleep Therapy Unit'],
  ['bipap', '#7b4b94', '#2b1b3a', 'BiPAP S/T Ventilation Support'],
  ['monitor', '#e07a5f', '#3d405b', 'Multi-Parameter Patient Monitor'],
  ['oximeter', '#ef476f', '#4a1942', 'Pulse Oximeter Pro'],
  ['wheelchair', '#3a86a8', '#1d3557', 'Foldable Wheelchair'],
  ['rollator', '#52b788', '#1b4332', 'Walker with Seat (Rollator)'],
  ['nebulizer', '#4cc9f0', '#1d4e89', 'Compressor Nebulizer'],
  ['suction', '#f4a261', '#6d4c41', 'Portable Suction Unit'],
];

function writeSeedImages() {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  ART.forEach((a, i) => fs.writeFileSync(path.join(UPLOAD_DIR, `seed-${i + 1}.svg`), illustration(...a)));
}

function seed() {
  initSchema();
  writeSeedImages();

  // ---------- users ----------
  const addUser = db.prepare('INSERT INTO users (name,email,phone,password_hash,role,address) VALUES (?,?,?,?,?,?)');
  const hash = (p) => bcrypt.hashSync(p, 10);
  const admin = addUser.run('Hub Administrator', 'admin@careequip.com', '01700000001', hash('admin123'), 'admin', 'CareEquip HQ, Gulshan-2, Dhaka').lastInsertRowid;
  const tech = addUser.run('Rafiq Hasan (Sanitization Tech)', 'tech@careequip.com', '01700000002', hash('tech123'), 'technician', 'Gulshan Hub, Dhaka').lastInsertRowid;
  const demo = addUser.run('Demo Caregiver', 'caregiver@demo.com', '01711111111', hash('demo123'), 'caregiver', 'House 12, Road 5, Dhanmondi, Dhaka').lastInsertRowid;
  const nusrat = addUser.run('Nusrat Jahan', 'nusrat@demo.com', '01722222222', hash('demo123'), 'caregiver', 'Flat 4B, Uttara Sector 7, Dhaka').lastInsertRowid;
  const imran = addUser.run('Imran Hossain', 'imran@demo.com', '01733333333', hash('demo123'), 'caregiver', 'Mirpur DOHS, Dhaka').lastInsertRowid;

  // ---------- hubs ----------
  const addHub = db.prepare('INSERT INTO hubs (name,area,distance_km) VALUES (?,?,?)');
  const hubG = addHub.run('Gulshan Hub', 'Gulshan', 2.4).lastInsertRowid;
  const hubD = addHub.run('Dhanmondi Hub', 'Dhanmondi', 3.8).lastInsertRowid;
  const hubM = addHub.run('Mirpur Hub', 'Mirpur', 5.0).lastInsertRowid;
  const hubU = addHub.run('Uttara Hub', 'Uttara', 6.1).lastInsertRowid;

  // ---------- categories ----------
  const addCat = db.prepare('INSERT INTO categories (name,slug,icon,description) VALUES (?,?,?,?)');
  const cat = {
    oxygen: addCat.run('Oxygen Therapy', 'oxygen-therapy', '🫁', 'Oxygen concentrators for home use').lastInsertRowid,
    beds: addCat.run('Hospital Beds', 'hospital-beds', '🛏️', 'Manual and electric patient beds').lastInsertRowid,
    sleep: addCat.run('Sleep & Ventilation', 'sleep-ventilation', '😴', 'CPAP and BiPAP breathing support').lastInsertRowid,
    monitor: addCat.run('Patient Monitors', 'patient-monitors', '🩺', 'Vital-sign monitors and oximeters').lastInsertRowid,
    mobility: addCat.run('Mobility Aids', 'mobility-aids', '♿', 'Wheelchairs, walkers and more').lastInsertRowid,
    resp: addCat.run('Respiratory Care', 'respiratory-care', '💨', 'Nebulizers and suction units').lastInsertRowid,
  };

  // ---------- equipment ----------
  // [category, hub, title, description, serial, rate/day, deposit, stock, sterilizedDaysAgo (null = expired)]
  const products = [
    [cat.oxygen, hubG, 'OxyPure 5L Oxygen Concentrator', 'Quiet, continuous-flow 5 litre per minute oxygen concentrator. Ideal for post-discharge recovery and chronic respiratory conditions. Includes tubing, nasal cannula and humidifier bottle.', 'OXY-5L-0001', 650, 15000, 4, 2],
    [cat.oxygen, hubD, 'OxyPure 10L High-Flow Concentrator', 'High-flow 10 litre per minute concentrator with oxygen purity indicator and low-oxygen alarm. Suitable for patients needing higher flow rates.', 'OXY-10L-0007', 1100, 25000, 2, 3],
    [cat.beds, hubG, '3-Function Electric Hospital Bed', 'Remote-controlled bed with adjustable back, knee and height. Side rails, castors with brakes and a washable mattress cover included. Assembled by our courier on delivery.', 'BED-E3-0012', 450, 20000, 3, 5],
    [cat.beds, hubM, 'Manual 2-Crank Hospital Bed', 'Sturdy manual bed with two cranks for back and knee elevation. A budget-friendly choice for longer home-care stays.', 'BED-M2-0034', 250, 8000, 5, 4],
    [cat.sleep, hubD, 'AutoCPAP Sleep Therapy Unit', 'Auto-adjusting CPAP with heated humidifier and ramp feature. Delivered with a freshly sanitized mask, hose and filter set.', 'CPAP-A-0021', 500, 18000, 3, 1],
    [cat.sleep, hubU, 'BiPAP S/T Ventilation Support', 'Bi-level pressure support for patients needing non-invasive ventilation. Currently awaiting its next hospital-grade sterilization cycle.', 'BIPAP-ST-0003', 900, 35000, 2, null],
    [cat.monitor, hubG, 'Multi-Parameter Patient Monitor', 'Displays ECG, SpO2, blood pressure, pulse and temperature on a clear 8-inch screen with audible alarms. Battery backup up to 4 hours.', 'MON-MP-0015', 600, 22000, 3, 2],
    [cat.monitor, hubM, 'Pulse Oximeter Pro (Fingertip)', 'Fast, accurate fingertip pulse oximeter with large OLED display. Disinfected between every rental and sealed in a fresh pouch.', 'OXI-FT-0108', 60, 1500, 10, 1],
    [cat.mobility, hubD, 'Foldable Wheelchair (Standard)', 'Lightweight foldable wheelchair with padded armrests, footrests and a safety belt. Folds flat to fit in a car boot.', 'WC-ST-0040', 120, 4000, 6, 3],
    [cat.mobility, hubU, 'Walker with Seat (Rollator)', 'Four-wheel rollator with hand brakes, a comfortable seat and a storage basket. Height adjustable.', 'RL-4W-0052', 80, 2500, 5, 6],
    [cat.resp, hubG, 'Compressor Nebulizer', 'Quiet compressor nebulizer for asthma and COPD medication. Comes with adult and child masks (new, sealed).', 'NEB-C-0066', 90, 2000, 7, 2],
    [cat.resp, hubM, 'Portable Suction Unit', 'Compact electric suction unit for airway clearance at home. Rechargeable battery, includes new collection canister and tubing.', 'SUC-P-0071', 300, 9000, 2, 4],
  ];

  const addLog = db.prepare('INSERT INTO sterilization_logs (equipment_id,tech_id,sterilized_at,expiry_date,chemical_agent,qr_passport_hash) VALUES (?,?,?,?,?,?)');
  const agents = ['Hospital-grade 70% isopropyl alcohol + UV-C cycle', 'Quaternary ammonium disinfectant (EPA-listed)', 'Hydrogen peroxide 3% surface protocol', 'Chlorhexidine wipe + HEPA filter replacement'];
  const equipIds = [];
  products.forEach((p, i) => {
    const id = db.prepare('INSERT INTO equipment (category_id,hub_id,title,description,serial_no,daily_rate,deposit_amount,stock,image) VALUES (?,?,?,?,?,?,?,?,?)')
      .run(p[0], p[1], p[2], p[3], p[4], p[5], p[6], p[7], `/uploads/seed-${i + 1}.svg`).lastInsertRowid;
    equipIds.push(id);
    if (p[8] === null) {
      // Expired passport: shows the "sterilization pending" state and blocks renting.
      addLog.run(id, tech, isoDate(-40), isoDate(-10), agents[i % agents.length], passportCode());
    } else {
      addLog.run(id, tech, isoDate(-p[8]), isoDate(30 - p[8]), agents[i % agents.length], passportCode());
    }
  });

  // ---------- sample orders (so history, tracking and reviews can be shown immediately) ----------
  const passportOf = (eid) => db.prepare('SELECT qr_passport_hash h FROM sterilization_logs WHERE equipment_id=? ORDER BY id DESC LIMIT 1').get(eid).h;
  const addOrder = db.prepare(`INSERT INTO orders (user_id,address,contact_phone,slot_date,slot_time,urgent,status,delivery_fee,total_amount,total_deposit,contract_name,contract_signed_at,created_at,dispatched_at,delivered_at,returned_at)
                               VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const addItem = db.prepare('INSERT INTO order_items (order_id,equipment_id,qty,days,daily_rate,deposit_amount,qr_passport_hash) VALUES (?,?,?,?,?,?,?)');
  const addPay = db.prepare('INSERT INTO payments (order_id,gateway,wallet_no,rental_fee_paid,deposit_preauth_hold,txn_id,escrow_status) VALUES (?,?,?,?,?,?,?)');
  const ts = (daysAgo) => new Date(Date.now() - daysAgo * 86400000).toISOString().slice(0, 19).replace('T', ' ');

  tx(() => {
    // Order 1: returned, deposit released (oximeter x1 for 5 days)
    const e1 = equipIds[7];
    const total1 = 60 * 5 + 150;
    const o1 = addOrder.run(demo, 'House 12, Road 5, Dhanmondi, Dhaka', '01711111111', isoDate(-12), '09:00 - 11:00', 0, 'returned', 150, total1, 1500, 'Demo Caregiver', ts(13), ts(13), ts(12), ts(12), ts(7)).lastInsertRowid;
    addItem.run(o1, e1, 1, 5, 60, 1500, passportOf(e1));
    addPay.run(o1, 'bkash', '017XXXXX111', total1, 1500, 'BK8A2F91C3', 'released');

    // Order 2: just placed (nebulizer x1 for 3 days) - admin can dispatch this live during the demo
    const e2 = equipIds[10];
    db.prepare('UPDATE equipment SET stock = stock - 1 WHERE id = ?').run(e2);
    const total2 = 90 * 3 + 300;
    const o2 = addOrder.run(demo, 'House 12, Road 5, Dhanmondi, Dhaka', '01711111111', isoDate(0), 'ASAP (within 45 min)', 1, 'placed', 300, total2, 2000, 'Demo Caregiver', ts(0), ts(0), null, null, null).lastInsertRowid;
    addItem.run(o2, e2, 1, 3, 90, 2000, passportOf(e2));
    addPay.run(o2, 'nagad', '017XXXXX111', total2, 2000, 'NG5D71E0B2', 'held');
  });

  // ---------- reviews ----------
  const addRev = db.prepare('INSERT INTO reviews (equipment_id,user_id,rating,hygiene_rating,comment) VALUES (?,?,?,?,?)');
  addRev.run(equipIds[7], demo, 5, 5, 'Arrived sealed in a fresh pouch and the QR passport matched. Very easy for my father to use.');
  addRev.run(equipIds[0], nusrat, 5, 5, 'We needed this the same night my mother was discharged. Delivered in under 45 minutes and spotless.');
  addRev.run(equipIds[0], imran, 4, 5, 'Quiet machine, courier set everything up. Deposit was only held, not charged, which was a relief.');
  addRev.run(equipIds[2], nusrat, 5, 4, 'Courier assembled the bed in the room. Smooth remote and clean mattress cover.');
  addRev.run(equipIds[4], imran, 4, 5, 'Mask and hose were new and sealed. Scanned the QR and saw the cleaning log.');
  addRev.run(equipIds[6], demo, 5, 5, 'Accurate readings and the live tracking page was very reassuring.');
  addRev.run(equipIds[8], nusrat, 4, 4, 'Folds easily and was clean. Would like a cushion option.');
  addRev.run(equipIds[10], imran, 5, 5, 'Works quietly, masks were sealed. Great for my son.');
  void admin;
}

/** Seed only when the database is empty. */
function seedIfEmpty() {
  initSchema();
  writeSeedImages();   // refresh the built-in product pictures on every start
  const users = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  const items = db.prepare('SELECT COUNT(*) AS n FROM equipment').get().n;
  if (users === 0) {
    seed();
    console.log('  Database was empty - sample data created.');
  } else if (items === 0) {
    // A previous start-up was interrupted half-way: wipe the half-filled tables and fill them again.
    dropAll();
    seed();
    console.log('  Database was incomplete - sample data re-created.');
  }
}

module.exports = { seed, seedIfEmpty };

if (require.main === module) {
  if (process.argv.includes('--reset')) dropAll();
  initSchema();
  writeSeedImages();
  const n = db.prepare('SELECT COUNT(*) AS n FROM users').get().n;
  if (n === 0) seed();
  console.log('Database ready: data/careequip.db');
}
