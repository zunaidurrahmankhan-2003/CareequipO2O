# CareEquip O2O – How to run it on your laptop

## One-time setup (5 minutes)

1. **Install Node.js (LTS version)** from https://nodejs.org – it must be **version 22.13 or newer**.
   Check it worked: open a terminal and type `node -v` (you should see `v22…` or `v24…`).
2. **Unzip** the project folder `careequip` anywhere (e.g. Desktop).
3. Open a terminal **inside that folder**:
   - Windows: open the folder, click the address bar, type `cmd`, press Enter.
   - Mac: right-click the folder → *New Terminal at Folder*.
4. Only if the `node_modules` folder is missing, run: `npm install` (needs internet, once).

## Start the website

```
npm start
```

You will see `CareEquip O2O is running!`. Open your browser at **http://localhost:3000**.
Leave the terminal open while presenting. Stop with **Ctrl + C**.

The first start creates the database (`data/careequip.db`) and fills it with sample data automatically.
No internet is needed while presenting.

### Start again from scratch (wipe orders, uploads, everything)
```
npm run reset
```
then `npm start`. (Delete the pictures you uploaded in `public/uploads` that start with `u-` if you want them gone too.)

### If something goes wrong
| Problem | Fix |
|---|---|
| `node` is not recognized | Node.js is not installed, or reopen the terminal after installing |
| `npm` is not recognized (portable Node ZIP) | Point the terminal at the Node folder: `$env:Path = "C:\path\to\node-folder;" + $env:Path`, then start the site with `node server.js` (no npm needed) |
| "needs Node.js 22.13 or newer" | Install the latest LTS from nodejs.org |
| Port 3000 already in use | Close the other program, or run `set PORT=3001 && npm start` (Windows) / `PORT=3001 npm start` (Mac/Linux) and open `localhost:3001` |
| Page looks empty / not loading | Make sure the terminal is still running `npm start`, then refresh |

---

## Logins for the demo

| Role | Email | Password |
|---|---|---|
| Customer (caregiver) | caregiver@demo.com | demo123 |
| Admin | admin@careequip.com | admin123 |
| Sanitization technician | tech@careequip.com | tech123 |

Your helpline number: open `public/js/app.js` and change the `SITE` block at the very top (it currently holds a placeholder number).

The login page has "Fill customer login / Fill admin login" buttons to save typing.

---

## Suggested 6-minute demo script for your faculty

Open **two browser windows** side by side: one as the customer, one (use a private/incognito window) as the admin.

1. **Landing page** – point out the floating cards, the survey statistics (88.2%, 91.1%…) that came from your research, the category cards, and top-rated products.
2. **Search & filter** – click *Equipment*. Tick "QR sterilized only", drag the distance slider, change the sort.
3. **Product page** – show the **QR Sterilization Passport** (cleaning method, technician, expiry) and the reviews. Click the passport code to open the verification page.
4. **Blocked rental** – search "BiPAP": its passport is expired, so it shows *Sterilization pending* and cannot be added to the cart. (This enforces your "100% passport compliance" objective.)
5. **Customer checkout** – log in as the customer, add 2 items, open the cart, change days, go to checkout, tick *Urgent dispatch*, accept the agreement, choose bKash and pay. Show the **order confirmation**: rental fee charged now, deposit only **held**.
6. **Admin** – in the other window log in as admin → *Orders & deposits* → press **Dispatch** on the new order.
7. **Live tracking** – go back to the customer window: the courier 🚚 moves from the hub to the home with a countdown ETA. In the admin window mark it *Delivered*, then *Returned*, then **Release deposit** (escrow).
8. **Images** – admin → *Products & images* → press the 📷 button on a product. Either choose a photo from your laptop, or **paste an image link** (right-click any picture on a website → *Copy image address*). The picture changes instantly on the storefront. Also try *Add product* and *Category pictures*.
8b. **Help** – click *Help* in the menu (or the number in the top bar) to show the helpline and the return & refund policy.
9. **Sterilization log** – log in as the technician (or admin) → issue a new QR passport for the BiPAP → it becomes rentable.
10. **Dashboard** – *Overview* shows revenue, active rentals, deposits in escrow, low stock.


### Show the error popups (30 seconds, faculty like this)
1. **Sign-up:** open *Sign up*, press **Create account** with the form empty, or type `abc` as the phone and `rahi@` as the email. A popup lists every mistake and explains **how to write it**. Bad boxes turn red.
2. **Login:** enter a wrong password. The popup says the email or password is wrong and to check capitals.
3. **Delivery:** add an item, go to Checkout, type `Dhaka` as the address and `123` as the phone, leave the agreement unticked, then press Pay. The popup shows each problem with an example.

### Scanning the QR with a phone (optional wow moment)
Connect the phone and laptop to the same Wi-Fi, find the laptop's IP address (Windows: `ipconfig`; Mac: System Settings → Wi-Fi → Details), and open `http://YOUR-IP:3000` on the laptop browser. QR codes shown that way contain the same address, so the phone camera opens the verification page.

---

## What is real and what is simulated (be upfront about this)

| Real and working | Simulated for the demo |
|---|---|
| Registration, login (bcrypt + JWT), profile | Payment gateway: bKash / Nagad / SSLCommerz are **sandbox simulations** – no money moves |
| Catalog, search, filters, sorting | Live GPS: the courier dot moves along a map path, timed from the moment the admin presses *Dispatch* |
| Cart, checkout, orders, history | Phone OTP verification is not included (listed as future work) |
| Stock locking, escrow deposit release | The product pictures are drawn illustrations. Replace them with real photos (upload or paste a link) |
| QR passports (generated + verifiable) | |
| Reviews & hygiene ratings | |
| Admin dashboard, image uploads | |
