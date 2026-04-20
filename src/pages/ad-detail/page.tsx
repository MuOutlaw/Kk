import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  ArrowRight, ChevronLeft, ChevronRight, MapPin, Clock, Eye,
  BadgeCheck, ShieldCheck, Star, Phone, MessageCircle, Share2,
  Heart, Flag, Video, TrendingUp, ChevronDown, Expand,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { cn } from "@/lib/utils.ts";
import { toast } from "sonner";

// ─── Mock Data ─────────────────────────────────────────────────────────────────

const AD = {
  id: "1",
  title: "10 رؤوس أغنام نجدية أصيلة — من مزرعة موثوقة",
  price: 15000,
  priceUnit: "ر.س",
  negotiable: true,
  category: "أغنام",
  breed: "نجدية أصيلة",
  age: "2-3 سنوات",
  quantity: 10,
  weight: "45-60 كيلو للرأس",
  gender: "مختلط (ذكور وإناث)",
  vaccinated: true,
  inspected: true,
  city: "الرياض",
  region: "منطقة الرياض",
  postedAt: "منذ ساعتين",
  views: 842,
  saves: 47,
  hasLiveAuction: true,
  featured: true,
  description: `أقدم لكم 10 رؤوس أغنام نجدية أصيلة من أجود السلالات، تم تربيتها في مزرعتنا منذ الصغر بأعلى معايير الرعاية والتغذية.

الأغنام في صحة ممتازة، مطعمة بالكامل، ومفحوصة طبياً من قِبل طبيب بيطري معتمد. وزن كل رأس يتراوح بين 45-60 كيلوجرام.

مناسبة للتربية أو للمناسبات والأفراح. السعر قابل للتفاوض عند الشراء بالجملة.

للاستفسار والمعاينة، يرجى التواصل مباشرة.`,
  images: [
    "https://images.unsplash.com/photo-1761299148204-8f04efdc92cd?w=800&q=80",
    "https://images.unsplash.com/photo-1682687221073-53ad74c2cad7?w=800&q=80",
    "https://images.unsplash.com/photo-1761299147258-13a7a140c06c?w=800&q=80",
    "https://images.unsplash.com/photo-1635094545846-6c9daf98ec16?w=800&q=80",
    "https://images.unsplash.com/photo-1637362892841-55901cdbf94d?w=800&q=80",
  ],
  seller: {
    name: "مزرعة الأمير",
    avatar: "م",
    verified: true,
    rating: 4.9,
    reviewCount: 234,
    memberSince: "2019",
    totalAds: 87,
    responseTime: "خلال ساعة",
    phone: "+966 55 123 4567",
  },
};

const RELATED_ADS = [
  {
    id: "r1",
    image: "https://images.unsplash.com/photo-1744509112830-7c849d266075?w=300&q=80",
    title: "خراف عواسي 15 رأس",
    price: 19500, city: "تبوك", verified: true, time: "منذ يومين",
  },
  {
    id: "r2",
    image: "https://images.unsplash.com/photo-1635104849113-fe2659823775?w=300&q=80",
    title: "أغنام بربرية 20 رأس للبيع",
    price: 28000, city: "الطائف", verified: false, time: "منذ يوم",
  },
  {
    id: "r3",
    image: "https://images.unsplash.com/photo-1682687221213-56e250b36fdd?w=300&q=80",
    title: "خروف نادر ذو قرون مجدولة",
    price: 12000, city: "الرياض", verified: true, time: "منذ ساعات",
  },
  {
    id: "r4",
    image: "https://images.unsplash.com/photo-1761299147141-ae8d8cf8a0dd?w=300&q=80",
    title: "كبش مميز للتربية — 65 كيلو",
    price: 3500, city: "عسير", verified: false, time: "منذ ساعة",
  },
];

// ─── Image Gallery ──────────────────────────────────────────────────────────────

