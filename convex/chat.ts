import { v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import { ConvexError } from "convex/values";
import type { Id } from "./_generated/dataModel.d.ts";

/* ── helpers ── */
async function getAuthUser(ctx: MutationCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new ConvexError({ message: "غير مسجل الدخول", code: "UNAUTHENTICATED" });
  const user = await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
  if (!user) throw new ConvexError({ message: "المستخدم غير موجود", code: "NOT_FOUND" });
  return user;
}

/* ── Get or create conversation ── */
export const getOrCreateConversation = mutation({
  args: {
    otherUserId: v.id("users"),
    adId: v.optional(v.id("ads")),
    adTitle: v.optional(v.string()),
    adImage: v.optional(v.string()),
  },
  handler: async (ctx, args): Promise<Id<"conversations">> => {
    const me = await getAuthUser(ctx);

    // Look for existing conversation between the two users
    const existingConvs = await ctx.db
      .query("conversations")
      .collect();

    for (const conv of existingConvs) {
      if (
        conv.participantIds.includes(me._id) &&
        conv.participantIds.includes(args.otherUserId)
      ) {
        return conv._id;
      }
    }

    // Create new conversation
    const unreadCounts: Record<string, number> = {};
    unreadCounts[me._id] = 0;
    unreadCounts[args.otherUserId] = 0;

    const convId = await ctx.db.insert("conversations", {
      participantIds: [me._id, args.otherUserId],
      adId: args.adId,
      adTitle: args.adTitle,
      adImage: args.adImage,
      lastMessage: undefined,
      lastMessageAt: undefined,
      unreadCounts,
    });
    return convId;
  },
});

/* ── List my conversations ── */
export const listConversations = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) return [];

    const allConvs = await ctx.db.query("conversations").collect();
    const myConvs = allConvs.filter((c) => c.participantIds.includes(me._id));

    // Sort by lastMessageAt desc
    myConvs.sort((a, b) => {
      const ta = a.lastMessageAt ?? "";
      const tb = b.lastMessageAt ?? "";
      return tb.localeCompare(ta);
    });

    // Enrich with other participant info
    const enriched = await Promise.all(
      myConvs.map(async (conv) => {
        const otherId = conv.participantIds.find((id) => id !== me._id);
        const other = otherId ? await ctx.db.get(otherId) : null;
        const unread = conv.unreadCounts[me._id] ?? 0;
        return {
          ...conv,
          otherUser: other ? { _id: other._id, name: other.name ?? "مستخدم", email: other.email } : null,
          unread,
        };
      })
    );
    return enriched;
  },
});

/* ── Get messages in a conversation ── */
export const getMessages = query({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) return [];

    const conv = await ctx.db.get(args.conversationId);
    if (!conv || !conv.participantIds.includes(me._id)) return [];

    const messages = await ctx.db
      .query("messages")
      .withIndex("by_conversation_created", (q) =>
        q.eq("conversationId", args.conversationId)
      )
      .order("asc")
      .collect();

    const enriched = await Promise.all(
      messages.map(async (msg) => {
        const sender = await ctx.db.get(msg.senderId);
        return {
          ...msg,
          fromMe: msg.senderId === me._id,
          senderName: sender?.name ?? "مستخدم",
        };
      })
    );
    return enriched;
  },
});

/* ── Send a message ── */
export const sendMessage = mutation({
  args: {
    conversationId: v.id("conversations"),
    text: v.string(),
  },
  handler: async (ctx, args): Promise<void> => {
    const me = await getAuthUser(ctx);

    const conv = await ctx.db.get(args.conversationId);
    if (!conv || !conv.participantIds.includes(me._id)) {
      throw new ConvexError({ message: "غير مصرح", code: "FORBIDDEN" });
    }

    const now = new Date().toISOString();
    await ctx.db.insert("messages", {
      conversationId: args.conversationId,
      senderId: me._id,
      text: args.text,
      status: "sent",
      createdAt: now,
    });

    // Update conversation
    const newUnread: Record<string, number> = { ...conv.unreadCounts };
    for (const pid of conv.participantIds) {
      if (pid !== me._id) {
        newUnread[pid] = (newUnread[pid] ?? 0) + 1;
      }
    }
    await ctx.db.patch(args.conversationId, {
      lastMessage: args.text,
      lastMessageAt: now,
      unreadCounts: newUnread,
    });
  },
});

/* ── Mark conversation as read ── */
export const markAsRead = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args): Promise<void> => {
    const me = await getAuthUser(ctx);
    const conv = await ctx.db.get(args.conversationId);
    if (!conv) return;

    const newUnread: Record<string, number> = { ...conv.unreadCounts };
    newUnread[me._id] = 0;
    await ctx.db.patch(args.conversationId, { unreadCounts: newUnread });

    // Mark messages as read
    const msgs = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) => q.eq("conversationId", args.conversationId))
      .collect();
    for (const msg of msgs) {
      if (msg.senderId !== me._id && msg.status !== "read") {
        await ctx.db.patch(msg._id, { status: "read" });
      }
    }
  },
});

/* ── Get total unread message count ── */
export const totalUnreadCount = query({
  args: {},
  handler: async (ctx): Promise<number> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return 0;
    const me = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!me) return 0;

    const allConvs = await ctx.db.query("conversations").collect();
    const myConvs = allConvs.filter((c) => c.participantIds.includes(me._id));
    return myConvs.reduce((sum, c) => sum + (c.unreadCounts[me._id] ?? 0), 0);
  },
});
export const deleteConversation = mutation({
  args: { conversationId: v.id("conversations") },
  handler: async (ctx, args): Promise<void> => {
    const me = await getAuthUser(ctx);
    const conv = await ctx.db.get(args.conversationId);
    if (!conv || !conv.participantIds.includes(me._id)) {
      throw new ConvexError({ message: "غير مصرح", code: "FORBIDDEN" });
    }
    // Delete all messages
    const msgs = await ctx.db
      .query("messages")
      .withIndex("by_conversation", (q) => q.eq("conversationId", args.conversationId))
      .collect();
    for (const msg of msgs) {
      await ctx.db.delete(msg._id);
    }
    await ctx.db.delete(args.conversationId);
  },
});
