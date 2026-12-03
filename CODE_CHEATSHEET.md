# CareEquip O2O – Code cheat sheet (for faculty questions)

Keep this open during your presentation. Search it (Ctrl + F) for the effect or feature you are asked about.

## 1. The big picture in 30 seconds

> "It is a **3-tier** web application, exactly as in my proposal. The **browser** shows HTML/CSS pages and uses JavaScript to ask a **Node.js + Express server** for data. The server reads and writes a **SQLite database** and sends the answers back as JSON."

```
Browser (HTML + CSS + JavaScript)  ──fetch()──►  Express server (server.js + routes/)  ──SQL──►  SQLite database
        public/                                          API                                      data/careequip.db
```

**Proposal vs prototype (say this if asked about the tech stack):** the proposal names React Native, Next.js and PostgreSQL. For this e-commerce website prototype I used plain HTML/CSS/JavaScript, Node/Express (same backend as proposed) and SQLite, because they run on any laptop with no setup. The table design is the same 3NF schema and can move to PostgreSQL by changing only `db.js`.

## 2. Folder map – "which file does what?"

| File | What it does |
|---|---|
| `server.js` | **Starts the server**, connects all routes, serves the `public` folder |
| `db.js` | Opens the database and **defines all 9 tables** (the ERD) |
| `seed.js` | Creates the **sample data** (products, users, orders, reviews, passports) and writes the product pictures on every start |
| `illustrations.js` | **Draws the product pictures** (one SVG drawing per device type) |
| `middleware.js` | **Login checking**: `auth()` (JWT valid?) and `role()` (admin only?) |
| `queries.js` | SQL shared by several routes (product list with ratings + valid passport) |
| `routes/auth.js` | Register, login, profile, change password |
| `routes/catalog.js` | Categories, product search/filter/sort, product details, reviews, QR passport + QR image |
| `routes/orders.js` | Checkout, place order, order history, cancel |
| `routes/admin.js` | Dashboard stats, product CRUD, **image upload**, order status, deposit escrow, sterilization log, users |
| `public/css/style.css` | **All styling** (one file) |
| `public/js/rules.js` | **Input rules** (what a valid name, email, phone, password, address, date, time slot looks like) and the hint text shown in error popups. Used by the browser AND the server |
| `public/js/app.js` | Shared JavaScript: header/footer, cart, login state, API helper, product card |
| `public/index.html` | Landing page |
| `public/catalog.html` | Product list + filters |
| `public/product.html` | Product details + QR passport + reviews |
| `public/cart.html`, `checkout.html` | Cart and checkout |
| `public/orders.html`, `order.html` | Order history, confirmation and **live tracking** |
| `public/verify.html` | QR passport verification page |
| `public/support.html` | **Help page**: helpline, return policy, FAQs |
| `public/login.html`, `register.html`, `profile.html` | Accounts |
| `public/admin.html` | Admin / technician dashboard |

## 3. "Which code is responsible for …?" (most likely questions)

### Visual effects
| Question | Answer |
|---|---|
| **The floating effect** | `public/css/style.css`, search for `@keyframes floaty` (section 5, "THE FLOATING EFFECT"). The class `.float-card` applies `animation: floaty 5s ease-in-out infinite`, which moves the card up 16px and back forever. `.d2` and `.d3` change the speed/start time so cards don't move together. The HTML for the cards is in the hero of `index.html` (`class="float-card fc-1"`). |
| The floating **cart button** (bottom-right) | `.fab-cart` in `style.css` uses `position: fixed`. It is created by `renderLayout()` in `app.js`. |
| Cards fade/slide in as you scroll | CSS class `.reveal` (hidden + moved down) / `.reveal.in` (visible) in `style.css`. `initReveal()` in `app.js` uses `IntersectionObserver` to add `.in` when an element enters the screen. |
| Cards lift when hovered | `.cat-card:hover`, `.product-card:hover` → `transform: translateY(-6px)` with a `transition` |
| Header gets a shadow when scrolling | `app.js`, the `scroll` listener in `renderLayout()` toggles `.scrolled` on `.site-header` |
| Header stays at the top | `.site-header { position: sticky; top: 0 }` |
| Blurred glass header | `backdrop-filter: blur(10px)` on `.site-header` |
| Pulsing "current step" in order timeline | `@keyframes pulse` + `.timeline li.now .dot` |
| Colours / theme | The `:root { --teal … --navy … }` variables at the top of `style.css`. Change one value and the whole site updates. |
| Works on phones | `@media (max-width: 980px)` and `(max-width: 760px)` blocks at the bottom of `style.css`; the grids collapse to one column and the menu becomes a hamburger |
| Accessible design | Large 17px text, high-contrast colours, `aria-label`s, a "Skip to content" link, visible focus outline `:focus-visible`, and `prefers-reduced-motion` turns animations off |

