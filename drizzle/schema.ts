import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal, boolean } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "student", "teacher", "admin"]).default("student").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Bank Accounts table - stores checking, savings, and business accounts
export const bankAccounts = mysqlTable("bankAccounts", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  accountType: mysqlEnum("accountType", ["checking", "savings", "business"]).notNull(),
  accountName: varchar("accountName", { length: 255 }).notNull(),
  balance: int("balance").default(50000).notNull(), // Eaglers in cents to avoid decimals
  interestRate: int("interestRate").default(0), // Interest rate in basis points (100 = 1%)
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BankAccount = typeof bankAccounts.$inferSelect;
export type InsertBankAccount = typeof bankAccounts.$inferInsert;

// Transactions table - logs all money movements
export const transactions = mysqlTable("transactions", {
  id: int("id").autoincrement().primaryKey(),
  fromUserId: int("fromUserId"),
  toUserId: int("toUserId"),
  fromAccountId: int("fromAccountId"),
  toAccountId: int("toAccountId"),
  amount: int("amount").notNull(), // Eaglers in cents
  transactionType: mysqlEnum("transactionType", [
    "transfer",
    "deposit",
    "withdrawal",
    "purchase",
    "sale",
    "stock_buy",
    "stock_sell",
    "loan",
    "interest",
    "teacher_deposit"
  ]).notNull(),
  description: text("description"),
  status: mysqlEnum("status", ["pending", "completed", "failed"]).default("completed").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Transaction = typeof transactions.$inferSelect;
export type InsertTransaction = typeof transactions.$inferInsert;

// Teacher Codes table - special codes for teachers to authenticate
export const teacherCodes = mysqlTable("teacherCodes", {
  id: int("id").autoincrement().primaryKey(),
  code: varchar("code", { length: 64 }).notNull().unique(),
  userId: int("userId").notNull(),
  isActive: boolean("isActive").default(true).notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  expiresAt: timestamp("expiresAt"),
});

export type TeacherCode = typeof teacherCodes.$inferSelect;
export type InsertTeacherCode = typeof teacherCodes.$inferInsert;

// Stocks table - available stocks for trading
export const stocks = mysqlTable("stocks", {
  id: int("id").autoincrement().primaryKey(),
  symbol: varchar("symbol", { length: 10 }).notNull().unique(),
  companyName: varchar("companyName", { length: 255 }).notNull(),
  currentPrice: int("currentPrice").notNull(), // Price in cents
  previousClose: int("previousClose"),
  dayHigh: int("dayHigh"),
  dayLow: int("dayLow"),
  volume: int("volume").default(0),
  marketCap: varchar("marketCap", { length: 50 }),
  peRatio: varchar("peRatio", { length: 20 }),
  lastUpdated: timestamp("lastUpdated").defaultNow().onUpdateNow(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Stock = typeof stocks.$inferSelect;
export type InsertStock = typeof stocks.$inferInsert;

// Stock Holdings table - tracks user stock portfolios
export const stockHoldings = mysqlTable("stockHoldings", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  stockId: int("stockId").notNull(),
  quantity: int("quantity").notNull(),
  averageCost: int("averageCost").notNull(), // Average purchase price in cents
  totalCost: int("totalCost").notNull(), // Total invested in cents
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StockHolding = typeof stockHoldings.$inferSelect;
export type InsertStockHolding = typeof stockHoldings.$inferInsert;

// Stock Trades table - logs all buy/sell transactions
export const stockTrades = mysqlTable("stockTrades", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  stockId: int("stockId").notNull(),
  tradeType: mysqlEnum("tradeType", ["buy", "sell"]).notNull(),
  quantity: int("quantity").notNull(),
  pricePerShare: int("pricePerShare").notNull(), // Price in cents
  totalAmount: int("totalAmount").notNull(), // Total in cents
  status: mysqlEnum("status", ["pending", "completed", "cancelled"]).default("completed").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type StockTrade = typeof stockTrades.$inferSelect;
export type InsertStockTrade = typeof stockTrades.$inferInsert;

// Businesses table - student-created businesses
export const businesses = mysqlTable("businesses", {
  id: int("id").autoincrement().primaryKey(),
  ownerId: int("ownerId").notNull(),
  businessName: varchar("businessName", { length: 255 }).notNull(),
  description: text("description"),
  businessAccountId: int("businessAccountId"),
  totalRevenue: int("totalRevenue").default(0), // Total revenue in cents
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Business = typeof businesses.$inferSelect;
export type InsertBusiness = typeof businesses.$inferInsert;

// Products table - items sold by businesses
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  businessId: int("businessId").notNull(),
  productName: varchar("productName", { length: 255 }).notNull(),
  description: text("description"),
  price: int("price").notNull(), // Price in cents
  quantity: int("quantity").notNull(),
  sold: int("sold").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Product = typeof products.$inferSelect;
export type InsertProduct = typeof products.$inferInsert;

// Orders table - purchase transactions
export const orders = mysqlTable("orders", {
  id: int("id").autoincrement().primaryKey(),
  buyerId: int("buyerId").notNull(),
  productId: int("productId").notNull(),
  quantity: int("quantity").notNull(),
  totalPrice: int("totalPrice").notNull(), // Total in cents
  status: mysqlEnum("status", ["pending", "completed", "cancelled"]).default("completed").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Order = typeof orders.$inferSelect;
export type InsertOrder = typeof orders.$inferInsert;

// Contracts table - partnership and business agreements
export const contracts = mysqlTable("contracts", {
  id: int("id").autoincrement().primaryKey(),
  initiatorBusinessId: int("initiatorBusinessId").notNull(),
  targetBusinessId: int("targetBusinessId").notNull(),
  contractType: mysqlEnum("contractType", ["partnership", "service_agreement", "acquisition_offer"]).notNull(),
  contractTerms: text("contractTerms").notNull(),
  amount: int("amount").default(0), // Amount in cents
  status: mysqlEnum("status", ["pending", "accepted", "rejected", "expired"]).default("pending").notNull(),
  digitalSignatureHash: varchar("digitalSignatureHash", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Contract = typeof contracts.$inferSelect;
export type InsertContract = typeof contracts.$inferInsert;