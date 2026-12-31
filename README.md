# Electronic 360 — Premium Electronics E-commerce Storefront

A complete, production-ready single-page store for **Electronic 360**, a premium electronics shop in Dhaka, Bangladesh. Built with **Vite + vanilla ES modules + Tailwind CSS v3** — no framework, no backend required.

- **Phone / WhatsApp:** 01522222000 · [wa.me/8801522222000](https://wa.me/8801522222000)
- **Email:** mdnafizx69@gmail.com
- **Location:** Dhaka, Bangladesh · Open daily 10:00 AM – 9:00 PM

---

## Features

| Area | What it does |
| --- | --- |
| **Hero** | Promotional carousel with 3 product slides, auto-advance (pauses on hover/focus), dots + arrows, glass stats. |
| **Trust & Benefits** | Official Warranty, 24h Dhaka Delivery, Cash on Delivery, 24/7 Support. |
| **Hot Deals** | 4 best-seller deals with live discount countdown timer (persisted deadline), stock status, discount badges. |
| **Catalog** | 16 products across 5 categories, live search, category tabs, sort (Featured, Price ↑/↓, Top Rated, Biggest Discount), empty state. |
| **Product detail modal** | Image gallery, color & storage variants (price updates live), quantity stepper, full specs table, warranty, stock, ratings, Add to Cart / Buy Now, wishlist. |
| **Cart & Wishlist** | Slide-in drawers, persisted in `localStorage`, quantity controls, badges, toasts. |
| **Checkout** | Name, phone validation, Inside Dhaka ৳120 / Outside Dhaka ৳150, full address, COD / bKash / Nagad instructions, unique Order ID (`E360-YYYYMMDD-XXXX`), saved orders, order confirmation screen, one-click formatted WhatsApp invoice. |
| **Account & Orders** | Saved profile, order history, resend WhatsApp invoice, reorder (adds items back to cart). |
| **Language** | Full EN / বাংলা switcher — every nav item, heading, button, product name, cart, checkout, invoice and footer. Bangla uses the Hind Siliguri font. |
| **Currency** | BDT ⇄ USD browsing toggle (`1 USD = 120 BDT`). Orders, checkout and invoices always stay in BDT (৳). |
| **Theme** | Dark / light mode, saved and applied before first paint (no flash). |
| **Motion** | Cursor-reactive 3D tilt + spotlight on cards/buttons, scroll reveal, marquee brands strip. Automatically disabled on touch devices and with `prefers-reduced-motion`. |
| **Forms** | Booking form → prefilled WhatsApp message; contact form → `mailto:`; newsletter → saved locally with validation. |
| **Images** | Unsplash photography with an inline SVG fallback if an image fails to load. |

---

## Getting Started

Requirements: **Node.js 20.19+** (tested on Node 26) and npm.

```bash
npm install        # install dependencies
npm run dev        # start dev server → http://localhost:5173
npm run build      # production build → dist/
npm run preview    # preview the production build locally
```

The production build uses `base: './'`, so `dist/` can be hosted from any sub-folder on any static host (Netlify, Vercel, GitHub Pages, cPanel, etc.).

---

## Project Structure

```
Electronic_360/
├── index.html                 # Static shell: header, sections, forms, footer, overlays (all containers + data-i18n keys)
├── package.json               # Scripts + dev dependencies (Vite, Tailwind CSS, PostCSS, Autoprefixer)
├── vite.config.js             # Vite config (base './', port 5173, dist output)
├── tailwind.config.js         # darkMode: 'class', brand colors, fonts, shadows, keyframes
├── postcss.config.js          # Tailwind + Autoprefixer
├── .gitignore
└── src/
    ├── main.js                # Entry point: boots state, renders views, global click delegation, forms, scrollspy
    ├── style.css              # Tailwind layers + component classes + motion/effects + reduced-motion/print rules
    ├── data/
    │   ├── products.js        # ⭐ 16 products, 5 categories, helpers (prices in BDT)
    │   ├── translations.js    # EN + BN dictionary (330 keys each)
    │   └── content.js         # Hero slides, testimonials, benefits list
    ├── lib/
    │   ├── store.js           # App state + localStorage persistence (prefs, cart, wishlist, orders, profile, newsletter)
    │   ├── i18n.js            # t(key, vars) and applyStaticI18n() for data-i18n attributes
    │   ├── utils.js           # Formatting (BDT/USD), image fallback, overlays, toasts, WhatsApp links, countdown helpers
    │   ├── icons.js           # Inline SVG icon library
    │   └── motion.js          # Tilt/spotlight, scroll reveal, countdown tickers
    └── views/
        ├── hero.js            # Hero carousel
        ├── sections.js        # Benefits, categories, hot deals, catalog, testimonials
        ├── productModal.js    # Product detail modal (variants, gallery, quantity, buy now)
        ├── cart.js            # Cart & wishlist drawers, badges
        ├── checkout.js        # Checkout form, validation, order creation, confirmation, WhatsApp invoice
        └── account.js         # Profile, stats, order history, reorder
```

### How the pieces fit

- **`index.html`** holds the static markup and empty containers (`#heroRoot`, `#catalogGrid`, `#checkoutContent`, …). Static labels carry `data-i18n`, `data-i18n-placeholder` or `data-i18n-title` attributes; `applyStaticI18n()` fills them in from `translations.js`.
- **`src/main.js`** is the only entry script. It loads state, renders every view, then wires one delegated `click` listener that handles all `data-action="…"` buttons (add to cart, wishlist, open checkout, toggle language/currency/theme, etc.) and `[data-close]` elements.
- **Change language, currency or theme** → `main.js` re-renders every dynamic view (including open modal/checkout/account) so nothing is left stale.
- **Cross-view events** use `document` custom events: `e360:wishlist-changed`, `e360:orders-changed`, `e360:open-account`.

---

## How to Edit Products

Everything lives in **`src/data/products.js`**. Prices are stored in **BDT** (whole taka); USD is derived for display.

```js
{
  id: 17,                               // unique number
  name: 'Pixel 10 Pro',
  nameBn: 'পিক্সেল ১০ প্রো',             // Bangla name (shown when language = বাংলা)
  category: 'Smartphones',              // must be one of the ids in `categories`
  brand: 'Google',
  tagline: 'Short one-liner.',          // used on cards + hero if referenced
  taglineBn: 'সংক্ষিপ্ত বাংলা বাক্য।',
  desc: 'Full paragraph for the product modal.',
  descBn: 'বিস্তারিত বাংলা বর্ণনা।',
  price: 119990,                        // current selling price (BDT)
  oldPrice: 129990,                     // optional — strike-through price, drives discount % & countdown deals
  rating: 4.8,                          // 0–5
  reviews: 96,
  stock: 'in',                          // 'in' | 'low' | 'out'
  badge: 'new',                         // 'best' | 'hot' | 'new' | 'limited' | null
  hot: true,                            // true → appears in Hot Deals (uses oldPrice for discount)
  image: IMG('photo-…'),                // main image URL
  gallery: [IMG('…'), IMG('…')],        // modal gallery
  colors: [{ name: 'Obsidian', hex: '#1f2937' }],   // shown as color swatches in the modal
  storages: [                           // [] if the product has no storage variants
    { name: '128GB', delta: 0 },
    { name: '256GB', delta: 12000 },    // added to the base price
  ],
  warranty: '1 Year Official Warranty',
  warrantyBn: '১ বছর অফিসিয়াল ওয়ারেন্টি',
  specs: {                              // any of: display, processor, camera, battery, ram, os,
    display: '6.7" LTPO OLED',          // weight, build, connectivity, charging, water, storage,
    processor: 'Tensor G5',             // graphics, ports, audio, battery_life, anc, driver, output,
  },                                    // capacity, material, sensors, compatibility, layout,
}                                       // switches, extra, size, dpi  → labels from `spec_<key>`
```

**To add a product:** append an object with a new unique `id`, then add any new spec label key (e.g. `spec_display`) to **both** `en` and `bn` in `src/data/translations.js`.

**To edit a category or its photo:** update the `categories` array at the top of `products.js` (and add matching `cat_<id>` translation keys if you add a new category). Category ids used as filters: `Smartphones`, `Laptops`, `Audio`, `Wearables`, `Accessories`.

**Other content:**

- Hero slides → `src/data/content.js` (`heroSlides` references products by `productIds`).
- Testimonials → `testimonials` in `content.js`; benefits → `benefits` in `content.js` (text keys in `translations.js`).
- Store contact info → constants at the top of `src/lib/store.js` (`WHATSAPP_NUMBER`, `PHONE_DISPLAY`, `EMAIL`, `DELIVERY_FEES`).
- Any label/text → add the key to `en` **and** `bn` in `src/data/translations.js`.
- Brand theme colors / fonts → `tailwind.config.js`.

---

## Persistence (localStorage)

| Key | Contents |
| --- | --- |
| `e360_prefs_v1` | `{ lang, currency, theme }` |
| `e360_cart_v1` | `[{ id, color, storage, qty }]` |
| `e360_wishlist_v1` | `[productId, …]` |
| `e360_orders_v1` | Full order objects (customer, items, totals, area, payment, status, date) |
| `e360_profile_v1` | `{ name, phone }` |
| `e360_deal_deadline_v1` | Timestamp for the Hot Deals countdown |
| `e360_newsletter_v1` | Subscribed emails |

All access is centralised in `src/lib/store.js`, so the UI never touches `localStorage` directly.

---

## Connecting a Backend Later

The app is deliberately structured so the data layer can be swapped without rewriting the views:

1. **Replace the persistence helpers in `src/lib/store.js`** with API calls:
   - `loadState()` → `GET /api/storefront` (products, categories, content) or keep products static and fetch orders only.
   - `addOrder(order)` → `POST /api/orders` (server generates/validates the order id and returns it).
   - `cart` / `wishlist` / `profile` helpers → `/api/cart`, `/api/wishlist`, `/api/me` (or keep them client-side for guests and merge after login).
   - `applyTheme`, `setLanguage`, `setCurrency` can stay local — they are UI preferences.
2. **Move product data behind an endpoint** (optional): fetch `products`/`categories` from `GET /api/products` before calling `renderInitialViews()` in `main.js`, or import from a CMS/Google Sheet export that produces the same JSON shape.
3. **Real payments & notifications:** the checkout currently shows bKash/Nagad instructions and creates a WhatsApp invoice with `whatsappOrderLink()`. A backend can:
   - initiate bKash/Nagad/SSLCommerz sessions and redirect the customer to the gateway,
   - send the order confirmation by email/SMS/WhatsApp Business API,
   - verify delivery fees and stock server-side before accepting the order.
4. **Auth:** add login/registration to the account modal, then load orders from `GET /api/me/orders` instead of `e360_orders_v1`.
5. **Hosting:** `npm run build` produces a static bundle in `dist/`; point `VITE_API_URL` (via `import.meta.env`) at your API when you add one.

Suggested server contract for orders (matches the current order object):

```json
POST /api/orders
{
  "customer": { "name": "…", "phone": "…", "address": "…" },
  "area": "inside" | "outside",
  "payment": "cod" | "bkash" | "nagad",
  "items": [{ "id": 1, "color": "…", "storage": "…", "qty": 1 }]
}
→ 201 { "id": "E360-…", "subtotal": 0, "deliveryFee": 130, "total": 0, "status": "pending" }
```

---

## License

Private project for Electronic 360. Product photography is loaded from Unsplash as a demo; replace with your own product shots for commercial use.
