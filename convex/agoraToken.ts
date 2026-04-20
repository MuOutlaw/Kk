"use node";

import { action } from "./_generated/server";
import { v } from "convex/values";
import { ConvexError } from "convex/values";
import { RtcTokenBuilder, RtcRole } from "agora-token";

/**
 * Generate a short-lived Agora RTC token for a given channel and uid.
 * App Certificate is read from Convex secrets (AGORA_APP_CERTIFICATE).
 */
export const generateAgoraToken = action({
  args: {
    channelName: v.string(),
    uid: v.number(),
    role: v.union(v.literal("host"), v.literal("audience")),
  },
  handler: async (
    ctx,
    args
  ): Promise<{ token: string; appId: string; uid: number; expiresAt: number }> => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      throw new ConvexError({
        code: "UNAUTHENTICATED",
        message: "يجب تسجيل الدخول أولاً",
      });
    }

    const appId = process.env.AGORA_APP_ID;
    const appCertificate = process.env.AGORA_APP_CERTIFICATE;

    if (!appId || !appCertificate) {
      throw new ConvexError({
        code: "BAD_REQUEST",
        message:
          "إعدادات Agora غير مكتملة. تأكد من إضافة AGORA_APP_ID و AGORA_APP_CERTIFICATE في Secrets.",
      });
    }

    // Token valid for 1 hour
    const expirationInSeconds = 3600;
    const currentTime = Math.floor(Date.now() / 1000);
    const privilegeExpireTime = currentTime + expirationInSeconds;

    const role =
      args.role === "host" ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;

    const token = RtcTokenBuilder.buildTokenWithUid(
      appId,
      appCertificate,
      args.channelName,
      args.uid,
      role,
      privilegeExpireTime,
      privilegeExpireTime
    );

    return {
      token,
      appId,
      uid: args.uid,
      expiresAt: privilegeExpireTime * 1000,
    };
  },
});
