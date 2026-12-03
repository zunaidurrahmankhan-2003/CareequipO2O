'use strict';
/**
 * db.js  -  DATABASE LAYER
 * Opens the SQLite database file (data/careequip.db) and defines every table.
 * Uses the SQLite engine that is built into Node.js (no extra database to install).
 */
const fs = require('fs');
const path = require('path');

// Hide Node's harmless "SQLite is experimental" notice so the demo console stays clean.
const origEmit = process.emit;
process.emit = function (name, data, ...rest) {
  if (name === 'warning' && data && data.name === 'ExperimentalWarning') return false;
  return origEmit.apply(process, [name, data, ...rest]);
};

let DatabaseSync;
try {
  ({ DatabaseSync } = require('node:sqlite'));
} catch (e) {
  console.error('\n  CareEquip needs Node.js 22.13 or newer (it uses the built-in SQLite database).');
  console.error('  You are running Node ' + process.version + '. Install the LTS version from https://nodejs.org and try again.\n');
  process.exit(1);
}

const DB_PATH = path.join(__dirname, 'data', 'careequip.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA busy_timeout = 5000;');
db.exec('PRAGMA foreign_keys = ON;');

/** Create all tables (3rd Normal Form) if they do not exist yet. */
function initSchema() {
  db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    name          TEXT NOT NULL,
    email         TEXT NOT NULL UNIQUE,
    phone         TEXT,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL DEFAULT 'caregiver' CHECK (role IN ('caregiver','technician','admin')),
    address       TEXT,
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS categories (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    slug        TEXT NOT NULL UNIQUE,
    icon        TEXT,
    description TEXT,
    image       TEXT
  );

  CREATE TABLE IF NOT EXISTS hubs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    area        TEXT,
    distance_km REAL NOT NULL
  );

  CREATE TABLE IF NOT EXISTS equipment (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id    INTEGER NOT NULL REFERENCES categories(id),
    hub_id         INTEGER NOT NULL REFERENCES hubs(id),
    title          TEXT NOT NULL,
    description    TEXT,
    serial_no      TEXT,
    daily_rate     INTEGER NOT NULL CHECK (daily_rate > 0),
    deposit_amount INTEGER NOT NULL CHECK (deposit_amount >= 0),
    stock          INTEGER NOT NULL DEFAULT 1 CHECK (stock >= 0),
    image          TEXT,
    active         INTEGER NOT NULL DEFAULT 1,
    created_at     TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sterilization_logs (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    equipment_id     INTEGER NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    tech_id          INTEGER REFERENCES users(id),
    sterilized_at    TEXT NOT NULL,
    expiry_date      TEXT NOT NULL,
    chemical_agent   TEXT NOT NULL,
    qr_passport_hash TEXT NOT NULL UNIQUE
  );

  CREATE TABLE IF NOT EXISTS orders (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id            INTEGER NOT NULL REFERENCES users(id),
    address            TEXT NOT NULL,
    contact_phone      TEXT,
    slot_date          TEXT NOT NULL,
    slot_time          TEXT NOT NULL,
    urgent             INTEGER NOT NULL DEFAULT 0,
    status             TEXT NOT NULL DEFAULT 'placed' CHECK (status IN ('placed','dispatched','delivered','returned','cancelled')),
    delivery_fee       INTEGER NOT NULL DEFAULT 0,
    total_amount       INTEGER NOT NULL,
    total_deposit      INTEGER NOT NULL,
    contract_name      TEXT NOT NULL,
    contract_signed_at TEXT NOT NULL,
    created_at         TEXT NOT NULL DEFAULT (datetime('now')),
    dispatched_at      TEXT,
    delivered_at       TEXT,
    returned_at        TEXT
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id         INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    equipment_id     INTEGER NOT NULL REFERENCES equipment(id),
    qty              INTEGER NOT NULL,
    days             INTEGER NOT NULL,
    daily_rate       INTEGER NOT NULL,
    deposit_amount   INTEGER NOT NULL,
    qr_passport_hash TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS payments (
    id                   INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id             INTEGER NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
    gateway              TEXT NOT NULL,
    wallet_no            TEXT,
    rental_fee_paid      INTEGER NOT NULL,
    deposit_preauth_hold INTEGER NOT NULL,
    txn_id               TEXT NOT NULL,
    escrow_status        TEXT NOT NULL DEFAULT 'held' CHECK (escrow_status IN ('held','released','claimed')),
    created_at           TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    equipment_id   INTEGER NOT NULL REFERENCES equipment(id) ON DELETE CASCADE,
    user_id        INTEGER NOT NULL REFERENCES users(id),
    rating         INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    hygiene_rating INTEGER NOT NULL CHECK (hygiene_rating BETWEEN 1 AND 5),
    comment        TEXT,
    created_at     TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE (equipment_id, user_id)
  );
  `);

  // Upgrade older databases (created before the "contact phone" field existed)
  const orderCols = db.prepare('PRAGMA table_info(orders)').all().map((c) => c.name);
  if (!orderCols.includes('contact_phone')) db.exec('ALTER TABLE orders ADD COLUMN contact_phone TEXT');
}

/** Delete every table (used by "npm run reset"). */
function dropAll() {
  db.exec('PRAGMA foreign_keys = OFF;');
  for (const t of ['reviews', 'payments', 'order_items', 'orders', 'sterilization_logs', 'equipment', 'hubs', 'categories', 'users']) {
    db.exec(`DROP TABLE IF EXISTS ${t};`);
  }
  db.exec('PRAGMA foreign_keys = ON;');
}

/** Run several statements as one all-or-nothing transaction. */
function tx(fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    try { db.exec('ROLLBACK'); } catch (_) {}
    throw err;
  }
}

module.exports = { db, initSchema, dropAll, tx };