### Landing page
| Question | Answer |
|---|---|
| **The categories on the landing page** | `index.html`, function `loadCategories()` at the bottom. It calls `GET /api/categories` (`routes/catalog.js`), which reads the `categories` table, then builds one `.cat-card` per row. Each links to `catalog.html?category=<slug>`. Styling: `.cat-grid`, `.cat-card` in `style.css`. |
| Featured / top-rated products | `index.html` → `loadFeatured()` calls `/api/equipment?sterilized=1&available=1&sort=rating&limit=4` |
| The 88.2% / 91.1% stats | Plain HTML in `index.html` (`.stat-strip`) – taken from the survey in the proposal |
| Hero search box | `index.html` → `heroSearch` submit handler redirects to `catalog.html?q=…` |

### Catalog (search / filter / sort)
| Question | Answer |
|---|---|
| Filters and sorting | **Browser:** `catalog.html` → `load()` collects filter values into a URL like `/api/equipment?category=…&maxPrice=…&sort=…`. **Server:** `routes/catalog.js` → `router.get('/equipment')` adds a `WHERE` condition for each filter and an `ORDER BY` for the sort. |
| "Distance to hub" filter | Each product belongs to a hub (`hubs.distance_km`). The server filters `h.distance_km <= ?`. |
| "QR sterilized only" | The SQL in `queries.js` finds the newest passport that has not expired (`expiry_date >= date('now')`). Products without one are `sterilized: false`. |
| Star ratings on cards | `queries.js` computes `AVG(rating)` and `COUNT(*)`; `stars()` in `app.js` draws ★ characters |
| One product card | `productCard()` in `app.js` (used by landing page and catalog) |

### Helpline, return policy and photos (newest additions)
| Question | Answer |
|---|---|
| **Where is the helpline number?** | One place: the `SITE` settings at the very top of `public/js/app.js` (`helplineText`, `helplineTel`, `email`, `hours`). Change it there and it updates the top bar, footer, Help page, checkout and order page. **Put your own number there before the presentation.** |
| The blue bar at the top of every page | `renderLayout()` in `app.js` (the `.topbar` element), styled by `.topbar` in `style.css` |
| Tap-to-call | The links use `href="tel:+8801700000000"`, so a phone dials the number when tapped |
| **Return & refund policy** | `public/support.html`, section `id="returns"`. It is plain HTML, so edit the wording directly. The FAQs are `<details>` elements (the browser makes them open/close, no JavaScript). |
| Where else does help appear? | Footer column (`renderLayout`), a note under the checkout summary (`checkout.html`), the agreement text (`checkout.html`), and a "Need help with this order?" box (`order.html`) |
| **The product pictures** | `illustrations.js` has one drawing function per device (`concentrator`, `bed`, `cpap`, `monitor`, `oximeter`, `wheelchair`, `rollator`, `nebulizer`, `suction`). `seed.js` has the `ART` list that says which drawing and colours each product uses, and `writeSeedImages()` saves them as `public/uploads/seed-1.svg` ... `seed-12.svg` every time the server starts. They are SVG drawings made with code, not photographs. |
| **Changing a picture with a link** | Admin → Products & images → 📷 → paste the link. `photoModal()` in `admin.html` sends `{ image_url }` to `PUT /api/admin/equipment/:id/image`. On the server, `routes/admin.js` → `downloadImage()` downloads the picture, checks that it is a real JPG/PNG/WEBP/GIF under 3 MB (content type **and** the first bytes of the file), saves a copy in `public/uploads/` and stores that path. `pickImage()` decides between an uploaded file and a link (a file wins). |
| Why save a copy instead of using the link directly? | The picture keeps working even if the other website changes or the laptop is offline during the demo |
| Which links work? | Direct image links (ending in .jpg, .png, .webp or .gif, or "Copy image address"). A normal web page link is refused with a clear message. |

### Input checking and error popups (sign-up, login, delivery, profile)
| Question | Answer |
|---|---|
| Where are the rules for a valid email / phone / password / address? | `public/js/rules.js`. One function per field (`Rules.email`, `Rules.phone`, `Rules.password`, `Rules.address`, `Rules.slot` …). Each returns `''` if fine, or a sentence saying what is wrong. |
| Where is the "how to write it" text in the popup? | `HINT` object at the top of `rules.js` (e.g. `HINT.phone`). |
| Why does the browser AND the server both check? | The browser check gives instant feedback. The server check (`routes/auth.js`, `routes/orders.js`) cannot be skipped by a user, so it is the real protection. Both use the same `rules.js`, so they never disagree. |
| Where is the popup drawn? | `reportProblems()` / `reportApiError()` / `showProblemsPopup()` in `public/js/app.js`; styles `.err-modal`, `.err-list`, `.has-error` in `style.css`. It lists every problem, highlights bad fields in red and focuses the first one. |
| How does the server send problems back? | JSON `{ error, problems: [{field,label,problem,hint}] }` with HTTP 400 (bad input), 401 (wrong login) or 409 (email already registered). `api()` in `app.js` puts them on `err.problems`. |
| What is checked at checkout? | Address, courier phone, delivery date, time slot (past slots are greyed out), wallet number (bKash/Nagad), agreement tick, signature. See the validation block in `routes/orders.js` and `submit()` in `checkout.html`. |
| Where is the courier phone stored? | Column `orders.contact_phone`. `db.js` adds it automatically to an older database (`ALTER TABLE` after the `PRAGMA table_info` check). |

