import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Star,
  MapPin,
  Phone,
  MessageSquare,
  CheckCircle,
  BadgeCheck,
  Share2,
  Heart,
  Eye,
  Gavel,
  Package,
  ThumbsUp,
  Clock,
  ChevronLeft,
  Flag,
  ShieldCheck,
  TrendingUp,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils.ts";
import { toast } from "sonner";

/* ─────────── Types ─────────── */
type TabId = "ads" | "reviews" | "about";

/* ─────────── Mock seller data ─────────── */
const SELLER = {
  name: "خالد بن ناصر المطيري",
  username: "@almutairi_k",
  avatar: null as null | string,
  initials: "خ",
  city: "الرياض",
  region: "نجد",
  joinedYear: "2019",
  verified: true,
  trusted: true,
  bio: "مربي إبل وخيول أصيلة منذ أكثر من 20 عاماً. متخصص في سلالات الإبل المجاهيم والوضح. أحرص دائماً على تقديم حيوانات بشهادات صحية معتمدة وسلالة موثقة.",
  phone: "05X XXX XXXX",
  whatsapp: true,
  stats: {
    ads: 34,
    sold: 28,
    rating: 4.9,
    reviews: 127,
    responseTime: "< 1 ساعة",
    memberSince: "5 سنوات",
  },
  badges: ["بائع مميز", "موثق الهوية", "شهادات صحية"],
};

/* ─────────── Mock ads ─────────── */
const SELLER_ADS = [
  {
    id: "1",
    title: "ناقة مجهلة أصيلة - 4 سنوات",
    price: "28,000",
    category: "إبل",
    adType: "sale" as const,
    views: 342,
    image: "https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=400&q=80",
    featured: true,
    saved: false,
    postedAt: "منذ 3 أيام",
  },
  {
    id: "2",
    title: "جمل أبيض - وضح نادر",
    price: "55,000",
    category: "إبل",
    adType: "auction" as const,
    views: 891,
    image: "https://images.unsplash.com/photo-1551730459-92db2a308d6a?w=400&q=80",
    featured: true,
    saved: true,
    postedAt: "منذ يومين",
  },
  {
    id: "3",
    title: "حصان عربي أصيل - 3 سنوات",
    price: "120,000",
    category: "خيول",
    adType: "sale" as const,
    views: 1204,
    image: "https://images.unsplash.com/photo-1589923188900-85dae523342b?w=400&q=80",
    featured: false,
    saved: false,
    postedAt: "منذ أسبوع",
  },
  {
    id: "4",
    title: "ثلاثة بعران شعل للبيع",
    price: "35,000",
    category: "إبل",
    adType: "sale" as const,
    views: 229,
    image: "https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=400&q=80",
    featured: false,
    saved: false,
    postedAt: "منذ أسبوعين",
  },
];

/* ─────────── Mock reviews ─────────── */
const REVIEWS = [
  {
    id: "1",
    reviewer: "عبدالله الشمري",
    initials: "ع",
    rating: 5,
    comment: "بائع ممتاز وصادق، الناقة بالضبط كما وصفها. أنصح بالتعامل معه.",
    date: "منذ أسبوع",
    itemBought: "ناقة مجهلة",
  },
  {
    id: "2",
    reviewer: "فهد القحطاني",
    initials: "ف",
    rating: 5,
    comment: "تعاملت معه مرتين وكل مرة أفضل من السابقة. التوصيل كان سريعاً والحيوانات بصحة ممتازة.",
    date: "منذ شهر",
    itemBought: "حصانان هجين",
  },
  {
    id: "3",
    reviewer: "سعد العنزي",
    initials: "س",
    rating: 4,
    comment: "ناقة جيدة لكن كان في تأخير بسيط بالتوصيل. بشكل عام تجربة إيجابية.",
    date: "منذ شهرين",
    itemBought: "ناقة وضح",
  },
  {
    id: "4",
    reviewer: "محمد الدوسري",
    initials: "م",
    rating: 5,
    comment: "شهادة صحية معتمدة وسلالة موثقة. هذا هو المعيار.",
    date: "منذ 3 أشهر",
    itemBought: "بعير مجهل",
  },
];

