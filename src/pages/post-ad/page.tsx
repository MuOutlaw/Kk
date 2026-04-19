import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router-dom";
import {
  ChevronRight,
  ChevronLeft,
  Upload,
  X,
  Check,
  MapPin,
  Tag,
  Camera,
  FileText,
  DollarSign,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { cn } from "@/lib/utils.ts";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Authenticated, Unauthenticated } from "convex/react";
import { SignInButton } from "@/components/ui/signin.tsx";

/* ─────────────── Types ─────────────── */
type AdType = "sale" | "auction" | "rent";

interface FormData {
  category: string;
  subCategory: string;
  title: string;
  description: string;
  breed: string;
  age: string;
  ageUnit: string;
  weight: string;
  gender: string;
  quantity: string;
  healthCertified: boolean;
  adType: AdType;
  price: string;
  negotiable: boolean;
  startingBid: string;
  auctionDuration: string;
  city: string;
  district: string;
  deliveryAvailable: boolean;
  images: string[];
  phone: string;
  whatsapp: boolean;
  featured: boolean;
}

const INITIAL: FormData = {
  category: "",
  subCategory: "",
  title: "",
  description: "",
  breed: "",
  age: "",
  ageUnit: "months",
  weight: "",
  gender: "",
  quantity: "1",
  healthCertified: false,
  adType: "sale",
  price: "",
  negotiable: false,
  startingBid: "",
  auctionDuration: "24",
  city: "",
  district: "",
  deliveryAvailable: false,
  images: [],
  phone: "",
  whatsapp: true,
  featured: false,
};

/* ─────────────── Static data ─────────────── */
const CATEGORIES = [
  { id: "camels", label: "إبل", icon: "🐪" },
  { id: "sheep", label: "أغنام", icon: "🐑" },
  { id: "goats", label: "ماعز", icon: "🐐" },
  { id: "cattle", label: "أبقار", icon: "🐄" },
  { id: "horses", label: "خيول", icon: "🐎" },
  { id: "birds", label: "طيور", icon: "🦅" },
];

const SUB_CATEGORIES: Record<string, string[]> = {
  camels: ["مجاهيم", "وضح", "صفر", "شعل", "زرق", "حمر"],
  sheep: ["نجدي", "هجين", "عربي", "نعيمي", "برقي"],
  goats: ["حجازي", "عربي", "مصري"],
  cattle: ["فريزيان", "هولشتاين", "محلي"],
  horses: ["عربي أصيل", "هجين", "إنجليزي"],
  birds: ["صقور", "حجل", "نعام", "طاووس"],
};

const CITIES = [
  "الرياض",
  "جدة",
  "مكة المكرمة",
  "المدينة المنورة",
  "الدمام",
  "الطائف",
  "تبوك",
  "أبها",
  "نجران",
  "حائل",
  "بريدة",
  "عرعر",
];

const BREEDS_BY_CATEGORY: Record<string, string[]> = {
  camels: ["مجهولة", "أصيلة", "هجين"],
  sheep: ["نقية", "هجين"],
  goats: ["نقية", "هجين"],
  cattle: ["أصيلة", "هجين"],
  horses: ["أصيل عربي", "هجين"],
  birds: ["محلي", "مستورد"],
};

/* ─────────────── Steps config ─────────────── */
const STEPS = [
  { id: 1, label: "الفئة", icon: Tag },
  { id: 2, label: "التفاصيل", icon: FileText },
  { id: 3, label: "الصور", icon: Camera },
  { id: 4, label: "السعر", icon: DollarSign },
  { id: 5, label: "الموقع", icon: MapPin },
];

/* ─────────────── Placeholder images ─────────────── */
const PLACEHOLDER_IMAGES = [
  "https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=400&q=80",
  "https://images.unsplash.com/photo-1589923188900-85dae523342b?w=400&q=80",
  "https://images.unsplash.com/photo-1551730459-92db2a308d6a?w=400&q=80",
];

