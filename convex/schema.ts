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

  auctions: defineTable({
    sellerId: v.id("users"),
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
    currentBid: v.number(),
    highestBidderId: v.optional(v.id("users")),
    status: v.union(v.literal("upcoming"), v.literal("live"), v.literal("ended")),
    endsAt: v.string(),
    viewerCount: v.number(),
  })
    .index("by_status", ["status"])
    .index("by_seller", ["sellerId"])
    .index("by_ends_at", ["endsAt"]),

  bids: defineTable({
    auctionId: v.id("auctions"),
    bidderId: v.id("users"),
    amount: v.number(),
    createdAt: v.string(),
  })
    .index("by_auction", ["auctionId"])
    .index("by_auction_amount", ["auctionId", "amount"]),

  otpVerifications: defineTable({
    phone: v.string(), // normalized international format
    otpHash: v.string(), // bcrypt hashed OTP
    context: v.union(v.literal("register"), v.literal("live_start")),
    expiresAt: v.string(), // ISO timestamp, 60s validity
    attempts: v.number(), // max 5
    lastSentAt: v.string(), // for 30s resend cooldown
    verified: v.boolean(),
  })
    .index("by_phone", ["phone"])
    .index("by_phone_context", ["phone", "context"]),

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
