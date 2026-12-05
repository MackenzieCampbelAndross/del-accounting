# Double-Entry Ledger & Multi-Currency Accounting Engine

An immutable, integer-minor-unit double-entry general ledger and multi-currency accounting engine built with React, TypeScript, Vite, and Tailwind CSS v4.

## Core Capabilities

- **Immutable Double-Entry Engine** (`src/engine/ledgerEngine.ts`):
  - Integer minor-unit arithmetic (`cents`) to eliminate floating-point drift
  - Strict enforcement of `sum(debits) === sum(credits)` in base currency (`USD`) before posting
  - Append-only hash-chained journal entries with one-click Reversing Entries
- **Multi-Currency FX & Financial Statements**:
  - Live FX Spot Rates editor (`USD`, `EUR`, `GBP`, `CHF`, `JPY`)
  - Derived **Trial Balance**, **Income Statement (P&L)**, and **Balance Sheet** with `Assets = Liabilities + Equity` verification
- **CSV Bank-Statement Reconciliation & Persistence**:
  - Parses bank CSV statements and matches cash-leg entries by minor-unit amount, currency, date proximity, and reference
  - One-click "Book Entry" prefill for unmatched bank rows
  - Automatic `localStorage` persistence + JSON Ledger and CSV Trial Balance export

## Development

```bash
npm install
npm run dev
npm run build
```
