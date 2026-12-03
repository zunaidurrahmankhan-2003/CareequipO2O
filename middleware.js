'use strict';
/**
 * middleware.js  -  LOGIN CHECKING
 * auth()  : the request must carry a valid JWT token (user is logged in).
 * role()  : the logged-in user must have one of the given roles (e.g. admin).
 */
const jwt = require('jsonwebtoken');
const { db } = require('./db');

const SECRET = process.env.JWT_SECRET || 'careequip-demo-secret-change-me';

function signToken(user) {
  return jwt.sign({ id: user.id }, SECRET, { expiresIn: '7d' });
}

function auth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Please log in first.' });
  try {
    const { id } = jwt.verify(token, SECRET);
    const user = db.prepare('SELECT id,name,email,phone,role,address FROM users WHERE id = ?').get(id);
    if (!user) return res.status(401).json({ error: 'Account not found. Please log in again.' });
    req.user = user;
    next();
  } catch (e) {
    res.status(401).json({ error: 'Your session expired. Please log in again.' });
  }
}

const role = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'You do not have permission to do that.' });

module.exports = { signToken, auth, role };
