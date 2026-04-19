import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    // Identity verification fields
    isVerified: v.optional(v.boolean()),
    nationalId: v.optional(v.string()), // hashed/masked stored value
    verificationStatus: v.optional(
      v.union(
        v.literal("unverified"),
        v.literal("pending"),
        v.literal("verified"),
        v.literal("rejected")
      )
    ),
    verificationSubmittedAt: v.optional(v.string()),
  })
    .index("by_token", ["tokenIdentifier"])
    .index("by_verification_status", ["verificationStatus"]),

  notifications: defineTable({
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
    isRead: v.boolean(),
    link: v.optional(v.string()),
    createdAt: v.string(),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_read", ["userId", "isRead"]),

  liveStreams: defineTable({
    hostId: v.id("users"),
    channelName: v.string(),
    title: v.string(),
    category: v.string(),
    description: v.optional(v.string()),
    status: v.union(v.literal("live"), v.literal("ended")),
    viewerCount: v.number(),
    startedAt: v.string(),
    endedAt: v.optional(v.string()),
    thumbnail: v.optional(v.string()),
  })
    .index("by_host", ["hostId"])
    .index("by_status", ["status"]),
});
