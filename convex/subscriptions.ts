import { v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { ConvexError } from "convex/values";
import type { Id } from "./_generated/dataModel.d.ts";

const PLANS = {
  weekly: { price: 29, durationDays: 7 },
  monthly: { price: 59, durationDays: 30 },
} as const;

async function getAuthUserQuery(ctx: QueryCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  return ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
}

async function getAuthUserMutation(ctx: MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError({ message: "غير مسجل الدخول", code: "UNAUTHENTICATED" });
  const user = await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
  if (!user) throw new ConvexError({ message: "المستخدم غير موجود", code: "NOT_FOUND" });
  return user;
}

/* ── Submit subscription request ── */
export const submitSubscription = mutation({
  args: {
    plan: v.union(v.literal("weekly"), v.literal("monthly")),
    receiptStorageId: v.optional(v.string()),
    receiptUrl: v.optional(v.string()),
    notes: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<Id<"subscriptions">> => {
    const me = await getAuthUserMutation(ctx);
    const price = PLANS[args.plan].price;

    // Cancel any previous pending subscription
    const existing = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();
    for (const sub of existing) {
      if (sub.status === "pending") {
        await ctx.db.patch(sub._id, { status: "rejected", rejectionReason: "تم إرسال طلب جديد" });
      }
    }

    const subId = await ctx.db.insert("subscriptions", {
      userId: me._id,
      plan: args.plan,
      price,
      status: "pending",
      receiptStorageId: args.receiptStorageId,
      receiptUrl: args.receiptUrl,
      submittedAt: new Date().toISOString(),
      notes: args.notes,
    });
    return subId;
  },
});

/* ── Get my active subscription ── */
export const getMySubscription = query({
  args: {},
  handler: async (ctx) => {
    const me = await getAuthUserQuery(ctx);
    if (!me) return null;
    const subs = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .collect();
    // Return active or pending
    const active = subs.find((s) => s.status === "approved");
    const pending = subs.find((s) => s.status === "pending");
    return active ?? pending ?? (subs.length > 0 ? subs[subs.length - 1] : null);
  },
});

/* ── Get my subscription history ── */
export const getMySubscriptionHistory = query({
  args: {},
  handler: async (ctx) => {
    const me = await getAuthUserQuery(ctx);
    if (!me) return [];
    return ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", me._id))
      .order("desc")
      .take(20);
  },
});

/* ── Admin: get all pending subscriptions ── */
export const getPendingSubscriptions = query({
  args: {},
  handler: async (ctx) => {
    const subs = await ctx.db
      .query("subscriptions")
      .withIndex("by_status", (q) => q.eq("status", "pending"))
      .order("asc")
      .take(50);
    return Promise.all(
      subs.map(async (s) => {
        const user = await ctx.db.get(s.userId);
        return { ...s, userName: user?.name ?? "مجهول", userEmail: user?.email };
      })
    );
  },
});

/* ── Admin: get all subscriptions ── */
export const getAllSubscriptions = query({
  args: {},
  handler: async (ctx) => {
    const subs = await ctx.db.query("subscriptions").order("desc").take(100);
    return Promise.all(
      subs.map(async (s) => {
        const user = await ctx.db.get(s.userId);
        return { ...s, userName: user?.name ?? "مجهول", userEmail: user?.email };
      })
    );
  },
});

/* ── Admin: approve subscription ── */
export const approveSubscription = mutation({
  args: { subscriptionId: v.id("subscriptions") },
  handler: async (ctx, args): Promise<void> => {
    const sub = await ctx.db.get(args.subscriptionId);
    if (!sub) throw new ConvexError({ message: "الاشتراك غير موجود", code: "NOT_FOUND" });
    const durationDays = PLANS[sub.plan].durationDays;
    const expiresAt = new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000).toISOString();
    await ctx.db.patch(args.subscriptionId, {
      status: "approved",
      reviewedAt: new Date().toISOString(),
      expiresAt,
    });
    // Mark user as featured subscriber
    await ctx.db.patch(sub.userId, { isVerified: true } as Parameters<typeof ctx.db.patch<"users">>[1]);
  },
});

/* ── Admin: reject subscription ── */
export const rejectSubscription = mutation({
  args: {
    subscriptionId: v.id("subscriptions"),
    reason: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<void> => {
    await ctx.db.patch(args.subscriptionId, {
      status: "rejected",
      reviewedAt: new Date().toISOString(),
      rejectionReason: args.reason ?? "لم يتم قبول الطلب",
    });
  },
});

/* ── Generate upload URL for receipt ── */
export const generateReceiptUploadUrl = mutation({
  args: {},
  handler: async (ctx): Promise<string> => {
    return ctx.storage.generateUploadUrl();
  },
});

/* ── Get receipt file URL ── */
export const getReceiptUrl = query({
  args: { storageId: v.string() },
  handler: async (ctx, args) => {
    return ctx.storage.getUrl(args.storageId as Id<"_storage">);
  },
});
