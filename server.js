'use strict';
/**
 * server.js  -  START HERE
 * Creates the web server, connects the route files, and serves the website files in /public.
 * Run with:  npm start   ->   http://localhost:3000
 */
const express = require('express');
const path = require('path');
const fs = require('fs');
const { seedIfEmpty } = require('./seed');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '100kb' }));

// Website files (HTML, CSS, JS, uploaded images)
app.use(express.static(path.join(__dirname, 'public')));

// API routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api', require('./routes/catalog'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/admin', require('./routes/admin'));

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));

// Friendly error messages (upload errors, unexpected problems)
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON request body.' });
  if (err && err.type === 'entity.too.large') return res.status(413).json({ error: 'Request payload is too large.' });
  if (err && err.name === 'BadRequest') return res.status(400).json({ error: err.message });
  if (err && err.code === 'LIMIT_FILE_SIZE') return res.status(413).json({ error: 'That image is too large (maximum 3 MB).' });
  if (err && err.name === 'MulterError') return res.status(400).json({ error: err.message });
  if (err && err.message && /image/i.test(err.message)) return res.status(400).json({ error: err.message });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server. Please try again.' });
});

// Make sure the uploads folder and a generic placeholder picture exist, then fill the DB on first run.
fs.mkdirSync(path.join(__dirname, 'public', 'uploads'), { recursive: true });
const placeholder = path.join(__dirname, 'public', 'uploads', 'placeholder.svg');
if (!fs.existsSync(placeholder)) {
  fs.writeFileSync(placeholder, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 450"><rect width="600" height="450" fill="#e3f5f3"/><text x="300" y="250" font-size="120" text-anchor="middle" font-family="Segoe UI Emoji,Apple Color Emoji,Noto Color Emoji,sans-serif">🩺</text><text x="300" y="350" font-size="24" fill="#0e8f8a" text-anchor="middle" font-family="Arial,sans-serif" font-weight="700">Photo coming soon</text></svg>`);
}
seedIfEmpty();

app.listen(PORT, () => {
  console.log('\n  CareEquip O2O is running!');
  console.log(`  Open in your browser:  http://localhost:${PORT}`);
  console.log('  Admin login:           admin@careequip.com / admin123');
  console.log('  Customer login:        caregiver@demo.com / demo123');
  console.log('  (Press Ctrl + C to stop)\n');
});
