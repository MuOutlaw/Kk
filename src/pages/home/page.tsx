import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { Eye, Flame, MapPin, Clock, BadgeCheck, TrendingUp, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge.tsx";
import { Input } from "@/components/ui/input.tsx";
import { toast } from "sonner";

// ─── Mock Data ────────────────────────────────────────────────────────────────

const liveAuctions = [
{
  id: "1",
  thumbnail: "https://images.unsplash.com/photo-1761299148204-8f04efdc92cd?w=400&q=80",
  seller: "مزرعة الأمير",
  livestockType: "أغنام نجدية",
  currentBid: 4800,
  viewers: 312,
  badge: "مميز"
},
{
  id: "2",
  thumbnail: "https://images.unsplash.com/photo-1615380100633-c0bcc60b7686?w=400&q=80",
  seller: "مزرعة الجنوب",
  livestockType: "إبل مجاهيم",
  currentBid: 18500,
  viewers: 541,
  badge: null
},
{
  id: "3",
  thumbnail: "https://images.unsplash.com/photo-1635104849113-fe2659823775?w=400&q=80",
  seller: "خالد العتيبي",
  livestockType: "أغنام بربرية",
  currentBid: 3200,
  viewers: 187,
  badge: null
},
{
  id: "4",
  thumbnail: "https://images.unsplash.com/photo-1659870461071-9bf6852f3cdd?w=400&q=80",
  seller: "مزرعة النخيل",
  livestockType: "إبل وضح",
  currentBid: 24000,
  viewers: 720,
  badge: "نادر"
},
{
  id: "5",
  thumbnail: "https://images.unsplash.com/photo-1744509112830-7c849d266075?w=400&q=80",
  seller: "عبدالله القحطاني",
  livestockType: "خراف عواسي",
  currentBid: 5600,
  viewers: 234,
  badge: null
}];


const categories = [
{ icon: "🐑", label: "الأغنام", count: 1248, href: "?cat=sheep", color: "from-emerald-900/40 to-emerald-800/20" },
{ icon: "🐪", label: "الإبل", count: 634, href: "?cat=camels", color: "from-amber-900/40 to-amber-800/20" },
{ icon: "⭐", label: "السلالات النادرة", count: 89, href: "?cat=rare", color: "from-purple-900/40 to-purple-800/20" },
{ icon: "🌾", label: "الأعلاف", count: 456, href: "?cat=feed", color: "from-yellow-900/40 to-yellow-800/20" },
{ icon: "🚚", label: "الخدمات", count: 213, href: "?cat=services", color: "from-blue-900/40 to-blue-800/20" }];


const featuredAds = [
{
  id: "a1",
  image: "https://images.unsplash.com/photo-1761299147258-13a7a140c06c?w=400&q=80",
  title: "10 رؤوس أغنام نجدية أصيلة",
  price: 15000,
  city: "الرياض",
  time: "منذ ساعتين",
  verified: true,
  featured: true
},
{
  id: "a2",
  image: "https://images.unsplash.com/photo-1615380098674-d28bf1a87cd3?w=400&q=80",
  title: "ناقة مجهيم للبيع عمر 3 سنوات",
  price: 22000,
  city: "جدة",
  time: "منذ 5 ساعات",
  verified: true,
  featured: false
},
{
  id: "a3",
  image: "https://images.unsplash.com/photo-1635094545846-6c9daf98ec16?w=400&q=80",
  title: "قطيع أغنام بربرية 20 رأس",
  price: 28000,
  city: "الطائف",
  time: "منذ يوم",
  verified: false,
  featured: true
},
{
  id: "a4",
  image: "https://images.unsplash.com/photo-1659870461039-50668b2a58c8?w=400&q=80",
  title: "إبل للإيجار لمناسبات وأفراح",
  price: 500,
  city: "مكة المكرمة",
  time: "منذ 3 أيام",
  verified: true,
  featured: false
},
{
  id: "a5",
  image: "https://images.unsplash.com/photo-1761299147141-ae8d8cf8a0dd?w=400&q=80",
  title: "خروف شامي مميز للعيد",
  price: 2800,
  city: "الدمام",
  time: "منذ ساعة",
  verified: false,
  featured: false
},
{
  id: "a6",
  image: "https://images.unsplash.com/photo-1653985764997-b8f463b64356?w=400&q=80",
  title: "تجمع إبل حمر نادرة للبيع",
  price: 45000,
  city: "القصيم",
  time: "منذ 2 ساعات",
  verified: true,
  featured: true
}];


// ─── Sub-components ────────────────────────────────────────────────────────────

function LiveAuctionCard({ auction, index }: {auction: typeof liveAuctions[0];index: number;}) {
  const navigate = useNavigate();
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07, duration: 0.4 }}
      onClick={() => navigate("/auction/live")}
      className="flex-shrink-0 w-56 sm:w-64 cursor-pointer group">
      
      <div className="relative rounded-lg overflow-hidden bg-card border border-border hover:border-primary/40 transition-all duration-200">
        {/* Thumbnail */}
        <div className="relative h-36 overflow-hidden">
          <img
            src={auction.thumbnail}
            alt={auction.livestockType}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          
          {/* Live badge */}
          <div className="absolute top-2 right-2 flex items-center gap-1 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
            مباشر
          </div>
          {/* Special badge */}
          {auction.badge &&
          <div className="absolute top-2 left-2 bg-primary/90 text-primary-foreground text-[10px] font-bold px-2 py-0.5 rounded-full">
              {auction.badge}
            </div>
          }
          {/* Viewer count */}
          <div className="absolute bottom-2 left-2 flex items-center gap-1 bg-black/60 text-white text-[10px] px-1.5 py-0.5 rounded-full">
            <Eye size={10} />
            {auction.viewers.toLocaleString("ar-SA")}
          </div>
        </div>
        {/* Info */}
        <div className="p-3">
          <p className="text-xs text-muted-foreground mb-0.5">{auction.seller}</p>
          <p className="text-sm font-semibold text-foreground truncate">{auction.livestockType}</p>
          <div className="flex items-center justify-between mt-2">
            <div className="flex items-center gap-1">
              <Flame size={12} className="text-primary" />
              <span className="text-primary font-bold text-sm">{auction.currentBid.toLocaleString("ar-SA")} ر.س</span>
            </div>
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">أعلى مزايدة</Badge>
          </div>
        </div>
      </div>
    </motion.div>);

}

