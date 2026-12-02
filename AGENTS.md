# ShopLedger agent guide

## Stack
- Node.js application using Express 4 (`express` declared as `^4.17.1`) and `body-parser` (`^1.19.0`).
- Browser UI is static HTML, CSS, and JavaScript in `public/`.
- Application data is read from and written to `data/db.json` by `lib/store.js`.

## Module map
- `routes/customers.js` — list customer accounts and record Khata settlements.
- `routes/orders.js` — list, fetch, place, and cancel orders.
- `routes/products.js` — list products and active coupons.
- `routes/reports.js` — dashboard, GST reconciliation, pricing preview, and admin export.
- `lib/coupons.js` — normalize, look up, validate, calculate, and list coupons.
- `lib/dates.js` — today, date-key normalization, and fiscal year helpers.
- `lib/inventory.js` — product lookup, sellable stock, checks, reserve/release, and summary.
- `lib/invoice.js` — compute printable invoice figures and render invoice HTML.
- `lib/ledger.js` — customer lookup/listing, Khata charge/reversal, and settlement.
- `lib/orders.js` — add, get, cancel, and list orders.
- `lib/pricing.js` — subtotal, discount, rounding, and checkout totals.
- `lib/reports.js` — dashboard summary and invoice/order GST reconciliation.
- `lib/store.js` — read/write the JSON database and append audit entries.
- `lib/tax.js` — resolve item GST rates/slabs and split CGST/SGST.

## Commands
- Start the app: `npm start` (runs `node server.js`).
- Run tests: `node --test` (the `package.json` test script is currently a placeholder).

## Rules
1. Write characterization tests before changing behaviour.
2. Change only the module(s) the ticket is about.
3. Tests never read or write `data/db.json`; use in-memory data.
4. Add no dependencies.
5. Make the smallest fix that works.

## Current ticket
Invoice total and GST breakdown do not match what the customer was billed.
Allowed files: `lib/invoice.js` (`lib/tax.js` only if truly needed).
