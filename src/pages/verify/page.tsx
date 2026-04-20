import { useState, createContext, useContext } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Shield,
  CheckCircle,
  ChevronRight,
  ChevronLeft,
  User,
  CreditCard,
  Fingerprint,
  Clock,
  Lock,
  AlertCircle,
  Smartphone,
  FileText,
  BadgeCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils.ts";
import { toast } from "sonner";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Authenticated, Unauthenticated } from "convex/react";
import { SignInButton } from "@/components/ui/signin.tsx";
import { ConvexError } from "convex/values";

/* ─────────── Types ─────────── */
type Step = 1 | 2 | 3 | 4;

type IdentityForm = {
  fullName: string;
  nationalId: string;
  dateOfBirth: string;
  phone: string;
};

const INITIAL_FORM: IdentityForm = {
  fullName: "",
  nationalId: "",
  dateOfBirth: "",
  phone: "",
};

const FormCtx = createContext<{
  form: IdentityForm;
  setForm: React.Dispatch<React.SetStateAction<IdentityForm>>;
}>({
  form: INITIAL_FORM,
  setForm: () => undefined,
});

const STEPS = [
  { id: 1 as Step, label: "الشروط", icon: FileText },
  { id: 2 as Step, label: "بيانات الهوية", icon: CreditCard },
  { id: 3 as Step, label: "التأكيد", icon: Fingerprint },
];