function AdCard({ ad, index }: {ad: typeof featuredAds[0];index: number;}) {
  const navigate = useNavigate();
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.4 }}
      onClick={() => navigate("/ad/detail")}
      className="cursor-pointer group">
      
      <div className="bg-card border border-border rounded-lg overflow-hidden hover:border-primary/30 transition-all duration-200 h-full flex flex-col">
        <div className="relative h-44 overflow-hidden">
          <img
            src={ad.image}
            alt={ad.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          
          {ad.featured &&
          <div className="absolute top-2 right-2 bg-amber-500 text-black text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <TrendingUp size={9} /> مميز
            </div>
          }
        </div>
        <div className="p-3 flex-1 flex flex-col gap-1.5">
          <div className="flex items-start gap-1.5">
            {ad.verified && <BadgeCheck size={14} className="text-primary mt-0.5 flex-shrink-0" />}
            <p className="text-sm font-semibold text-foreground line-clamp-2 leading-snug">{ad.title}</p>
          </div>
          <p className="text-primary font-bold text-base mt-auto">
            {ad.price.toLocaleString("ar-SA")} ر.س
          </p>
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1"><MapPin size={10} />{ad.city}</span>
            <span className="flex items-center gap-1"><Clock size={10} />{ad.time}</span>
          </div>
        </div>
      </div>
    </motion.div>);

}

// ─── Main Home Page ────────────────────────────────────────────────────────────

