import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Crown,
  Star,
  CheckCircle2,
  Clock,
  XCircle,
  Upload,
  ChevronLeft,
  Copy,
  AlertCircle,
  ArrowUpCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils.ts";
import { toast } from "sonner";
import { useMutation, useQuery } from "convex/react";
import { Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { SignInButton } from "@/components/ui/signin.tsx";

/* ── Bank info ── */
const BANK_INFO = {
  name: "Mad Unit | سوق الصفاة",
  bank: "بنك البلاد",
  account: "900146887880007",
  iban: "SA3715000900146887880007",
};

const PLANS = [
  {
    id: "weekly" as const,
    label: "الباقة الأسبوعية",
    price: 29,
    duration: "7 أيام",
    color: "from-sky-900/40 to-sky-800/20",
    borderColor: "border-sky-500/40",
    badge: "شائع",
    features: [
      "تثبيت إعلانك في الأعلى",
      "ظهور مميز في نتائج البحث",
      "شارة مميز على إعلاناتك",
      "أولوية في الاقتراحات",
    ],
  },
  {
    id: "monthly" as const,
    label: "الباقة الشهرية",
    price: 59,
    duration: "30 يوماً",
    color: "from-amber-900/40 to-amber-800/20",
    borderColor: "border-amber-500/40",
    badge: "الأفضل قيمة",
    features: [
      "تثبيت إعلانك في الأعلى",
      "ظهور مميز في نتائج البحث",
      "شارة مميز على إعلاناتك",
      "أولوية في الاقتراحات",
      "دعم أولوي من الفريق",
    ],
  },
];

export default function SubscriptionsPage() {
  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {/* Header */}
      <div className="sticky top-0 z-10 border-b border-border bg-background/90 backdrop-blur px-4 py-3 flex items-center gap-3">
        <BackButton />
        <Crown className="w-4 h-4 text-amber-400" />
        <h1 className="text-sm font-bold text-foreground">الباقات المميزة</h1>
      </div>

      <Unauthenticated>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8">
          <Crown className="w-12 h-12 text-amber-400/40" />
          <p className="text-muted-foreground">يجب تسجيل الدخول للاشتراك</p>
          <SignInButton />
        </div>
      </Unauthenticated>
      <AuthLoading>
        <div className="p-6 space-y-4 max-w-xl mx-auto">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      </AuthLoading>
      <Authenticated>
        <SubscriptionsInner />
      </Authenticated>
    </div>
  );
}

function BackButton() {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate(-1)}
      className="flex items-center gap-1 text-muted-foreground hover:text-foreground transition-colors cursor-pointer text-sm"
    >
      <ChevronLeft className="w-4 h-4 rotate-180" />
    </button>
  );
}

