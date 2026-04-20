import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc } from "./_generated/dataModel";

const CONTRACT_VERSION = "1.0";

// التحقق من موافقة المستخدم على عقد الالتزام
export const hasSignedContract = query({
  args: {},
  handler: async (ctx): Promise<boolean> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return false;
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) return false;

    const contract = await ctx.db
      .query("commitmentContracts")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();
    return contract !== null;
  },
});

// الموافقة على عقد الالتزام وتسجيلها
export const signContract = mutation({
  args: {},
  handler: async (ctx): Promise<{ success: true; contractId: string }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "يجب تسجيل الدخول أولاً" });
    }
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) {
      throw new ConvexError({ code: "NOT_FOUND", message: "المستخدم غير موجود" });
    }

    // تحقق إذا وقّع مسبقاً
    const existing = await ctx.db
      .query("commitmentContracts")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();

    if (existing) {
      return { success: true, contractId: existing._id };
    }

    const contractId = await ctx.db.insert("commitmentContracts", {
      userId: user._id,
      agreedAt: new Date().toISOString(),
      version: CONTRACT_VERSION,
    });

    return { success: true, contractId };
  },
});

// جلب تفاصيل العقد الموقّع
export const getMyContract = query({
  args: {},
  handler: async (ctx): Promise<Doc<"commitmentContracts"> | null> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) return null;
    return await ctx.db
      .query("commitmentContracts")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();
  },
});

// تسجيل عمولة منصة 5% بعد انتهاء المزاد
export const recordCommission = mutation({
  args: {
    streamId: v.optional(v.id("liveStreams")),
    auctionId: v.optional(v.id("auctions")),
    saleAmount: v.number(),
  },
  handler: async (ctx, args): Promise<void> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    const commissionRate = 0.05;
    await ctx.db.insert("commissions", {
      userId: user._id,
      streamId: args.streamId,
      auctionId: args.auctionId,
      saleAmount: args.saleAmount,
      commissionRate,
      commissionAmount: args.saleAmount * commissionRate,
      status: "pending",
      createdAt: new Date().toISOString(),
    });
  },
});

// جلب مستحقات التاجر للمنصة
export const getMyCommissions = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { total: 0, pending: 0, paid: 0, items: [] };
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) return { total: 0, pending: 0, paid: 0, items: [] };

    const items = await ctx.db
      .query("commissions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(20);

    const pending = items
      .filter((c) => c.status === "pending")
      .reduce((sum, c) => sum + c.commissionAmount, 0);
    const paid = items
      .filter((c) => c.status === "paid")
      .reduce((sum, c) => sum + c.commissionAmount, 0);

    return { total: pending + paid, pending, paid, items };
  },
});
