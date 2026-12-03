# CareEquip O2O

Home-care medical equipment rental website (online-to-offline e-commerce), built for the **BIB3214 E-Commerce** course project.

Customers browse and rent equipment such as oxygen concentrators, hospital beds and CPAP machines, pay a rental fee with a refundable security deposit, and receive it at home with a QR sterilization passport. Admins and technicians manage stock, orders, deposits and sterilization logs.

**Stack:** HTML, CSS and JavaScript on the front end; Node.js, Express and SQLite on the back end.

## Run it
Requires Node.js 22.13 or newer.

```
npm install
npm start
```
Then open http://localhost:3000. The database and product pictures are created automatically on first start.

| Role | Email | Password |
|---|---|---|
| Customer | caregiver@demo.com | demo123 |
| Admin | admin@careequip.com | admin123 |
| Technician | tech@careequip.com | tech123 |

The payment gateways (bKash, Nagad, SSLCommerz) are a simulated sandbox. No real money moves.

## Documentation
- [HOW_TO_RUN.md](HOW_TO_RUN.md): detailed setup, demo script and troubleshooting
- [CODE_CHEATSHEET.md](CODE_CHEATSHEET.md): which file does what, for answering questions about the code
- [report/CareEquip_O2O_BIB3214_Report.pdf](report/CareEquip_O2O_BIB3214_Report.pdf): the project report

## Reset the demo data
```
npm run reset
```
