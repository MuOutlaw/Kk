import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import OtpVerifier from "@/components/otp/OtpVerifier.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Authenticated, Unauthenticated } from "convex/react";
import { SignInButton } from "@/components/ui/signin.tsx";

export default function OtpPage() {
  const [successContext, setSuccessContext] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4" dir="rtl">
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
            <ShieldCheck className="h-8 w-8 text-primary" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">نظام التحقق OTP</h1>
          <p className="mt-1 text-sm text-muted-foreground">توثيق آمن لدول الشرق الأوسط وشمال أفريقيا</p>
        </div>

        <Unauthenticated>
          <div className="rounded-xl border border-border bg-card p-8 text-center shadow-sm">
            <p className="mb-4 text-muted-foreground">يرجى تسجيل الدخول أولاً لاستخدام نظام التحقق</p>
            <SignInButton />
          </div>
        </Unauthenticated>

        <Authenticated>
          {successContext ? (
            <div className="rounded-xl border border-green-500/20 bg-green-500/5 p-8 text-center shadow-sm">
              <ShieldCheck className="mx-auto mb-3 h-12 w-12 text-green-500" />
              <p className="text-lg font-semibold text-foreground">
                {successContext === "register" ? "تم توثيق حسابك!" : "تم التحقق! يمكنك بدء البث."}
              </p>
              <button
                className="mt-4 text-sm text-primary hover:underline cursor-pointer"
                onClick={() => setSuccessContext(null)}
              >
                تجربة سياق آخر
              </button>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-card shadow-sm overflow-hidden">
              <Tabs defaultValue="register" dir="rtl">
                <TabsList className="grid w-full grid-cols-2 rounded-none">
                  <TabsTrigger value="register">تفعيل الحساب</TabsTrigger>
                  <TabsTrigger value="live_start">بدء البث</TabsTrigger>
                </TabsList>
                <TabsContent value="register" className="p-6 pt-4">
                  <OtpVerifier
                    context="register"
                    onSuccess={(ctx) => setSuccessContext(ctx)}
                  />
                </TabsContent>
                <TabsContent value="live_start" className="p-6 pt-4">
                  <OtpVerifier
                    context="live_start"
                    onSuccess={(ctx) => setSuccessContext(ctx)}
                  />
                </TabsContent>
              </Tabs>
            </div>
          )}
        </Authenticated>
      </div>
    </div>
  );
}
