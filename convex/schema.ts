import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    tokenIdentifier: v.string(),
    name: v.optional(v.string()),
    email: v.optional(v.string()),
    phone: v.optional(v.string()),
    city: v.optional(v.string()),
    bio: v.optional(v.string()),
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
    .index("by_bidder", ["bidderId"])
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

  ads: defineTable({
    sellerId: v.id("users"),
    title: v.string(),
    description: v.optional(v.string()),
    category: v.string(),
    subCategory: v.optional(v.string()),
    breed: v.optional(v.string()),
    age: v.optional(v.string()),
    ageUnit: v.optional(v.string()),
    weight: v.optional(v.string()),
    gender: v.string(),
    quantity: v.number(),
    healthCertified: v.boolean(),
    adType: v.union(v.literal("sale"), v.literal("auction"), v.literal("rent")),
    price: v.optional(v.number()),
    negotiable: v.optional(v.boolean()),
    startingBid: v.optional(v.number()),
    auctionDuration: v.optional(v.string()),
    city: v.string(),
    district: v.optional(v.string()),
    deliveryAvailable: v.boolean(),
    phone: v.string(),
    whatsapp: v.boolean(),
    featured: v.boolean(),
    images: v.array(v.string()),
    status: v.union(v.literal("active"), v.literal("pending"), v.literal("expired"), v.literal("sold")),
    views: v.number(),
    inquiries: v.number(),
  })
    .index("by_seller", ["sellerId"])
    .index("by_category", ["category"])
    .index("by_status", ["status"])
    .index("by_city", ["city"])
    .searchIndex("search_title", { searchField: "title", filterFields: ["category", "city", "status"] }),

  subscriptions: defineTable({
    userId: v.id("users"),
    plan: v.union(v.literal("weekly"), v.literal("monthly")),
    price: v.number(),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("rejected"),
      v.literal("expired")
    ),
    receiptUrl: v.optional(v.string()),
    receiptStorageId: v.optional(v.string()),
    submittedAt: v.string(),
    reviewedAt: v.optional(v.string()),
    reviewedBy: v.optional(v.string()),
    rejectionReason: v.optional(v.string()),
    expiresAt: v.optional(v.string()),
    notes: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"])
    .index("by_submitted", ["submittedAt"]),

  savedAds: defineTable({
    userId: v.id("users"),
    adId: v.id("ads"),
  })
    .index("by_user", ["userId"])
    .index("by_user_and_ad", ["userId", "adId"]),

  conversations: defineTable({
    participantIds: v.array(v.id("users")),
    adId: v.optional(v.id("ads")),
    adTitle: v.optional(v.string()),
    adImage: v.optional(v.string()),
    lastMessage: v.optional(v.string()),
    lastMessageAt: v.optional(v.string()),
    unreadCounts: v.record(v.string(), v.number()),
  })
    .index("by_participant", ["participantIds"])
    .index("by_last_message", ["lastMessageAt"]),

  messages: defineTable({
    conversationId: v.id("conversations"),
    senderId: v.id("users"),
    text: v.string(),
    status: v.union(v.literal("sent"), v.literal("delivered"), v.literal("read")),
    createdAt: v.string(),
  })
    .index("by_conversation", ["conversationId"])
    .index("by_conversation_created", ["conversationId", "createdAt"]),

  streamMessages: defineTable({
    streamId: v.id("liveStreams"),
    senderId: v.id("users"),
    senderName: v.string(),
    text: v.string(),
    createdAt: v.string(),
  })
    .index("by_stream", ["streamId"])
    .index("by_stream_created", ["streamId", "createdAt"]),

  liveStreams: defineTable({
    hostId: v.id("users"),
    channelName: v.string(),
    title: v.string(),
    category: v.string(),
    description: v.optional(v.string()),
    status: v.union(v.literal("live"), v.literal("ended")),
    viewerCount: v.number(),
    peakViewerCount: v.optional(v.number()),
    totalBids: v.optional(v.number()),
    totalBidAmount: v.optional(v.number()),
    winnerId: v.optional(v.id("users")),
    winnerName: v.optional(v.string()),
    winningAmount: v.optional(v.number()),
    startedAt: v.string(),
    endedAt: v.optional(v.string()),
    thumbnail: v.optional(v.string()),
    auctionId: v.optional(v.id("auctions")),
  })
    .index("by_host", ["hostId"])
    .index("by_status", ["status"]),

  // عقود الالتزام — تسجيل موافقة المستخدم
  commitmentContracts: defineTable({
    userId: v.id("users"),
    agreedAt: v.string(),
    ipAddress: v.optional(v.string()),
    version: v.string(), // نسخة العقد
  })
    .index("by_user", ["userId"]),

  // عمولات المنصة (5% في الذمة)
  commissions: defineTable({
    userId: v.id("users"),
    streamId: v.optional(v.id("liveStreams")),
    auctionId: v.optional(v.id("auctions")),
    saleAmount: v.number(),
    commissionRate: v.number(), // 0.05
    commissionAmount: v.number(),
    status: v.union(v.literal("pending"), v.literal("paid"), v.literal("cancelled")),
    createdAt: v.string(),
    paidAt: v.optional(v.string()),
  })
    .index("by_user", ["userId"])
    .index("by_status", ["status"])
    .index("by_stream", ["streamId"]),

  // تقييمات البائعين
  reviews: defineTable({
    reviewerId: v.id("users"),
    sellerId: v.id("users"),
    adId: v.optional(v.id("ads")),
    rating: v.number(), // 1-5
    comment: v.optional(v.string()),
    createdAt: v.string(),
  })
    .index("by_seller", ["sellerId"])
    .index("by_reviewer", ["reviewerId"])
    .index("by_seller_reviewer", ["sellerId", "reviewerId"]),

  // مخالفات المستخدمين
  violations: defineTable({
    userId: v.id("users"),
    reason: v.string(),
    reportedBy: v.optional(v.id("users")),
    status: v.union(v.literal("active"), v.literal("resolved")),
    createdAt: v.string(),
  })
    .index("by_user", ["userId"]),
});
