import { query, mutation } from "./_generated/server";
import { v, ConvexError } from "convex/values";

// جلب تقييمات بائع معين مع بيانات المقيّمين
export const getBySeller = query({
  args: { sellerId: v.id("users") },
  handler: async (ctx, args) => {
    const reviews = await ctx.db
      .query("reviews")
      .withIndex("by_seller", (q) => q.eq("sellerId", args.sellerId))
      .order("desc")
      .take(50);

    return Promise.all(
      reviews.map(async (r) => {
        const reviewer = await ctx.db.get(r.reviewerId);
        return {
          ...r,
          reviewerName: reviewer?.name ?? "مستخدم",
          reviewerInitials: reviewer?.name?.charAt(0) ?? "م",
        };
      })
    );
  },
});

// ملخص تقييمات البائع (متوسط + توزيع)
export const getSummary = query({
  args: { sellerId: v.id("users") },
  handler: async (ctx, args) => {
    const reviews = await ctx.db
      .query("reviews")
      .withIndex("by_seller", (q) => q.eq("sellerId", args.sellerId))
      .collect();

    if (reviews.length === 0) {
      return { average: 0, total: 0, distribution: [0, 0, 0, 0, 0] };
    }

    const distribution = [0, 0, 0, 0, 0]; // index 0 = 1 star, index 4 = 5 stars
    let sum = 0;
    for (const r of reviews) {
      sum += r.rating;
      distribution[r.rating - 1]++;
    }

    return {
      average: Math.round((sum / reviews.length) * 10) / 10,
      total: reviews.length,
      distribution,
    };
  },
});

// هل قيّم المستخدم هذا البائع من قبل؟
export const hasReviewed = query({
  args: { sellerId: v.id("users") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return false;
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) return false;

    const existing = await ctx.db
      .query("reviews")
      .withIndex("by_seller_reviewer", (q) =>
        q.eq("sellerId", args.sellerId).eq("reviewerId", user._id)
      )
      .first();
    return !!existing;
  },
});

// إضافة تقييم جديد
export const addReview = mutation({
  args: {
    sellerId: v.id("users"),
    adId: v.optional(v.id("ads")),
    rating: v.number(),
    comment: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ message: "يجب تسجيل الدخول", code: "UNAUTHENTICATED" });

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ message: "المستخدم غير موجود", code: "NOT_FOUND" });

    if (user._id === args.sellerId) {
      throw new ConvexError({ message: "لا يمكنك تقييم نفسك", code: "BAD_REQUEST" });
    }

    if (args.rating < 1 || args.rating > 5) {
      throw new ConvexError({ message: "التقييم يجب أن يكون بين 1 و 5", code: "BAD_REQUEST" });
    }

    // منع التقييم المكرر
    const existing = await ctx.db
      .query("reviews")
      .withIndex("by_seller_reviewer", (q) =>
        q.eq("sellerId", args.sellerId).eq("reviewerId", user._id)
      )
      .first();
    if (existing) {
      throw new ConvexError({ message: "لقد قيّمت هذا البائع سابقاً", code: "CONFLICT" });
    }

    await ctx.db.insert("reviews", {
      reviewerId: user._id,
      sellerId: args.sellerId,
      adId: args.adId,
      rating: args.rating,
      comment: args.comment,
      createdAt: new Date().toISOString(),
    });
  },
});
