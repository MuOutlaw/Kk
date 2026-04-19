import { mutation } from "../_generated/server";
import { v } from "convex/values";

export const upsertVerification = mutation({
  args: {
    phone: v.string(),
    otpHash: v.string(),
    context: v.union(v.literal("register"), v.literal("live_start")),
    expiresAt: v.string(),
    lastSentAt: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("otpVerifications")
      .withIndex("by_phone", (q) => q.eq("phone", args.phone))
      .first();

    if (existing) {
      await ctx.db.patch(existing._id, {
        otpHash: args.otpHash,
        context: args.context,
        expiresAt: args.expiresAt,
        lastSentAt: args.lastSentAt,
        attempts: 0,
        verified: false,
      });
    } else {
      await ctx.db.insert("otpVerifications", {
        phone: args.phone,
        otpHash: args.otpHash,
        context: args.context,
        expiresAt: args.expiresAt,
        lastSentAt: args.lastSentAt,
        attempts: 0,
        verified: false,
      });
    }
  },
});

export const incrementAttempts = mutation({
  args: { phone: v.string() },
  handler: async (ctx, args) => {
    const record = await ctx.db
      .query("otpVerifications")
      .withIndex("by_phone", (q) => q.eq("phone", args.phone))
      .first();
    if (record) {
      await ctx.db.patch(record._id, { attempts: record.attempts + 1 });
    }
  },
});

export const deleteVerification = mutation({
  args: { phone: v.string() },
  handler: async (ctx, args) => {
    const record = await ctx.db
      .query("otpVerifications")
      .withIndex("by_phone", (q) => q.eq("phone", args.phone))
      .first();
    if (record) {
      await ctx.db.delete(record._id);
    }
  },
});

export const activateUserAccount = mutation({
  args: { tokenIdentifier: v.string(), phone: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", args.tokenIdentifier))
      .first();
    if (user) {
      await ctx.db.patch(user._id, {
        isVerified: true,
        verificationStatus: "verified",
      });
    }
  },
});