function SubscriptionsInner() {
  const [selected, setSelected] = useState<"weekly" | "monthly" | null>(null);
  const [step, setStep] = useState<"plans" | "payment">("plans");
  const [notes, setNotes] = useState("");
  const [uploading, setUploading] = useState(false);
  const [receiptStorageId, setReceiptStorageId] = useState<string | null>(null);
  const [receiptFileName, setReceiptFileName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentSub = useQuery(api.subscriptions.getMySubscription, {});
  const history = useQuery(api.subscriptions.getMySubscriptionHistory, {});
  const submitSub = useMutation(api.subscriptions.submitSubscription);
  const generateUploadUrl = useMutation(api.subscriptions.generateReceiptUploadUrl);

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    try {
      const uploadUrl = await generateUploadUrl();
      const res = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": file.type },
        body: file,
      });
      const { storageId } = await res.json() as { storageId: string };
      setReceiptStorageId(storageId);
      setReceiptFileName(file.name);
      toast.success("تم رفع الوصل بنجاح");
    } catch {
      toast.error("فشل رفع الوصل");
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (!selected) return;
    if (!receiptStorageId) {
      toast.error("يجب إرفاق وصل التحويل");
      return;
    }
    try {
      await submitSub({ plan: selected, receiptStorageId, notes });
      toast.success("تم إرسال طلب الاشتراك! سيتم مراجعته خلال 24 ساعة");
      setStep("plans");
      setSelected(null);
      setReceiptStorageId(null);
      setReceiptFileName(null);
      setNotes("");
    } catch {
      toast.error("فشل إرسال الطلب");
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    void navigator.clipboard.writeText(text);
    toast.success(`تم نسخ ${label}`);
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      {/* Current subscription status */}
      {currentSub && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className={cn(
            "rounded-2xl p-4 border flex items-start gap-3",
            currentSub.status === "approved"
              ? "bg-emerald-500/10 border-emerald-500/30"
              : currentSub.status === "pending"
              ? "bg-amber-500/10 border-amber-500/30"
              : "bg-destructive/10 border-destructive/30"
          )}
        >
          {currentSub.status === "approved" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          ) : currentSub.status === "pending" ? (
            <Clock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
          )}
          <div className="flex-1">
            <p className="font-semibold text-sm text-foreground">
              {currentSub.status === "approved"
                ? `اشتراكك النشط: ${currentSub.plan === "weekly" ? "الأسبوعية" : "الشهرية"}`
                : currentSub.status === "pending"
                ? "طلبك قيد المراجعة (خلال 24 ساعة)"
                : "تم رفض طلبك"}
            </p>
            {currentSub.status === "approved" && currentSub.expiresAt && (
              <p className="text-xs text-muted-foreground mt-1">
                ينتهي في: {new Date(currentSub.expiresAt).toLocaleDateString("ar-SA")}
              </p>
            )}
            {currentSub.status === "rejected" && currentSub.rejectionReason && (
              <p className="text-xs text-muted-foreground mt-1">السبب: {currentSub.rejectionReason}</p>
            )}
          </div>
        </motion.div>
      )}

      {/* Plans */}
      <AnimatePresence mode="wait">
        {step === "plans" ? (
          <motion.div key="plans" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="space-y-4">
            <div>
              <h2 className="text-lg font-bold text-foreground mb-1">اختر باقتك المميزة</h2>
              <p className="text-sm text-muted-foreground">اشترك لتثبيت إعلاناتك في الأعلى وزيادة الظهور</p>
            </div>

            {PLANS.map((plan, i) => (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.1 }}
                onClick={() => setSelected(plan.id)}
                className={cn(
                  "relative rounded-2xl p-5 cursor-pointer border-2 transition-all bg-gradient-to-br",
                  plan.color,
                  selected === plan.id ? plan.borderColor + " scale-[1.01]" : "border-border hover:border-primary/30"
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Crown className="w-4 h-4 text-amber-400" />
                      <span className="font-bold text-foreground">{plan.label}</span>
                      <Badge className="text-[10px] px-1.5 py-0 bg-amber-500/20 text-amber-300 border-amber-500/30">
                        {plan.badge}
                      </Badge>
                    </div>
                    <ul className="space-y-1.5 mb-3">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Star className="w-3 h-3 text-amber-400 shrink-0" />
                          {f}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="text-center shrink-0">
                    <div className="text-2xl font-black text-foreground">{plan.price}</div>
                    <div className="text-xs text-muted-foreground">ريال</div>
                    <div className="text-[10px] text-muted-foreground mt-0.5">{plan.duration}</div>
                  </div>
                </div>
                {selected === plan.id && (
                  <div className="absolute top-3 left-3">
                    <CheckCircle2 className="w-5 h-5 text-primary" />
                  </div>
                )}
              </motion.div>
            ))}

            <Button
              disabled={!selected}
              onClick={() => setStep("payment")}
              className="w-full h-12 font-bold gap-2 bg-amber-500 hover:bg-amber-400 text-black"
            >
              <ArrowUpCircle className="w-4 h-4" />
              المتابعة للدفع
            </Button>
          </motion.div>
        ) : (
          <motion.div key="payment" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="space-y-5">
            <button
              onClick={() => setStep("plans")}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
            >
              <ChevronLeft className="w-4 h-4 rotate-180" />
              العودة لاختيار الباقة
            </button>

            {/* Selected plan summary */}
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
              <div className="flex items-center justify-between">
                <span className="font-bold text-foreground">
                  {PLANS.find((p) => p.id === selected)?.label}
                </span>
                <span className="text-xl font-black text-amber-400">
                  {PLANS.find((p) => p.id === selected)?.price} ريال
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {PLANS.find((p) => p.id === selected)?.duration} – صلاحية الباقة بعد القبول
              </p>
            </div>

            {/* Bank transfer instructions */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <h3 className="font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-black text-primary">١</span>
                معلومات التحويل البنكي
              </h3>

              {[
                { label: "اسم المستفيد", value: BANK_INFO.name },
                { label: "البنك", value: BANK_INFO.bank },
                { label: "رقم الحساب", value: BANK_INFO.account },
                { label: "رقم الآيبان", value: BANK_INFO.iban },
              ].map(({ label, value }) => (
                <div key={label} className="flex items-center justify-between gap-2 p-3 rounded-xl bg-muted/40">
                  <div>
                    <p className="text-[10px] text-muted-foreground mb-0.5">{label}</p>
                    <p className="text-sm font-mono font-semibold text-foreground">{value}</p>
                  </div>
                  <button
                    onClick={() => copyToClipboard(value, label)}
                    className="text-muted-foreground hover:text-foreground cursor-pointer transition-colors shrink-0"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                </div>
              ))}

              <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <p className="text-xs text-amber-300">
                  حوّل المبلغ ثم ارفع وصل التحويل أدناه. سيتم مراجعة طلبك خلال <strong>24 ساعة</strong>.
                </p>
              </div>
            </div>

            {/* Upload receipt */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <h3 className="font-bold text-foreground flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center text-xs font-black text-primary">٢</span>
                إرفاق وصل التحويل
              </h3>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFileUpload(file);
                }}
              />

              {receiptStorageId ? (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-emerald-300">تم رفع الوصل</p>
                    <p className="text-xs text-muted-foreground truncate">{receiptFileName}</p>
                  </div>
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="text-xs text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    تغيير
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full flex flex-col items-center gap-3 p-6 rounded-xl border-2 border-dashed border-border hover:border-primary/50 transition-colors cursor-pointer"
                >
                  {uploading ? (
                    <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <Upload className="w-6 h-6 text-muted-foreground" />
                  )}
                  <span className="text-sm text-muted-foreground">
                    {uploading ? "جارٍ الرفع..." : "اضغط لرفع وصل التحويل (صورة أو PDF)"}
                  </span>
                </button>
              )}

              <Textarea
                placeholder="ملاحظات إضافية (اختياري) – مثل: رقم المرجع..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="bg-background border-border resize-none text-sm"
                dir="rtl"
              />
            </div>

            <Button
              onClick={() => void handleSubmit()}
              disabled={!receiptStorageId || uploading}
              className="w-full h-12 font-bold gap-2 bg-amber-500 hover:bg-amber-400 text-black"
            >
              <CheckCircle2 className="w-4 h-4" />
              إرسال طلب الاشتراك
            </Button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* History */}
      {history && history.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-sm font-bold text-foreground">سجل الاشتراكات</h3>
          {history.map((sub) => (
            <div key={sub._id} className="rounded-xl border border-border bg-card p-4 flex items-center gap-3">
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {sub.plan === "weekly" ? "أسبوعية" : "شهرية"} – {sub.price} ر.س
                  </span>
                  <StatusBadge status={sub.status} />
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {new Date(sub.submittedAt).toLocaleDateString("ar-SA")}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; class: string }> = {
    pending:  { label: "قيد المراجعة", class: "bg-amber-500/20 text-amber-300 border-amber-500/30" },
    approved: { label: "مقبول",        class: "bg-emerald-500/20 text-emerald-300 border-emerald-500/30" },
    rejected: { label: "مرفوض",        class: "bg-destructive/20 text-destructive border-destructive/30" },
    expired:  { label: "منتهي",        class: "bg-muted text-muted-foreground" },
  };
  const s = map[status] ?? map["pending"];
  return <Badge className={cn("text-[10px] px-1.5 py-0 border", s.class)}>{s.label}</Badge>;
}
