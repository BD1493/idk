import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { bankAccounts, transactions } from "../../drizzle/schema";
import { eq } from "drizzle-orm";

/**
 * Bank Service - Handles all banking operations including transfers, deposits, and withdrawals
 */

export async function getAccountBalance(accountId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  const account = await db.select().from(bankAccounts).where(eq(bankAccounts.id, accountId)).limit(1);
  if (account.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Account not found" });
  }

  return account[0].balance;
}

export async function transferMoney(
  fromAccountId: number,
  toAccountId: number,
  amount: number,
  description: string = "Transfer"
) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  if (amount <= 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Amount must be greater than zero" });
  }

  // Get both accounts
  const fromAccount = await db.select().from(bankAccounts).where(eq(bankAccounts.id, fromAccountId)).limit(1);
  const toAccount = await db.select().from(bankAccounts).where(eq(bankAccounts.id, toAccountId)).limit(1);

  if (fromAccount.length === 0 || toAccount.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "One or both accounts not found" });
  }

  // Check sufficient balance
  if (fromAccount[0].balance < amount) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Insufficient balance" });
  }

  // Update balances
  await db.update(bankAccounts).set({ balance: fromAccount[0].balance - amount }).where(eq(bankAccounts.id, fromAccountId));
  await db.update(bankAccounts).set({ balance: toAccount[0].balance + amount }).where(eq(bankAccounts.id, toAccountId));

  // Log transaction
  await db.insert(transactions).values({
    fromUserId: fromAccount[0].userId,
    toUserId: toAccount[0].userId,
    fromAccountId,
    toAccountId,
    amount,
    transactionType: "transfer",
    description,
    status: "completed",
  });

  return {
    success: true,
    fromBalance: fromAccount[0].balance - amount,
    toBalance: toAccount[0].balance + amount,
  };
}

export async function depositToAccount(accountId: number, amount: number, description: string = "Deposit") {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  if (amount <= 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Amount must be greater than zero" });
  }

  const account = await db.select().from(bankAccounts).where(eq(bankAccounts.id, accountId)).limit(1);
  if (account.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Account not found" });
  }

  const newBalance = account[0].balance + amount;
  await db.update(bankAccounts).set({ balance: newBalance }).where(eq(bankAccounts.id, accountId));

  // Log transaction
  await db.insert(transactions).values({
    toUserId: account[0].userId,
    toAccountId: accountId,
    amount,
    transactionType: "deposit",
    description,
    status: "completed",
  });

  return {
    success: true,
    newBalance,
  };
}

export async function withdrawFromAccount(accountId: number, amount: number, description: string = "Withdrawal") {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  if (amount <= 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Amount must be greater than zero" });
  }

  const account = await db.select().from(bankAccounts).where(eq(bankAccounts.id, accountId)).limit(1);
  if (account.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Account not found" });
  }

  if (account[0].balance < amount) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Insufficient balance" });
  }

  const newBalance = account[0].balance - amount;
  await db.update(bankAccounts).set({ balance: newBalance }).where(eq(bankAccounts.id, accountId));

  // Log transaction
  await db.insert(transactions).values({
    fromUserId: account[0].userId,
    fromAccountId: accountId,
    amount,
    transactionType: "withdrawal",
    description,
    status: "completed",
  });

  return {
    success: true,
    newBalance,
  };
}

export async function teacherDepositToStudent(
  teacherId: number,
  studentAccountId: number,
  amount: number,
  description: string = "Teacher deposit"
) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  if (amount <= 0) {
    throw new TRPCError({ code: "BAD_REQUEST", message: "Amount must be greater than zero" });
  }

  const account = await db.select().from(bankAccounts).where(eq(bankAccounts.id, studentAccountId)).limit(1);
  if (account.length === 0) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Student account not found" });
  }

  const newBalance = account[0].balance + amount;
  await db.update(bankAccounts).set({ balance: newBalance }).where(eq(bankAccounts.id, studentAccountId));

  // Log transaction
  await db.insert(transactions).values({
    fromUserId: teacherId,
    toUserId: account[0].userId,
    toAccountId: studentAccountId,
    amount,
    transactionType: "teacher_deposit",
    description,
    status: "completed",
  });

  return {
    success: true,
    newBalance,
  };
}
