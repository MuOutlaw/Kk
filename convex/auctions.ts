import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel.d.ts";

// ── Queries ───────────────────────────────────────────────────────────────────

export const list = query({
  args: {
    status: v.optional(v.union(v.literal("upcoming"), v.literal("live"), v.literal("ended"))),
  },
  handler: async (ctx, args): Promise<Doc<"auctions">[]> => {
    if (args.status) {
      return await ctx.db
        .query("auctions")
        .withIndex("by_status", (q) => q.eq("status", args.status!))
        .order("desc")
        .take(50);
    }
    return await ctx.db.query("auctions").order("desc").take(50);
  },
});

export const get = query({
  args: { auctionId: v.id("auctions") },
  handler: async (ctx, args): Promise<Doc<"auctions"> | null> => {
    return await ctx.db.get(args.auctionId);
  },
});

export const getBids = query({
  args: { auctionId: v.id("auctions") },
  handler: async (
    ctx,
    args
  ): Promise<
    (Doc<"bids"> & { bidderName: string })[]
  > => {
    const bids = await ctx.db
      .query("bids")
      .withIndex("by_auction", (q) => q.eq("auctionId", args.auctionId))
      .order("desc")
      .take(30);

    return await Promise.all(
      bids.map(async (bid) => {
        const bidder = await ctx.db.get(bid.bidderId);
        return { ...bid, bidderName: bidder?.name ?? "مجهول" };
      })
    );
  },
});

export const getWithSeller = query({
  args: { auctionId: v.id("auctions") },
  handler: async (
    ctx,
    args
  ): Promise<(Doc<"auctions"> & { sellerName: string; sellerVerified: boolean }) | null> => {
    const auction = await ctx.db.get(args.auctionId);
    if (!auction) return null;
    const seller = await ctx.db.get(auction.sellerId);
    return {
      ...auction,
      sellerName: seller?.name ?? "بائع",
      sellerVerified: seller?.isVerified ?? false,
    };
  },
});

// ── Mutations ─────────────────────────────────────────────────────────────────

export const create = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    category: v.string(),
    animalType: v.string(),
    breed: v.optional(v.string()),
    age: v.optional(v.string()),
    location: v.string(),
    images: v.array(v.string()),
    startingBid: v.number(),
    minIncrement: v.number(),
    durationMinutes: v.number(),
  },
  handler: async (ctx, args): Promise<Id<"auctions">> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    const endsAt = new Date(Date.now() + args.durationMinutes * 60 * 1000).toISOString();
    return await ctx.db.insert("auctions", {
      sellerId: user._id,
      title: args.title,
      description: args.description,
      category: args.category,
      animalType: args.animalType,
      breed: args.breed,
      age: args.age,
      location: args.location,
      images: args.images,
      startingBid: args.startingBid,
      minIncrement: args.minIncrement,
      currentBid: args.startingBid,
      status: "live",
      endsAt,
      viewerCount: 0,
    });
  },
});

export const placeBid = mutation({
  args: {
    auctionId: v.id("auctions"),
    amount: v.number(),
  },
  handler: async (ctx, args): Promise<{ success: true; newBid: number }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "يجب تسجيل الدخول أولاً" });
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    const auction = await ctx.db.get(args.auctionId);
    if (!auction) throw new ConvexError({ code: "NOT_FOUND", message: "المزاد غير موجود" });
    if (auction.status !== "live") throw new ConvexError({ code: "BAD_REQUEST", message: "المزاد غير نشط" });

    const now = new Date();
    if (new Date(auction.endsAt) < now) {
      // auto-close expired auctions
      await ctx.db.patch(args.auctionId, { status: "ended" });
      throw new ConvexError({ code: "BAD_REQUEST", message: "انتهى وقت المزاد" });
    }

    if (auction.sellerId === user._id) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "لا يمكن المزايدة على مزادك الخاص" });
    }

    const minBid = auction.currentBid + auction.minIncrement;
    if (args.amount < minBid) {
      throw new ConvexError({
        code: "BAD_REQUEST",
        message: `يجب أن يكون العرض أكثر من ${minBid.toLocaleString("ar-SA")} ر.س`,
      });
    }

    // Record bid
    await ctx.db.insert("bids", {
      auctionId: args.auctionId,
      bidderId: user._id,
      amount: args.amount,
      createdAt: now.toISOString(),
    });

    // Update auction
    await ctx.db.patch(args.auctionId, {
      currentBid: args.amount,
      highestBidderId: user._id,
    });

    return { success: true, newBid: args.amount };
  },
});

export const endAuction = mutation({
  args: { auctionId: v.id("auctions") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    const auction = await ctx.db.get(args.auctionId);
    if (!auction) throw new ConvexError({ code: "NOT_FOUND", message: "Not found" });
    await ctx.db.patch(args.auctionId, { status: "ended" });
  },
});

export const seedDemo = mutation({
  args: {},
  handler: async (ctx): Promise<{ count: number }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });

    const demos: {
      title: string;
      animalType: string;
      breed: string;
      age: string;
      location: string;
      image: string;
      startingBid: number;
      durationMinutes: number;
    }[] = [
      {
        title: "أغنام نجدية أصيلة — 5 رؤوس",
        animalType: "أغنام",
        breed: "نجدية أصيلة",
        age: "2-3 سنوات",
        location: "الرياض",
        image: "https://images.unsplash.com/photo-1761299148204-8f04efdc92cd?w=800&q=80",
        startingBid: 3000,
        durationMinutes: 45,
      },
      {
        title: "جمل وضيحي نادر — فحل أصيل",
        animalType: "إبل",
        breed: "وضيحي",
        age: "4 سنوات",
        location: "القصيم",
        image: "https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?w=800&q=80",
        startingBid: 15000,
        durationMinutes: 90,
      },
      {
        title: "ماعز شامي أصيل — 3 رؤوس",
        animalType: "ماعز",
        breed: "شامي",
        age: "1-2 سنة",
        location: "جدة",
        image: "https://images.unsplash.com/photo-1567300486673-5b1135ffe944?w=800&q=80",
        startingBid: 4500,
        durationMinutes: 30,
      },
    ];

    for (const d of demos) {
      const endsAt = new Date(Date.now() + d.durationMinutes * 60 * 1000).toISOString();
      await ctx.db.insert("auctions", {
        sellerId: user._id,
        title: d.title,
        category: "مزاد مباشر",
        animalType: d.animalType,
        breed: d.breed,
        age: d.age,
        location: d.location,
        images: [d.image],
        startingBid: d.startingBid,
        minIncrement: 100,
        currentBid: d.startingBid,
        status: "live",
        endsAt,
        viewerCount: Math.floor(Math.random() * 400 + 50),
      });
    }
    return { count: demos.length };
  },
});

export const getMyBids = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) return [];

    const bids = await ctx.db
      .query("bids")
      .withIndex("by_bidder", (q) => q.eq("bidderId", user._id))
      .order("desc")
      .take(30);

    return Promise.all(bids.map(async (bid) => {
      const auction = await ctx.db.get(bid.auctionId);
      const isWinning = auction?.highestBidderId === user._id;
      return { bid, auction, isWinning };
    }));
  },
});
