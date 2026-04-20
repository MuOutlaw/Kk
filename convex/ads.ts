import { query, mutation } from "./_generated/server";
import { v, ConvexError } from "convex/values";

export const list = query({
  args: {
    category: v.optional(v.string()),
    city: v.optional(v.string()),
    adType: v.optional(v.union(v.literal("sale"), v.literal("auction"), v.literal("rent"))),
    priceMin: v.optional(v.number()),
    priceMax: v.optional(v.number()),
    featuredOnly: v.optional(v.boolean()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const ads = await ctx.db.query("ads").withIndex("by_status", (q) => q.eq("status", "active")).order("desc").take(args.limit ?? 100);

    let filtered = ads;
    if (args.category) filtered = filtered.filter((a) => a.category === args.category);
    if (args.city) filtered = filtered.filter((a) => a.city === args.city);
    if (args.adType) filtered = filtered.filter((a) => a.adType === args.adType);
    if (args.featuredOnly) filtered = filtered.filter((a) => a.featured);
    if (args.priceMin !== undefined) {
      filtered = filtered.filter((a) => {
        const p = a.price ?? a.startingBid ?? 0;
        return p >= (args.priceMin ?? 0);
      });
    }
    if (args.priceMax !== undefined) {
      filtered = filtered.filter((a) => {
        const p = a.price ?? a.startingBid ?? 0;
        return p <= (args.priceMax ?? Infinity);
      });
    }

    return await Promise.all(
      filtered.map(async (ad) => {
        const seller = await ctx.db.get(ad.sellerId);
        return { ...ad, sellerName: seller?.name ?? "بائع" };
      })
    );
  },
});

export const search = query({
  args: {
    query: v.string(),
    category: v.optional(v.string()),
    city: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    if (!args.query.trim()) return [];
    let q = ctx.db.query("ads").withSearchIndex("search_title", (q) => {
      let sq = q.search("title", args.query).eq("status", "active");
      if (args.category) sq = sq.eq("category", args.category);
      if (args.city) sq = sq.eq("city", args.city);
      return sq;
    });
    const results = await q.take(args.limit ?? 30);
    return Promise.all(results.map(async (ad) => {
      const seller = await ctx.db.get(ad.sellerId);
      return { ...ad, sellerName: seller?.name ?? "بائع" };
    }));
  },
});

export const getById = query({
  args: { adId: v.id("ads") },
  handler: async (ctx, args) => {
    const ad = await ctx.db.get(args.adId);
    if (!ad) return null;
    const seller = await ctx.db.get(ad.sellerId);
    return { ...ad, seller };
  },
});

export const getMyAds = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) return [];
    return ctx.db.query("ads").withIndex("by_seller", (q) => q.eq("sellerId", user._id)).order("desc").collect();
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    category: v.string(),
    subCategory: v.optional(v.string()),
    breed: v.optional(v.string()),
    age: v.optional(v.string()),
    ageUnit: v.optional(v.string()),
    weight: v.optional(v.string()),
    gender: v.string(),
    quantity: v.number(),
    healthCertified: v.boolean(),
    adType: v.union(v.literal("sale"), v.literal("auction"), v.literal("rent")),
    price: v.optional(v.number()),
    negotiable: v.optional(v.boolean()),
    startingBid: v.optional(v.number()),
    auctionDuration: v.optional(v.string()),
    city: v.string(),
    district: v.optional(v.string()),
    deliveryAvailable: v.boolean(),
    phone: v.string(),
    whatsapp: v.boolean(),
    featured: v.boolean(),
    images: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ message: "يجب تسجيل الدخول أولاً", code: "UNAUTHENTICATED" });

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ message: "المستخدم غير موجود", code: "NOT_FOUND" });

    return ctx.db.insert("ads", {
      ...args,
      sellerId: user._id,
      status: "active",
      views: 0,
      inquiries: 0,
    });
  },
});

