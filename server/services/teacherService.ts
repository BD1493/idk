import { TRPCError } from "@trpc/server";
import { getDb } from "../db";
import { teacherCodes, users } from "../../drizzle/schema";
import { eq } from "drizzle-orm";
import crypto from "crypto";

/**
 * Teacher Service - Handles teacher code generation and validation
 */

export async function generateTeacherCode(userId: number): Promise<string> {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  // Verify user is a teacher
  const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (user.length === 0 || user[0].role !== "teacher") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Only teachers can generate codes" });
  }

  // Generate a random code
  const code = crypto.randomBytes(6).toString("hex").toUpperCase();

  // Save to database
  await db.insert(teacherCodes).values({
    code,
    userId,
    isActive: true,
  });

  return code;
}

export async function validateTeacherCode(code: string): Promise<{ valid: boolean; userId?: number }> {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  const record = await db.select().from(teacherCodes).where(eq(teacherCodes.code, code)).limit(1);

  if (record.length === 0 || !record[0].isActive) {
    return { valid: false };
  }

  // Check if code has expired
  if (record[0].expiresAt && new Date(record[0].expiresAt) < new Date()) {
    return { valid: false };
  }

  return { valid: true, userId: record[0].userId };
}

export async function getTeacherCodes(userId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  // Verify user is a teacher
  const user = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (user.length === 0 || user[0].role !== "teacher") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Only teachers can view codes" });
  }

  return db.select().from(teacherCodes).where(eq(teacherCodes.userId, userId));
}

export async function deactivateTeacherCode(codeId: number, userId: number) {
  const db = await getDb();
  if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  // Verify ownership
  const code = await db.select().from(teacherCodes).where(eq(teacherCodes.id, codeId)).limit(1);
  if (code.length === 0 || code[0].userId !== userId) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Unauthorized" });
  }

  await db.update(teacherCodes).set({ isActive: false }).where(eq(teacherCodes.id, codeId));

  return { success: true };
}
