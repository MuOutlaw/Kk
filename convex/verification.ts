import { mutation, query } from "./_generated/server";
import { v, ConvexError } from "convex/values";

// تقديم طلب التحقق بالهوية (يحاكي نفاذ)
export const submitVerification = mutation({
  args: {
    fullName: v.string(),
    nationalId: v.string(), // 10 أرقام
    dateOfBirth: v.string(), // YYYY-MM-DD
    phone: v.string(),
    selfieStorageId: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new ConvexError({ message: "يجب تسجيل الدخول", code: "UNAUTHENTICATED" });

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) throw new ConvexError({ message: "المستخدم غير موجود", code: "NOT_FOUND" });

    if (user.isVerified) {
      throw new ConvexError({ message: "حسابك موثّق بالفعل", code: "CONFLICT" });
    }
    if (user.verificationStatus === "pending") {
      throw new ConvexError({ message: "طلبك قيد المراجعة بالفعل", code: "CONFLICT" });
    }

    // التحقق من صحة رقم الهوية (10 أرقام تبدأ بـ 1 أو 2)
    if (!/^[12]\d{9}$/.test(args.nationalId)) {
      throw new ConvexError({ message: "رقم الهوية غير صحيح", code: "BAD_REQUEST" });
    }

    // تخزين آخر 4 أرقام فقط (لحماية الخصوصية)
    const maskedId = `*******${args.nationalId.slice(-3)}`;

    await ctx.db.patch(user._id, {
      name: args.fullName,
      phone: args.phone,
      nationalId: maskedId,
      verificationStatus: "pending",
      verificationSubmittedAt: new Date().toISOString(),
    });

    return { success: true };
  },
});

// حالة التحقق للمستخدم الحالي
export const getMyVerificationStatus = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
      .unique();
    if (!user) return null;

    return {
      status: user.verificationStatus ?? "unverified",
      isVerified: user.isVerified ?? false,
      submittedAt: user.verificationSubmittedAt,
      nationalId: user.nationalId,
    };
  },
});
