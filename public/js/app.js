/* =====================================================================
   SITE SETTINGS  -  change your helpline / email / hours HERE (one place)
   ===================================================================== */
const SITE = {
  helplineText: '+880 1700-000000',   // how the number is shown on the page
  helplineTel: '+8801700000000',      // the same number without spaces (used for tap-to-call links)
  email: 'support@careequip.com',
  hours: 'Open daily, 8 AM – 10 PM',
};

/* =====================================================================
   app.js  -  SHARED JAVASCRIPT used by every page
   1 Helpers      (esc, money, stars, toast)
   2 API helper   (api())          talks to the server
   3 Session      (login state)    saved in localStorage
   4 Cart         (cart state)     saved in localStorage
   5 Layout       (renderLayout()) builds the header, footer and floating cart button
   6 Product card (productCard())  used on landing page + catalog
   7 Scroll reveal
   ===================================================================== */

/* ---------- 1. HELPERS ---------- */
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const money = (n) => '৳' + Number(n || 0).toLocaleString('en-US');
const orderNo = (id) => 'CE-' + (1000 + Number(id));
const toDateObj = (s) => {
  const str = String(s);
  if (str.length <= 10) return new Date(str + 'T00:00:00');
  const iso = str.replace(' ', 'T');
  return new Date(/[zZ]|[+-]\d{2}:?\d{2}$/.test(iso) ? iso : iso + 'Z');
};
const fmtDate = (s) => (s ? toDateObj(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const fmtDateTime = (s) => (s ? toDateObj(s).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');

function stars(n) {
  const v = Math.round(Number(n) || 0);
  return `<span class="stars" aria-label="${v} out of 5 stars">${'★'.repeat(v)}<span class="off">${'★'.repeat(5 - v)}</span></span>`;
}

function toast(message, type = '') {
  let wrap = $('.toast-wrap');
  if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toast-wrap'; wrap.setAttribute('role', 'status'); document.body.appendChild(wrap); }
  const t = document.createElement('div');
  t.className = 'toast ' + type;
  t.textContent = message;
  wrap.appendChild(t);
  setTimeout(() => t.remove(), 3200);
}

/* ---------- 2. API HELPER ---------- */
async function api(path, { method = 'GET', body, form } = {}) {
  const headers = {};
  const token = localStorage.getItem('ce_token');
  if (token) headers.Authorization = 'Bearer ' + token;
  let payload;
  if (form) payload = form;                       // FormData (used for image uploads)
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch('/api' + path, { method, headers, body: payload });
  let data = null;
  try { data = await res.json(); } catch (e) { /* no body */ }
  if (!res.ok) {
    if (res.status === 401 && token) clearSession();
    const err = new Error((data && data.error) || 'Something went wrong. Please try again.');
    err.status = res.status;
    err.problems = (data && data.problems) || null;   // list of { field, label, problem, hint } from the server
    throw err;
  }
  return data;
}

/* ---------- 3. SESSION (who is logged in) ---------- */
const getUser = () => { try { return JSON.parse(localStorage.getItem('ce_user')); } catch (e) { return null; } };
const setSession = (token, user) => { localStorage.setItem('ce_token', token); localStorage.setItem('ce_user', JSON.stringify(user)); };
const clearSession = () => { localStorage.removeItem('ce_token'); localStorage.removeItem('ce_user'); };
function logout() { clearSession(); location.href = 'index.html'; }

/** Send visitors to the login page if they are not logged in. */
function requireLogin(role) {
  const u = getUser();
  if (!u) { location.href = 'login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search); return false; }
  if (role && !role.includes(u.role)) { location.href = 'index.html'; return false; }
  return true;
}

/* ---------- 4. CART (stored in the browser: [{id, qty, days}]) ---------- */
const getCart = () => { try { return JSON.parse(localStorage.getItem('ce_cart')) || []; } catch (e) { return []; } };
const saveCart = (c) => { localStorage.setItem('ce_cart', JSON.stringify(c)); updateCartBadge(); };
function addToCart(id, qty = 1, days = 1) {
  const cart = getCart();
  const line = cart.find((l) => l.id === id);
  if (line) { line.qty = Math.min(5, line.qty + qty); line.days = days; } else cart.push({ id, qty, days });
  saveCart(cart);
  toast('Added to your cart', 'ok');
}
const cartCount = () => getCart().reduce((s, l) => s + l.qty, 0);
function updateCartBadge() {
  $$('.cart-count').forEach((el) => { el.textContent = cartCount() || ''; el.dataset.n = cartCount(); });
}

/* ---------- 5. LAYOUT (header + footer + floating cart button) ---------- */
function renderLayout(active = '') {
  const u = getUser();
  const link = (href, label, key) => `<a href="${href}" class="${active === key ? 'active' : ''}">${label}</a>`;
  const header = `
  <a href="#main" class="skip-link">Skip to content</a>
  <div class="topbar"><div class="container">
    <span>📞 Need help? Call our helpline <a href="tel:${SITE.helplineTel}"><b>${SITE.helplineText}</b></a> <span class="tb-hours">· ${SITE.hours}</span></span>
    <a href="support.html#returns">Return policy</a>
  </div></div>
  <header class="site-header" id="siteHeader">
    <div class="container nav">
      <a href="index.html" class="logo" aria-label="CareEquip home"><span class="logo-mark">✚</span><span>CareEquip <small>O2O</small></span></a>
      <button class="hamburger" aria-label="Open menu" aria-expanded="false" id="hamburger">☰</button>
      <nav class="nav-links" id="navLinks" aria-label="Main">
        ${link('index.html', 'Home', 'home')}
        ${link('catalog.html', 'Equipment', 'catalog')}
        ${u ? link('orders.html', 'My Orders', 'orders') : ''}
        ${link('verify.html', 'Verify Passport', 'verify')}
        ${link('support.html', 'Help', 'help')}
        ${u && (u.role === 'admin' || u.role === 'technician') ? link('admin.html', 'Dashboard', 'admin') : ''}
      </nav>
      <div class="nav-actions">
        <a href="cart.html" class="cart-link" aria-label="Shopping cart">🛒<span class="cart-count" data-n="0"></span></a>
        ${u
          ? `<a href="profile.html" class="user-name">${esc(u.name.split(' ')[0])}</a><button class="btn btn-sm btn-outline" id="logoutBtn">Log out</button>`
          : `<a href="login.html" class="btn btn-sm btn-outline">Log in</a><a href="register.html" class="btn btn-sm">Sign up</a>`}
      </div>
    </div>
  </header>`;
  const footer = `
  <footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div><h4>CareEquip O2O</h4><p>A hyperlocal e-commerce platform for renting clean, certified home-care medical equipment, delivered from the nearest hub.</p></div>
        <div><h4>Shop</h4><ul><li><a href="catalog.html">All equipment</a></li><li><a href="catalog.html?sterilized=1">Sterilized &amp; ready</a></li><li><a href="verify.html">Verify a QR passport</a></li></ul></div>
        <div><h4>Account</h4><ul><li><a href="orders.html">My orders</a></li><li><a href="profile.html">My profile</a></li><li><a href="cart.html">Cart</a></li></ul></div>
        <div><h4>Help &amp; policies</h4><ul>
          <li>📞 <a href="tel:${SITE.helplineTel}">${SITE.helplineText}</a></li>
          <li>✉️ <a href="mailto:${SITE.email}">${SITE.email}</a></li>
          <li><a href="support.html#returns">Return &amp; refund policy</a></li>
          <li><a href="support.html#faq">FAQs</a></li></ul></div>
      </div>
      <div class="footer-bottom"><span>BIB3214 E-Commerce project · UCSI University Bangladesh Branch Campus</span><span>Demo prototype · payments are simulated</span></div>
    </div>
  </footer>
  <a href="cart.html" class="fab-cart" aria-label="Open cart">🛒<span class="cart-count" data-n="0"></span></a>`;
  // The pages must be opened through the server (http://localhost:3000), not by double-clicking the file.
  if (location.protocol === 'file:') {
    document.body.insertAdjacentHTML('afterbegin', '<div style="background:#d03a3a;color:#fff;padding:14px 18px;font:600 16px/1.4 system-ui;text-align:center">This page was opened as a file, so no data can load. Start the server with <code>npm start</code> and open <b>http://localhost:3000</b> in your browser instead.</div>');
  }
  document.body.insertAdjacentHTML('afterbegin', header);
  document.body.insertAdjacentHTML('beforeend', footer);
  const main = $('main');
  if (main) main.id = 'main';

  $('#hamburger').addEventListener('click', () => {
    const open = $('#navLinks').classList.toggle('open');
    $('#hamburger').setAttribute('aria-expanded', open);
  });
  const lo = $('#logoutBtn'); if (lo) lo.addEventListener('click', logout);
  window.addEventListener('scroll', () => $('#siteHeader').classList.toggle('scrolled', window.scrollY > 8), { passive: true });
  updateCartBadge();

  // "Add to cart" buttons on any product card
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-add]');
    if (b) { addToCart(Number(b.dataset.add)); }
  });
}

/* ---------- 6. PRODUCT CARD ---------- */
function productCard(p) {
  const badge = p.sterilized
    ? '<span class="badge ok">✓ QR Sterilized</span>'
    : '<span class="badge warn">Sterilization pending</span>';
  const canRent = p.sterilized && p.stock > 0;
  const stockTxt = p.stock <= 0 ? '<span class="badge bad">Out of stock</span>' : p.stock <= 2 ? `<span class="badge warn">Only ${p.stock} left</span>` : '';
  return `
  <article class="card product-card reveal">
    <a href="product.html?id=${p.id}" class="pc-img"><img src="${esc(p.image)}" alt="${esc(p.title)}" loading="lazy">${badge}</a>
    <div class="pc-body">
      <span class="pc-cat">${esc(p.category_name)}</span>
      <h3><a href="product.html?id=${p.id}">${esc(p.title)}</a></h3>
      <div class="pc-meta">${p.review_count ? stars(p.avg_rating) + ' ' + p.avg_rating + ' (' + p.review_count + ')' : 'No reviews yet'}</div>
      <div class="pc-meta">📍 ${esc(p.hub_name)} · ${p.distance_km} km ${stockTxt}</div>
      <div class="pc-price"><strong>${money(p.daily_rate)}</strong><small>/ day</small><small>· Deposit ${money(p.deposit_amount)}</small></div>
      <div class="pc-actions">
        <a class="btn btn-outline btn-sm" href="product.html?id=${p.id}">Details</a>
        <button class="btn btn-sm" data-add="${p.id}" ${canRent ? '' : 'disabled'}>${canRent ? 'Add to cart' : 'Unavailable'}</button>
      </div>
    </div>
  </article>`;
}

/* ---------- 7. SCROLL REVEAL (fade-in when an element scrolls into view) ---------- */
function initReveal() {
  const items = $$('.reveal:not(.in)');
  if (!('IntersectionObserver' in window)) { items.forEach((i) => i.classList.add('in')); return; }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12 });
  items.forEach((i) => io.observe(i));
}