### Accounts & security
| Question | Answer |
|---|---|
| Registration / login | `routes/auth.js`. Passwords are **hashed with bcrypt** (never stored as text). Login returns a **JWT token**, which `app.js` saves in `localStorage` (`setSession`). |
| How are pages protected? | `middleware.js` → `auth()` checks the token on every protected API call; `role('admin')` blocks other roles. `requireLogin()` in `app.js` redirects visitors in the browser. |
| SQL injection protection | Every query uses `?` placeholders (prepared statements), e.g. `db.prepare('… WHERE id = ?').get(id)` |
| XSS protection | `esc()` in `app.js` escapes all text before it is placed in the page |
| Validation | Browser checks (required fields) **and** server checks in each route (never trust the browser) |

### Cart, checkout, payment
| Question | Answer |
|---|---|
| The cart | Stored in the browser's `localStorage` as `[{id, qty, days}]`. Functions: `getCart`, `saveCart`, `addToCart` in `app.js`. The cart page re-fetches prices from the server, so prices can't be tampered with. |
| Cart count bubble | `updateCartBadge()` in `app.js` |
| Checkout | `checkout.html` → `submit()` sends the order to `POST /api/orders` |
| **Placing an order** | `routes/orders.js` → `router.post('/')`. In ONE database **transaction** it: checks stock, checks the passport is valid, calculates prices itself, saves order + items + payment, and reduces stock. If anything fails, everything is rolled back. |
| **Inventory locking** | In that same route: `UPDATE equipment SET stock = stock - ?`. Stock is returned on cancel/return in `routes/orders.js` (cancel) and `routes/admin.js` (status route). |
| **Split payment / deposit hold** | `payments` table has `rental_fee_paid` (charged now) and `deposit_preauth_hold` (only held). `escrow_status` is `held → released` or `claimed`. |
| Payment gateways | Simulated in `routes/orders.js` (a fake transaction id). In production this is where the bKash/Nagad/SSLCommerz API call goes. |
| Digital contract | Checkout requires ticking the agreement and typing a name; stored as `contract_name` + `contract_signed_at` in `orders` |
| Urgent dispatch | `urgent` flag in `routes/orders.js`; delivery fee ৳300 instead of ৳150, slot becomes "ASAP (within 45 min)" |

### QR sterilization passport
| Question | Answer |
|---|---|
| Where is the passport created? | Admin/technician → Sterilization tab → `routes/admin.js` → `router.post('/sterilization')` inserts a row in `sterilization_logs` with a random code like `CE-1A2B3C4D5E` (`qr_passport_hash`) |
| The QR image | `routes/catalog.js` → `/passport/:code/qr.svg` uses the `qrcode` library. The QR contains the link to `verify.html?code=…` |
| Verification page | `verify.html` calls `GET /api/passport/:code` and shows valid/expired |
| Why can't I rent the BiPAP? | `routes/orders.js` calls `validPassport()` (`queries.js`). No valid passport → order refused. The cart/product pages also disable the button. |

### Orders & live tracking
| Question | Answer |
|---|---|
| Order history | `orders.html` → `GET /api/orders` |
| Order confirmation | `order.html?id=…&new=1` shows the green banner |
| **Live GPS tracking** | `order.html` → `buildMap()` draws an SVG route; `moveCourier()` runs every 500 ms and uses `getPointAtLength()` to place the 🚚 along the path. Progress = time since `dispatched_at` ÷ 90 seconds (demo speed). It's **simulated**, in production it would use courier GPS coordinates. |
| Status updates appear without refreshing | `order.html` re-fetches the order every 5 seconds (`setInterval`) |
| Status timeline | `update()` in `order.html` |

