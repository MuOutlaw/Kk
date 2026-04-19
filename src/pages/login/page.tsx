import { motion } from "motion/react";
import { SignInButton } from "@/components/ui/signin.tsx";
import { useAuth } from "@/hooks/use-auth.ts";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Shield, Star, Gavel, Users, CheckCircle, Zap } from "lucide-react";

const FEATURES = [
  { icon: Gavel, text: "مزادات حية مباشرة", desc: "شارك في مزادات الإبل والمواشي مباشرة" },
  { icon: Shield, text: "بيئة آمنة وموثوقة", desc: "تحقق من هوية البائعين والمشترين" },
  { icon: Star, text: "إعلانات مميزة", desc: "انشر إعلانك وابلغ أوسع شريحة من المشترين" },
  { icon: Users, text: "مجتمع كبير", desc: "آلاف البائعين والمشترين في منطقة MENA" },
];

export default function LoginPage() {
  const { isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      navigate("/");
    }
  }, [isAuthenticated, isLoading, navigate]);

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center relative overflow-hidden"
      dir="rtl"
      style={{ background: "linear-gradient(135deg, #060f1e 0%, #0a1628 50%, #0d1f3c 100%)" }}
    >
      {/* Decorative blobs */}
      <div className="absolute top-0 right-0 w-96 h-96 rounded-full opacity-10 blur-3xl" style={{ background: "radial-gradient(circle, #c9a227 0%, transparent 70%)" }} />
      <div className="absolute bottom-0 left-0 w-80 h-80 rounded-full opacity-8 blur-3xl" style={{ background: "radial-gradient(circle, #1a56db 0%, transparent 70%)" }} />

      {/* Grid pattern overlay */}
      <div
        className="absolute inset-0 opacity-5"
        style={{
          backgroundImage: "linear-gradient(#c9a227 1px, transparent 1px), linear-gradient(90deg, #c9a227 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      />

      <div className="relative z-10 w-full max-w-md px-6 py-10">
        {/* Logo */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-10"
        >
          <div className="flex items-center justify-center gap-3 mb-4">
            <div
              className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl font-black shadow-2xl"
              style={{ background: "linear-gradient(135deg, #c9a227, #f0c040)", boxShadow: "0 8px 32px rgba(201,162,39,0.4)" }}
            >
              ص
            </div>
            <div className="text-right">
              <h1 className="text-3xl font-black text-white tracking-wide">الصفاة</h1>
              <p className="text-xs" style={{ color: "#c9a227" }}>منصة المواشي الأولى</p>
            </div>
          </div>
        </motion.div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.15 }}
          className="rounded-2xl p-8 border"
          style={{ background: "rgba(10,22,40,0.8)", borderColor: "rgba(201,162,39,0.2)", backdropFilter: "blur(20px)" }}
        >
          <h2 className="text-2xl font-bold text-white mb-2 text-center">مرحباً بك</h2>
          <p className="text-center text-sm mb-8" style={{ color: "#8899bb" }}>
            سجّل دخولك للوصول إلى منصة الصفاة
          </p>

          {/* Features */}
          <div className="space-y-3 mb-8">
            {FEATURES.map((f, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.3 + i * 0.08 }}
                className="flex items-center gap-3 p-3 rounded-xl"
                style={{ background: "rgba(201,162,39,0.06)", border: "1px solid rgba(201,162,39,0.1)" }}
              >
                <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: "rgba(201,162,39,0.15)" }}>
                  <f.icon className="w-4 h-4" style={{ color: "#c9a227" }} />
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold text-white">{f.text}</p>
                  <p className="text-xs" style={{ color: "#8899bb" }}>{f.desc}</p>
                </div>
                <CheckCircle className="w-4 h-4 mr-auto shrink-0" style={{ color: "#22c55e" }} />
              </motion.div>
            ))}
          </div>

          {/* Sign In Button */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.7 }}
          >
            <SignInButton
              signInText="تسجيل الدخول / إنشاء حساب"
              className="w-full h-12 text-base font-bold rounded-xl cursor-pointer"
              style={{ background: "linear-gradient(135deg, #c9a227, #f0c040)", color: "#060f1e" } as React.CSSProperties}
              showIcon={false}
            />
          </motion.div>

          <div className="mt-4 flex items-center gap-2 justify-center">
            <Zap className="w-3 h-3" style={{ color: "#8899bb" }} />
            <p className="text-xs text-center" style={{ color: "#8899bb" }}>
              يمكنك تسجيل الدخول بحسابك Google أو عبر البريد الإلكتروني
            </p>
          </div>
        </motion.div>

        {/* Footer */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.9 }}
          className="text-center text-xs mt-6"
          style={{ color: "#4a5a7a" }}
        >
          بتسجيل الدخول، أنت توافق على شروط الاستخدام وسياسة الخصوصية
        </motion.p>
      </div>
    </div>
  );
}
