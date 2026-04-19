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

// End a live stream
export const endStream = mutation({
  args: { streamId: v.id("liveStreams") },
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

// Update viewer count
export const updateViewerCount = mutation({
  args: { streamId: v.id("liveStreams"), delta: v.number() },
  handler: async (ctx, args) => {
    const stream = await ctx.db.get(args.streamId);
    if (!stream) return;
    const newCount = Math.max(0, stream.viewerCount + args.delta);
    await ctx.db.patch(args.streamId, { viewerCount: newCount });
  },
});
