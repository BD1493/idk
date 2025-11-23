import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { getUserBankAccounts } from "./db";
import { transferMoney, depositToAccount, withdrawFromAccount, teacherDepositToStudent } from "./services/bankService";
import { generateTeacherCode, validateTeacherCode, getTeacherCodes, deactivateTeacherCode } from "./services/teacherService";
import { getStocks, getStockBySymbol, getUserPortfolio, buyStock, sellStock, updateStockPrice, initializeSampleStocks } from "./services/stockService";
import { createBusiness, getUserBusinesses, getBusinessById, createProduct, getBusinessProducts, getAllProducts, getProductById, purchaseProduct, getUserOrders, getBusinessSales } from "./services/businessService";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  bank: router({
    getAccounts: protectedProcedure.query(async ({ ctx }) => {
      const accounts = await getUserBankAccounts(ctx.user.id);
      return accounts.map((acc) => ({
        ...acc,
        balanceDisplay: (acc.balance / 100).toFixed(2),
      }));
    }),

    transfer: protectedProcedure
      .input(
        z.object({
          fromAccountId: z.number(),
          toAccountId: z.number(),
          amount: z.number().positive(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        return transferMoney(input.fromAccountId, input.toAccountId, input.amount, input.description);
      }),

    deposit: protectedProcedure
      .input(
        z.object({
          accountId: z.number(),
          amount: z.number().positive(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        return depositToAccount(input.accountId, input.amount, input.description);
      }),

    withdraw: protectedProcedure
      .input(
        z.object({
          accountId: z.number(),
          amount: z.number().positive(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ input }) => {
        return withdrawFromAccount(input.accountId, input.amount, input.description);
      }),
  }),

  teacher: router({
    generateCode: protectedProcedure.mutation(async ({ ctx }) => {
      const code = await generateTeacherCode(ctx.user.id);
      return { code };
    }),

    validateCode: publicProcedure
      .input(z.object({ code: z.string() }))
      .query(async ({ input }) => {
        return validateTeacherCode(input.code);
      }),

    getCodes: protectedProcedure.query(async ({ ctx }) => {
      return getTeacherCodes(ctx.user.id);
    }),

    deactivateCode: protectedProcedure
      .input(z.object({ codeId: z.number() }))
      .mutation(async ({ input, ctx }) => {
        return deactivateTeacherCode(input.codeId, ctx.user.id);
      }),

    depositToStudent: protectedProcedure
      .input(
        z.object({
          studentAccountId: z.number(),
          amount: z.number().positive(),
          description: z.string().optional(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return teacherDepositToStudent(ctx.user.id, input.studentAccountId, input.amount, input.description);
      }),
  }),

  stocks: router({
    getAll: publicProcedure.query(async () => {
      return getStocks(50);
    }),

    getBySymbol: publicProcedure
      .input(z.object({ symbol: z.string() }))
      .query(async ({ input }) => {
        return getStockBySymbol(input.symbol);
      }),

    getPortfolio: protectedProcedure.query(async ({ ctx }) => {
      return getUserPortfolio(ctx.user.id);
    }),

    buy: protectedProcedure
      .input(
        z.object({
          stockId: z.number(),
          quantity: z.number().positive(),
          checkingAccountId: z.number(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return buyStock(ctx.user.id, input.stockId, input.quantity, input.checkingAccountId);
      }),

    sell: protectedProcedure
      .input(
        z.object({
          stockId: z.number(),
          quantity: z.number().positive(),
          checkingAccountId: z.number(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return sellStock(ctx.user.id, input.stockId, input.quantity, input.checkingAccountId);
      }),

    updatePrice: protectedProcedure
      .input(
        z.object({
          symbol: z.string(),
          newPrice: z.number().positive(),
          dayHigh: z.number().optional(),
          dayLow: z.number().optional(),
          volume: z.number().optional(),
        })
      )
      .mutation(async ({ input }) => {
        return updateStockPrice(input.symbol, input.newPrice, input.dayHigh, input.dayLow, input.volume);
      }),

    initializeSamples: publicProcedure.mutation(async () => {
      return initializeSampleStocks();
    }),
  }),

  business: router({
    create: protectedProcedure
      .input(
        z.object({
          businessName: z.string(),
          description: z.string().optional(),
          businessAccountId: z.number(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return createBusiness(ctx.user.id, input.businessName, input.description || "", input.businessAccountId);
      }),

    getMyBusinesses: protectedProcedure.query(async ({ ctx }) => {
      return getUserBusinesses(ctx.user.id);
    }),

    getById: publicProcedure
      .input(z.object({ businessId: z.number() }))
      .query(async ({ input }) => {
        return getBusinessById(input.businessId);
      }),

    createProduct: protectedProcedure
      .input(
        z.object({
          businessId: z.number(),
          productName: z.string(),
          description: z.string().optional(),
          price: z.number().positive(),
          quantity: z.number().positive(),
        })
      )
      .mutation(async ({ input }) => {
        return createProduct(input.businessId, input.productName, input.description || "", input.price, input.quantity);
      }),

    getProducts: publicProcedure
      .input(z.object({ businessId: z.number() }))
      .query(async ({ input }) => {
        return getBusinessProducts(input.businessId);
      }),

    getAllProducts: publicProcedure.query(async () => {
      return getAllProducts(100);
    }),

    getProduct: publicProcedure
      .input(z.object({ productId: z.number() }))
      .query(async ({ input }) => {
        return getProductById(input.productId);
      }),

    purchase: protectedProcedure
      .input(
        z.object({
          productId: z.number(),
          quantity: z.number().positive(),
          buyerAccountId: z.number(),
        })
      )
      .mutation(async ({ input, ctx }) => {
        return purchaseProduct(ctx.user.id, input.productId, input.quantity, input.buyerAccountId);
      }),

    getMyOrders: protectedProcedure.query(async ({ ctx }) => {
      return getUserOrders(ctx.user.id);
    }),

    getSales: protectedProcedure
      .input(z.object({ businessId: z.number() }))
      .query(async ({ input }) => {
        return getBusinessSales(input.businessId);
      }),
  }),
});

export type AppRouter = typeof appRouter;
