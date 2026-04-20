import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel";

// Start a new live stream (verified users only)
export const startStream = mutation({
  args: {
    title: v.string(),
    category: v.string(),
    description: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<{ streamId: Id<"liveStreams">; channelName: string }> => {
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
    if (!user.isVerified || user.verificationStatus !== "verified") {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "يجب التحقق من الهوية أولاً لبدء البث المباشر",
      });
    }
    // Generate unique channel name
    const channelName = `alsafat_${user._id}_${Date.now()}`;
    const streamId = await ctx.db.insert("liveStreams", {
      hostId: user._id,
      channelName,
      title: args.title,
      category: args.category,
      description: args.description,
      status: "live",
      viewerCount: 0,
      startedAt: new Date().toISOString(),
    });
    return { streamId, channelName };
  },
});

// End a live stream with stats
export const endStream = mutation({
  args: {
    streamId: v.id("liveStreams"),
    totalBids: v.optional(v.number()),
    totalBidAmount: v.optional(v.number()),
    winnerId: v.optional(v.id("users")),
    winnerName: v.optional(v.string()),
    winningAmount: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    }
    const stream = await ctx.db.get(args.streamId);
    if (!stream) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Stream not found" });
    }
    await ctx.db.patch(args.streamId, {
      status: "ended",
      endedAt: new Date().toISOString(),
      totalBids: args.totalBids,
      totalBidAmount: args.totalBidAmount,
      winnerId: args.winnerId,
      winnerName: args.winnerName,
      winningAmount: args.winningAmount,
    });
    return { success: true };
  },
});

// Get all live streams
export const getLiveStreams = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("liveStreams")
      .withIndex("by_status", (q) => q.eq("status", "live"))
      .collect();
  },
});

// Get stream by ID
export const getStream = query({
  args: { streamId: v.id("liveStreams") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.streamId);
  },
});

// Update viewer count and track peak
export const updateViewerCount = mutation({
  args: { streamId: v.id("liveStreams"), delta: v.number() },
  handler: async (ctx, args) => {
    const stream = await ctx.db.get(args.streamId);
    if (!stream) return;
    const newCount = Math.max(0, stream.viewerCount + args.delta);
    const peak = Math.max(newCount, stream.peakViewerCount ?? 0);
    await ctx.db.patch(args.streamId, { viewerCount: newCount, peakViewerCount: peak });
  },
});

// Place a bid inside a live stream
export const placeLiveBid = mutation({
  args: {
    streamId: v.id("liveStreams"),
    amount: v.number(),
    currentHighest: v.number(),
  },
  handler: async (
    ctx,
    args
  ): Promise<{ success: true; newHighest: number; bidderName: string }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity)
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "يجب تسجيل الدخول للمزايدة" });

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "المستخدم غير موجود" });

    // يجب توثيق OTP
    if (!user.isVerified || user.verificationStatus !== "verified") {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "يجب توثيق حسابك بـ OTP قبل المزايدة",
      });
    }

    // يجب الموافقة على عقد الالتزام
    const contract = await ctx.db
      .query("commitmentContracts")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .first();
    if (!contract) {
      throw new ConvexError({
        code: "FORBIDDEN",
        message: "يجب الموافقة على عقد الالتزام أولاً",
      });
    }

    const stream = await ctx.db.get(args.streamId);
    if (!stream || stream.status !== "live") {
      throw new ConvexError({ code: "BAD_REQUEST", message: "البث غير نشط" });
    }

    if (stream.hostId === user._id) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "لا يمكن المزايدة على بثك الخاص" });
    }

    if (args.amount <= args.currentHighest) {
      throw new ConvexError({
        code: "BAD_REQUEST",
        message: `يجب أن يكون العرض أعلى من ${args.currentHighest.toLocaleString("ar-SA")} ر.س`,
      });
    }

    // تحديث إحصائيات البث
    const currentBids = stream.totalBids ?? 0;
    const currentBidAmount = stream.totalBidAmount ?? 0;
    await ctx.db.patch(args.streamId, {
      totalBids: currentBids + 1,
      totalBidAmount: currentBidAmount + args.amount,
      winnerId: user._id,
      winnerName: user.name ?? "مزايد",
      winningAmount: args.amount,
    });

    return { success: true, newHighest: args.amount, bidderName: user.name ?? "مزايد" };
  },
});