/* ---------- ERROR POPUP + RED FIELD HIGHLIGHTING ----------
   reportProblems(title, problems, { fieldName: inputElement })
     -> marks each wrong field in red with its message, then opens a popup that lists every problem
        and HOW that field is supposed to be written.
   reportApiError(title, err, els)  -> the same popup for an error that came back from the server.   */
function clearFieldErrors() {
  $$('.has-error').forEach((f) => f.classList.remove('has-error'));
  $$('.field-error').forEach((e) => e.remove());
}

function markField(el, message) {
  if (!el) return;
  const box = el.closest('.field') || el.parentElement;
  box.classList.add('has-error');
  if (!box.querySelector('.field-error')) {
    const m = document.createElement('div');
    m.className = 'field-error';
    m.setAttribute('role', 'alert');
    m.textContent = message;
    box.appendChild(m);
  }
  const clear = () => { box.classList.remove('has-error'); const e = box.querySelector('.field-error'); if (e) e.remove(); };
  el.addEventListener('input', clear, { once: true });
  el.addEventListener('change', clear, { once: true });
}

function showProblemsPopup(title, problems, onClose) {
  const old = $('#errPopup'); if (old) old.remove();
  document.body.insertAdjacentHTML('beforeend', `
  <div class="modal-back" id="errPopup" role="alertdialog" aria-modal="true" aria-labelledby="errTitle">
    <div class="modal err-modal">
      <div class="err-icon" aria-hidden="true">⚠️</div>
      <h3 id="errTitle">${esc(title)}</h3>
      <p class="muted" style="margin:0 0 12px">Please fix ${problems.length > 1 ? 'these' : 'this'} and try again:</p>
      <ul class="err-list">${problems.map((p) => `
        <li>${p.label ? `<b>${esc(p.label)}</b>` : ''}<span class="err-problem">${esc(p.problem)}</span>${p.hint ? `<span class="err-hint"><b>How to write it:</b> ${esc(p.hint)}</span>` : ''}</li>`).join('')}
      </ul>
      <button class="btn btn-block" id="errOk" type="button">OK, I’ll fix it</button>
    </div>
  </div>`);
  const pop = $('#errPopup');
  const close = () => { pop.remove(); document.removeEventListener('keydown', onKey); if (onClose) onClose(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  $('#errOk').addEventListener('click', close);
  pop.addEventListener('click', (e) => { if (e.target === pop) close(); });
  $('#errOk').focus();
}

function reportProblems(title, problems, els = {}) {
  clearFieldErrors();
  problems.forEach((p) => markField(els[p.field], p.problem));
  showProblemsPopup(title, problems, () => {
    const first = problems.map((p) => els[p.field]).find(Boolean);
    if (first) first.focus();
  });
}

function reportApiError(title, err, els = {}, fallbackHint = '') {
  const problems = err.problems && err.problems.length ? err.problems : [{ field: '', label: '', problem: err.message, hint: fallbackHint }];
  reportProblems(title, problems, els);
}

/** Show / hide the characters typed in a password box (tick box next to it). */
function bindShowPassword(checkbox, ...inputs) {
  checkbox.addEventListener('change', () => inputs.forEach((i) => { i.type = checkbox.checked ? 'text' : 'password'; }));
}

function showError(el, message) { el.innerHTML = `<div class="alert alert-err" role="alert">${esc(message)}</div>`; }
