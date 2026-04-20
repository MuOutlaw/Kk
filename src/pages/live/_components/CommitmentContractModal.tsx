import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { toast } from "sonner";
import {
  Shield,
  FileText,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Scale,
} from "lucide-react";

interface CommitmentContractModalProps {
  /** ما الذي يحاول المستخدم فعله (لعرضه في الرسالة) */
  action: string;
  onAccepted: () => void;
  onClose: () => void;
}

const CONTRACT_CLAUSES = [
  "أتعهد بتقديم معلومات صادقة وصحيحة عن الماشية المعروضة في المزاد أو البث المباشر.",
  "أقر بأنني لن أشارك في أي عملية تلاعب أو غش في المزايدات.",
  "أوافق على أن المنصة تتقاضى عمولة 5% من قيمة الصفقة النهائية تُسجَّل كذمة مالية تُسدَّد لاحقاً.",
  "أتحمل المسؤولية القانونية الكاملة عن أي تضليل أو تلاعب قد يضر المشترين أو المنصة.",
  "أوافق على إيقاف حسابي فوراً في حال اكتشاف أي مخالفة للشروط.",
  "أقر بأنني قرأت وفهمت جميع بنود العقد وأوافق عليها بالكامل.",
];

export default function CommitmentContractModal({
  action,
  onAccepted,
  onClose,
}: CommitmentContractModalProps) {
  const [agreed, setAgreed] = useState(false);
  const [signing, setSigning] = useState(false);

  const hasContract = useQuery(api.contracts.hasSignedContract);
  const signContractMutation = useMutation(api.contracts.signContract);

  const handleSign = async () => {
    if (!agreed) {
      toast.error("يجب تفعيل مربع الموافقة أولاً");
      return;
    }
    setSigning(true);
    try {
      await signContractMutation();
      toast.success("تم قبول عقد الالتزام بنجاح");
      onAccepted();
    } catch {
      toast.error("حدث خطأ أثناء تسجيل الموافقة");
    } finally {
      setSigning(false);
    }
  };

  // إذا كان العقد مسجلاً مسبقاً، نفذ الإجراء مباشرة
  if (hasContract === true) {
    onAccepted();
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" dir="rtl">
      {/* خلفية معتمة */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      <div className="relative bg-card border border-border rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
        {/* رأس النافذة */}
        <div className="sticky top-0 bg-card border-b border-border px-5 py-4 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
              <Scale className="w-5 h-5 text-primary" />
            </div>
            <div>
              <h2 className="font-bold text-foreground text-base">عقد الالتزام</h2>
              <p className="text-xs text-muted-foreground">
                مطلوب للمتابعة: {action}
              </p>
            </div>
          </div>
        </div>

        {/* محتوى العقد */}
        <div className="px-5 py-4 space-y-4">
          {/* تحذير */}
          <div className="flex items-start gap-2.5 p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl">
            <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
            <p className="text-xs text-amber-300">
              لا يمكن إغلاق هذه النافذة بدون الموافقة على عقد الالتزام. هذا شرط إلزامي لاستخدام خدمات المزادات والبث المباشر.
            </p>
          </div>

          {/* مقدمة العقد */}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              <h3 className="font-semibold text-foreground text-sm">بنود العقد</h3>
            </div>
            <p className="text-xs text-muted-foreground">
              بين <strong className="text-foreground">منصة سوق الصفاة</strong> (الطرف الأول) و<strong className="text-foreground">المستخدم</strong> (الطرف الثاني):
            </p>
          </div>

          {/* البنود */}
          <div className="space-y-2.5">
            {CONTRACT_CLAUSES.map((clause, i) => (
              <div key={i} className="flex items-start gap-2.5 p-3 bg-background rounded-xl border border-border">
                <div className="w-5 h-5 rounded-full bg-primary/15 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="text-[10px] font-bold text-primary">{i + 1}</span>
                </div>
                <p className="text-xs text-foreground leading-relaxed">{clause}</p>
              </div>
            ))}
          </div>

          {/* قسم العمولة */}
          <div className="p-3.5 bg-blue-500/10 border border-blue-500/20 rounded-xl space-y-1">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-blue-400" />
              <p className="text-xs font-semibold text-blue-300">نظام العمولة (5%)</p>
            </div>
            <p className="text-xs text-blue-200/80">
              تُسجَّل عمولة 5% من قيمة كل صفقة كذمة مالية على التاجر — لا يُطلب الدفع قبل البث أو المزاد، بل تُحصَّل لاحقاً حسب سياسة المنصة.
            </p>
          </div>

          {/* مربع الموافقة */}
          <div
            className={`flex items-start gap-3 p-4 rounded-xl border-2 cursor-pointer transition-all ${
              agreed
                ? "border-primary bg-primary/5"
                : "border-border bg-background hover:border-primary/50"
            }`}
            onClick={() => setAgreed((v) => !v)}
          >
            <Checkbox
              checked={agreed}
              onCheckedChange={(val) => setAgreed(val === true)}
              className="mt-0.5"
            />
            <p className="text-sm font-semibold text-foreground leading-relaxed">
              أقر وأوافق على عقد الالتزام وأتعهد بالصدق وعدم الغش وتحمّل المسؤولية القانونية
            </p>
          </div>
        </div>

        {/* أزرار */}
        <div className="sticky bottom-0 bg-card border-t border-border px-5 py-3 rounded-b-2xl flex gap-3">
          <Button
            className="flex-1 gap-2 cursor-pointer"
            disabled={!agreed || signing}
            onClick={() => void handleSign()}
          >
            {signing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                جاري التسجيل...
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                أوافق وأواصل
              </>
            )}
          </Button>
          <Button
            variant="ghost"
            className="cursor-pointer"
            onClick={onClose}
          >
            إلغاء
          </Button>
        </div>
      </div>
    </div>
  );
}
