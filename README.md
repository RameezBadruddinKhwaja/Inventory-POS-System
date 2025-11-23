# Inventory & POS System 🏪

A production-ready, full-stack Inventory and Point-of-Sale (POS) system with offline support, multi-store management, and AI-driven demand forecasting.

## ✨ Features

### Core Features
- 🛒 **POS Register** - Fast, keyboard-first checkout with barcode scanning
- 📦 **Inventory Management** - Complete CRUD operations with real-time stock tracking
- 🏢 **Multi-Store Support** - Manage multiple locations with stock transfers
- 📊 **Reports & Analytics** - Sales reports, profit analysis, and trends
- 📱 **PWA Support** - Install as a mobile app with offline capabilities
- 🔄 **Offline Sync** - Process sales offline and sync when back online
- 🤖 **AI Forecasting** - Demand prediction and automated reorder suggestions
- 🖨️ **Receipt Printing** - Thermal printer support for instant receipts
- 👥 **Role-Based Access Control** - Admin, Manager, Cashier, and Viewer roles
- 🔐 **Secure Authentication** - Powered by Supabase Auth

### Technical Highlights
- ⚡ Next.js 14 (App Router) with TypeScript
- 🎨 Shadcn UI + Tailwind CSS for beautiful, responsive design
- 🗄️ Supabase (PostgreSQL) with Row Level Security
- 🚀 Vercel-compatible serverless API functions
- 📲 Progressive Web App (PWA) with offline support
- 🐍 Python FastAPI microservice for AI features
- 🔒 Production-ready security (input validation, SQL injection prevention)

## 🚀 Quick Start

### Prerequisites
- Node.js 18+ and npm
- Supabase account
- Python 3.9+ (for AI microservice)

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/yourusername/inventory-pos-system.git
cd inventory-pos-system
```

2. **Install dependencies**
```bash
npm install
```

3. **Set up Supabase**
   - Create a new Supabase project at [supabase.com](https://supabase.com)
   - Run the SQL schema from `supabase/schema.sql` in the SQL Editor
   - Get your project URL and anon key

4. **Configure environment variables**
```bash
cp .env.example .env
```

Edit `.env` with your Supabase credentials:
```env
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
NEXT_PUBLIC_AI_API_URL=http://localhost:8000
AI_API_KEY=your-ai-api-key
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

5. **Run the development server**
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## 📁 Project Structure

```
inventory-pos-system/
├── app/                      # Next.js app directory
│   ├── pos/                 # POS register page
│   ├── inventory/           # Inventory management
│   ├── reports/             # Reports and analytics
│   ├── suppliers/           # Supplier management
│   ├── stores/              # Multi-store management
│   ├── login/               # Authentication
│   └── layout.tsx           # Root layout with providers
├── api/                      # Serverless API routes
│   ├── pos.ts              # POS operations
│   ├── inventory.ts        # Inventory management
│   ├── suppliers.ts        # Supplier & purchase orders
│   └── reports.ts          # Analytics and reports
├── components/
│   └── ui/                  # Shadcn UI components
├── contexts/
│   └── AuthContext.tsx     # Authentication context
├── lib/
│   ├── auth.ts             # Auth utilities
│   ├── supabase.ts         # Supabase client
│   ├── validations.ts      # Zod schemas
│   ├── offline-db.ts       # IndexedDB for offline
│   └── utils.ts            # Helper functions
├── types/
│   └── database.ts         # TypeScript types
├── supabase/
│   ├── schema.sql          # Database schema
│   └── README.md           # Database documentation
├── public/
│   ├── manifest.json       # PWA manifest
│   └── sw.js               # Service worker
└── ai-service/             # Python FastAPI microservice
    └── main.py             # AI forecasting service
```

## 🎯 Key Features Guide

### POS Register
- **Keyboard Shortcuts**:
  - `F1` - Focus search
  - `F2` - Focus barcode scanner
  - `F3` - Complete sale
  - `F4` - Clear cart
- Barcode scanning support
- Multiple payment methods (Cash, Card, Mobile)
- Customer information capture
- Real-time price calculation with tax

