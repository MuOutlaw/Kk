import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Heart,
  Trash2,
  Eye,
  Gavel,
  MapPin,
  SlidersHorizontal,
  Search,
  Star,
  Bell,
  BellOff,
  Share2,
  ChevronDown,
  Grid3X3,
  List,
  X,
  Tag,
  TrendingDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils.ts";
import { toast } from "sonner";

/* ─────────── Types ─────────── */
type ViewMode = "grid" | "list";
type SortKey = "recent" | "price_asc" | "price_desc" | "most_viewed";
type CollectionId = "all" | string;

interface SavedAd {
  id: string;
  title: string;
  price: number;
  priceLabel: string;
  category: string;
  city: string;
  adType: "sale" | "auction" | "rent";
  views: number;
  image: string;
  savedAt: string;
  seller: string;
  featured: boolean;
  priceAlert: boolean;
  priceDrop?: number; // percentage
  collection: string;
}

/* ─────────── Mock data ─────────── */
const INITIAL_ADS: SavedAd[] = [
  {
    id: "1",
    title: "ناقة مجهلة أصيلة – 4 سنوات",
    price: 28000,
    priceLabel: "28,000",
    category: "إبل",
    city: "الرياض",
    adType: "sale",
    views: 342,
    image: "https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=400&q=80",
    savedAt: "منذ يومين",
    seller: "خالد المطيري",
    featured: true,
    priceAlert: true,
    priceDrop: undefined,
    collection: "إبل",
  },
  {
    id: "2",
    title: "حصان عربي أصيل – 3 سنوات",
    price: 120000,
    priceLabel: "120,000",
    category: "خيول",
    city: "جدة",
    adType: "sale",
    views: 1204,
    image: "https://images.unsplash.com/photo-1589923188900-85dae523342b?w=400&q=80",
    savedAt: "منذ أسبوع",
    seller: "مزرعة النجود",
    featured: false,
    priceAlert: false,
    priceDrop: 8,
    collection: "خيول",
  },
  {
    id: "3",
    title: "جمل وضح نادر – مزاد",
    price: 55000,
    priceLabel: "55,000",
    category: "إبل",
    city: "الرياض",
    adType: "auction",
    views: 891,
    image: "https://images.unsplash.com/photo-1551730459-92db2a308d6a?w=400&q=80",
    savedAt: "منذ 3 أيام",
    seller: "خالد المطيري",
    featured: true,
    priceAlert: true,
    priceDrop: undefined,
    collection: "إبل",
  },
  {
    id: "4",
    title: "خروف نجدي أصيل",
    price: 3500,
    priceLabel: "3,500",
    category: "أغنام",
    city: "القصيم",
    adType: "sale",
    views: 128,
    image: "https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=400&q=80",
    savedAt: "منذ 5 أيام",
    seller: "عبدالله الشمري",
    featured: false,
    priceAlert: false,
    priceDrop: 15,
    collection: "أغنام",
  },
  {
    id: "5",
    title: "ثلاثة بعران شعل للبيع",
    price: 35000,
    priceLabel: "35,000",
    category: "إبل",
    city: "حائل",
    adType: "sale",
    views: 229,
    image: "https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=400&q=80",
    savedAt: "منذ أسبوعين",
    seller: "ناصر العتيبي",
    featured: false,
    priceAlert: false,
    priceDrop: undefined,
    collection: "إبل",
  },
];

const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "recent", label: "الأحدث حفظاً" },
  { key: "price_asc", label: "السعر: الأقل أولاً" },
  { key: "price_desc", label: "السعر: الأعلى أولاً" },
  { key: "most_viewed", label: "الأكثر مشاهدة" },
];

/* ─────────── Helpers ─────────── */
function sortAds(ads: SavedAd[], key: SortKey): SavedAd[] {
  const copy = [...ads];
  if (key === "price_asc") return copy.sort((a, b) => a.price - b.price);
  if (key === "price_desc") return copy.sort((a, b) => b.price - a.price);
  if (key === "most_viewed") return copy.sort((a, b) => b.views - a.views);
  return copy; // recent = original order
}