/* ─────────────── Main Component ─────────────── */
export default function PostAdPage() {
  return (
    <>
      <Unauthenticated>
        <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-8" dir="rtl">
          <p className="text-lg font-bold text-foreground">يجب تسجيل الدخول لنشر إعلان</p>
          <SignInButton signInText="تسجيل الدخول" />
        </div>
      </Unauthenticated>
      <Authenticated>
        <PostAdForm />
      </Authenticated>
    </>
  );
}

function PostAdForm() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormData>(INITIAL);
  const [submitting, setSubmitting] = useState(false);
  const createAd = useMutation(api.ads.create);

  const set = (field: keyof FormData, value: FormData[keyof FormData]) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const canProceed = (): boolean => {
    if (step === 1) return !!form.category;
    if (step === 2)
      return !!form.title && !!form.gender && !!form.age && !!form.quantity;
    if (step === 3) return form.images.length >= 1;
    if (step === 4)
      return form.adType === "sale"
        ? !!form.price
        : form.adType === "auction"
          ? !!form.startingBid
          : !!form.price;
    if (step === 5) return !!form.city && !!form.phone;
    return true;
  };

  const next = () => {
    if (!canProceed()) {
      toast.error("يرجى تعبئة الحقول المطلوبة");
      return;
    }
    setStep((s) => Math.min(s + 1, 5));
  };

  const back = () => setStep((s) => Math.max(s - 1, 1));

  const handleImageAdd = () => {
    if (form.images.length >= 8) {
      toast.error("الحد الأقصى 8 صور");
      return;
    }
    const img =
      PLACEHOLDER_IMAGES[form.images.length % PLACEHOLDER_IMAGES.length];
    set("images", [...form.images, img]);
  };

  const removeImage = (idx: number) => {
    set(
      "images",
      form.images.filter((_, i) => i !== idx)
    );
  };

  const handleSubmit = async () => {
    if (!canProceed()) {
      toast.error("يرجى تعبئة جميع الحقول المطلوبة");
      return;
    }
    setSubmitting(true);
    try {
      await createAd({
        title: form.title,
        description: form.description || undefined,
        category: form.category,
        subCategory: form.subCategory || undefined,
        breed: form.breed || undefined,
        age: form.age || undefined,
        ageUnit: form.ageUnit || undefined,
        weight: form.weight || undefined,
        gender: form.gender,
        quantity: Number(form.quantity),
        healthCertified: form.healthCertified,
        adType: form.adType,
        price: form.price ? Number(form.price) : undefined,
        negotiable: form.negotiable,
        startingBid: form.startingBid ? Number(form.startingBid) : undefined,
        auctionDuration: form.auctionDuration || undefined,
        city: form.city,
        district: form.district || undefined,
        deliveryAvailable: form.deliveryAvailable,
        phone: form.phone,
        whatsapp: form.whatsapp,
        featured: form.featured,
        images: form.images,
      });
      toast.success("تم نشر إعلانك بنجاح!");
      navigate("/classifieds");
    } catch {
      toast.error("حدث خطأ أثناء نشر الإعلان");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24 md:pb-8" dir="rtl">
      {/* Header */}
      <div className="sticky top-0 z-20 bg-background/95 backdrop-blur border-b border-border px-4 py-3">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-lg font-bold text-foreground mb-3">
            نشر إعلان جديد
          </h1>
          {/* Step indicators */}
          <div className="flex items-center gap-1">
            {STEPS.map((s, i) => (
              <div key={s.id} className="flex items-center flex-1">
                <button
                  onClick={() => step > s.id && setStep(s.id)}
                  className={cn(
                    "flex flex-col items-center gap-0.5 flex-1 transition-all",
                    step > s.id && "cursor-pointer"
                  )}
                >
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all",
                      step === s.id &&
                        "bg-primary text-primary-foreground shadow-lg shadow-primary/30",
                      step > s.id && "bg-green-500 text-white",
                      step < s.id && "bg-muted text-muted-foreground"
                    )}
                  >
                    {step > s.id ? (
                      <Check className="w-4 h-4" />
                    ) : (
                      <s.icon className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <span
                    className={cn(
                      "text-[10px] font-medium hidden sm:block transition-colors",
                      step === s.id ? "text-primary" : "text-muted-foreground"
                    )}
                  >
                    {s.label}
                  </span>
                </button>
                {i < STEPS.length - 1 && (
                  <div
                    className={cn(
                      "h-0.5 flex-1 mx-1 rounded transition-colors",
                      step > s.id ? "bg-green-500" : "bg-muted"
                    )}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-2xl mx-auto px-4 pt-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ duration: 0.25 }}
          >
            {step === 1 && (
              <StepCategory form={form} set={set} />
            )}
            {step === 2 && (
              <StepDetails form={form} set={set} />
            )}
            {step === 3 && (
              <StepPhotos
                form={form}
                onAdd={handleImageAdd}
                onRemove={removeImage}
              />
            )}
            {step === 4 && (
              <StepPricing form={form} set={set} />
            )}
            {step === 5 && (
              <StepLocation form={form} set={set} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Nav Buttons – fixed on mobile */}
      <div className="fixed bottom-0 left-0 right-0 md:static md:mt-8 bg-background border-t border-border md:border-0 px-4 py-3 md:py-0 md:pb-8">
        <div className="max-w-2xl mx-auto flex gap-3">
          {step > 1 && (
            <Button
              variant="outline"
              className="flex-1 gap-2"
              onClick={back}
            >
              <ChevronRight className="w-4 h-4" />
              السابق
            </Button>
          )}
          {step < 5 ? (
            <Button
              className="flex-1 gap-2 bg-primary hover:bg-primary/90"
              onClick={next}
            >
              التالي
              <ChevronLeft className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              className="flex-1 gap-2 bg-green-500 hover:bg-green-600 text-white"
              onClick={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <span className="animate-pulse">جاري النشر...</span>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  نشر الإعلان
                </>
              )}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Step 1: Category ─────────────── */
function StepCategory({
  form,
  set,
}: {
  form: FormData;
  set: (k: keyof FormData, v: FormData[keyof FormData]) => void;
}) {
  return (
    <div className="space-y-6">
      <SectionHeader
        title="اختر فئة الحيوان"
        subtitle="حدد نوع الحيوان الذي تريد نشر إعلان عنه"
      />
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            onClick={() => {
              set("category", cat.id);
              set("subCategory", "");
            }}
            className={cn(
              "flex flex-col items-center gap-2 p-4 rounded-xl border-2 transition-all cursor-pointer",
              form.category === cat.id
                ? "border-primary bg-primary/10"
                : "border-border bg-card hover:border-primary/40 hover:bg-muted/30"
            )}
          >
            <span className="text-4xl">{cat.icon}</span>
            <span className="text-sm font-semibold text-foreground">
              {cat.label}
            </span>
          </button>
        ))}
      </div>

      {form.category && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-3"
        >
          <Label className="text-foreground font-semibold">
            النوع / السلالة
          </Label>
          <div className="flex flex-wrap gap-2">
            {(SUB_CATEGORIES[form.category] ?? []).map((sub) => (
              <button
                key={sub}
                onClick={() => set("subCategory", sub)}
                className={cn(
                  "px-3 py-1.5 rounded-full text-sm font-medium border transition-all cursor-pointer",
                  form.subCategory === sub
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card border-border text-muted-foreground hover:border-primary/50"
                )}
              >
                {sub}
              </button>
            ))}
          </div>
        </motion.div>
      )}
    </div>
  );
}

/* ─────────────── Step 2: Details ─────────────── */
function StepDetails({
  form,
  set,
}: {
  form: FormData;
  set: (k: keyof FormData, v: FormData[keyof FormData]) => void;
}) {
  return (
    <div className="space-y-5">
      <SectionHeader
        title="تفاصيل الإعلان"
        subtitle="أدخل معلومات دقيقة لجذب المشترين"
      />

      <Field label="عنوان الإعلان *">
        <Input
          placeholder="مثال: ناقة مجهلة للبيع - 5 سنوات"
          value={form.title}
          onChange={(e) => set("title", e.target.value)}
          className="bg-card border-border"
          dir="rtl"
        />
      </Field>

      <Field label="الوصف">
        <Textarea
          placeholder="اكتب وصفاً تفصيلياً للحيوان..."
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
          rows={4}
          className="bg-card border-border resize-none"
          dir="rtl"
        />
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label="الجنس *">
          <Select
            value={form.gender}
            onValueChange={(v) => set("gender", v)}
          >
            <SelectTrigger className="bg-card border-border">
              <SelectValue placeholder="اختر" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="male">ذكر</SelectItem>
              <SelectItem value="female">أنثى</SelectItem>
            </SelectContent>
          </Select>
        </Field>

        <Field label="الكمية *">
          <Input
            type="number"
            min="1"
            placeholder="1"
            value={form.quantity}
            onChange={(e) => set("quantity", e.target.value)}
            className="bg-card border-border"
          />
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="العمر *">
          <Input
            type="number"
            min="0"
            placeholder="العمر"
            value={form.age}
            onChange={(e) => set("age", e.target.value)}
            className="bg-card border-border"
          />
        </Field>

        <Field label="وحدة العمر">
          <Select
            value={form.ageUnit}
            onValueChange={(v) => set("ageUnit", v)}
          >
            <SelectTrigger className="bg-card border-border">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="days">أيام</SelectItem>
              <SelectItem value="months">أشهر</SelectItem>
              <SelectItem value="years">سنوات</SelectItem>
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Field label="الوزن (كجم)">
          <Input
            type="number"
            placeholder="الوزن"
            value={form.weight}
            onChange={(e) => set("weight", e.target.value)}
            className="bg-card border-border"
          />
        </Field>

        <Field label="السلالة">
          <Select
            value={form.breed}
            onValueChange={(v) => set("breed", v)}
          >
            <SelectTrigger className="bg-card border-border">
              <SelectValue placeholder="اختر" />
            </SelectTrigger>
            <SelectContent>
              {(BREEDS_BY_CATEGORY[form.category] ?? []).map((b) => (
                <SelectItem key={b} value={b}>
                  {b}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <div className="flex items-center justify-between p-4 bg-card rounded-xl border border-border">
        <div>
          <p className="text-sm font-semibold text-foreground">
            شهادة صحية
          </p>
          <p className="text-xs text-muted-foreground">
            هل يملك الحيوان شهادة صحية معتمدة؟
          </p>
        </div>
        <Switch
          checked={form.healthCertified}
          onCheckedChange={(v) => set("healthCertified", v)}
        />
      </div>
    </div>
  );
}

/* ─────────────── Step 3: Photos ─────────────── */
function StepPhotos({
  form,
  onAdd,
  onRemove,
}: {
  form: FormData;
  onAdd: () => void;
  onRemove: (i: number) => void;
}) {
  return (
    <div className="space-y-5">
      <SectionHeader
        title="صور الإعلان"
        subtitle="أضف حتى 8 صور واضحة للحيوان (مطلوبة صورة واحدة على الأقل)"
      />

      <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
        {form.images.map((src, i) => (
          <motion.div
            key={i}
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="relative aspect-square rounded-xl overflow-hidden border-2 border-border group"
          >
            <img
              src={src}
              alt=""
              className="w-full h-full object-cover"
            />
            {i === 0 && (
              <div className="absolute bottom-0 left-0 right-0 bg-primary/80 text-primary-foreground text-[10px] text-center py-0.5 font-bold">
                رئيسية
              </div>
            )}
            <button
              onClick={() => onRemove(i)}
              className="absolute top-1 right-1 bg-black/70 text-white rounded-full w-5 h-5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </motion.div>
        ))}

        {form.images.length < 8 && (
          <button
            onClick={onAdd}
            className="aspect-square rounded-xl border-2 border-dashed border-border bg-card hover:border-primary/60 hover:bg-primary/5 flex flex-col items-center justify-center gap-1 transition-all cursor-pointer"
          >
            <Upload className="w-6 h-6 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">إضافة صورة</span>
          </button>
        )}
      </div>

      <div className="flex items-start gap-2 p-3 bg-amber-500/10 rounded-xl border border-amber-500/20">
        <AlertCircle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
        <p className="text-xs text-amber-300">
          تأكد من أن الصور واضحة وتعبر عن الحيوان بشكل صحيح. الصور الجيدة
          تزيد فرص البيع بنسبة 3x
        </p>
      </div>
    </div>
  );
}

/* ─────────────── Step 4: Pricing ─────────────── */
function StepPricing({
  form,
  set,
}: {
  form: FormData;
  set: (k: keyof FormData, v: FormData[keyof FormData]) => void;
}) {
  return (
    <div className="space-y-5">
      <SectionHeader
        title="نوع الإعلان والسعر"
        subtitle="حدد طريقة البيع والسعر المطلوب"
      />

      {/* Ad type */}
      <div className="grid grid-cols-3 gap-3">
        {(
          [
            { id: "sale", label: "بيع مباشر", icon: "💰" },
            { id: "auction", label: "مزاد", icon: "🔨" },
            { id: "rent", label: "تأجير", icon: "📋" },
          ] as { id: AdType; label: string; icon: string }[]
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => set("adType", t.id)}
            className={cn(
              "flex flex-col items-center gap-2 p-3 rounded-xl border-2 transition-all cursor-pointer",
              form.adType === t.id
                ? "border-primary bg-primary/10"
                : "border-border bg-card hover:border-primary/40"
            )}
          >
            <span className="text-2xl">{t.icon}</span>
            <span className="text-xs font-semibold text-foreground">
              {t.label}
            </span>
          </button>
        ))}
      </div>

      {form.adType === "sale" && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <Field label="السعر المطلوب (ريال) *">
            <Input
              type="number"
              placeholder="0"
              value={form.price}
              onChange={(e) => set("price", e.target.value)}
              className="bg-card border-border text-lg font-bold"
            />
          </Field>
          <div className="flex items-center justify-between p-4 bg-card rounded-xl border border-border">
            <div>
              <p className="text-sm font-semibold text-foreground">
                قابل للتفاوض
              </p>
              <p className="text-xs text-muted-foreground">
                هل السعر قابل للتفاوض؟
              </p>
            </div>
            <Switch
              checked={form.negotiable}
              onCheckedChange={(v) => set("negotiable", v)}
            />
          </div>
        </motion.div>
      )}

      {form.adType === "auction" && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <Field label="سعر البداية (ريال) *">
            <Input
              type="number"
              placeholder="0"
              value={form.startingBid}
              onChange={(e) => set("startingBid", e.target.value)}
              className="bg-card border-border"
            />
          </Field>
          <Field label="مدة المزاد">
            <Select
              value={form.auctionDuration}
              onValueChange={(v) => set("auctionDuration", v)}
            >
              <SelectTrigger className="bg-card border-border">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24">24 ساعة</SelectItem>
                <SelectItem value="48">48 ساعة</SelectItem>
                <SelectItem value="72">72 ساعة</SelectItem>
                <SelectItem value="168">أسبوع</SelectItem>
              </SelectContent>
            </Select>
          </Field>
        </motion.div>
      )}

      {form.adType === "rent" && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-4"
        >
          <Field label="سعر الإيجار (ريال / يوم) *">
            <Input
              type="number"
              placeholder="0"
              value={form.price}
              onChange={(e) => set("price", e.target.value)}
              className="bg-card border-border"
            />
          </Field>
        </motion.div>
      )}

      {/* Featured toggle */}
      <div className="flex items-center justify-between p-4 bg-gradient-to-l from-amber-500/10 to-transparent rounded-xl border border-amber-500/30">
        <div>
          <p className="text-sm font-semibold text-amber-300 flex items-center gap-1">
            ⭐ إعلان مميز
          </p>
          <p className="text-xs text-muted-foreground">
            ظهور في أعلى نتائج البحث وصفحة الرئيسية
          </p>
        </div>
        <Switch
          checked={form.featured}
          onCheckedChange={(v) => set("featured", v)}
        />
      </div>
    </div>
  );
}

/* ─────────────── Step 5: Location ─────────────── */
function StepLocation({
  form,
  set,
}: {
  form: FormData;
  set: (k: keyof FormData, v: FormData[keyof FormData]) => void;
}) {
  return (
    <div className="space-y-5">
      <SectionHeader
        title="الموقع والتواصل"
        subtitle="حدد موقع الحيوان وطريقة التواصل"
      />

      <Field label="المدينة *">
        <Select
          value={form.city}
          onValueChange={(v) => set("city", v)}
        >
          <SelectTrigger className="bg-card border-border">
            <SelectValue placeholder="اختر المدينة" />
          </SelectTrigger>
          <SelectContent>
            {CITIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>

      <Field label="الحي / المنطقة">
        <Input
          placeholder="مثال: حي النزهة"
          value={form.district}
          onChange={(e) => set("district", e.target.value)}
          className="bg-card border-border"
          dir="rtl"
        />
      </Field>

      <div className="flex items-center justify-between p-4 bg-card rounded-xl border border-border">
        <div>
          <p className="text-sm font-semibold text-foreground">
            توفر التوصيل
          </p>
          <p className="text-xs text-muted-foreground">
            هل تقدم خدمة التوصيل؟
          </p>
        </div>
        <Switch
          checked={form.deliveryAvailable}
          onCheckedChange={(v) => set("deliveryAvailable", v)}
        />
      </div>

      <Field label="رقم الجوال *">
        <Input
          type="tel"
          placeholder="05XXXXXXXX"
          value={form.phone}
          onChange={(e) => set("phone", e.target.value)}
          className="bg-card border-border"
          dir="ltr"
        />
      </Field>

      <div className="flex items-center justify-between p-4 bg-card rounded-xl border border-border">
        <div>
          <p className="text-sm font-semibold text-foreground flex items-center gap-1">
            📱 تفعيل واتساب
          </p>
          <p className="text-xs text-muted-foreground">
            السماح للمشترين بالتواصل عبر واتساب
          </p>
        </div>
        <Switch
          checked={form.whatsapp}
          onCheckedChange={(v) => set("whatsapp", v)}
        />
      </div>

      {/* Summary card */}
      <div className="p-4 bg-primary/5 rounded-xl border border-primary/20 space-y-2">
        <p className="text-sm font-bold text-primary">ملخص الإعلان</p>
        <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-xs">
          <span className="text-muted-foreground">الفئة:</span>
          <span className="text-foreground font-medium">
            {CATEGORIES.find((c) => c.id === form.category)?.label ?? "—"}
          </span>
          <span className="text-muted-foreground">العنوان:</span>
          <span className="text-foreground font-medium truncate">
            {form.title || "—"}
          </span>
          <span className="text-muted-foreground">نوع الإعلان:</span>
          <span className="text-foreground font-medium">
            {form.adType === "sale"
              ? "بيع مباشر"
              : form.adType === "auction"
                ? "مزاد"
                : "تأجير"}
          </span>
          <span className="text-muted-foreground">السعر:</span>
          <span className="text-foreground font-medium">
            {form.adType === "auction"
              ? `${form.startingBid || "—"} ريال (بداية)`
              : `${form.price || "—"} ريال`}
          </span>
          <span className="text-muted-foreground">المدينة:</span>
          <span className="text-foreground font-medium">
            {form.city || "—"}
          </span>
          <span className="text-muted-foreground">الصور:</span>
          <span className="text-foreground font-medium">
            {form.images.length} صورة
          </span>
        </div>
      </div>
    </div>
  );
}

/* ─────────────── Helpers ─────────────── */
function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <div>
      <h2 className="text-xl font-bold text-foreground">{title}</h2>
      <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>
    </div>
  );
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-semibold text-foreground">{label}</Label>
      {children}
    </div>
  );
}
