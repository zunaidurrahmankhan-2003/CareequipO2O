'use strict';
/**
 * routes/auth.js  -  REGISTER, LOGIN, PROFILE
 * Passwords are hashed with bcrypt. Login returns a JWT token that the browser stores.
 * Every input is checked with public/js/rules.js (the SAME rules the browser uses).
 * If something is wrong the server answers 400 with { error, problems:[{field,label,problem,hint}] }.
 */
const router = require('express').Router();
const bcrypt = require('bcryptjs');
const { db } = require('../db');
const { signToken, auth } = require('../middleware');
const Rules = require('../public/js/rules.js');

const publicUser = (u) => ({ id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, address: u.address });

/** Send the list of problems back to the browser. */
const reject = (res, c, status = 400) => res.status(status).json({ error: c.list[0].problem + ' ' + c.list[0].hint, problems: c.list });
/** A single custom problem (for example "email already used"). */
const one = (field, label, problem, hint) => ({ list: [{ field, label, problem, hint }] });

router.post('/register', (req, res) => {
  const b = req.body || {};
  const c = Rules.checker()
    .add('name', 'Full name', Rules.name(b.name))
    .add('email', 'Email', Rules.email(b.email))
    .add('phone', 'Mobile number', Rules.phone(b.phone))
    .add('password', 'Password', Rules.password(b.password))
    .add('address', 'Delivery address', Rules.address(b.address, false));
  if (!c.ok) return reject(res, c);

  const mail = String(b.email).trim().toLowerCase();
  if (db.prepare('SELECT id FROM users WHERE email = ?').get(mail)) {
    return reject(res, one('email', 'Email', 'An account with this email already exists.', 'Log in with that email instead, or register with a different email address.'), 409);
  }
  const id = db.prepare('INSERT INTO users (name,email,phone,password_hash,role,address) VALUES (?,?,?,?,?,?)')
    .run(String(b.name).trim(), mail, Rules.normPhone(b.phone), bcrypt.hashSync(String(b.password), 10), 'caregiver', String(b.address || '').trim()).lastInsertRowid;
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  res.status(201).json({ token: signToken(user), user: publicUser(user) });
});

router.post('/login', (req, res) => {
  const b = req.body || {};
  const c = Rules.checker()
    .add('email', 'Email', Rules.email(b.email))
    .add('password', 'Password', Rules.loginPassword(b.password));
  if (!c.ok) return reject(res, c);

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(String(b.email).trim().toLowerCase());
  if (!user || !bcrypt.compareSync(String(b.password), user.password_hash)) {
    return reject(res, one('password', 'Email or password', 'The email or the password is incorrect.', 'Check for typing mistakes. Passwords are case-sensitive. If you are new here, create an account first.'), 401);
  }
  res.json({ token: signToken(user), user: publicUser(user) });
});

router.get('/me', auth, (req, res) => res.json(publicUser(req.user)));

router.put('/me', auth, (req, res) => {
  const b = req.body || {};
  const c = Rules.checker()
    .add('name', 'Full name', Rules.name(b.name))
    .add('phone', 'Mobile number', Rules.phone(b.phone, false))
    .add('address', 'Delivery address', Rules.address(b.address, false));
  if (!c.ok) return reject(res, c);
  db.prepare('UPDATE users SET name=?, phone=?, address=? WHERE id=?')
    .run(String(b.name).trim(), Rules.normPhone(b.phone), String(b.address || '').trim(), req.user.id);
  res.json(publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id)));
});

router.put('/password', auth, (req, res) => {
  const b = req.body || {};
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  const c = Rules.checker().add('currentPassword', 'Current password', Rules.loginPassword(b.current));
  if (c.ok && !bcrypt.compareSync(String(b.current), user.password_hash)) {
    return reject(res, one('currentPassword', 'Current password', 'Your current password is incorrect.', Rules.HINT.currentPassword), 400);
  }
  c.add('password', 'New password', Rules.password(b.next));
  if (!c.ok) return reject(res, c);
  db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(bcrypt.hashSync(String(b.next), 10), req.user.id);
  res.json({ ok: true });
});

module.exports = router;
