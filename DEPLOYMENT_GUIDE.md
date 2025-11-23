# Eaglers Economy - Deployment Guide

## Project Overview
Eaglers Economy is a virtual stock market and business simulation platform for schools. Students can trade real stocks, create businesses, and compete on a leaderboard using virtual currency called "Eaglers".

## Tech Stack
- **Frontend**: React 19 + TypeScript + Tailwind CSS 4
- **Backend**: Node.js + Express + tRPC
- **Database**: MySQL/TiDB
- **Authentication**: Manus OAuth (can be replaced with your own auth)

## Quick Start

### Prerequisites
- Node.js 18+
- npm or pnpm
- MySQL database

### Installation

1. Extract the project files
2. Install dependencies:
```bash
pnpm install
```

3. Set up environment variables in `.env`:
```
DATABASE_URL=mysql://user:password@localhost:3306/eaglers
JWT_SECRET=your-secret-key
VITE_APP_TITLE=Eaglers Economy
```

4. Initialize the database:
```bash
pnpm db:push
```

5. Start the development server:
```bash
pnpm dev
```

## Project Structure

```
eaglers_economy/
├── client/                 # React frontend
│   └── src/
│       ├── pages/         # Page components
│       ├── components/    # Reusable UI components
│       └── lib/           # tRPC client setup
├── server/                # Node.js backend
│   ├── services/          # Business logic (bank, stocks, business, teacher)
│   ├── routers.ts         # tRPC procedure definitions
│   └── db.ts              # Database queries
├── drizzle/               # Database schema and migrations
└── shared/                # Shared types and constants
```

## Key Features Implemented

### 1. Banking System
- Student accounts start with 50,000 Eaglers
- Deposit/withdraw functionality
- Transaction history and audit logs
- Teacher deposit system with special codes

### 2. Stock Market
- Real stock symbols (AAPL, GOOGL, MSFT, AMZN, TSLA, META, NVDA, JPM)
- Buy/sell trading at market prices
- Portfolio tracking
- Holdings management

### 3. Business Marketplace
- Create and manage businesses
- List products for sale
- Purchase products from other students
- Business account management

### 4. Teacher Management
- Generate special teacher codes
- Deposit funds into student accounts
- View audit logs

## Database Schema

The system uses 11 tables:
- `users` - User accounts with roles (student, teacher, admin)
- `bankAccounts` - Checking, savings, and business accounts
- `transactions` - All financial transactions
- `stocks` - Available stocks
- `stockHoldings` - User stock portfolios
- `stockTrades` - Trade history
- `businesses` - Student-created businesses
- `products` - Items for sale
- `orders` - Purchase transactions
- `contracts` - Business agreements
- `teacherCodes` - Teacher authentication codes

## API Endpoints

All endpoints use tRPC and are accessible at `/api/trpc`:

### Bank Operations
- `bank.getAccounts` - Get user's bank accounts
- `bank.deposit` - Deposit money
- `bank.withdraw` - Withdraw money
- `bank.transfer` - Transfer between accounts

### Stock Trading
- `stocks.getAll` - Get available stocks
- `stocks.getPortfolio` - Get user's holdings
- `stocks.buy` - Buy stocks
- `stocks.sell` - Sell stocks

### Business
- `business.create` - Create a business
- `business.createProduct` - Add product to business
- `business.purchase` - Buy a product
- `business.getMyOrders` - View purchase history

### Teacher
- `teacher.generateCode` - Generate teacher code
- `teacher.depositToStudent` - Deposit to student account

## Customization

### Removing Manus Branding
1. Update `client/src/const.ts` - Change APP_LOGO and APP_TITLE
2. Remove OAuth references in `server/_core/context.ts`
3. Implement your own authentication system

### Changing Currency Name
1. Update all references from "Eaglers" to your preferred currency
2. Modify database schema if needed
3. Update frontend display formatting

### Adding Real Stock Data
Replace the mock stock data in `stockService.ts` with:
- Finnhub API (https://finnhub.io)
- IEX Cloud (https://iexcloud.io)
- Alpha Vantage (https://www.alphavantage.co)

## Deployment Options

### Option 1: Vercel (Frontend) + Railway (Backend)
1. Push code to GitHub
2. Connect Vercel to your repo (frontend)
3. Connect Railway to your repo (backend)
4. Set environment variables in both platforms

### Option 2: Self-Hosted (Docker)
```bash
docker build -t eaglers-economy .
docker run -p 3000:3000 eaglers-economy
```

### Option 3: Traditional VPS
1. SSH into your server
2. Clone the repository
3. Install Node.js and MySQL
4. Run `pnpm install && pnpm build`
5. Use PM2 to keep the server running

## Troubleshooting

### Database Connection Issues
- Verify DATABASE_URL is correct
- Ensure MySQL is running
- Check user permissions

### Build Errors
- Clear node_modules: `rm -rf node_modules && pnpm install`
- Clear build cache: `rm -rf dist`
- Rebuild: `pnpm build`

### Port Already in Use
- Change port in `server/_core/index.ts`
- Or kill existing process: `lsof -ti:3000 | xargs kill -9`

## Support & Documentation

For more information:
- tRPC Docs: https://trpc.io
- Drizzle ORM: https://orm.drizzle.team
- React: https://react.dev
- Tailwind CSS: https://tailwindcss.com

## License
This project is provided as-is for educational purposes.
