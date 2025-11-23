import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { stocks, stockHoldings, stockTrades, transactions, bankAccounts } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

/**
 * Stock Service - Handles stock trading, portfolio management, and price updates
 */

export async function getStocks(limit: number = 50) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  return db.select().from(stocks).limit(limit);
}

export async function getStockBySymbol(symbol: string) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  const result = await db.select().from(stocks).where(eq(stocks.symbol, symbol)).limit(1);
  if (result.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Stock not found" });
  }

  return result[0];
}

export async function getUserPortfolio(userId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  const holdings = await db.select().from(stockHoldings).where(eq(stockHoldings.userId, userId));

  // Enrich with current stock data
  const enriched = await Promise.all(
    holdings.map(async (holding) => {
      const stock = await db.select().from(stocks).where(eq(stocks.id, holding.stockId)).limit(1);
      if (stock.length === 0) return null;

      const currentValue = holding.quantity * stock[0].currentPrice;
      const gain = currentValue - holding.totalCost;
      const gainPercent = holding.totalCost > 0 ? (gain / holding.totalCost) * 100 : 0;

      return {
        ...holding,
        stock: stock[0],
        currentValue,
        gain,
        gainPercent,
      };
    })
  );

  return enriched.filter((h) => h !== null);
}

export async function buyStock(userId: number, stockId: number, quantity: number, checkingAccountId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  if (quantity <= 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Quantity must be greater than zero" });
  }

  // Get stock
  const stock = await db.select().from(stocks).where(eq(stocks.id, stockId)).limit(1);
  if (stock.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Stock not found" });
  }

  const totalCost = quantity * stock[0].currentPrice;

  // Check account balance
  const account = await db.select().from(bankAccounts).where(eq(bankAccounts.id, checkingAccountId)).limit(1);
  if (account.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Account not found" });
  }

  if (account[0].balance < totalCost) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Insufficient balance" });
  }

  // Deduct from account
  await db.update(bankAccounts).set({ balance: account[0].balance - totalCost }).where(eq(bankAccounts.id, checkingAccountId));

  // Check if user already holds this stock
  const existing = await db.select().from(stockHoldings).where((h) => {
    const { and, eq } = require("drizzle-orm");
    return and(eq(h.userId, userId), eq(h.stockId, stockId));
  }).limit(1);

  if (existing.length > 0) {
    // Update existing holding
    const newQuantity = existing[0].quantity + quantity;
    const newTotalCost = existing[0].totalCost + totalCost;
    const newAverageCost = Math.floor(newTotalCost / newQuantity);

    await db.update(stockHoldings).set({
      quantity: newQuantity,
      totalCost: newTotalCost,
      averageCost: newAverageCost,
    }).where(eq(stockHoldings.id, existing[0].id));
  } else {
    // Create new holding
    await db.insert(stockHoldings).values({
      userId,
      stockId,
      quantity,
      totalCost,
      averageCost: stock[0].currentPrice,
    });
  }

  // Log trade
  await db.insert(stockTrades).values({
    userId,
    stockId,
    tradeType: "buy",
    quantity,
    pricePerShare: stock[0].currentPrice,
    totalAmount: totalCost,
    status: "completed",
  });

  // Log transaction
  await db.insert(transactions).values({
    fromUserId: userId,
    fromAccountId: checkingAccountId,
    amount: totalCost,
    transactionType: "stock_buy",
    description: `Bought ${quantity} shares of ${stock[0].symbol}`,
    status: "completed",
  });

  return {
    success: true,
    stock: stock[0],
    quantity,
    totalCost,
    newBalance: account[0].balance - totalCost,
  };
}

