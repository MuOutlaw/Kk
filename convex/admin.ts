import { query, mutation } from "./_generated/server";
import { v, ConvexError } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel.d.ts";
import type { MutationCtx, QueryCtx } from "./_generated/server";

// Helper: get current user (no admin check — used internally)
async function getCurrentUser(ctx: QueryCtx | MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
  const user = await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
  if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
  return user;
}

export const getStats = query({
  args: {},
  handler: async (ctx) => {
    const [
      allUsers,
      allAuctions,
      allBids,
      allStreams,
      pendingVerifications,
    ] = await Promise.all([
      ctx.db.query("users").collect(),
      ctx.db.query("auctions").collect(),
      ctx.db.query("bids").collect(),
      ctx.db.query("liveStreams").collect(),
      ctx.db.query("users").filter((q) => q.eq(q.field("verificationStatus"), "pending")).collect(),
    ]);

    const liveAuctions = allAuctions.filter((a) => a.status === "live").length;
    const endedAuctions = allAuctions.filter((a) => a.status === "ended").length;
    const activeStreams = allStreams.filter((s) => s.status === "live").length;
    const verifiedUsers = allUsers.filter((u) => u.isVerified).length;

    // New users today
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);
    const newUsersToday = allUsers.filter(
      (u) => new Date(u._creationTime) >= todayStart
    ).length;

    // Total bid volume
    const totalBidVolume = allBids.reduce((sum, b) => sum + b.amount, 0);

    return {
      totalUsers: allUsers.length,
      verifiedUsers,
      newUsersToday,
      totalAuctions: allAuctions.length,
      liveAuctions,
      endedAuctions,
      totalBids: allBids.length,
      totalBidVolume,
      activeStreams,
      pendingVerifications: pendingVerifications.length,
    };
  },
});

export const getRecentUsers = query({
  args: {},
  handler: async (ctx): Promise<Doc<"users">[]> => {
    return await ctx.db.query("users").order("desc").take(10);
  },
});

export const getRecentAuctions = query({
  args: {},
  handler: async (
    ctx
  ): Promise<(Doc<"auctions"> & { sellerName: string })[]> => {
    const auctions = await ctx.db.query("auctions").order("desc").take(10);
    return await Promise.all(
      auctions.map(async (a) => {
        const seller = await ctx.db.get(a.sellerId);
        return { ...a, sellerName: seller?.name ?? "مجهول" };
      })
    );
  },
});

export const getAllUsers = query({
  args: {},
  handler: async (ctx): Promise<Doc<"users">[]> => {
    return await ctx.db.query("users").order("desc").take(100);
  },
});

export const getPendingVerifications = query({
  args: {},
  handler: async (ctx): Promise<Doc<"users">[]> => {
    return await ctx.db
      .query("users")
      .filter((q) => q.eq(q.field("verificationStatus"), "pending"))
      .collect();
  },
});

export const approveVerification = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    await getCurrentUser(ctx);
    await ctx.db.patch(args.userId, {
      isVerified: true,
      verificationStatus: "verified",
    });
  },
});

export const rejectVerification = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    await getCurrentUser(ctx);
    await ctx.db.patch(args.userId, {
      verificationStatus: "rejected",
    });
  },
});

export const endAuction = mutation({
  args: { auctionId: v.id("auctions") },
  handler: async (ctx, args) => {
    await getCurrentUser(ctx);
    await ctx.db.patch(args.auctionId, { status: "ended" });
  },
});