### Admin dashboard
| Question | Answer |
|---|---|
| **Changing product images** | `admin.html`: the 📷 button opens the **Change photo** window (upload a file **or paste an image link**, see above). For a file it → `FormData` with the image is sent to `PUT /api/admin/equipment/:id/image`. On the server `routes/admin.js` uses **multer** to save the file into `public/uploads/` with a random name and stores that path in `equipment.image`. Only JPG/PNG/WEBP/GIF up to 3 MB are accepted. |
| Add / edit product | `productModal()` in `admin.html` → `POST` / `PUT /api/admin/equipment` |
| Delete product | Deleted if never ordered; otherwise hidden (`active = 0`) so order history stays correct |
| Dashboard numbers | `routes/admin.js` → `router.get('/stats')` (SUM / COUNT SQL queries) |
| Order actions (dispatch, deliver, return) | `routes/admin.js` → `router.put('/orders/:id/status')`; only valid steps are allowed (`NEXT` map) |
| Deposit release / claim | `routes/admin.js` → `router.put('/orders/:id/deposit')`, allowed only after the item is returned |
| Role-based access | Technicians see only the Sterilization tab (`ALL_TABS` in `admin.html`), and the server enforces it with `role('admin','technician')` |

## 4. Database (3NF) – the 9 tables in `db.js`

```
users ─┐                       categories ─┐
       ├─< orders ─< order_items >─ equipment >─ hubs
       │      └── payments (1:1)             └─< sterilization_logs  (QR passports)
       └─< reviews >───────────────────────────┘
```
- **users** – name, email, password_hash, role (caregiver / technician / admin)
- **categories**, **hubs** – lookup tables (hubs have `distance_km` for proximity search)
- **equipment** – title, rates, deposit, **stock**, image, links to category + hub
- **sterilization_logs** – cleaning agent, dates, `qr_passport_hash`
- **orders / order_items** – one order has many items (so a cart can hold several products)
- **payments** – rental fee, deposit hold, gateway, `escrow_status`
- **reviews** – rating + hygiene rating, one per user per product

*Why 3NF?* No repeated data: product details live only in `equipment`; an order stores only the product's id (plus the price at the time of the order, so old orders never change when prices change).

## 5. Mapping to the assignment's minimum requirements

| Requirement | Where |
|---|---|
| Registration, login, authentication, profile | `register.html`, `login.html`, `profile.html`, `routes/auth.js` |
| Product catalog and details | `catalog.html`, `product.html` |
| Search, filtering, sorting, navigation | `catalog.html` + `routes/catalog.js`, header navigation |
| Shopping cart and cart management | `cart.html`, `app.js` cart functions |
| Checkout and order placement | `checkout.html`, `routes/orders.js` |
| Payment processing / gateway workflow | Payment step in checkout (bKash, Nagad, SSLCommerz – simulated) |
| Order confirmation, history, tracking | `order.html`, `orders.html` |
| Inventory / stock management | `stock` column; locked on order, restored on return/cancel; editable in admin |
| Customer reviews and ratings | `product.html` review form, `reviews` table |
| Admin / staff dashboard | `admin.html`, `routes/admin.js` |

| Non-functional requirement | How it is met |
|---|---|
| Usability & accessibility | Large readable text, high contrast, labels, keyboard focus, skip link, reduced-motion support |
| Performance | Light pages (no frameworks), prepared SQL statements, lazy-loaded images |
| Security & authentication | bcrypt hashes, JWT, role checks, validation on the server, parameterised SQL, escaped output, upload type/size limits |
| Privacy & data protection | Passwords never stored in plain text; wallet numbers stored masked (`017XXXXX111`); customers can only open their own orders |
| Reliability & availability | Database transactions (order saves completely or not at all); friendly error messages |
| Scalability & maintainability | Routes split by feature; one stylesheet with variables; the SQL layer isolated in `db.js`/`queries.js` (swap SQLite → PostgreSQL later) |
| Responsive design & cross-device | Media queries; tested at laptop and phone widths |

## 6. Short answers to likely "gotcha" questions

- **"Is the payment real?"** No. It is a simulated sandbox flow. In production the server would call the bKash / Nagad / SSLCommerz API with a merchant account and return the real transaction id.
- **"Is the GPS real?"** The tracking page is simulated. It shows how real courier coordinates would be displayed; the courier app is future work (Phase 2).
- **"Why SQLite instead of PostgreSQL?"** To make the demo run on any laptop with zero setup. The schema is standard SQL, so moving to PostgreSQL only changes `db.js`.
- **"Why is the stock reduced when the order is placed?"** That is the inventory lock: two customers cannot book the last unit at the same time because the stock check and the reduction happen in one transaction.
- **"Can a customer see someone else's order?"** No. `GET /api/orders/:id` checks the order belongs to the logged-in user (or that they are an admin).
- **"Where would OTP verification go?"** In `routes/auth.js` register route: send an SMS code, and only activate the account after it is confirmed. (Not in this prototype.)
- **"What would you add next?"** Real payment APIs, courier mobile app with live GPS, SMS/OTP, email receipts, and the React Native mobile app from Phase 1 of the proposal.