/* ─────────── Inner component ─────────── */
function VerifyInner() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>(1);
  const statusData = useQuery(api.verification.getMyVerificationStatus);

  if (statusData?.isVerified) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-5 p-8" dir="rtl">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-24 h-24 rounded-full bg-green-500/20 border-2 border-green-500/40 flex items-center justify-center"
        >
          <BadgeCheck className="w-12 h-12 text-green-400" />
        </motion.div>
        <h2 className="text-2xl font-bold text-foreground">حسابك موثّق</h2>
        <p className="text-muted-foreground text-center max-w-xs">
          تم التحقق من هويتك بنجاح. يمكنك الآن الاستفادة من جميع مميزات المنصة.
        </p>
        <Button onClick={() => navigate("/account")}>العودة للحساب</Button>
      </div>
    );
  }

  if (statusData?.status === "pending") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-5 p-8" dir="rtl">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-24 h-24 rounded-full bg-amber-500/20 border-2 border-amber-500/40 flex items-center justify-center"
        >
          <Clock className="w-12 h-12 text-amber-400" />
        </motion.div>
        <h2 className="text-2xl font-bold text-foreground">طلبك قيد المراجعة</h2>
        <p className="text-muted-foreground text-center max-w-xs">
          تلقينا طلب التحقق الخاص بك. سيتم مراجعته خلال 24-48 ساعة وسيصلك إشعار بالنتيجة.
        </p>
        {statusData.submittedAt && (
          <p className="text-xs text-muted-foreground">
            تاريخ التقديم: {new Date(statusData.submittedAt).toLocaleDateString("ar-SA")}
          </p>
        )}
        <Button onClick={() => navigate("/account")}>العودة للحساب</Button>
      </div>
    );
  }

  if (statusData?.status === "rejected") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-5 p-8" dir="rtl">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          className="w-24 h-24 rounded-full bg-red-500/20 border-2 border-red-500/40 flex items-center justify-center"
        >
          <AlertCircle className="w-12 h-12 text-red-400" />
        </motion.div>
        <h2 className="text-2xl font-bold text-foreground">تم رفض الطلب</h2>
        <p className="text-muted-foreground text-center max-w-xs">
          للأسف تم رفض طلب التوثيق. يمكنك تقديم طلب جديد مع التأكد من صحة البيانات.
        </p>
        <Button onClick={() => setStep(1)}>إعادة التقديم</Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-background/90 backdrop-blur border-b border-border px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => (step === 1 ? navigate(-1) : setStep((s) => (s - 1) as Step))}
          className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-primary" />
          <span className="font-bold text-foreground">توثيق الهوية — نفاذ</span>
        </div>
        <div className="flex-1" />
        <span className="text-xs text-muted-foreground">
          {step < 4 ? `${step}/3` : "مكتمل"}
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-muted">
        <motion.div
          className="h-full bg-primary"
          initial={{ width: 0 }}
          animate={{ width: `${step < 4 ? (step / 3) * 100 : 100}%` }}
          transition={{ duration: 0.4, ease: "easeInOut" as const }}
        />
      </div>

      {/* Steps indicator */}
      {step < 4 && (
        <div className="flex justify-center gap-2 py-4 px-4">
          {STEPS.map((s) => (
            <div
              key={s.id}
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all",
                step === s.id
                  ? "bg-primary text-primary-foreground"
                  : step > s.id
                  ? "bg-green-500/20 text-green-400"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {step > s.id ? (
                <CheckCircle className="w-3.5 h-3.5" />
              ) : (
                <s.icon className="w-3.5 h-3.5" />
              )}
              {s.label}
            </div>
          ))}
        </div>
      )}

      {/* Step content */}
      <div className="max-w-md mx-auto px-4 pb-10">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {step === 1 && <Step1Terms onNext={() => setStep(2)} />}
            {step === 2 && <Step2Identity onNext={() => setStep(3)} />}
            {step === 3 && <Step3Confirm onSuccess={() => setStep(4)} />}
            {step === 4 && <Step4Success />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ─────────── Step 1: Terms ─────────── */
function Step1Terms({ onNext }: { onNext: () => void }) {
  const [agreed, setAgreed] = useState(false);

  return (
    <div className="space-y-6 pt-2">
      <div className="flex flex-col items-center gap-3 py-4">
        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-green-600 to-green-800 flex items-center justify-center shadow-lg shadow-green-900/30">
          <Shield className="w-10 h-10 text-white" />
        </div>
        <div className="text-center">
          <h2 className="text-xl font-bold text-foreground">نفاذ</h2>
          <p className="text-sm text-muted-foreground">منصة الهوية الرقمية الوطنية</p>
        </div>
      </div>

      <div className="space-y-3">
        {[
          { icon: Lock, title: "خصوصية محمية", desc: "لا نخزن رقم هويتك الكامل. نستخدم البيانات للتحقق فقط." },
          { icon: Smartphone, title: "تحقق فوري", desc: "يتم التحقق إلكترونياً عبر أنظمة الهوية الوطنية." },
          { icon: BadgeCheck, title: "مميزات التوثيق", desc: "بث مباشر، ثقة أعلى من المشترين، شارة موثّق." },
        ].map((item) => (
          <div key={item.title} className="flex gap-3 p-4 bg-card border border-border rounded-xl">
            <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <item.icon className="w-4 h-4 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">{item.title}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={() => setAgreed((v) => !v)}
        className="flex items-start gap-3 w-full text-right cursor-pointer"
      >
        <div
          className={cn(
            "w-5 h-5 rounded border-2 shrink-0 mt-0.5 flex items-center justify-center transition-all",
            agreed ? "bg-primary border-primary" : "border-border"
          )}
        >
          {agreed && <CheckCircle className="w-3.5 h-3.5 text-primary-foreground" />}
        </div>
        <p className="text-sm text-muted-foreground leading-relaxed">
          أوافق على{" "}
          <span className="text-primary">شروط التحقق</span> وأُقر بأن البيانات التي سأقدمها صحيحة ودقيقة وفق{" "}
          <span className="text-primary">سياسة الخصوصية</span>.
        </p>
      </button>

      <Button className="w-full gap-2" disabled={!agreed} onClick={onNext}>
        متابعة
        <ChevronLeft className="w-4 h-4" />
      </Button>
    </div>
  );
}

/* ─────────── Step 2: Identity ─────────── */
function Step2Identity({ onNext }: { onNext: () => void }) {
  const { form, setForm } = useContext(FormCtx);
  const [errors, setErrors] = useState<Partial<IdentityForm>>({});

  const validate = () => {
    const e: Partial<IdentityForm> = {};
    if (!form.fullName.trim() || form.fullName.trim().split(" ").length < 2) {
      e.fullName = "يرجى إدخال الاسم الثنائي على الأقل";
    }
    if (!/^[12]\d{9}$/.test(form.nationalId)) {
      e.nationalId = "رقم الهوية 10 أرقام ويبدأ بـ 1 أو 2";
    }
    if (!form.dateOfBirth) {
      e.dateOfBirth = "يرجى إدخال تاريخ الميلاد";
    }
    if (!/^05\d{8}$/.test(form.phone.replace(/\s/g, ""))) {
      e.phone = "رقم الجوال السعودي يبدأ بـ 05 ومكوّن من 10 أرقام";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  return (
    <div className="space-y-5 pt-2">
      <div className="text-center space-y-1">
        <h2 className="text-lg font-bold text-foreground">بيانات الهوية الوطنية</h2>
        <p className="text-sm text-muted-foreground">أدخل بياناتك كما تظهر في بطاقة هويتك الوطنية</p>
      </div>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label className="text-sm font-medium flex items-center gap-1.5">
            <User className="w-3.5 h-3.5 text-primary" />
            الاسم الكامل
          </Label>
          <Input
            dir="rtl"
            placeholder="محمد بن عبدالله الغامدي"
            value={form.fullName}
            onChange={(e) => setForm((f) => ({ ...f, fullName: e.target.value }))}
            className={cn(errors.fullName && "border-destructive")}
          />
          {errors.fullName && <p className="text-xs text-destructive">{errors.fullName}</p>}
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm font-medium flex items-center gap-1.5">
            <CreditCard className="w-3.5 h-3.5 text-primary" />
            رقم الهوية الوطنية
          </Label>
          <Input
            dir="ltr"
            placeholder="1XXXXXXXXX"
            maxLength={10}
            value={form.nationalId}
            onChange={(e) => setForm((f) => ({ ...f, nationalId: e.target.value.replace(/\D/g, "") }))}
            className={cn("tracking-widest text-center", errors.nationalId && "border-destructive")}
          />
          {errors.nationalId ? (
            <p className="text-xs text-destructive">{errors.nationalId}</p>
          ) : (
            <p className="text-xs text-muted-foreground">10 أرقام تبدأ بـ 1 (مواطن) أو 2 (مقيم)</p>
          )}
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm font-medium flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-primary" />
            تاريخ الميلاد (ميلادي)
          </Label>
          <Input
            dir="ltr"
            type="date"
            value={form.dateOfBirth}
            onChange={(e) => setForm((f) => ({ ...f, dateOfBirth: e.target.value }))}
            className={cn(errors.dateOfBirth && "border-destructive")}
            max={new Date().toISOString().slice(0, 10)}
          />
          {errors.dateOfBirth && <p className="text-xs text-destructive">{errors.dateOfBirth}</p>}
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm font-medium flex items-center gap-1.5">
            <Smartphone className="w-3.5 h-3.5 text-primary" />
            رقم الجوال المرتبط بالهوية
          </Label>
          <Input
            dir="ltr"
            placeholder="05XXXXXXXX"
            maxLength={10}
            value={form.phone}
            onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value.replace(/\D/g, "") }))}
            className={cn("tracking-widest text-center", errors.phone && "border-destructive")}
          />
          {errors.phone && <p className="text-xs text-destructive">{errors.phone}</p>}
        </div>
      </div>

      <div className="flex gap-2 p-3 bg-primary/5 rounded-xl border border-primary/20">
        <Lock className="w-4 h-4 text-primary shrink-0 mt-0.5" />
        <p className="text-xs text-muted-foreground">
          بياناتك محمية ومشفّرة. لا نخزن رقم هويتك الكامل ولا نشاركه مع أي طرف ثالث.
        </p>
      </div>

      <Button className="w-full gap-2" onClick={() => { if (validate()) onNext(); }}>
        مراجعة البيانات
        <ChevronLeft className="w-4 h-4" />
      </Button>
    </div>
  );
}

/* ─────────── Step 3: Confirm ─────────── */
function Step3Confirm({ onSuccess }: { onSuccess: () => void }) {
  const { form } = useContext(FormCtx);
  const [loading, setLoading] = useState(false);
  const submitVerification = useMutation(api.verification.submitVerification);

  const handleSubmit = async () => {
    setLoading(true);
    try {
      await submitVerification({
        fullName: form.fullName,
        nationalId: form.nationalId,
        dateOfBirth: form.dateOfBirth,
        phone: form.phone,
      });
      toast.success("تم تقديم طلب التوثيق بنجاح!");
      onSuccess();
    } catch (err) {
      if (err instanceof ConvexError) {
        const data = err.data as { message: string };
        toast.error(data.message);
      } else {
        toast.error("حدث خطأ، يرجى المحاولة لاحقاً");
      }
    } finally {
      setLoading(false);
    }
  };

  const maskedId = form.nationalId ? `${"*".repeat(7)}${form.nationalId.slice(-3)}` : "";

  return (
    <div className="space-y-6 pt-2">
      <div className="text-center space-y-1">
        <h2 className="text-lg font-bold text-foreground">مراجعة وتأكيد البيانات</h2>
        <p className="text-sm text-muted-foreground">تأكد من صحة البيانات قبل الإرسال</p>
      </div>

      <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-border">
          <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
            <User className="w-5 h-5 text-primary" />
          </div>
          <div>
            <p className="font-semibold text-foreground">{form.fullName}</p>
            <p className="text-xs text-muted-foreground">الاسم الكامل</p>
          </div>
        </div>

        {[
          { label: "رقم الهوية", value: maskedId, icon: CreditCard },
          { label: "تاريخ الميلاد", value: form.dateOfBirth, icon: Clock },
          { label: "رقم الجوال", value: form.phone, icon: Smartphone },
        ].map((item) => (
          <div key={item.label} className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <item.icon className="w-4 h-4" />
              {item.label}
            </div>
            <span className="text-sm font-semibold text-foreground">{item.value}</span>
          </div>
        ))}
      </div>

      <div className="flex gap-2 p-3 bg-amber-500/10 rounded-xl border border-amber-500/20">
        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <p className="text-xs text-muted-foreground">
          تأكد من صحة البيانات. تقديم بيانات مزوّرة يعرّضك للمساءلة القانونية.
        </p>
      </div>

      <Button
        className="w-full gap-2"
        onClick={() => void handleSubmit()}
        disabled={loading}
      >
        {loading ? (
          <>
            <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
            جارٍ الإرسال...
          </>
        ) : (
          <>
            <Fingerprint className="w-4 h-4" />
            تأكيد وإرسال الطلب
          </>
        )}
      </Button>
    </div>
  );
}

/* ─────────── Step 4: Success ─────────── */
function Step4Success() {
  const navigate = useNavigate();
  return (
    <div className="flex flex-col items-center gap-6 pt-8 text-center">
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring" as const, stiffness: 200, damping: 15 }}
        className="w-28 h-28 rounded-full bg-green-500/20 border-2 border-green-500/40 flex items-center justify-center"
      >
        <CheckCircle className="w-14 h-14 text-green-400" />
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="space-y-2"
      >
        <h2 className="text-2xl font-bold text-foreground">تم تقديم الطلب!</h2>
        <p className="text-muted-foreground max-w-xs leading-relaxed">
          سيتم مراجعة بياناتك خلال{" "}
          <strong className="text-foreground">24-48 ساعة</strong> وستصلك إشعارات بنتيجة المراجعة.
        </p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.35 }}
        className="w-full space-y-3"
      >
        {[
          { icon: Clock, text: "مدة المراجعة: 24-48 ساعة" },
          { icon: Smartphone, text: "ستصلك رسالة نصية عند الانتهاء" },
          { icon: BadgeCheck, text: "بعد التوثيق: شارة موثّق + بث مباشر" },
        ].map((item) => (
          <div key={item.text} className="flex items-center gap-3 p-3 bg-card border border-border rounded-xl">
            <item.icon className="w-4 h-4 text-primary shrink-0" />
            <span className="text-sm text-muted-foreground">{item.text}</span>
          </div>
        ))}
      </motion.div>

      <Button className="w-full mt-2" onClick={() => navigate("/account")}>
        العودة للحساب
      </Button>
    </div>
  );
}

/* ─────────── Default export ─────────── */
export default function VerifyPage() {
  const [form, setForm] = useState<IdentityForm>(INITIAL_FORM);
  return (
    <FormCtx.Provider value={{ form, setForm }}>
      <Unauthenticated>
        <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-8" dir="rtl">
          <Shield className="w-16 h-16 text-primary" />
          <h2 className="text-xl font-bold">توثيق الهوية عبر نفاذ</h2>
          <p className="text-muted-foreground text-center text-sm max-w-xs">
            يجب تسجيل الدخول أولاً لتتمكن من توثيق هويتك
          </p>
          <SignInButton />
        </div>
      </Unauthenticated>
      <Authenticated>
        <VerifyInner />
      </Authenticated>
    </FormCtx.Provider>
  );
}
