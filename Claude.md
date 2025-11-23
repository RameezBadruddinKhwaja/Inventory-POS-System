# Inventory + POS System

## Overview

Production-ready Inventory and Point-of-Sale (POS) system with barcode scanning, offline support, multi-store, and AI-driven demand forecasting.

## Stack

* Next.js (App Router) + TypeScript
* Shadcn UI + Tailwind CSS
* Express.js backend (Vercel-compatible)
* Supabase (Auth, Postgres, Storage)
* PWA support for POS offline mode
* Python FastAPI for forecasting and reorder suggestions

## Theme & UI

* Fast keyboard-first POS UI with large buttons
* Clean inventory tables and filters
* Printable receipts and reports

## Core Features

* POS register with barcode scanning
* Inventory management and stock movements
* Suppliers, purchase orders, and receiving
* Multi-store and stock transfer
* Offline mode with sync
* Reports: sales, profit, stock alerts
* AI: demand forecasting, reorder suggestions

## Pages / Routes

* `/pos` — Register
* `/inventory` — Items list
* `/suppliers` — Suppliers and POs
* `/reports` — Sales & stock reports
* `/stores` — Multi-store management

## Database Schema (Supabase)

* `items`
* `batches`
* `stock_movements`
* `sales`
* `suppliers`
* `purchase_orders`
* `stores`
* `users`

## Backend Structure (Vercel Compatible)

```
/api
  index.ts
  pos.ts
  inventory.ts
  suppliers.ts
  reports.ts
  ai.ts
```

### Express Example

```
import express from 'express'
import serverless from 'serverless-http'

const app = express()
app.use(express.json())

app.post('/sale', async (req, res) => {})

export const handler = serverless(app)
```

## Offline & PWA

* Service worker for caching and local DB (IndexedDB)
* Sync strategy and conflict resolution

## AI Integration

### Python FastAPI

* `/forecast` → demand forecasting per SKU
* `/reorder` → suggest reorder quantities

## Deployment

* Next.js → Vercel (PWA hosting)
* Express API → Vercel Serverless
* AI microservice → Render/Railway
* Supabase → DB & Auth

## Environment Variables

* SUPABASE_URL
* SUPABASE_SERVICE_ROLE
* SUPABASE_ANON_KEY
* AI_API_URL
* AI_API_KEY

## Claude Tasks

* Build POS UI keyboard shortcuts
* Generate sample inventory dataset
* Create forecasting prompt templates and sample outputs

## Production Checklist

* Receipt printing support
* Offline sync conflict handling
* Barcode scanning device support
* PCI compliance for card payments

---

Inventory + POS file ready.
