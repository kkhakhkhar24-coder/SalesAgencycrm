# Complete Wholesale Business Management ERP System

Production-ready Wholesale ERP built with **Next.js (App Router)**, **TypeScript**, **Tailwind CSS**, **MongoDB Atlas**, and **Mongoose ODM** for wholesale distributors dealing in legally permitted tobacco, paan, bidi, and general trade products.

## Features Implemented

- **Authentication & RBAC**: Signed HttpOnly JWT sessions (`jose` + `bcryptjs`), middleware route protection, 5 roles (`SUPER_ADMIN`, `ADMIN`, `MANAGER`, `ACCOUNTANT`, `STAFF`), server-side permission checks, and full **AuditLog** trail.
- **Dashboard Overview**: Live KPIs calculated directly from MongoDB (`Sales`, `Purchases`, `Gross Profit`, `Net Profit`, `Expenses`, `Inventory Value`, `Receivables`, `Payables`, `Low Stock Alerts`) + interactive Recharts visualizations.
- **Catalog Management**: Products (GST/Cess, HSN, MRP, wholesale pricing, compliance flags), Categories & Subcategories, Brands, and Excel export.
- **Parties & Ledgers**: Customers & Suppliers with dedicated profile pages showing chronological Debit/Credit running-balance ledgers and printable statements.
- **Inventory & Stock Ledger**: Real-time weighted-average stock valuation, low stock filter, manual stock adjustments (`IN`, `OUT`, `DAMAGED`, `EXPIRED`), and immutable `StockMovement` ledger with idempotency keys.
- **Purchases & Returns**: Draft purchase workflow, atomic stock receiving (increases stock & updates supplier payable only on Receive), and purchase returns.
- **Sales, GST Billing & Returns**: Wholesale sales invoices with CGST/SGST/IGST + Compensation Cess calculation using integer paise math, atomic stock deduction on finalize, downloadable **jsPDF Tax Invoice**, print view, partial payments, and sales returns.
- **Payments & Receipts**: Customer receipts & supplier payouts (Cash, UPI, Bank Transfer, Cheque) linked to invoices and party balances with idempotency protection.
- **Expenses**: Operating expense tracking deducted from Gross Profit to compute true Net Profit.
- **Reports & Exports**: MongoDB aggregation reports for **Profit & Loss**, **Sales**, **Purchases**, and **Inventory Valuation**, with **ExcelJS (`.xlsx`)** downloads and print/PDF support.
- **Settings & Compliance**: Configurable business details, GSTIN, invoice/purchase/receipt prefixes, terms, negative stock policy, and trade compliance rules.

## Setup Instructions

1. **Install dependencies** (already installed):
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   Copy `.env.example` to `.env.local` and fill in your MongoDB Atlas URI and a strong random `AUTH_SECRET`:
   ```env
   MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/wholesale_erp?retryWrites=true&w=majority
   AUTH_SECRET=<long-random-secret>
   NEXTAUTH_URL=http://localhost:3000
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```
3. **Seed initial data & Super Admin account**:
   ```bash
   npm run seed
   ```
   Default Super Admin login created by seed script:
   - **Email**: `admin@wholesaleerp.in`
   - **Password**: `Admin@1234`
4. **Run the development server**:
   ```bash
   npm run dev
   ```
5. **Production build**:
   ```bash
   npm run build
   npm start
   ```

> **Note on MongoDB Transactions**: Atomic multi-document transactions run automatically on MongoDB Atlas (replica set). If running against a standalone local MongoDB server, `withTransaction` logs a warning and falls back gracefully.