export default function HomePage() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/search?q=${encodeURIComponent(q)}` : "/search");
  };

  return (
    <div className="min-h-full pb-10" dir="rtl">
      {/* ── Hero Banner ── */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden"
        style={{
          background: "linear-gradient(160deg, oklch(0.13 0.05 240) 0%, oklch(0.10 0.04 250) 50%, oklch(0.14 0.08 155) 100%)"
        }}>
        
        {/* Background decoration */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-20 -left-20 w-72 h-72 rounded-full opacity-10"
          style={{ background: "radial-gradient(circle, oklch(0.72 0.18 152), transparent 70%)" }} />
          <div className="absolute -bottom-10 right-10 w-56 h-56 rounded-full opacity-8"
          style={{ background: "radial-gradient(circle, oklch(0.65 0.2 240), transparent 70%)" }} />
          <div className="absolute top-4 right-4 text-[120px] opacity-5 select-none leading-none">🐪</div>
        </div>

        <div className="relative z-10 px-4 pt-6 pb-5 max-w-3xl mx-auto">
          {/* Title */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1, duration: 0.45 }}
            className="mb-1">
            
            <h1 className="text-3xl md:text-4xl font-extrabold text-foreground leading-tight">
              سوق الصفاة
            </h1>
            <p className="text-primary text-sm md:text-base font-semibold mt-0.5">
              بيع وشراء الماشية المباشر — أغنام، إبل، وأكثر
            </p>
          </motion.div>

          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2, duration: 0.4 }}
            className="text-muted-foreground text-xs md:text-sm mt-2 mb-5 max-w-md">
            
            منصة المزادات الحية للماشية في المملكة العربية السعودية ودول الخليج
          </motion.p>

          {/* ── Action Buttons ── */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3, duration: 0.4 }}
            className="flex flex-col sm:flex-row gap-3">
            
            {/* Live Auction CTA — primary */}
            <button
              onClick={() => navigate("/go-live")}
              className="flex items-center justify-center gap-3 px-5 py-3 rounded-xl cursor-pointer group transition-all duration-200 active:scale-95 text-right"
              style={{ background: "linear-gradient(135deg, #dc2626, #b91c1c)" }}>
              
              <div className="flex flex-col items-start flex-1">
                <span className="text-white font-extrabold text-sm md:text-base leading-tight flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-white rounded-full animate-pulse inline-block" />
                  فتح مزاد مباشر
                </span>
                <span className="text-red-200 text-xs mt-0.5">ابدأ بثك وزايد الآن</span>
              </div>
              <div className="flex-shrink-0 w-8 h-8 rounded-lg bg-white/15 flex items-center justify-center group-hover:bg-white/25 transition-colors">
                <span className="text-lg">🎙️</span>
              </div>
            </button>

            {/* Post Ad CTA — secondary */}
            <button
              onClick={() => navigate("/post-ad")}
              className="flex items-center justify-center gap-3 px-6 py-4 rounded-2xl cursor-pointer group transition-all duration-200 active:scale-95 text-right border"
              style={{
                background: "linear-gradient(135deg, oklch(0.18 0.08 240), oklch(0.14 0.06 240))",
                borderColor: "oklch(0.72 0.18 152 / 0.4)"
              }}>
              
              <div className="flex flex-col items-start flex-1">
                <span className="text-foreground font-extrabold text-base md:text-lg leading-tight">
                  ➕ إضافة إعلان
                </span>
                <span className="text-muted-foreground text-xs mt-0.5">أعلن عن مواشيك بسرعة وسهولة</span>
              </div>
              <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center group-hover:bg-primary/30 transition-colors">
                <span className="text-2xl">📋</span>
              </div>
            </button>
          </motion.div>

          {/* ── Search Bar ── */}
          <motion.form
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.4 }}
            onSubmit={handleSearch}
            className="flex gap-2 mt-4">
            
            <div className="relative flex-1">
              <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ابحث عن أغنام، إبل، أعلاف..."
                className="pr-9 h-10 bg-background/50 border-border/60 text-sm focus:border-primary/60"
                dir="rtl"
                onClick={() => navigate("/search")}
                readOnly
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-lg text-sm font-semibold cursor-pointer transition-all active:scale-95"
              style={{ background: "linear-gradient(135deg, oklch(0.72 0.18 152), oklch(0.62 0.2 152))", color: "black" }}>
              بحث
            </button>
          </motion.form>

          {/* Quick category shortcuts */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.35 }}
            className="flex gap-2 mt-3 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
            
            {categories.map((cat) => (
              <button
                key={cat.href}
                onClick={() => navigate(`/search${cat.href}`)}
                className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs border border-border/50 bg-background/30 text-foreground/80 hover:border-primary/50 hover:text-foreground transition-all cursor-pointer">
                <span>{cat.icon}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </motion.div>

          {/* Quick stats bar */}
          















          
        </div>

        {/* Bottom gradient line */}
        <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
      </motion.div>

      {/* ── Section 1: Live Auctions ── */}
      <section className="mt-7 px-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 bg-red-500 rounded-full animate-pulse" />
            <h2 className="text-base font-bold text-foreground">المزادات المباشرة</h2>
            <Badge variant="destructive" className="text-[10px] px-1.5 py-0">
              {liveAuctions.length} مباشر
            </Badge>
          </div>
          <button
            onClick={() => navigate("/auction/live")}
            className="text-primary text-xs hover:underline cursor-pointer">
            
            عرض الكل
          </button>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-3 scrollbar-hide" style={{ scrollbarWidth: "none" }}>
          {liveAuctions.map((a, i) =>
          <LiveAuctionCard key={a.id} auction={a} index={i} />
          )}
        </div>
      </section>

      {/* ── Section 2: Service Cards ── */}
      <section className="mt-7 px-4">
        <h2 className="text-base font-bold text-foreground mb-3">الخدمات</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Card 1: Premium Subscriptions */}
          <motion.button
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            onClick={() => navigate("/subscriptions")}
            className="rounded-2xl p-5 flex flex-col gap-3 bg-gradient-to-br from-amber-900/40 to-amber-800/20 border border-amber-500/30 hover:border-amber-400/60 transition-all cursor-pointer group text-right">
            
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
              <span className="text-2xl">👑</span>
            </div>
            <div>
              <p className="font-bold text-foreground text-sm">الباقات المميزة</p>
              <p className="text-xs text-muted-foreground mt-0.5">ثبّت إعلانك في الأعلى وزِد ظهورك</p>
            </div>
            <div className="flex items-center gap-1">
              <span className="text-[11px] text-amber-400 font-semibold">تبدأ من 29 ر.س</span>
            </div>
          </motion.button>

          {/* Card 2: Platform Fees (coming soon) */}
          <motion.button
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            onClick={() => toast.info("سداد رسوم المنصة — قريباً")}
            className="rounded-2xl p-5 flex flex-col gap-3 bg-gradient-to-br from-sky-900/40 to-sky-800/20 border border-sky-500/20 hover:border-sky-400/40 transition-all cursor-pointer group text-right">
            
            <div className="w-10 h-10 rounded-xl bg-sky-500/20 flex items-center justify-center">
              <span className="text-2xl">💳</span>
            </div>
            <div>
              <p className="font-bold text-foreground text-sm">سداد رسوم المنصة</p>
              <p className="text-xs text-muted-foreground mt-0.5">نظام عمولة المنصة والمدفوعات</p>
            </div>
            <span className="text-[11px] text-sky-400 font-semibold">قريباً</span>
          </motion.button>

          {/* Card 3: Nafaz Verification */}
          <motion.button
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            onClick={() => navigate("/verify-nafaz")}
            className="rounded-2xl p-5 flex flex-col gap-3 bg-gradient-to-br from-emerald-900/40 to-emerald-800/20 border border-emerald-500/20 hover:border-emerald-400/40 transition-all cursor-pointer group text-right">
            
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 flex items-center justify-center">
              <span className="text-2xl">🛡️</span>
            </div>
            <div>
              <p className="font-bold text-foreground text-sm">توثيق الحساب</p>
              <p className="text-xs text-muted-foreground mt-0.5">وثّق حسابك عبر نفاذ للحصول على حساب موثوق</p>
            </div>
            <span className="text-[11px] text-emerald-400 font-semibold">عبر نفاذ</span>
          </motion.button>
        </div>
      </section>

      {/* ── Section 3: Featured Ads ── */}
      <section className="mt-7 px-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-foreground">الإعلانات المميزة</h2>
          <button
            onClick={() => navigate("/classifieds")}
            className="text-primary text-xs hover:underline cursor-pointer">
            
            عرض الكل
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3">
          {featuredAds.map((ad, i) =>
          <AdCard key={ad.id} ad={ad} index={i} />
          )}
        </div>
      </section>
    </div>);

}