/* ─────────── Tabs ─────────── */
const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: "ads", label: "الإعلانات", icon: Package },
  { id: "reviews", label: "التقييمات", icon: Star },
  { id: "about", label: "عن البائع", icon: ShieldCheck },
];

/* ─────────── Main ─────────── */
export default function SellerPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<TabId>("ads");
  const [savedAds, setSavedAds] = useState<Set<string>>(
    new Set(SELLER_ADS.filter((a) => a.saved).map((a) => a.id))
  );
  const [following, setFollowing] = useState(false);

  const toggleSave = (id: string) => {
    setSavedAds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleFollow = () => {
    setFollowing((v) => !v);
    toast.success(following ? "تم إلغاء المتابعة" : "أنت الآن تتابع خالد المطيري");
  };

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {/* Back nav */}
      <div className="sticky top-0 z-10 bg-background/90 backdrop-blur border-b border-border px-4 py-2 flex items-center gap-2">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4 rotate-180" />
          رجوع
        </button>
        <span className="text-muted-foreground">/</span>
        <span className="text-sm text-foreground font-medium truncate">{SELLER.name}</span>
        <div className="flex-1" />
        <button
          onClick={() => {
            toast.success("تم نسخ رابط الملف الشخصي");
          }}
          className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        >
          <Share2 className="w-4 h-4" />
        </button>
        <button
          onClick={() => toast.error("تم الإبلاغ عن هذا الحساب")}
          className="text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
        >
          <Flag className="w-4 h-4" />
        </button>
      </div>

      {/* Hero banner */}
      <div
        className="h-28 relative"
        style={{
          background:
            "linear-gradient(135deg, oklch(0.20 0.08 250) 0%, oklch(0.16 0.05 200) 50%, oklch(0.18 0.04 160) 100%)",
        }}
      >
        <div
          className="absolute inset-0 opacity-10 pointer-events-none"
          style={{
            backgroundImage:
              "repeating-linear-gradient(45deg, transparent, transparent 20px, var(--primary) 20px, var(--primary) 21px)",
          }}
        />
      </div>

      {/* Profile section */}
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-12 mb-5">
          {/* Avatar */}
          <div className="relative w-20 h-20 shrink-0">
            <div className="w-20 h-20 rounded-2xl border-4 border-background bg-gradient-to-br from-primary to-primary/40 flex items-center justify-center text-3xl font-bold text-primary-foreground shadow-xl">
              {SELLER.initials}
            </div>
            {SELLER.verified && (
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-background rounded-full flex items-center justify-center">
                <BadgeCheck className="w-5 h-5 text-primary fill-primary/20" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-foreground">{SELLER.name}</h1>
              {SELLER.trusted && (
                <Badge className="bg-green-500/15 text-green-400 border-green-500/30 border text-[10px]">
                  <CheckCircle className="w-2.5 h-2.5 mr-0.5" />
                  بائع موثوق
                </Badge>
              )}
            </div>
            <p className="text-xs text-muted-foreground">{SELLER.username}</p>
            <div className="flex flex-wrap items-center gap-3 mt-1 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {SELLER.city}، {SELLER.region}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                عضو منذ {SELLER.stats.memberSince}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 shrink-0">
            <Button
              size="sm"
              variant="secondary"
              className={cn(
                "gap-1.5 transition-all",
                following && "bg-primary/15 text-primary border-primary/30"
              )}
              onClick={handleFollow}
            >
              <ThumbsUp className="w-3.5 h-3.5" />
              {following ? "متابَع" : "متابعة"}
            </Button>
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() => toast.info("ميزة المراسلة قادمة قريباً!")}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              مراسلة
            </Button>
          </div>
        </div>

        {/* Badges */}
        <div className="flex flex-wrap gap-2 mb-5">
          {SELLER.badges.map((badge) => (
            <span
              key={badge}
              className="px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium"
            >
              {badge}
            </span>
          ))}
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-6">
          {[
            { label: "إعلان", value: SELLER.stats.ads, icon: Package, color: "text-primary" },
            { label: "مُباع", value: SELLER.stats.sold, icon: TrendingUp, color: "text-green-400" },
            { label: "تقييم", value: SELLER.stats.rating, icon: Star, color: "text-yellow-400" },
            { label: "تقييمات", value: SELLER.stats.reviews, icon: ThumbsUp, color: "text-blue-400" },
            { label: "وقت الرد", value: SELLER.stats.responseTime, icon: Clock, color: "text-amber-400", wide: true },
            { label: "العضوية", value: SELLER.stats.memberSince, icon: ShieldCheck, color: "text-muted-foreground", wide: true },
          ].map((s) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                "bg-card border border-border rounded-xl p-3 text-center",
                (s as typeof s & { wide?: boolean }).wide && "col-span-3 sm:col-span-1"
              )}
            >
              <s.icon className={cn("w-4 h-4 mx-auto mb-1", s.color)} />
              <div className="text-sm font-bold text-foreground leading-tight">{s.value}</div>
              <div className="text-[10px] text-muted-foreground">{s.label}</div>
            </motion.div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex border-b border-border gap-1 mb-5">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 transition-all cursor-pointer -mb-px",
                activeTab === tab.id
                  ? "border-primary text-primary"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="pb-10"
          >
            {activeTab === "ads" && (
              <AdsTab
                savedAds={savedAds}
                onToggleSave={toggleSave}
              />
            )}
            {activeTab === "reviews" && <ReviewsTab />}
            {activeTab === "about" && <AboutTab />}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ─────────── Ads Tab ─────────── */
function AdsTab({
  savedAds,
  onToggleSave,
}: {
  savedAds: Set<string>;
  onToggleSave: (id: string) => void;
}) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"all" | "sale" | "auction">("all");

  const filtered =
    filter === "all"
      ? SELLER_ADS
      : SELLER_ADS.filter((a) => a.adType === filter);

  return (
    <div className="space-y-4">
      {/* Filter row */}
      <div className="flex items-center gap-2">
        <Filter className="w-4 h-4 text-muted-foreground shrink-0" />
        <div className="flex gap-2">
          {(
            [
              { id: "all", label: "الكل" },
              { id: "sale", label: "للبيع" },
              { id: "auction", label: "مزادات" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              onClick={() => setFilter(f.id)}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-medium border transition-all cursor-pointer",
                filter === f.id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card border-border text-muted-foreground hover:border-primary/40"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
        <span className="text-xs text-muted-foreground mr-auto">
          {filtered.length} إعلان
        </span>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {filtered.map((ad, i) => (
          <motion.div
            key={ad.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.06 }}
            className="bg-card border border-border rounded-xl overflow-hidden cursor-pointer hover:border-primary/40 transition-all group"
            onClick={() => navigate("/ad/detail")}
          >
            {/* Image */}
            <div className="relative aspect-[4/3] overflow-hidden">
              <img
                src={ad.image}
                alt={ad.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-400"
              />
              {ad.featured && (
                <div className="absolute top-1.5 right-1.5 bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                  مميز
                </div>
              )}
              {ad.adType === "auction" && (
                <div className="absolute top-1.5 left-1.5 bg-primary text-primary-foreground text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                  <Gavel className="w-2.5 h-2.5" />
                  مزاد
                </div>
              )}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSave(ad.id);
                }}
                className="absolute bottom-1.5 left-1.5 w-6 h-6 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-black/70"
              >
                <Heart
                  className={cn(
                    "w-3.5 h-3.5 transition-colors",
                    savedAds.has(ad.id)
                      ? "text-red-400 fill-red-400"
                      : "text-white"
                  )}
                />
              </button>
            </div>

            {/* Info */}
            <div className="p-2.5">
              <p className="text-xs font-semibold text-foreground truncate">{ad.title}</p>
              <div className="flex items-center justify-between mt-0.5">
                <span className="text-sm font-bold text-primary">{ad.price} ﷼</span>
                <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                  <Eye className="w-3 h-3" />
                  {ad.views}
                </span>
              </div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-[10px] text-muted-foreground">{ad.category}</span>
                <span className="text-[10px] text-muted-foreground">{ad.postedAt}</span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ─────────── Reviews Tab ─────────── */
function ReviewsTab() {
  const ratingBreakdown = [5, 4, 3, 2, 1];
  const counts = [98, 20, 6, 2, 1];
  const total = counts.reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex gap-6 items-center">
          <div className="text-center shrink-0">
            <div className="text-5xl font-black text-foreground">4.9</div>
            <div className="flex items-center gap-0.5 mt-1 justify-center">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  className={cn(
                    "w-3.5 h-3.5",
                    i <= 4
                      ? "text-yellow-400 fill-yellow-400"
                      : "text-yellow-400 fill-yellow-400/30"
                  )}
                />
              ))}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {total} تقييم
            </div>
          </div>
          <div className="flex-1 space-y-1.5">
            {ratingBreakdown.map((stars, i) => (
              <div key={stars} className="flex items-center gap-2 text-xs">
                <span className="text-muted-foreground w-3 text-left">{stars}</span>
                <Star className="w-3 h-3 text-yellow-400 fill-yellow-400 shrink-0" />
                <div className="flex-1 bg-muted rounded-full h-1.5 overflow-hidden">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${(counts[i] / total) * 100}%` }}
                    transition={{ delay: i * 0.08, duration: 0.5 }}
                    className="h-full bg-yellow-400 rounded-full"
                  />
                </div>
                <span className="text-muted-foreground w-5 text-left">{counts[i]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Reviews list */}
      <div className="space-y-3">
        {REVIEWS.map((review, i) => (
          <motion.div
            key={review.id}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.07 }}
            className="bg-card border border-border rounded-xl p-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary shrink-0">
                {review.initials}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="font-semibold text-sm text-foreground">
                    {review.reviewer}
                  </span>
                  <span className="text-xs text-muted-foreground shrink-0">
                    {review.date}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={cn(
                        "w-3 h-3",
                        s <= review.rating
                          ? "text-yellow-400 fill-yellow-400"
                          : "text-muted fill-muted"
                      )}
                    />
                  ))}
                  <span className="text-[10px] text-muted-foreground mr-1">
                    اشترى: {review.itemBought}
                  </span>
                </div>
                <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                  {review.comment}
                </p>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ─────────── About Tab ─────────── */
function AboutTab() {
  return (
    <div className="space-y-5 max-w-lg">
      {/* Bio */}
      <div className="bg-card border border-border rounded-xl p-4 space-y-2">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-primary" />
          نبذة
        </h3>
        <p className="text-sm text-muted-foreground leading-relaxed">{SELLER.bio}</p>
      </div>

      {/* Contact info */}
      <div className="bg-card border border-border rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Phone className="w-4 h-4 text-primary" />
          التواصل
        </h3>
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">رقم الجوال</span>
          <span className="text-sm font-semibold text-foreground">{SELLER.phone}</span>
        </div>
        {SELLER.whatsapp && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">واتساب</span>
            <Badge className="bg-green-500/15 text-green-400 border-green-500/30 border text-xs">
              متاح
            </Badge>
          </div>
        )}
        <div className="flex items-center justify-between">
          <span className="text-sm text-muted-foreground">متوسط وقت الرد</span>
          <span className="text-sm font-semibold text-foreground">
            {SELLER.stats.responseTime}
          </span>
        </div>
      </div>

      {/* Verification */}
      <div className="bg-card border border-border rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-primary" />
          التحقق والموثوقية
        </h3>
        {[
          { label: "هوية موثقة", done: true },
          { label: "رقم جوال موثق", done: true },
          { label: "شهادات صحية معتمدة", done: true },
          { label: "سجل تجاري", done: false },
        ].map((item) => (
          <div key={item.label} className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{item.label}</span>
            {item.done ? (
              <CheckCircle className="w-4 h-4 text-green-400" />
            ) : (
              <span className="text-xs text-muted-foreground">غير مكتمل</span>
            )}
          </div>
        ))}
      </div>

      {/* Report */}
      <button
        onClick={() => toast.error("تم الإبلاغ عن هذا الحساب. سيتم مراجعته قريباً.")}
        className="flex items-center gap-2 text-xs text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
      >
        <Flag className="w-3.5 h-3.5" />
        الإبلاغ عن هذا الحساب
      </button>
    </div>
  );
}
