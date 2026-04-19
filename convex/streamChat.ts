import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel.d.ts";

/* ── Send a stream chat message ── */
export const sendStreamMessage = mutation({
  args: {
    streamId: v.id("liveStreams"),
    text: v.string(),
  },
  handler: async (ctx, args): Promise<void> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return;
    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) return;

    await ctx.db.insert("streamMessages", {
      streamId: args.streamId,
      senderId: me._id,
      senderName: me.name ?? identity.name ?? "مشارك",
      text: args.text,
      createdAt: new Date().toISOString(),
    });
  },
});

/* ── Get stream chat messages (last 100) ── */
export const getStreamMessages = query({
  args: { streamId: v.id("liveStreams") },
  handler: async (ctx, args) => {
    const msgs = await ctx.db
      .query("streamMessages")
      .withIndex("by_stream_created", (q) => q.eq("streamId", args.streamId))
      .order("asc")
      .take(100);

    const identity = await ctx.auth.getUserIdentity();
    const me = identity
      ? await ctx.db
          .query("users")
          .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
          .unique()
      : null;

    return msgs.map((msg) => ({
      ...msg,
      fromMe: me ? msg.senderId === me._id : false,
    }));
  },
});

/* ── Get or create a live stream record ── */
export const getOrCreateStream = mutation({
  args: { channelName: v.string(), title: v.string(), category: v.string() },
  handler: async (ctx, args): Promise<Id<"liveStreams">> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("UNAUTHENTICATED");
    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) throw new Error("NOT_FOUND");

    // Find existing live stream by this host on this channel
    const existing = await ctx.db
      .query("liveStreams")
      .withIndex("by_host", (q) => q.eq("hostId", me._id))
      .collect();
    const live = existing.find((s) => s.channelName === args.channelName && s.status === "live");
    if (live) return live._id;

    const streamId = await ctx.db.insert("liveStreams", {
      hostId: me._id,
      channelName: args.channelName,
      title: args.title,
      category: args.category,
      status: "live",
      viewerCount: 0,
      startedAt: new Date().toISOString(),
    });
    return streamId;
  },
});

/* ── End stream ── */
export const endStream = mutation({
  args: { streamId: v.id("liveStreams") },
  handler: async (ctx, args): Promise<void> => {
    await ctx.db.patch(args.streamId, {
      status: "ended",
      endedAt: new Date().toISOString(),
    });
  },
});

/* ── Get stream by channel name ── */
export const getStreamByChannel = query({
  args: { channelName: v.string() },
  handler: async (ctx, args) => {
    const streams = await ctx.db
      .query("liveStreams")
      .withIndex("by_status", (q) => q.eq("status", "live"))
      .collect();
    return streams.find((s) => s.channelName === args.channelName) ?? null;
  },
});
