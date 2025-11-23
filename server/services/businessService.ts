import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { businesses, products, orders, transactions, bankAccounts } from "../../drizzle/schema";
import { eq, inArray } from "drizzle-orm";
import type { Business, Product } from "../../drizzle/schema";

/**
 * Business Service - Handles business creation, product listings, and sales
 */

export async function createBusiness(ownerId: number, businessName: string, description: string, businessAccountId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  if (!businessName || businessName.trim().length === 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Business name is required" });
  }

  await db.insert(businesses).values({
    ownerId,
    businessName,
    description,
    businessAccountId,
  });

  return { success: true };
}

export async function getUserBusinesses(userId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  return db.select().from(businesses).where(eq(businesses.ownerId, userId));
}

export async function getBusinessById(businessId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  const result = await db.select().from(businesses).where(eq(businesses.id, businessId)).limit(1);
  if (result.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Business not found" });
  }

  return result[0];
}

export async function createProduct(businessId: number, productName: string, description: string, price: number, quantity: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  if (!productName || productName.trim().length === 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Product name is required" });
  }

  if (price <= 0 || quantity <= 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Price and quantity must be greater than zero" });
  }

  await db.insert(products).values({
    businessId,
    productName,
    description,
    price,
    quantity,
  });

  return { success: true };
}

export async function getBusinessProducts(businessId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  return db.select().from(products).where(eq(products.businessId, businessId));
}

export async function getAllProducts(limit: number = 100) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  return db.select().from(products).limit(limit);
}

export async function getProductById(productId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  const result = await db.select().from(products).where(eq(products.id, productId)).limit(1);
  if (result.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Product not found" });
  }

  return result[0];
}

export async function purchaseProduct(buyerId: number, productId: number, quantity: number, buyerAccountId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  if (quantity <= 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Quantity must be greater than zero" });
  }

  // Get product
  const product = await db.select().from(products).where(eq(products.id, productId)).limit(1);
  if (product.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Product not found" });
  }

  if (product[0].quantity < quantity) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Insufficient inventory" });
  }

  const totalPrice = quantity * product[0].price;

  // Check buyer balance
  const buyerAccount = await db.select().from(bankAccounts).where(eq(bankAccounts.id, buyerAccountId)).limit(1);
  if (buyerAccount.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Buyer account not found" });
  }

  if (buyerAccount[0].balance < totalPrice) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Insufficient balance" });
  }

  // Get business and seller account
  const business = await db.select().from(businesses).where(eq(businesses.id, product[0].businessId)).limit(1);
  if (business.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Business not found" });
  }

  const businessAcctId = (business[0] as Business).businessAccountId;
  if (!businessAcctId) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Business account not found" });
  }

  const sellerAccount = await db.select().from(bankAccounts).where(eq(bankAccounts.id, businessAcctId)).limit(1);
  if (sellerAccount.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Seller account not found" });
  }

  // Deduct from buyer
  await db.update(bankAccounts).set({ balance: buyerAccount[0].balance - totalPrice }).where(eq(bankAccounts.id, buyerAccountId));

  // Add to seller
  await db.update(bankAccounts).set({ balance: sellerAccount[0].balance + totalPrice }).where(eq(bankAccounts.id, businessAcctId));

  // Update product inventory
  const prod = product[0] as Product;
  await db.update(products).set({
    quantity: prod.quantity - quantity,
    sold: (prod.sold || 0) + quantity,
  }).where(eq(products.id, productId));

  // Update business revenue
  const currentRevenue = ((business[0] as Business).totalRevenue as number) || 0;
  await db.update(businesses).set({
    totalRevenue: currentRevenue + totalPrice,
  }).where(eq(businesses.id, business[0].id));

  // Create order
  await db.insert(orders).values({
    buyerId,
    productId,
    quantity,
    totalPrice,
    status: "completed",
  });

  // Log transaction
  await db.insert(transactions).values({
    fromUserId: buyerId,
    toUserId: business[0].ownerId,
    fromAccountId: buyerAccountId,
    toAccountId: businessAcctId,
    amount: totalPrice,
    transactionType: "purchase",
    description: `Purchased ${quantity}x ${prod.productName}`,
    status: "completed",
  });

  return {
    success: true,
    product: prod,
    quantity,
    totalPrice,
    buyerNewBalance: buyerAccount[0].balance - totalPrice,
  };
}

export async function getUserOrders(userId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  const userOrders = await db.select().from(orders).where(eq(orders.buyerId, userId));

  // Enrich with product data
  const enriched = await Promise.all(
    userOrders.map(async (order) => {
      const product = await db.select().from(products).where(eq(products.id, order.productId)).limit(1);
      if (product.length === 0) return null;

      const business = await db.select().from(businesses).where(eq(businesses.id, product[0].businessId)).limit(1);

      return {
        ...order,
        product: product[0],
        business: business.length > 0 ? business[0] : null,
      };
    })
  );

  return enriched.filter((o) => o !== null);
}

export async function getBusinessSales(businessId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  const businessProducts = await db.select().from(products).where(eq(products.businessId, businessId));
  const productIds = businessProducts.map((p) => p.id);

  if (productIds.length === 0) return [];

  const sales = await db.select().from(orders).where(inArray(orders.productId, productIds));

  return sales;
}
