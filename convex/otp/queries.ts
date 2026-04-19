import { query } from "../_generated/server";
import { v } from "convex/values";

export const getVerification = query({
  args: { phone: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("otpVerifications")
      .withIndex("by_phone", (q) => q.eq("phone", args.phone))
      .first();
  },
});
