import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { Id } from "./_generated/dataModel.d.ts";

export const list = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args): Promise<{
    _id: Id<"notifications">;
    userId: Id<"users">;
    type: "bid" | "auction_won" | "auction_ended" | "new_message" | "verification" | "system";
    title: string;
    body: string;
    isRead: boolean;
    link?: string;
    createdAt: string;
    _creationTime: number;
  }[]> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) return [];
    return await ctx.db
      .query("notifications")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(args.limit ?? 50);
  },
});

export const unreadCount = query({
  args: {},
  handler: async (ctx): Promise<number> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return 0;
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) return 0;
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_user_and_read", (q) => q.eq("userId", user._id).eq("isRead", false))
      .collect();
    return unread.length;
  },
});

export const markAsRead = mutation({
  args: { notificationId: v.id("notifications") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    const notification = await ctx.db.get(args.notificationId);
    if (!notification || notification.userId !== user._id) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Not authorized" });
    }
    await ctx.db.patch(args.notificationId, { isRead: true });
  },
});

export const markAllAsRead = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    const unread = await ctx.db
      .query("notifications")
      .withIndex("by_user_and_read", (q) => q.eq("userId", user._id).eq("isRead", false))
      .collect();
    await Promise.all(unread.map((n) => ctx.db.patch(n._id, { isRead: true })));
  },
});

export const deleteNotification = mutation({
  args: { notificationId: v.id("notifications") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Not logged in" });
    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    const notification = await ctx.db.get(args.notificationId);
    if (!notification || notification.userId !== user._id) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Not authorized" });
    }
    await ctx.db.delete(args.notificationId);
  },
});

export const create = mutation({
  args: {
    userId: v.id("users"),
    type: v.union(
      v.literal("bid"),
      v.literal("auction_won"),
      v.literal("auction_ended"),
      v.literal("new_message"),
      v.literal("verification"),
      v.literal("system")
    ),
    title: v.string(),
    body: v.string(),
    link: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await ctx.db.insert("notifications", {
      userId: args.userId,
      type: args.type,
      title: args.title,
      body: args.body,
      isRead: false,
      link: args.link,
      createdAt: new Date().toISOString(),
    });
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
      type: "bid" | "auction_won" | "auction_ended" | "new_message" | "verification" | "system";
      title: string;
      body: string;
      link: string;
    }[] = [
      {
        type: "bid",
        title: "مزايدة جديدة على إعلانك",
        body: "قدّم محمد عرضاً بـ 5,200 ريال على ناقة البازل",
        link: "/auction/live",
      },
      {
        type: "auction_won",
        title: "فزت بالمزاد!",
        body: "تهانينا، فزت بمزاد الجمل الوضيحي بسعر 12,000 ريال",
        link: "/auction/live",
      },
      {
        type: "new_message",
        title: "رسالة جديدة",
        body: "أرسل إليك عبدالله رسالة: مهتم بالشراء، هل السعر قابل للتفاوض؟",
        link: "/messages",
      },
      {
        type: "verification",
        title: "تم التحقق من هويتك",
        body: "تمت الموافقة على طلب التحقق من هويتك. يمكنك الآن بدء البث المباشر",
        link: "/account",
      },
      {
        type: "system",
        title: "مرحباً بك في السافات",
        body: "اكتشف أكبر منصة لتداول الإبل والماشية في المنطقة",
        link: "/",
      },
    ];

    for (const d of demos) {
      await ctx.db.insert("notifications", {
        userId: user._id,
        type: d.type,
        title: d.title,
        body: d.body,
        isRead: false,
        link: d.link,
        createdAt: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }
    return { count: demos.length };
  },
});
