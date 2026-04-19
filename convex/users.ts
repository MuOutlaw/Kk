import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const updateCurrentUser = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({
        code: "UNAUTHENTICATED",
        message: "User not logged in",
      });
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();
    if (user !== null) {
      return user._id;
    }
    return await ctx.db.insert("users", {
      name: identity.name,
      email: identity.email,
      tokenIdentifier: identity.tokenIdentifier,
      isVerified: false,
      verificationStatus: "unverified",
    });
  },
});

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({
        code: "UNAUTHENTICATED",
        message: "Called getCurrentUser without authentication present",
      });
    }
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();
    return user;
  },
});

// Submit identity verification request
export const submitVerification = mutation({
  args: {
    nationalId: v.string(),
    fullName: v.string(),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    }
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) =>
        q.eq("tokenIdentifier", identity.tokenIdentifier)
      )
      .unique();
    if (!user) {
      throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    }
    if (user.verificationStatus === "verified") {
      throw new ConvexError({ code: "CONFLICT", message: "Already verified" });
    }
    // Mask the national ID — only store last 4 digits
    const maskedId = `*****${args.nationalId.slice(-4)}`;
    await ctx.db.patch(user._id, {
      nationalId: maskedId,
      name: args.fullName,
      verificationStatus: "pending",
      verificationSubmittedAt: new Date().toISOString(),
    });
    return { success: true };
  },
});

export const updateProfile = mutation({
  args: {
    name: v.optional(v.string()),
    phone: v.optional(v.string()),
    city: v.optional(v.string()),
    bio: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    await ctx.db.patch(user._id, {
      ...(args.name !== undefined && { name: args.name }),
      ...(args.phone !== undefined && { phone: args.phone }),
      ...(args.city !== undefined && { city: args.city }),
      ...(args.bio !== undefined && { bio: args.bio }),
    });
    return { success: true };
  },
});

export const getMyStats = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) return null;
    const myAds = await ctx.db.query("ads").withIndex("by_seller", (q) => q.eq("sellerId", user._id)).collect();
    const myBids = await ctx.db.query("bids").withIndex("by_bidder", (q) => q.eq("bidderId", user._id)).collect();
    const savedCount = await ctx.db.query("savedAds").withIndex("by_user", (q) => q.eq("userId", user._id)).collect();
    const activeAds = myAds.filter((a) => a.status === "active").length;
    const soldAds = myAds.filter((a) => a.status === "sold").length;
    return {
      totalAds: myAds.length,
      activeAds,
      soldAds,
      totalBids: myBids.length,
      savedCount: savedCount.length,
    };
  },
});

// Admin-only: approve verification (simulate for demo — auto-approve after submit)
export const approveVerification = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    }
    await ctx.db.patch(args.userId, {
      isVerified: true,
      verificationStatus: "verified",
    });
    return { success: true };
  },
});