### Inventory Management
- Add/Edit/Delete items
- SKU and barcode tracking
- Category management
- Cost price and selling price
- Reorder level alerts
- Stock level monitoring across stores

### Reports & Analytics
- Sales summary with profit analysis
- Top-selling items
- Low stock alerts
- Date range filtering
- Profit margin calculations
- Transaction tracking

### Multi-Store Management
- Manage multiple store locations
- Stock transfers between stores
- Store-specific inventory levels
- Per-store sales reporting

### Offline Support
- Process sales without internet
- Automatic sync when back online
- IndexedDB for local data storage
- Service worker for offline assets

## 🔒 Security Features

- Row Level Security (RLS) in Supabase
- Role-based access control (RBAC)
- Input validation with Zod schemas
- SQL injection prevention
- Secure authentication with JWT
- CORS protection
- Rate limiting ready

## 🗄️ Database Schema

Main tables:
- `stores` - Store locations
- `users` - System users with roles
- `items` - Product catalog
- `batches` - Inventory batches
- `stock_movements` - Audit trail
- `suppliers` - Vendor information
- `purchase_orders` - PO tracking
- `sales` - Sales transactions
- `stock_transfers` - Inter-store transfers

See `supabase/schema.sql` for complete schema.

## 👥 User Roles

- **Admin** - Full system access, user management
- **Manager** - Inventory, suppliers, reports
- **Cashier** - POS operations, view inventory
- **Viewer** - Read-only access to reports

## 🐍 AI Microservice (Optional)

The AI forecasting service requires Python:

```bash
cd ai-service
pip install -r requirements.txt
python main.py
```

Features:
- Demand forecasting per SKU
- Automated reorder suggestions
- Sales trend analysis

## 📱 PWA Installation

The app can be installed as a Progressive Web App:

1. Open the app in a supported browser (Chrome, Edge, Safari)
2. Click the install icon in the address bar
3. Follow the installation prompts

## 🚀 Deployment

### Vercel (Recommended)

1. Push code to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Docker

```bash
docker build -t pos-system .
docker run -p 3000:3000 pos-system
```

## 🧪 Testing

```bash
# Run type checking
npm run type-check

# Run linting
npm run lint

# Build for production
npm run build
```

## 📝 API Documentation

### POS API

**Create Sale**
```
POST /api/pos/sale
Authorization: Bearer <token>

{
  "store_id": "uuid",
  "customer_name": "John Doe",
  "payment_method": "cash",
  "items": [
    {
      "item_id": "uuid",
      "quantity": 2,
      "unit_price": 10.99,
      "discount": 0
    }
  ]
}
```

**Get Sales**
```
GET /api/pos/sales?store_id=<uuid>&start_date=2024-01-01&limit=50
Authorization: Bearer <token>
```

### Inventory API

**Get Items**
```
GET /api/inventory/items?search=<query>&category=<category>
Authorization: Bearer <token>
```

**Create Item**
```
POST /api/inventory/items
Authorization: Bearer <token>

{
  "name": "Product Name",
  "sku": "SKU123",
  "cost_price": 10.00,
  "selling_price": 15.00,
  "unit": "pcs"
}
```

See individual API files for complete documentation.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:
- GitHub Issues: [Create an issue](https://github.com/yourusername/inventory-pos-system/issues)
- Documentation: See `/docs` folder

## 🎯 Roadmap

- [ ] Mobile app (React Native)
- [ ] Advanced AI forecasting models
- [ ] Payment gateway integration (Stripe)
- [ ] Customer loyalty program
- [ ] Email receipts
- [ ] SMS notifications
- [ ] Barcode label printing
- [ ] Multi-currency support
- [ ] Advanced reporting with charts
- [ ] API webhooks

## 🙏 Acknowledgments

- Built with [Next.js](https://nextjs.org/)
- UI by [Shadcn UI](https://ui.shadcn.com/)
- Database by [Supabase](https://supabase.com/)
- Icons by [Lucide](https://lucide.dev/)

---

Made with ❤️ for small businesses everywhere