/* ─────────── Main ─────────── */
export default function SavedPage() {
  const navigate = useNavigate();
  const [ads, setAds] = useState<SavedAd[]>(INITIAL_ADS);
  const [view, setView] = useState<ViewMode>("grid");
  const [sort, setSort] = useState<SortKey>("recent");
  const [search, setSearch] = useState("");
  const [activeCollection, setActiveCollection] = useState<CollectionId>("all");
  const [removing, setRemoving] = useState<string | null>(null);

  /* Derived collections */
  const collections = ["all", ...Array.from(new Set(ads.map((a) => a.collection)))];

  /* Filtered + sorted */
  const filtered = sortAds(
    ads.filter((ad) => {
      const matchSearch =
        !search ||
        ad.title.includes(search) ||
        ad.category.includes(search) ||
        ad.city.includes(search);
      const matchCollection =
        activeCollection === "all" || ad.collection === activeCollection;
      return matchSearch && matchCollection;
    }),
    sort
  );

  const removeAd = (id: string) => {
    setRemoving(id);
    setTimeout(() => {
      setAds((prev) => prev.filter((a) => a.id !== id));
      setRemoving(null);
      toast.success("تم إزالة الإعلان من المحفوظات");
    }, 300);
  };

  const clearAll = () => {
    setAds([]);
    toast.success("تم مسح جميع المحفوظات");
  };

  const toggleAlert = (id: string) => {
    setAds((prev) =>
      prev.map((a) =>
        a.id === id ? { ...a, priceAlert: !a.priceAlert } : a
      )
    );
    const ad = ads.find((a) => a.id === id);
    if (ad) {
      toast.success(
        ad.priceAlert
          ? "تم إيقاف تنبيه السعر"
          : "سيتم تنبيهك عند انخفاض السعر"
      );
    }
  };

  const sortLabel =
    SORT_OPTIONS.find((s) => s.key === sort)?.label ?? "الأحدث";

  return (
    <div className="min-h-screen bg-background pb-10" dir="rtl">
      {/* Page Header */}
      <div className="border-b border-border px-4 py-5 max-w-5xl mx-auto">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold text-foreground flex items-center gap-2">
              <Heart className="w-5 h-5 text-red-400 fill-red-400" />
              المحفوظات والمفضلة
            </h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              {ads.length} إعلان محفوظ
            </p>
          </div>
          {ads.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive gap-1.5 text-xs"
              onClick={clearAll}
            >
              <Trash2 className="w-3.5 h-3.5" />
              مسح الكل
            </Button>
          )}
        </div>

        {/* Search */}
        <div className="relative mt-4">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="ابحث في محفوظاتك..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="bg-card border-border pr-9"
            dir="rtl"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 mt-4">
        {/* Collections pills */}
        <div className="flex gap-2 overflow-x-auto pb-2 mb-4 scrollbar-hide">
          {collections.map((col) => (
            <button
              key={col}
              onClick={() => setActiveCollection(col)}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border transition-all cursor-pointer shrink-0",
                activeCollection === col
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card border-border text-muted-foreground hover:border-primary/40"
              )}
            >
              {col === "all" ? "الكل" : col}
              <span className="mr-1 opacity-60">
                ({col === "all" ? ads.length : ads.filter((a) => a.collection === col).length})
              </span>
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div className="flex items-center justify-between mb-4 gap-3">
          <span className="text-xs text-muted-foreground">
            {filtered.length} نتيجة
          </span>
          <div className="flex items-center gap-2">
            {/* Sort */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1.5 text-xs h-8 border-border"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  {sortLabel}
                  <ChevronDown className="w-3 h-3 opacity-60" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {SORT_OPTIONS.map((opt) => (
                  <DropdownMenuItem
                    key={opt.key}
                    onClick={() => setSort(opt.key)}
                    className={cn(
                      "cursor-pointer text-sm",
                      sort === opt.key && "text-primary font-semibold"
                    )}
                  >
                    {opt.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>

            {/* View toggle */}
            <div className="flex border border-border rounded-lg overflow-hidden">
              <button
                onClick={() => setView("grid")}
                className={cn(
                  "p-1.5 transition-colors cursor-pointer",
                  view === "grid"
                    ? "bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                <Grid3X3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setView("list")}
                className={cn(
                  "p-1.5 transition-colors cursor-pointer",
                  view === "list"
                    ? "bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                <List className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Price-drop banner */}
        {ads.some((a) => a.priceDrop) && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 bg-green-500/10 border border-green-500/20 rounded-xl flex items-center gap-2"
          >
            <TrendingDown className="w-4 h-4 text-green-400 shrink-0" />
            <p className="text-xs text-green-300">
              انخفض سعر{" "}
              <span className="font-bold">
                {ads.filter((a) => a.priceDrop).length} إعلانات
              </span>{" "}
              في محفوظاتك! تحقق منها الآن.
            </p>
          </motion.div>
        )}

        {/* Content */}
        {filtered.length === 0 ? (
          <EmptyState hasAds={ads.length > 0} onClearSearch={() => setSearch("")} />
        ) : view === "grid" ? (
          <GridView
            ads={filtered}
            removing={removing}
            onRemove={removeAd}
            onToggleAlert={toggleAlert}
            onNavigate={() => navigate("/ad/detail")}
            onSellerNavigate={() => navigate("/seller")}
          />
        ) : (
          <ListView
            ads={filtered}
            removing={removing}
            onRemove={removeAd}
            onToggleAlert={toggleAlert}
            onNavigate={() => navigate("/ad/detail")}
          />
        )}
      </div>
    </div>
  );
}

/* ─────────── Grid View ─────────── */
function GridView({
  ads,
  removing,
  onRemove,
  onToggleAlert,
  onNavigate,
  onSellerNavigate,
}: {
  ads: SavedAd[];
  removing: string | null;
  onRemove: (id: string) => void;
  onToggleAlert: (id: string) => void;
  onNavigate: () => void;
  onSellerNavigate: () => void;
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
      <AnimatePresence>
        {ads.map((ad, i) => (
          <motion.div
            key={ad.id}
            layout
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{
              opacity: removing === ad.id ? 0 : 1,
              scale: removing === ad.id ? 0.88 : 1,
            }}
            exit={{ opacity: 0, scale: 0.88 }}
            transition={{ duration: 0.22, delay: removing ? 0 : i * 0.04 }}
            className="bg-card border border-border rounded-xl overflow-hidden group cursor-pointer hover:border-primary/40 transition-colors"
          >
            {/* Image */}
            <div
              className="relative aspect-[4/3] overflow-hidden"
              onClick={onNavigate}
            >
              <img
                src={ad.image}
                alt={ad.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-400"
              />
              {/* Badges */}
              <div className="absolute top-1.5 right-1.5 flex flex-col gap-1">
                {ad.featured && (
                  <span className="bg-amber-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
                    مميز
                  </span>
                )}
                {ad.adType === "auction" && (
                  <span className="bg-primary text-primary-foreground text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                    <Gavel className="w-2.5 h-2.5" />
                    مزاد
                  </span>
                )}
              </div>
              {ad.priceDrop && (
                <div className="absolute top-1.5 left-1.5 bg-green-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full flex items-center gap-0.5">
                  <TrendingDown className="w-2.5 h-2.5" />
                  -{ad.priceDrop}%
                </div>
              )}
              {/* Remove */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onRemove(ad.id);
                }}
                className="absolute bottom-1.5 right-1.5 w-6 h-6 bg-black/60 backdrop-blur-sm rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer hover:bg-red-500/80"
              >
                <X className="w-3 h-3 text-white" />
              </button>
            </div>

            {/* Info */}
            <div className="p-2.5" onClick={onNavigate}>
              <p className="text-xs font-semibold text-foreground truncate">{ad.title}</p>
              <div className="flex items-center justify-between mt-0.5">
                <span className="text-sm font-bold text-primary">{ad.priceLabel} ﷼</span>
                <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                  <Eye className="w-3 h-3" />
                  {ad.views}
                </span>
              </div>
              <div className="flex items-center gap-1 mt-1">
                <MapPin className="w-2.5 h-2.5 text-muted-foreground" />
                <span className="text-[10px] text-muted-foreground">{ad.city}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="border-t border-border px-2.5 py-1.5 flex items-center justify-between gap-1">
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleAlert(ad.id);
                }}
                className={cn(
                  "flex items-center gap-1 text-[10px] font-medium transition-colors cursor-pointer",
                  ad.priceAlert
                    ? "text-primary"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {ad.priceAlert ? (
                  <Bell className="w-3 h-3 fill-primary" />
                ) : (
                  <BellOff className="w-3 h-3" />
                )}
                تنبيه
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onSellerNavigate();
                }}
                className="text-[10px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer flex items-center gap-1"
              >
                <Star className="w-3 h-3" />
                البائع
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  toast.success("تم نسخ رابط الإعلان");
                }}
                className="text-[10px] text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                <Share2 className="w-3 h-3" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ─────────── List View ─────────── */
function ListView({
  ads,
  removing,
  onRemove,
  onToggleAlert,
  onNavigate,
}: {
  ads: SavedAd[];
  removing: string | null;
  onRemove: (id: string) => void;
  onToggleAlert: (id: string) => void;
  onNavigate: () => void;
}) {
  return (
    <div className="space-y-2">
      <AnimatePresence>
        {ads.map((ad, i) => (
          <motion.div
            key={ad.id}
            layout
            initial={{ opacity: 0, x: 20 }}
            animate={{
              opacity: removing === ad.id ? 0 : 1,
              x: removing === ad.id ? -40 : 0,
            }}
            exit={{ opacity: 0, x: -40 }}
            transition={{ duration: 0.22, delay: removing ? 0 : i * 0.04 }}
            className="bg-card border border-border rounded-xl overflow-hidden flex hover:border-primary/30 transition-colors"
          >
            {/* Image */}
            <div
              className="w-24 h-24 shrink-0 cursor-pointer overflow-hidden"
              onClick={onNavigate}
            >
              <img
                src={ad.image}
                alt={ad.title}
                className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
              />
            </div>

            {/* Content */}
            <div
              className="flex-1 p-3 min-w-0 cursor-pointer"
              onClick={onNavigate}
            >
              <div className="flex items-start gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground truncate">
                    {ad.title}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                    <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                      <MapPin className="w-2.5 h-2.5" />
                      {ad.city}
                    </span>
                    <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                      <Tag className="w-2.5 h-2.5" />
                      {ad.category}
                    </span>
                    {ad.adType === "auction" && (
                      <span className="flex items-center gap-0.5 text-[10px] text-primary font-medium">
                        <Gavel className="w-2.5 h-2.5" />
                        مزاد
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-sm font-bold text-primary">
                      {ad.priceLabel} ﷼
                    </span>
                    {ad.priceDrop && (
                      <span className="flex items-center gap-0.5 text-[10px] text-green-400 font-bold">
                        <TrendingDown className="w-3 h-3" />
                        انخفض {ad.priceDrop}%
                      </span>
                    )}
                  </div>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {ad.seller} · حُفظ {ad.savedAt}
                  </p>
                </div>
              </div>
            </div>

            {/* Side actions */}
            <div className="flex flex-col items-center justify-around py-2 px-2 border-r border-border gap-1">
              <button
                onClick={() => onToggleAlert(ad.id)}
                className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer",
                  ad.priceAlert
                    ? "bg-primary/15 text-primary"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                )}
                title={ad.priceAlert ? "إيقاف التنبيه" : "تفعيل تنبيه السعر"}
              >
                {ad.priceAlert ? (
                  <Bell className="w-3.5 h-3.5 fill-primary" />
                ) : (
                  <BellOff className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                onClick={() => onRemove(ad.id)}
                className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:bg-red-500/20 hover:text-red-400 transition-colors cursor-pointer"
                title="إزالة من المحفوظات"
              >
                <Heart className="w-3.5 h-3.5 fill-red-400 text-red-400" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* ─────────── Empty State ─────────── */
function EmptyState({
  hasAds,
  onClearSearch,
}: {
  hasAds: boolean;
  onClearSearch: () => void;
}) {
  const navigate = useNavigate();
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-20 text-center"
    >
      <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
        <Heart className="w-9 h-9 text-red-400" />
      </div>
      <h3 className="text-lg font-bold text-foreground mb-1">
        {hasAds ? "لا توجد نتائج" : "لا توجد إعلانات محفوظة"}
      </h3>
      <p className="text-sm text-muted-foreground mb-5 max-w-xs">
        {hasAds
          ? "جرب تغيير كلمة البحث أو الفئة"
          : "ابدأ بتصفح الإعلانات واحفظ ما يعجبك للرجوع إليه لاحقاً"}
      </p>
      {hasAds ? (
        <Button variant="secondary" size="sm" onClick={onClearSearch}>
          مسح البحث
        </Button>
      ) : (
        <Button size="sm" className="gap-2" onClick={() => navigate("/classifieds")}>
          تصفح الإعلانات
        </Button>
      )}
    </motion.div>
  );
}