export async function sellStock(userId: number, stockId: number, quantity: number, checkingAccountId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  if (quantity <= 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Quantity must be greater than zero" });
  }

  // Get stock
  const stock = await db.select().from(stocks).where(eq(stocks.id, stockId)).limit(1);
  if (stock.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Stock not found" });
  }

  // Check user holdings
  const holding = await db.select().from(stockHoldings).where((h) => {
    const { and, eq } = require("drizzle-orm");
    return and(eq(h.userId, userId), eq(h.stockId, stockId));
  }).limit(1);

  if (holding.length === 0 || holding[0].quantity < quantity) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Insufficient stock holdings" });
  }

  const totalProceeds = quantity * stock[0].currentPrice;

  // Add to account
  const account = await db.select().from(bankAccounts).where(eq(bankAccounts.id, checkingAccountId)).limit(1);
  if (account.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Account not found" });
  }

  await db.update(bankAccounts).set({ balance: account[0].balance + totalProceeds }).where(eq(bankAccounts.id, checkingAccountId));

  // Update holding
  const newQuantity = holding[0].quantity - quantity;
  if (newQuantity === 0) {
    // Delete holding if no shares left
    await db.delete(stockHoldings).where(eq(stockHoldings.id, holding[0].id));
  } else {
    // Update quantity
    await db.update(stockHoldings).set({ quantity: newQuantity }).where(eq(stockHoldings.id, holding[0].id));
  }

  // Log trade
  await db.insert(stockTrades).values({
    userId,
    stockId,
    tradeType: "sell",
    quantity,
    pricePerShare: stock[0].currentPrice,
    totalAmount: totalProceeds,
    status: "completed",
  });

  // Log transaction
  await db.insert(transactions).values({
    toUserId: userId,
    toAccountId: checkingAccountId,
    amount: totalProceeds,
    transactionType: "stock_sell",
    description: `Sold ${quantity} shares of ${stock[0].symbol}`,
    status: "completed",
  });

  return {
    success: true,
    stock: stock[0],
    quantity,
    totalProceeds,
    newBalance: account[0].balance + totalProceeds,
  };
}

export async function updateStockPrice(symbol: string, newPrice: number, dayHigh?: number, dayLow?: number, volume?: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  const stock = await db.select().from(stocks).where(eq(stocks.symbol, symbol)).limit(1);
  if (stock.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Stock not found" });
  }

  await db.update(stocks).set({
    previousClose: stock[0].currentPrice,
    currentPrice: newPrice,
    dayHigh: dayHigh || stock[0].dayHigh,
    dayLow: dayLow || stock[0].dayLow,
    volume: volume !== undefined ? volume : stock[0].volume,
  }).where(eq(stocks.id, stock[0].id));

  return { success: true };
}

export async function initializeSampleStocks() {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  const sampleStocks = [
    { symbol: "AAPL", companyName: "Apple Inc.", currentPrice: 19500, dayHigh: 20000, dayLow: 19000 },
    { symbol: "GOOGL", companyName: "Alphabet Inc.", currentPrice: 14200, dayHigh: 14500, dayLow: 14000 },
    { symbol: "MSFT", companyName: "Microsoft Corporation", currentPrice: 42000, dayHigh: 42500, dayLow: 41500 },
    { symbol: "AMZN", companyName: "Amazon.com Inc.", currentPrice: 18500, dayHigh: 19000, dayLow: 18000 },
    { symbol: "TSLA", companyName: "Tesla Inc.", currentPrice: 25000, dayHigh: 26000, dayLow: 24000 },
    { symbol: "META", companyName: "Meta Platforms Inc.", currentPrice: 50000, dayHigh: 51000, dayLow: 49000 },
    { symbol: "NVDA", companyName: "NVIDIA Corporation", currentPrice: 87500, dayHigh: 90000, dayLow: 85000 },
    { symbol: "JPM", companyName: "JPMorgan Chase & Co.", currentPrice: 19000, dayHigh: 19500, dayLow: 18500 },
  ];

  for (const stock of sampleStocks) {
    const existing = await db.select().from(stocks).where(eq(stocks.symbol, stock.symbol)).limit(1);
    if (existing.length === 0) {
      await db.insert(stocks).values(stock);
    }
  }

  return { success: true, count: sampleStocks.length };
}
