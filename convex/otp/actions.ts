"use node";

import { action } from "../_generated/server";
import { v, ConvexError } from "convex/values";
import { api, internal } from "../_generated/api";
import * as crypto from "crypto";

// Hash OTP using SHA-256 (no external deps needed)
function hashOtp(otp: string): string {
  return crypto.createHash("sha256").update(otp + "otp_salt_hercules").digest("hex");
}

// Generate 4-digit OTP (1000-9999)
function generateOtp(): string {
  const otp = Math.floor(1000 + Math.random() * 9000);
  return otp.toString();
}

// Normalize phone to E.164 format
function normalizePhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) return "+" + digits.slice(2);
  if (!digits.startsWith("+")) return "+" + digits;
  return "+" + digits;
}

export const sendOtp = action({
  args: {
    phone: v.string(),
    context: v.union(v.literal("register"), v.literal("live_start")),
  },
  handler: async (ctx, args): Promise<{ success: boolean; message: string; cooldown?: number }> => {
    const phone = normalizePhone(args.phone);

    // Check rate limit & cooldown
    const existing = await ctx.runQuery(api.otp.queries.getVerification, { phone });

    const now = new Date();

    if (existing) {
      // 30-second resend cooldown
      const lastSent = new Date(existing.lastSentAt);
      const secondsSinceLast = (now.getTime() - lastSent.getTime()) / 1000;
      if (secondsSinceLast < 30) {
        const remaining = Math.ceil(30 - secondsSinceLast);
        throw new ConvexError({
          message: `يرجى الانتظار ${remaining} ثانية قبل إعادة الإرسال`,
          code: "RATE_LIMITED",
          cooldown: remaining,
        });
      }

      // Check attempt limit (5 max)
      if (existing.attempts >= 5 && !existing.verified) {
        const expiry = new Date(existing.expiresAt);
        if (now < expiry) {
          throw new ConvexError({
            message: "تجاوزت الحد الأقصى للمحاولات. يرجى المحاولة لاحقاً",
            code: "TOO_MANY_ATTEMPTS",
          });
        }
      }
    }

    // Generate OTP
    const otp = generateOtp();
    const otpHash = hashOtp(otp);
    const expiresAt = new Date(now.getTime() + 60 * 1000).toISOString();

    // Send via Authentica API
    const appKey = process.env.AUTHENTICA_APP_KEY;
    if (!appKey) {
      throw new ConvexError({ message: "مفتاح Authentica غير مضبوط", code: "BAD_REQUEST" });
    }

    const contextMessages: Record<string, string> = {
      register: `رمز التحقق لتفعيل حسابك: ${otp} - صالح لمدة 60 ثانية`,
      live_start: `رمز التحقق لبدء البث المباشر: ${otp} - صالح لمدة 60 ثانية`,
    };

    const smsBody = contextMessages[args.context];

    let apiSuccess = false;
    let apiMessage = "";

    try {
      const response = await fetch("https://api.authentica.sa/v1/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-app-key": appKey,
        },
        body: JSON.stringify({
          phone,
          message: smsBody,
        }),
      });

      const data = (await response.json()) as { success?: boolean; message?: string };
      apiSuccess = response.ok;
      apiMessage = data.message ?? "";
    } catch {
      apiSuccess = false;
      apiMessage = "فشل الاتصال بخدمة Authentica";
    }

    if (!apiSuccess) {
      throw new ConvexError({
        message: `فشل إرسال الرمز: ${apiMessage}`,
        code: "EXTERNAL_SERVICE_ERROR",
      });
    }

    // Save/update OTP record
    await ctx.runMutation(api.otp.mutations.upsertVerification, {
      phone,
      otpHash,
      context: args.context,
      expiresAt,
      lastSentAt: now.toISOString(),
    });

    return { success: true, message: "تم إرسال رمز التحقق بنجاح" };
  },
});

export const verifyOtp = action({
  args: {
    phone: v.string(),
    otp: v.string(),
    context: v.union(v.literal("register"), v.literal("live_start")),
  },
  handler: async (ctx, args): Promise<{ success: boolean; message: string; context?: string }> => {
    const phone = normalizePhone(args.phone);
    const record = await ctx.runQuery(api.otp.queries.getVerification, { phone });

    if (!record) {
      throw new ConvexError({ message: "لم يتم إرسال رمز تحقق لهذا الرقم", code: "NOT_FOUND" });
    }

    const now = new Date();
    const expiry = new Date(record.expiresAt);

    if (now > expiry) {
      await ctx.runMutation(api.otp.mutations.deleteVerification, { phone });
      throw new ConvexError({ message: "انتهت صلاحية الرمز. يرجى طلب رمز جديد", code: "BAD_REQUEST" });
    }

    if (record.attempts >= 5) {
      throw new ConvexError({ message: "تجاوزت الحد الأقصى للمحاولات (5 محاولات)", code: "TOO_MANY_ATTEMPTS" });
    }

    const inputHash = hashOtp(args.otp);
    if (inputHash !== record.otpHash) {
      await ctx.runMutation(api.otp.mutations.incrementAttempts, { phone });
      const remaining = 5 - (record.attempts + 1);
      throw new ConvexError({
        message: `رمز غير صحيح. المحاولات المتبقية: ${remaining}`,
        code: "BAD_REQUEST",
      });
    }

    // Mark as verified + delete record
    await ctx.runMutation(api.otp.mutations.deleteVerification, { phone });

    // Handle context-specific logic
    if (args.context === "register") {
      const identity = await ctx.auth.getUserIdentity();
      if (identity) {
        await ctx.runMutation(api.otp.mutations.activateUserAccount, {
          tokenIdentifier: identity.tokenIdentifier,
          phone,
        });
      }
    }

    return {
      success: true,
      message: args.context === "register" ? "تم توثيق حسابك بنجاح!" : "تم التحقق! يمكنك بدء البث.",
      context: args.context,
    };
  },
});
