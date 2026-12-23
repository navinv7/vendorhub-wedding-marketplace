# VendorHub – Wedding Vendor Marketplace

A complete, responsive, frontend-only wedding vendor marketplace built with React, TypeScript, Tailwind CSS, Vite, and browser LocalStorage. Couples can discover wedding professionals across India, compare packages, simulate bookings and payments, manage availability calendars, and submit reviews for completed bookings.

## Internship Details

- **Company:** Data Alcott Systems
- **Internship:** Free Web Development Internship Online
- **Task Name:** Wedding Vendor Marketplace
- **Task ID:** `WD-MAT-005`
- **Student Code:** `DAS-MAT-005`
- **Task Submission Blog:** [https://www.freeinternships.in/blog/](https://www.freeinternships.in/blog/)

## Project Links

- **GitHub Repository:** [VendorHub on GitHub](https://github.com/navinv7/vendorhub-wedding-marketplace)
- **Live Website:** [Open VendorHub](https://navinv7.github.io/vendorhub-wedding-marketplace/)
- **YouTube Demonstration:** [Watch Project Demo](https://youtu.be/WLuR9TnqZXE)
- **Internship Submission:** [Data Alcott Systems Blog](https://www.freeinternships.in/blog/)

## Project Objectives

1. Connect couples with curated wedding service providers across major Indian cities (Chennai, Bengaluru, Mumbai, Delhi, Hyderabad, Coimbatore, and Madurai).
2. Enable transparent INR pricing comparisons across services and tiered packages.
3. Provide full role-based workflows for **Customers**, **Vendors**, and **Administrators** without requiring a backend server or database.
4. Persist all data reliably in browser LocalStorage with safe initialization and schema normalization.

## Technologies Used

- **React 19** & **TypeScript**
- **Tailwind CSS v4** (with `@custom-variant dark` for full light/dark theme support)
- **Vite** (configured with relative `base: './'` for static hosting)
- **Lucide React** icons
- **Browser LocalStorage** for client-side persistence
- **GitHub Actions** for GitHub Pages static deployment

> **Important Architecture Note:** VendorHub is a **frontend-only demonstration**. It does **not** use Node.js/Express APIs, MongoDB, MySQL, Firebase, PHP, real payment gateways, external authentication services, or AI APIs.

## Features Implemented

### Marketplace & Discovery
- Editorial homepage with hero search, city selector, category cards, rule-based **Recommended for You**, featured vendors, trending services, popular destinations, recently added vendors, and testimonials.
- Advanced vendor listing directory with search (name, service, category, city), subcategory filter, min/max INR price filter, minimum rating, availability filter, featured-only toggle, sorting (recommended, popularity, rating, price low–high, price high–low, newest), grid/list toggle, Load More pagination, and empty state recovery.
- Detailed vendor profile with cover photo, portfolio lightbox gallery, services liread-only availability calendarst, tiered pricing packages (with duration and popular flag), , rating distribution breakdown, completed-booking review form, contact details, and similar vendors.

### Customer Workflow
- Save/remove favorites persisted per logged-in user.
- Side-by-side comparison table for 2–4 vendors highlighting lowest price and highest rating, plus a floating CompareBar.
- Full multi-step booking flow: service/package selection, monthly availability calendar blocking past/unavailable/booked dates, event details, booking summary, confirmation, and safe demo payment simulation (`UPI`, `Credit/Debit Card`, `Net Banking` — success or failure simulation) with printable receipts.
- Cancel eligible bookings, manage own reviews (add only after completed booking, prevent duplicate reviews per booking, edit/delete own reviews), view spending report, export CSV, and print reports.

### Vendor Workflow
- Business overview dashboard with KPIs, simulated revenue, bookings-by-status chart, and profile-views chart.
- Full vendor listing CRUD, activate/deactivate listings, and portfolio gallery selection.
- Full service CRUD and pricing package CRUD (including duration and popular marker).
- Interactive monthly availability calendar (toggle Available/Unavailable; confirmed bookings lock automatically as Booked).
- Confirm/reject pending bookings, mark confirmed bookings as completed, inspect customer reviews, export CSV, and print reports.

### Admin Workflow
- Marketplace governance overview with KPIs, vendor-by-category chart, monthly bookings column chart, and platform activity feed.
- Approval queue for pending vendor registrations (Approve/Reject with vendor notifications).
- Full vendor CRUD, activate/deactivate, featured toggle, category CRUD, users directory (without exposing passwords), bookings status manager, review moderation, date-filtered CSV exports (with formula-injection escaping), printable reports, and confirmation-guarded demo data reset.

### Shared Capabilities
- In-app notification bell with unread count, mark as read, mark all as read, delete, and deep-link navigation.
- Rule-based recommendations using favorite categories, viewed vendors, booking history, city, rating, and popularity.
- Full light and dark mode toggle persisted in LocalStorage.
- Responsive design across desktop, laptop, tablet, and mobile with hamburger navigation and zero horizontal overflow.

## Demo Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Customer** | `customer@vendorhub.com` | `Customer123` |
| **Vendor** | `vendor@vendorhub.com` | `Vendor123` |
| **Admin** | `admin@vendorhub.com` | `Admin123` |

> Quick-fill buttons are also provided on the sign-in screen.

## Installation & Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Start local development server
npm run dev

# 3. Type-check the project
npm run lint

# 4. Build for production
npm run build

# 5. Preview the production build locally
npm run preview
```

## Deployment Instructions (GitHub Pages / Netlify / Vercel)

1. Push the repository to `https://github.com/navinv7/vendorhub-wedding-marketplace`.
2. In GitHub repository settings, go to **Settings → Pages → Build and deployment → Source** and select **GitHub Actions**.
3. The included workflow (`.github/workflows/deploy.yml`) builds `dist/` and publishes it to GitHub Pages automatically on pushes to `main`.
4. Relative Vite base (`base: './'`) and hash-based routing (`#/vendors`, `#/dashboard`, etc.) ensure static refreshes never return 404 errors.
5. For Netlify or Vercel, use build command `npm run build` and publish directory `dist`.

## LocalStorage Explanation

All data is stored in 12 structured collections under `vendorhub_db_v1`:

`users`, `vendors`, `categories`, `services`, `packages`, `bookings`, `reviews`, `favorites`, `notifications`, `payments`, `availability`, `activities`.

Session state (`vendorhub_session_v1`), theme preference (`vendorhub_theme_v1`), and viewed history (`vendorhub_viewed_v1`) are stored separately. Corrupted or outdated LocalStorage payloads are automatically recovered or normalized on load without overwriting valid user data. Administrators can reset the demo data from the Admin Dashboard.

## Project Folder Structure

```text
├── .github/workflows/deploy.yml
├── index.html
├── vite.config.ts
├── tsconfig.json
├── README.md
└── src/
    ├── assets/images/            # Generated local wedding imagery
    ├── components/
    │   ├── cards/VendorCard.tsx
    │   ├── common/               # AnalyticsCharts, AvailabilityCalendar, ConfirmDialog, MediaFrame, NotificationBell, ToastStack
    │   ├── layout/               # Navbar, Footer
    │   └── modals/               # BookingModal, CompareBar, LightboxModal, VendorFormModal
    ├── context/AppContext.tsx    # State, auth, CRUD, bookings, payments, notifications
    ├── data/seedData.ts          # Initial Indian wedding marketplace seed data
    ├── lib/                      # helpers, media, recommendations, router, storage
    ├── pages/
    │   ├── AdminDashboard/
    │   ├── Authentication/
    │   ├── Home/
    │   ├── UserDashboard/
    │   ├── VendorDashboard/
    │   ├── VendorDetails/
    │   └── Vendors/
    ├── types/marketplace.ts
    ├── App.tsx
    ├── index.css
    └── main.tsx
```

## Limitations

- **Simulated Authentication:** Credentials are stored locally in browser LocalStorage for demonstration only. Do not enter real passwords or personal customer data.
- **Simulated Payments:** No real money is processed. Card numbers, CVVs, UPI PINs, OTPs, and banking passwords are never requested or stored.
- **Browser-Local Persistence:** Data stays on the current browser and device and is not synchronized across devices or users.
- **Simulated Calendar:** Availability dates are managed locally and do not sync with Google Calendar or external booking services.

## Learning Outcomes

- Designing scalable, type-safe frontend state architectures using React Context and TypeScript.
- Implementing multi-role access control, CRUD workflows, and cross-entity updates (booking → availability lock → notification → review rating recalculation).
- Building accessible responsive interfaces with dual-theme Tailwind CSS v4 tokens and zero external chart/router bloat.
- Hardening CSV exports against formula injection and handling corrupted LocalStorage safely.

## Future Improvements

- Real backend API with PostgreSQL/MongoDB and JWT/OAuth authentication.
- Verified payment gateway integration (e.g. Razorpay/Stripe) with webhooks.
- Direct vendor–couple chat messaging and email/SMS booking reminders.
- Multi-currency and multi-language localization support.