function ImageGallery({ images }: { images: string[] }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const prev = () => setActiveIdx((i) => (i - 1 + images.length) % images.length);
  const next = () => setActiveIdx((i) => (i + 1) % images.length);

  return (
    <>
      <div className="space-y-2">
        {/* Main image */}
        <div className="relative rounded-xl overflow-hidden bg-card aspect-[4/3] group cursor-zoom-in" onClick={() => setLightboxOpen(true)}>
          <AnimatePresence mode="wait">
            <motion.img
              key={activeIdx}
              src={images[activeIdx]}
              alt="صورة الإعلان"
              className="w-full h-full object-cover"
              initial={{ opacity: 0, scale: 1.03 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            />
          </AnimatePresence>

          {/* Arrows */}
          {images.length > 1 && (
            <>
              <button
                onClick={(e) => { e.stopPropagation(); prev(); }}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-black/50 rounded-full text-white hover:bg-black/70 transition opacity-0 group-hover:opacity-100 cursor-pointer backdrop-blur-sm"
              >
                <ChevronRight size={18} />
              </button>
              <button
                onClick={(e) => { e.stopPropagation(); next(); }}
                className="absolute left-2 top-1/2 -translate-y-1/2 p-2 bg-black/50 rounded-full text-white hover:bg-black/70 transition opacity-0 group-hover:opacity-100 cursor-pointer backdrop-blur-sm"
              >
                <ChevronLeft size={18} />
              </button>
            </>
          )}

          {/* Image counter */}
          <div className="absolute bottom-3 left-3 bg-black/60 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm">
            {activeIdx + 1} / {images.length}
          </div>

          {/* Expand icon */}
          <div className="absolute top-3 left-3 p-1.5 bg-black/50 rounded-full text-white opacity-0 group-hover:opacity-100 transition backdrop-blur-sm">
            <Expand size={14} />
          </div>

          {/* Featured badge */}
          {AD.featured && (
            <div className="absolute top-3 right-3 flex items-center gap-1 bg-amber-500 text-black text-xs font-bold px-2.5 py-1 rounded-full">
              <TrendingUp size={11} /> مميز
            </div>
          )}
        </div>

        {/* Thumbnails */}
        <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: "none" }}>
          {images.map((img, i) => (
            <button
              key={i}
              onClick={() => setActiveIdx(i)}
              className={cn(
                "flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all cursor-pointer",
                i === activeIdx ? "border-primary" : "border-transparent opacity-60 hover:opacity-100"
              )}
            >
              <img src={img} alt="" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {lightboxOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4"
            onClick={() => setLightboxOpen(false)}
          >
            <button
              className="absolute top-4 right-4 p-2 bg-white/10 rounded-full text-white hover:bg-white/20 transition cursor-pointer"
              onClick={() => setLightboxOpen(false)}
            >
              <X size={20} />
            </button>
            <motion.img
              key={activeIdx}
              src={images[activeIdx]}
              alt=""
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="max-w-full max-h-full rounded-xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
            {images.length > 1 && (
              <>
                <button
                  onClick={(e) => { e.stopPropagation(); prev(); }}
                  className="absolute right-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 rounded-full text-white hover:bg-white/20 transition cursor-pointer"
                >
                  <ChevronRight size={22} />
                </button>
                <button
                  onClick={(e) => { e.stopPropagation(); next(); }}
                  className="absolute left-4 top-1/2 -translate-y-1/2 p-3 bg-white/10 rounded-full text-white hover:bg-white/20 transition cursor-pointer"
                >
                  <ChevronLeft size={22} />
                </button>
              </>
            )}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5">
              {images.map((_, i) => (
                <button
                  key={i}
                  onClick={(e) => { e.stopPropagation(); setActiveIdx(i); }}
                  className={cn(
                    "w-2 h-2 rounded-full transition-all cursor-pointer",
                    i === activeIdx ? "bg-white scale-125" : "bg-white/40"
                  )}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

// ─── Seller Card ───────────────────────────────────────────────────────────────

function SellerCard() {
  const navigate = useNavigate();
  const [saved, setSaved] = useState(false);

  const handleCall = () => window.location.href = `tel:${AD.seller.phone}`;
  const handleWhatsApp = () => window.open(`https://wa.me/${AD.seller.phone.replace(/\D/g, "")}`, "_blank");
  const handleChat = () => {
    toast.info("سيتم فتح المحادثة مع البائع قريباً عند ربط الإعلانات بالحسابات الحقيقية");
    navigate("/messages");
  };
  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast.success("تم نسخ رابط الإعلان");
  };

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      {/* Price section */}
      <div className="p-4 border-b border-border">
        <div className="flex items-start justify-between gap-2 mb-1">
          <div>
            <p className="text-xs text-muted-foreground mb-0.5">السعر</p>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-primary">
                {AD.price.toLocaleString("ar-SA")}
              </span>
              <span className="text-base text-muted-foreground">{AD.priceUnit}</span>
            </div>
            {AD.negotiable && (
              <span className="text-xs text-primary/70 font-medium">قابل للتفاوض</span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => { setSaved((v) => !v); toast.success(saved ? "تم إزالة الإعلان من المحفوظات" : "تم حفظ الإعلان"); }}
              className={cn(
                "p-2 rounded-full border transition-all cursor-pointer",
                saved ? "bg-red-500/10 border-red-500/30 text-red-400" : "border-border text-muted-foreground hover:border-primary/40"
              )}
            >
              <Heart size={16} className={saved ? "fill-red-400" : ""} />
            </button>
            <button
              onClick={handleShare}
              className="p-2 rounded-full border border-border text-muted-foreground hover:border-primary/40 transition-all cursor-pointer"
            >
              <Share2 size={16} />
            </button>
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Eye size={11} />{AD.views.toLocaleString("ar-SA")} مشاهدة</span>
          <span className="flex items-center gap-1"><Heart size={11} />{AD.saves} حفظ</span>
          <span className="flex items-center gap-1"><Clock size={11} />{AD.postedAt}</span>
        </div>
      </div>

      {/* CTA Buttons */}
      <div className="p-4 space-y-2.5">
        <Button
          className="w-full gap-2 h-11 text-sm font-bold cursor-pointer bg-green-600 hover:bg-green-500 text-white border-0"
          onClick={handleCall}
        >
          <Phone size={16} />
          اتصال بالبائع
        </Button>
        <Button
          className="w-full gap-2 h-11 text-sm font-bold cursor-pointer"
          style={{ background: "#25d366", color: "white" }}
          onClick={handleWhatsApp}
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
          واتساب
        </Button>
        <Button
          variant="secondary"
          className="w-full gap-2 h-11 text-sm font-bold cursor-pointer"
          onClick={handleChat}
        >
          <MessageCircle size={16} />
          دردشة مباشرة
        </Button>
      </div>

      {/* Seller Info */}
      <div className="px-4 pb-4 border-t border-border pt-4">
        <p className="text-xs text-muted-foreground mb-2.5">معلومات البائع</p>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-primary/20 flex items-center justify-center text-lg font-bold text-primary flex-shrink-0">
            {AD.seller.avatar}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-semibold text-sm text-foreground">{AD.seller.name}</span>
              {AD.seller.verified && <ShieldCheck size={14} className="text-primary" />}
            </div>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <Star size={10} className="text-amber-400 fill-amber-400" />
              <span>{AD.seller.rating}</span>
              <span>({AD.seller.reviewCount} تقييم)</span>
            </div>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          {[
            { label: "عضو منذ", value: AD.seller.memberSince },
            { label: "إعلانات", value: AD.seller.totalAds },
            { label: "وقت الرد", value: AD.seller.responseTime },
          ].map((stat) => (
            <div key={stat.label} className="bg-secondary rounded-lg p-2">
              <p className="text-xs font-bold text-foreground">{stat.value}</p>
              <p className="text-[10px] text-muted-foreground mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>

        <button
          className="mt-3 w-full text-center text-xs text-primary hover:underline cursor-pointer"
          onClick={() => navigate("/seller")}
        >
          عرض ملف البائع وكل إعلاناته ({AD.seller.totalAds})
        </button>
      </div>
    </div>
  );
}

// ─── Details Table ─────────────────────────────────────────────────────────────

function DetailsTable() {
  const rows = [
    { label: "التصنيف", value: AD.category },
    { label: "السلالة", value: AD.breed },
    { label: "العمر", value: AD.age },
    { label: "الكمية", value: `${AD.quantity} رأس` },
    { label: "الوزن", value: AD.weight },
    { label: "الجنس", value: AD.gender },
    { label: "التطعيم", value: AD.vaccinated ? "✅ مطعمة" : "❌ غير مطعمة" },
    { label: "الفحص الطبي", value: AD.inspected ? "✅ مفحوصة" : "❌ لم تفحص" },
    { label: "الموقع", value: `${AD.city}، ${AD.region}` },
  ];

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-border">
        <h2 className="text-sm font-bold text-foreground">تفاصيل الإعلان</h2>
      </div>
      <div className="divide-y divide-border">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between px-4 py-2.5 text-sm">
            <span className="text-muted-foreground">{row.label}</span>
            <span className="font-medium text-foreground text-left">{row.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function AdDetailPage() {
  const navigate = useNavigate();
  const [descExpanded, setDescExpanded] = useState(false);

  return (
    <div className="min-h-full pb-24 md:pb-8" dir="rtl">
      {/* Breadcrumb */}
      <div
        className="sticky top-0 z-10 flex items-center gap-2 px-4 py-2.5 border-b border-border text-sm"
        style={{ background: "oklch(0.118 0.03 240)" }}
      >
        <Link to="/" className="text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 cursor-pointer">
          <ArrowRight size={14} />
          الرئيسية
        </Link>
        <ChevronLeft size={12} className="text-muted-foreground" />
        <Link to="/classifieds" className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer">
          الإعلانات
        </Link>
        <ChevronLeft size={12} className="text-muted-foreground" />
        <span className="text-foreground font-medium truncate max-w-[150px] sm:max-w-xs">
          {AD.title}
        </span>
      </div>

      {/* Live Auction Banner */}
      {AD.hasLiveAuction && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="mx-4 mt-4 rounded-xl border border-red-500/40 cursor-pointer hover:border-red-500/60 transition-all"
          style={{ background: "linear-gradient(135deg, oklch(0.2 0.1 20) 0%, oklch(0.16 0.06 20) 100%)" }}
          onClick={() => navigate("/auction/live")}
        >
          <div className="flex items-center justify-between px-4 py-3 gap-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-full flex-shrink-0">
                <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                مباشر الآن
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">مزاد مباشر متاح لهذا النوع!</p>
                <p className="text-xs text-muted-foreground">شاهد وزايد الآن على أغنام نجدية مباشرة</p>
              </div>
            </div>
            <Button
              size="sm"
              className="gap-1.5 flex-shrink-0 cursor-pointer bg-red-600 hover:bg-red-500 text-white border-0 text-xs"
              onClick={() => navigate("/auction/live")}
            >
              <Video size={13} />
              شاهد المزاد
            </Button>
          </div>
        </motion.div>
      )}

      {/* Content */}
      <div className="px-4 mt-4 grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* ── Left / Main column ── */}
        <div className="lg:col-span-2 space-y-4">
          {/* Title + badges */}
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              {AD.vaccinated && (
                <Badge className="gap-1 text-xs bg-primary/15 text-primary border-primary/25">
                  <BadgeCheck size={11} /> بائع موثق
                </Badge>
              )}
              {AD.featured && (
                <Badge className="gap-1 text-xs bg-amber-500/15 text-amber-400 border-amber-500/25">
                  <TrendingUp size={11} /> إعلان مميز
                </Badge>
              )}
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <MapPin size={11} />{AD.city}
              </span>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <Clock size={11} />{AD.postedAt}
              </span>
            </div>
            <h1 className="text-xl font-bold text-foreground leading-snug">{AD.title}</h1>
          </div>

          {/* Image Gallery */}
          <ImageGallery images={AD.images} />

          {/* Description */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border">
              <h2 className="text-sm font-bold text-foreground">الوصف</h2>
            </div>
            <div className="px-4 py-3">
              <p
                className={cn(
                  "text-sm text-muted-foreground leading-relaxed whitespace-pre-line transition-all",
                  !descExpanded && "line-clamp-4"
                )}
              >
                {AD.description}
              </p>
              <button
                onClick={() => setDescExpanded((v) => !v)}
                className="mt-2 flex items-center gap-1 text-xs text-primary hover:underline cursor-pointer"
              >
                {descExpanded ? "عرض أقل" : "عرض الكل"}
                <ChevronDown size={13} className={cn("transition-transform", descExpanded && "rotate-180")} />
              </button>
            </div>
          </div>

          {/* Details Table */}
          <DetailsTable />

          {/* Location Map placeholder */}
          <div className="bg-card border border-border rounded-xl overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <h2 className="text-sm font-bold text-foreground">الموقع</h2>
              <span className="text-xs text-muted-foreground flex items-center gap-1">
                <MapPin size={11} className="text-primary" />{AD.city}، {AD.region}
              </span>
            </div>
            <div
              className="h-40 flex items-center justify-center text-muted-foreground text-sm gap-2"
              style={{
                background: "linear-gradient(135deg, oklch(0.16 0.04 240), oklch(0.14 0.03 240))",
                backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.03'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
              }}
            >
              <MapPin size={20} className="text-primary" />
              <span>{AD.city}، المملكة العربية السعودية</span>
            </div>
          </div>

          {/* Report */}
          <button
            onClick={() => toast.info("تم إرسال بلاغك، شكراً لمساعدتنا")}
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition-colors cursor-pointer"
          >
            <Flag size={12} />
            الإبلاغ عن هذا الإعلان
          </button>
        </div>

        {/* ── Right column: Seller + price (desktop) ── */}
        <div className="hidden lg:block space-y-4">
          <SellerCard />
        </div>
      </div>

      {/* Related Ads */}
      <section className="px-4 mt-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-foreground">إعلانات مشابهة</h2>
          <Link to="/classifieds" className="text-primary text-xs hover:underline cursor-pointer">
            عرض الكل
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {RELATED_ADS.map((ad, i) => (
            <motion.div
              key={ad.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06 }}
              onClick={() => navigate("/ad/detail")}
              className="bg-card border border-border rounded-xl overflow-hidden hover:border-primary/30 transition-all cursor-pointer group"
            >
              <div className="aspect-[4/3] overflow-hidden">
                <img src={ad.image} alt={ad.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              </div>
              <div className="p-2.5">
                <div className="flex items-start gap-1 mb-1">
                  {ad.verified && <BadgeCheck size={11} className="text-primary mt-0.5 flex-shrink-0" />}
                  <p className="text-xs font-medium text-foreground line-clamp-2 leading-snug">{ad.title}</p>
                </div>
                <p className="text-primary text-sm font-bold">{ad.price.toLocaleString("ar-SA")} ر.س</p>
                <p className="text-[10px] text-muted-foreground flex items-center gap-0.5 mt-0.5">
                  <MapPin size={9} />{ad.city} · {ad.time}
                </p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Mobile sticky CTA bar */}
      <div
        className="fixed bottom-0 left-0 right-0 p-3 border-t border-border flex gap-2 lg:hidden z-20"
        style={{ background: "oklch(0.14 0.035 240)" }}
      >
        <Button
          className="flex-1 gap-1.5 h-11 font-bold cursor-pointer bg-green-600 hover:bg-green-500 text-white border-0"
          onClick={() => window.location.href = `tel:${AD.seller.phone}`}
        >
          <Phone size={15} />
          اتصال
        </Button>
        <Button
          className="flex-1 gap-1.5 h-11 font-bold cursor-pointer"
          style={{ background: "#25d366", color: "white" }}
          onClick={() => window.open(`https://wa.me/${AD.seller.phone.replace(/\D/g, "")}`, "_blank")}
        >
          <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
          واتساب
        </Button>
        <Button
          variant="secondary"
          className="h-11 px-3 cursor-pointer"
          onClick={() => navigate("/messages")}
        >
          <MessageCircle size={16} />
        </Button>
      </div>
    </div>
  );
}