export const toggleSave = mutation({
  args: { adId: v.id("ads") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ message: "يجب تسجيل الدخول أولاً", code: "UNAUTHENTICATED" });
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ message: "المستخدم غير موجود", code: "NOT_FOUND" });

    const existing = await ctx.db
      .query("savedAds")
      .withIndex("by_user_and_ad", (q) => q.eq("userId", user._id).eq("adId", args.adId))
      .unique();

    if (existing) {
      await ctx.db.delete(existing._id);
      return false;
    } else {
      await ctx.db.insert("savedAds", { userId: user._id, adId: args.adId });
      return true;
    }
  },
});

export const getSavedAds = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) return [];

    const saved = await ctx.db.query("savedAds").withIndex("by_user", (q) => q.eq("userId", user._id)).collect();
    return Promise.all(saved.map(async (s) => {
      const ad = await ctx.db.get(s.adId);
      return ad ? { ...ad, savedId: s._id } : null;
    })).then((r) => r.filter(Boolean));
  },
});

export const isSaved = query({
  args: { adId: v.id("ads") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return false;
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) return false;
    const existing = await ctx.db
      .query("savedAds")
      .withIndex("by_user_and_ad", (q) => q.eq("userId", user._id).eq("adId", args.adId))
      .unique();
    return !!existing;
  },
});

export const update = mutation({
  args: {
    adId: v.id("ads"),
    title: v.string(),
    description: v.optional(v.string()),
    category: v.string(),
    subCategory: v.optional(v.string()),
    breed: v.optional(v.string()),
    age: v.optional(v.string()),
    ageUnit: v.optional(v.string()),
    weight: v.optional(v.string()),
    gender: v.string(),
    quantity: v.number(),
    healthCertified: v.boolean(),
    adType: v.union(v.literal("sale"), v.literal("auction"), v.literal("rent")),
    price: v.optional(v.number()),
    negotiable: v.optional(v.boolean()),
    startingBid: v.optional(v.number()),
    auctionDuration: v.optional(v.string()),
    city: v.string(),
    district: v.optional(v.string()),
    deliveryAvailable: v.boolean(),
    phone: v.string(),
    whatsapp: v.boolean(),
    featured: v.boolean(),
    images: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ message: "يجب تسجيل الدخول", code: "UNAUTHENTICATED" });
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ message: "المستخدم غير موجود", code: "NOT_FOUND" });
    const ad = await ctx.db.get(args.adId);
    if (!ad) throw new ConvexError({ message: "الإعلان غير موجود", code: "NOT_FOUND" });
    if (ad.sellerId !== user._id) throw new ConvexError({ message: "غير مصرح لك بتعديل هذا الإعلان", code: "FORBIDDEN" });
    const { adId, ...rest } = args;
    await ctx.db.patch(adId, rest);
  },
});

export const deleteAd = mutation({
  args: { adId: v.id("ads") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ message: "يجب تسجيل الدخول", code: "UNAUTHENTICATED" });
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ message: "المستخدم غير موجود", code: "NOT_FOUND" });
    const ad = await ctx.db.get(args.adId);
    if (!ad) throw new ConvexError({ message: "الإعلان غير موجود", code: "NOT_FOUND" });
    if (ad.sellerId !== user._id) throw new ConvexError({ message: "غير مصرح لك بحذف هذا الإعلان", code: "FORBIDDEN" });
    await ctx.db.delete(args.adId);
  },
});

export const updateStatus = mutation({
  args: {
    adId: v.id("ads"),
    status: v.union(v.literal("active"), v.literal("pending"), v.literal("expired"), v.literal("sold")),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ message: "يجب تسجيل الدخول", code: "UNAUTHENTICATED" });
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ message: "المستخدم غير موجود", code: "NOT_FOUND" });
    const ad = await ctx.db.get(args.adId);
    if (!ad) throw new ConvexError({ message: "الإعلان غير موجود", code: "NOT_FOUND" });
    if (ad.sellerId !== user._id) throw new ConvexError({ message: "غير مصرح لك", code: "FORBIDDEN" });
    await ctx.db.patch(args.adId, { status: args.status });
  },
});

export const incrementView = mutation({
  args: { adId: v.id("ads") },
  handler: async (ctx, args) => {
    const ad = await ctx.db.get(args.adId);
    if (ad) await ctx.db.patch(args.adId, { views: ad.views + 1 });
  },
});
