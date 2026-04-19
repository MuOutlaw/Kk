import { useState, useRef, useEffect, useCallback } from "react";
import { useAction } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { ConvexError } from "convex/values";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ShieldCheck, Phone, RotateCcw, CheckCircle2, AlertCircle, Loader2 } from "lucide-react";

// MENA country codes
const MENA_COUNTRIES = [
  { code: "+966", flag: "🇸🇦", name: "السعودية" },
  { code: "+971", flag: "🇦🇪", name: "الإمارات" },
  { code: "+974", flag: "🇶🇦", name: "قطر" },
  { code: "+965", flag: "🇰🇼", name: "الكويت" },
  { code: "+973", flag: "🇧🇭", name: "البحرين" },
  { code: "+968", flag: "🇴🇲", name: "عُمان" },
  { code: "+962", flag: "🇯🇴", name: "الأردن" },
  { code: "+961", flag: "🇱🇧", name: "لبنان" },
  { code: "+963", flag: "🇸🇾", name: "سوريا" },
  { code: "+964", flag: "🇮🇶", name: "العراق" },
  { code: "+20", flag: "🇪🇬", name: "مصر" },
  { code: "+212", flag: "🇲🇦", name: "المغرب" },
  { code: "+213", flag: "🇩🇿", name: "الجزائر" },
  { code: "+216", flag: "🇹🇳", name: "تونس" },
  { code: "+218", flag: "🇱🇾", name: "ليبيا" },
  { code: "+249", flag: "🇸🇩", name: "السودان" },
  { code: "+967", flag: "🇾🇪", name: "اليمن" },
  { code: "+970", flag: "🇵🇸", name: "فلسطين" },
];

type OtpContext = "register" | "live_start";

type Status = "idle" | "sending" | "awaiting_otp" | "verifying" | "success" | "error";

interface OtpVerifierProps {
  context: OtpContext;
  onSuccess?: (context: OtpContext) => void;
  className?: string;
}

