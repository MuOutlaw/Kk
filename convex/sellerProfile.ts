import { query } from "./_generated/server";
import { v } from "convex/values";

// الملف الشخصي العام للبائع
export const getPublicProfile = query({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const user = await ctx.db.get(args.userId);
    if (!user) return null;

    // إعلانات البائع النشطة
    const ads = await ctx.db
      .query("ads")
      .withIndex("by_seller", (q) => q.eq("sellerId", args.userId))
      .collect();

    const activeAds = ads.filter((a) => a.status === "active");
    const soldAds = ads.filter((a) => a.status === "sold");

    // بيانات الاشتراك (هل هو تاجر مميز؟)
    const subscription = await ctx.db
      .query("subscriptions")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .order("desc")
      .first();

    const isPremium =
      subscription?.status === "approved" &&
      subscription.expiresAt !== undefined &&
      subscription.expiresAt > new Date().toISOString();

    // عدد البثوث المباشرة
    const streams = await ctx.db
      .query("liveStreams")
      .withIndex("by_host", (q) => q.eq("hostId", args.userId))
      .collect();

    const memberSince = new Date(user._creationTime);
    const yearsAgo = new Date().getFullYear() - memberSince.getFullYear();

    return {
      _id: user._id,
      name: user.name ?? "بائع",
      city: user.city,
      bio: user.bio,
      phone: user.phone,
      isVerified: user.isVerified ?? false,
      verificationStatus: user.verificationStatus ?? "unverified",
      isPremium,
      stats: {
        adsCount: activeAds.length,
        soldCount: soldAds.length,
        streamsCount: streams.length,
        memberYears: yearsAgo > 0 ? `${yearsAgo} سنة` : "أقل من سنة",
      },
      recentAds: activeAds.slice(0, 8),
    };
  },
});
