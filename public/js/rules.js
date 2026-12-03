/* =====================================================================
   rules.js  -  INPUT RULES: what a correct value looks like
   ONE file used by BOTH the browser (before sending a form) and the server
   (routes/auth.js, routes/orders.js), so they can never disagree.

   Every check returns '' when the value is fine, or a short sentence saying what is wrong.
   Rules.HINT.<field> says how that field is supposed to be written (shown in the error popup).
   ===================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();   // Node (server)
  else root.Rules = factory();                                                    // browser
})(typeof self !== 'undefined' ? self : this, function () {

  /** How each field should be written (shown to the user when a value is wrong). */
  const HINT = {
    name: 'Use 2 to 60 letters. Spaces, dots, hyphens and apostrophes are fine, numbers are not. Example: Rahi Khan',
    email: 'Write it like name@example.com, with no spaces. Example: rahi@gmail.com',
    phone: 'Use an 11-digit Bangladesh mobile number starting with 013 to 019. Example: 01712345678 (or +8801712345678)',
    password: 'Use at least 6 characters with at least one letter and one number. Example: careequip1',
    confirm: 'Type exactly the same password again.',
    loginPassword: 'Type the password you chose when you signed up. Passwords are case-sensitive.',
    address: 'Include the house or flat number, the road and the area (at least 10 characters). Example: House 12, Road 5, Dhanmondi, Dhaka',
    date: 'Choose today or a day within the next 30 days.',
    slot: 'Choose a time slot that has not already passed. If today is over, pick tomorrow’s date, or tick Urgent dispatch.',
    signer: 'Type your full name in letters as your signature (at least 3 characters). Example: Rahi Khan',
    wallet: 'Type the mobile number of your bKash or Nagad account: 11 digits starting with 01. Example: 01712345678',
    agree: 'Tick the box to confirm you accept the rental agreement.',
    gateway: 'Choose bKash, Nagad or card (SSLCommerz).',
    currentPassword: 'Type your current password so we know it is you.',
  };
  // Aliases so server-side field names (routes/orders.js) resolve to the exact same hints.
  HINT.contact_phone = HINT.phone;
  HINT.slot_date = HINT.date;
  HINT.slot_time = HINT.slot;
  HINT.wallet_no = HINT.wallet;
  HINT.contract_name = HINT.signer;

  /** Delivery time slots (the checkout dropdown and the server both use this list). */
  const SLOTS = ['09:00 - 11:00', '11:00 - 13:00', '13:00 - 15:00', '15:00 - 17:00', '17:00 - 19:00', '19:00 - 21:00'];
  const slotEndHour = (slot) => parseInt(String(slot).split('-')[1], 10);

  const trim = (v) => String(v == null ? '' : v).trim();
  const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
  const pad = (n) => String(n).padStart(2, '0');
  const dateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const localToday = () => dateStr(new Date());
  const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return dateStr(d); };

  /** Phone numbers are stored in the plain 01XXXXXXXXX form. */
  const normPhone = (v) => trim(v).replace(/[\s-]/g, '').replace(/^\+?88(?=01)/, '');

  /** Has this time slot already finished today? */
  const slotPassed = (slot) => {
    const now = new Date();
    return slotEndHour(slot) * 60 <= now.getHours() * 60 + now.getMinutes();
  };

  /* ---------------- the checks ---------------- */
  const name = (v) => {
    v = trim(v);
    if (!v) return 'The name is empty.';
    if (v.length < 2) return 'The name is too short.';
    if (v.length > 60) return 'The name is too long (over 60 characters).';
    if (!/^[\p{L}][\p{L} .'’-]*$/u.test(v)) return 'The name contains numbers or symbols that are not allowed.';
    return '';
  };

  const email = (v) => {
    v = trim(v);
    if (!v) return 'The email address is empty.';
    if (/\s/.test(v)) return 'The email address contains a space.';
    if (!v.includes('@')) return 'The email address is missing the @ sign.';
    if (v.length > 100) return 'The email address is too long.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'The email address is incomplete (it needs a name, an @ and an ending like .com).';
    return '';
  };

  const phone = (v, required = true) => {
    v = trim(v);
    if (!v) return required ? 'The mobile number is empty.' : '';
    if (/[^\d+\s-]/.test(v)) return 'The number contains letters or symbols. Use digits only.';
    const n = normPhone(v);
    if (n.length !== 11) return `The number has ${plural(n.length, 'digit')} but needs exactly 11.`;
    if (!/^01[3-9]\d{8}$/.test(n)) return 'A Bangladesh mobile number must start with 013, 014, 015, 016, 017, 018 or 019.';
    return '';
  };

  const password = (v) => {
    v = String(v == null ? '' : v);
    if (!v) return 'The password is empty.';
    if (v.length < 6) return `The password is too short (${plural(v.length, 'character')}).`;
    if (v.length > 64) return 'The password is too long (over 64 characters).';
    if (!/[A-Za-z]/.test(v)) return 'The password needs at least one letter.';
    if (!/\d/.test(v)) return 'The password needs at least one number.';
    return '';
  };

  const loginPassword = (v) => (String(v || '') ? '' : 'The password is empty.');
  const confirm = (a, b) => (String(b || '') === String(a || '') ? '' : 'The two passwords are not the same.');

  const address = (v, required = true) => {
    v = trim(v);
    if (!v) return required ? 'The delivery address is empty.' : '';
    if (v.length < 10) return `The address is too short (${plural(v.length, 'character')}).`;
    if (v.length > 200) return 'The address is too long (over 200 characters).';
    if (!/\p{L}/u.test(v)) return 'The address needs some words, not only numbers.';
    if (v.split(/[\s,]+/).filter(Boolean).length < 3) return 'The address is missing details (house, road and area).';
    return '';
  };

  const date = (v) => {
    v = trim(v);
    if (!v) return 'No delivery date is chosen.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return 'The date is not valid.';
    const [y, m, d] = v.split('-').map(Number);
    const parsed = new Date(y, m - 1, d);
    if (parsed.getFullYear() !== y || parsed.getMonth() !== m - 1 || parsed.getDate() !== d) return 'The date is not valid.';
    if (v < localToday()) return 'That date is in the past.';
    if (v > addDays(30)) return 'That date is more than 30 days away.';
    return '';
  };

  const slot = (v, dateValue) => {
    if (!SLOTS.includes(trim(v))) {
      if (trim(dateValue) === localToday() && SLOTS.every(slotPassed)) return 'All of today’s time slots have already passed.';
      return 'No time slot is chosen.';
    }
    if (trim(dateValue) === localToday() && slotPassed(v)) return 'That time slot has already passed today.';
    return '';
  };

  const signer = (v) => {
    v = trim(v);
    if (!v) return 'The signature is empty.';
    if (v.length < 3) return 'The signature is too short.';
    if (v.length > 60) return 'The signature is too long.';
    if (!/^[\p{L}][\p{L} .'’-]*$/u.test(v)) return 'The signature must be a name written in letters.';
    return '';
  };

  const wallet = (v) => phone(v, true).replace('mobile number', 'wallet number');

  const agree = (checked) => (checked ? '' : 'The rental agreement is not accepted yet.');
  const gateway = (v) => (['bkash', 'nagad', 'sslcommerz'].includes(v) ? '' : 'No payment method is chosen.');

  /**
   * Collects the problems of a form so they can be shown together.
   *   const c = Rules.checker();  c.add('email', 'Email', Rules.email(value));  if (!c.ok) ...c.list
   * Each problem: { field, label, problem, hint }
   */
  function checker() {
    const list = [];
    return {
      list,
      add(field, label, problem) { if (problem) list.push({ field, label, problem, hint: HINT[field] || '' }); return this; },
      get ok() { return list.length === 0; },
    };
  }

  return { HINT, SLOTS, slotEndHour, slotPassed, localToday, addDays, normPhone, checker,
    name, email, phone, password, loginPassword, confirm, address, date, slot, signer, wallet, agree, gateway };
});