export default function OtpVerifier({ context, onSuccess, className }: OtpVerifierProps) {
  const sendOtpAction = useAction(api.otp.actions.sendOtp);
  const verifyOtpAction = useAction(api.otp.actions.verifyOtp);

  const [selectedCountry, setSelectedCountry] = useState(MENA_COUNTRIES[0]);
  const [localPhone, setLocalPhone] = useState("");
  const [otpDigits, setOtpDigits] = useState(["", "", "", ""]);
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [showCountryList, setShowCountryList] = useState(false);

  const otpRefs = [
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
    useRef<HTMLInputElement>(null),
  ];

  // Cooldown countdown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const fullPhone = selectedCountry.code + localPhone.replace(/\D/g, "");

  const handleSendOtp = useCallback(async () => {
    if (!localPhone.trim()) {
      setMessage("يرجى إدخال رقم الجوال");
      setStatus("error");
      return;
    }
    setStatus("sending");
    setMessage("");
    try {
      const result = await sendOtpAction({ phone: fullPhone, context });
      setMessage(result.message);
      setStatus("awaiting_otp");
      setCooldown(30);
      setTimeout(() => otpRefs[0].current?.focus(), 100);
    } catch (err) {
      if (err instanceof ConvexError) {
        const data = err.data as { message: string; cooldown?: number };
        setMessage(data.message);
        if (data.cooldown) setCooldown(data.cooldown);
      } else {
        setMessage("حدث خطأ غير متوقع");
      }
      setStatus("error");
    }
  }, [localPhone, fullPhone, context, sendOtpAction, otpRefs]);

  const handleOtpChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;
    const newDigits = [...otpDigits];
    newDigits[index] = value.slice(-1);
    setOtpDigits(newDigits);
    if (value && index < 3) {
      otpRefs[index + 1].current?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otpDigits[index] && index > 0) {
      otpRefs[index - 1].current?.focus();
    }
  };

  const handleVerifyOtp = useCallback(async () => {
    const otp = otpDigits.join("");
    if (otp.length < 4) {
      setMessage("يرجى إدخال الرمز المكون من 4 أرقام");
      setStatus("error");
      return;
    }
    setStatus("verifying");
    setMessage("");
    try {
      const result = await verifyOtpAction({ phone: fullPhone, otp, context });
      setMessage(result.message);
      setStatus("success");
      onSuccess?.(context);
    } catch (err) {
      if (err instanceof ConvexError) {
        const data = err.data as { message: string };
        setMessage(data.message);
      } else {
        setMessage("فشل التحقق. يرجى المحاولة مجدداً");
      }
      setStatus("error");
      setOtpDigits(["", "", "", ""]);
      setTimeout(() => otpRefs[0].current?.focus(), 100);
    }
  }, [otpDigits, fullPhone, context, verifyOtpAction, onSuccess, otpRefs]);

  const contextLabel = context === "register" ? "توثيق الحساب" : "التحقق لبدء البث";

  if (status === "success") {
    return (
      <div className={cn("flex flex-col items-center gap-4 p-6 text-center", className)}>
        <div className="rounded-full bg-green-500/15 p-4">
          <CheckCircle2 className="h-10 w-10 text-green-500" />
        </div>
        <p className="text-lg font-semibold text-foreground">{message}</p>
      </div>
    );
  }

  return (
    <div className={cn("flex flex-col gap-5 p-2", className)} dir="rtl">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="rounded-lg bg-primary/10 p-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
        </div>
        <div>
          <p className="font-semibold text-foreground">{contextLabel}</p>
          <p className="text-xs text-muted-foreground">سيتم إرسال رمز عبر SMS</p>
        </div>
      </div>

      {/* Phone Input */}
      <div className="space-y-2">
        <label className="text-sm font-medium text-foreground">رقم الجوال</label>
        <div className="flex gap-2">
          {/* Country selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowCountryList((v) => !v)}
              className="flex h-10 items-center gap-1 rounded-md border border-input bg-background px-3 text-sm hover:bg-accent transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{selectedCountry.flag}</span>
              <span className="text-muted-foreground">{selectedCountry.code}</span>
            </button>
            {showCountryList && (
              <div className="absolute top-11 right-0 z-50 max-h-48 w-48 overflow-y-auto rounded-md border border-border bg-popover shadow-lg">
                {MENA_COUNTRIES.map((c) => (
                  <button
                    key={c.code}
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent transition-colors cursor-pointer"
                    onClick={() => {
                      setSelectedCountry(c);
                      setShowCountryList(false);
                    }}
                  >
                    <span>{c.flag}</span>
                    <span>{c.name}</span>
                    <span className="mr-auto text-muted-foreground">{c.code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <Input
            type="tel"
            placeholder="5XXXXXXXX"
            value={localPhone}
            onChange={(e) => setLocalPhone(e.target.value.replace(/\D/g, ""))}
            className="flex-1 text-left"
            dir="ltr"
            disabled={status === "sending" || status === "awaiting_otp" || status === "verifying"}
          />
        </div>
      </div>

      {/* Send OTP Button */}
      {status !== "awaiting_otp" && status !== "verifying" && (
        <Button
          onClick={handleSendOtp}
          disabled={status === "sending" || cooldown > 0}
          className="w-full gap-2"
        >
          {status === "sending" ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Phone className="h-4 w-4" />
          )}
          {cooldown > 0 ? `إعادة إرسال بعد ${cooldown}ث` : "إرسال رمز التحقق"}
        </Button>
      )}

      {/* OTP Input */}
      {(status === "awaiting_otp" || status === "verifying" || status === "error") && (
          <div className="space-y-3">
            <label className="text-sm font-medium text-foreground">رمز التحقق (4 أرقام)</label>
            <div className="flex justify-center gap-3" dir="ltr">
              {otpDigits.map((digit, i) => (
                <input
                  key={i}
                  ref={otpRefs[i]}
                  type="text"
                  inputMode="numeric"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(i, e.target.value)}
                  onKeyDown={(e) => handleOtpKeyDown(i, e)}
                  className={cn(
                    "h-14 w-14 rounded-lg border-2 bg-background text-center text-2xl font-bold transition-colors focus:outline-none focus:border-primary",
                    digit ? "border-primary text-foreground" : "border-border text-muted-foreground",
                    status === "error" && !digit ? "border-destructive" : ""
                  )}
                />
              ))}
            </div>

            <div className="flex gap-2">
              <Button
                onClick={handleVerifyOtp}
                disabled={status === "verifying" || otpDigits.join("").length < 4}
                className="flex-1 gap-2"
              >
                {status === "verifying" ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                تحقق من الرمز
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setStatus("idle");
                  setOtpDigits(["", "", "", ""]);
                  setMessage("");
                }}
                disabled={cooldown > 0}
                className="gap-1"
              >
                <RotateCcw className="h-4 w-4" />
                {cooldown > 0 ? `${cooldown}ث` : "إعادة"}
              </Button>
            </div>
          </div>
        )}

      {/* Status Message */}
      {message && (
        <div
          className={cn(
            "flex items-start gap-2 rounded-lg px-3 py-2 text-sm",
            status === "error" || status === "idle" || status === "sending"
              ? "bg-destructive/10 text-destructive"
              : "bg-green-500/10 text-green-600 dark:text-green-400"
          )}
        >
          {status === "error" ? (
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          )}
          <span>{message}</span>
        </div>
      )}
    </div>
  );
}
