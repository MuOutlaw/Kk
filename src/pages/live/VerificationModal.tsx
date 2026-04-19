import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  ShieldCheck,
  IdCard,
  CheckCircle,
  Clock,
  X,
  Eye,
  EyeOff,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { cn } from "@/lib/utils.ts";

interface VerificationModalProps {
  onClose: () => void;
  currentStatus?: string;
}

export default function VerificationModal({
  onClose,
  currentStatus,
}: VerificationModalProps) {
  const submitVerification = useMutation(api.users.submitVerification);
  const [step, setStep] = useState<"intro" | "form" | "pending" | "done">(
    currentStatus === "pending"
      ? "pending"
      : currentStatus === "verified"
        ? "done"
        : "intro"
  );
  const [fullName, setFullName] = useState("");
  const [nationalId, setNationalId] = useState("");
  const [showId, setShowId] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!fullName.trim() || nationalId.length < 10) {
      toast.error("يرجى تعبئة جميع الحقول بشكل صحيح");
      return;
    }
    setSubmitting(true);
    try {
      await submitVerification({ nationalId, fullName });
      setStep("pending");
      toast.success("تم إرسال طلب التحقق بنجاح!");
    } catch (err) {
      if (err instanceof ConvexError) {
        const data = err.data as { message: string };
        toast.error(data.message);
      } else {
        toast.error("حدث خطأ، يرجى المحاولة مرة أخرى");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50"
        onClick={onClose}
      />
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className="fixed inset-0 flex items-center justify-center z-50 p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-background border border-border rounded-2xl w-full max-w-md shadow-2xl overflow-hidden" dir="rtl">
          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-5 pb-4 border-b border-border">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-primary" />
              <h2 className="font-bold text-foreground">التحقق من الهوية</h2>
            </div>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-5">
            <AnimatePresence mode="wait">
              {step === "intro" && (
                <motion.div
                  key="intro"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-5"
                >
                  {/* Why verify */}
                  <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 space-y-3">
                    <p className="text-sm font-bold text-foreground">
                      لماذا التحقق من الهوية؟
                    </p>
                    {[
                      "ضمان موثوقية البائعين والمشترين",
                      "الحصول على شارة 'موثق الهوية' على ملفك",
                      "تفعيل ميزة البث المباشر",
                      "حماية المجتمع من الاحتيال",
                    ].map((item) => (
                      <div key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />
                        {item}
                      </div>
                    ))}
                  </div>

                  <div className="flex items-start gap-2 p-3 bg-amber-500/10 rounded-xl border border-amber-500/20">
                    <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                    <p className="text-xs text-amber-300">
                      بياناتك آمنة ولن تُشارك مع أي طرف ثالث. نخزن رقم الهوية بشكل مشفر ومُقنَّع.
                    </p>
                  </div>

                  <Button
                    className="w-full gap-2"
                    onClick={() => setStep("form")}
                  >
                    <IdCard className="w-4 h-4" />
                    ابدأ التحقق
                  </Button>
                </motion.div>
              )}

              {step === "form" && (
                <motion.div
                  key="form"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="space-y-4"
                >
                  <Field label="الاسم الكامل (كما في الهوية) *">
                    <Input
                      placeholder="مثال: محمد بن عبدالله العتيبي"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="bg-card border-border"
                      dir="rtl"
                    />
                  </Field>

                  <Field label="رقم الهوية الوطنية *">
                    <div className="relative">
                      <Input
                        type={showId ? "text" : "password"}
                        placeholder="10 أرقام"
                        value={nationalId}
                        onChange={(e) =>
                          setNationalId(e.target.value.replace(/\D/g, "").slice(0, 10))
                        }
                        className="bg-card border-border pl-10"
                        dir="ltr"
                        maxLength={10}
                      />
                      <button
                        type="button"
                        onClick={() => setShowId((v) => !v)}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {showId ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">
                      يُخزَّن مشفراً — لن يُعرض كاملاً لأحد
                    </p>
                  </Field>

                  {/* Progress */}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <div className={cn("h-1 flex-1 rounded-full", nationalId.length > 0 ? "bg-primary" : "bg-muted")} />
                    <span>{nationalId.length}/10</span>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      variant="outline"
                      className="flex-1"
                      onClick={() => setStep("intro")}
                    >
                      رجوع
                    </Button>
                    <Button
                      className="flex-1 gap-2"
                      disabled={!fullName.trim() || nationalId.length < 10 || submitting}
                      onClick={handleSubmit}
                    >
                      {submitting ? (
                        <span className="animate-pulse">جاري الإرسال...</span>
                      ) : (
                        <>
                          <ShieldCheck className="w-4 h-4" />
                          إرسال للمراجعة
                        </>
                      )}
                    </Button>
                  </div>
                </motion.div>
              )}

              {step === "pending" && (
                <motion.div
                  key="pending"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-4 space-y-4"
                >
                  <div className="w-16 h-16 rounded-full bg-amber-500/15 flex items-center justify-center mx-auto">
                    <Clock className="w-8 h-8 text-amber-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground text-lg">قيد المراجعة</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      تم استلام طلبك. سيتم مراجعته خلال 24 ساعة وستصلك إشعار بالنتيجة.
                    </p>
                  </div>
                  <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-3">
                    <p className="text-xs text-amber-300">
                      في بيئة الاختبار، يمكنك طلب موافقة فورية من لوحة الإدارة.
                    </p>
                  </div>
                  <Button variant="secondary" className="w-full" onClick={onClose}>
                    حسناً
                  </Button>
                </motion.div>
              )}

              {step === "done" && (
                <motion.div
                  key="done"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-4 space-y-4"
                >
                  <div className="w-16 h-16 rounded-full bg-green-500/15 flex items-center justify-center mx-auto">
                    <CheckCircle className="w-8 h-8 text-green-400" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground text-lg">تم التحقق!</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      هويتك موثقة. يمكنك الآن بدء البث المباشر.
                    </p>
                  </div>
                  <Button className="w-full gap-2" onClick={onClose}>
                    <CheckCircle className="w-4 h-4" />
                    متابعة
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-semibold text-foreground">{label}</Label>
      {children}
    </div>
  );
}
