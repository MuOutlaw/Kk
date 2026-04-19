import { useState, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Search, SlidersHorizontal, MapPin, Clock, BadgeCheck,
  TrendingUp, ChevronDown, X, Grid2X2, List, Video,
  Filter,
} from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet.tsx";
import { Slider } from "@/components/ui/slider.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";

// ─── Types ─────────────────────────────────────────────────────────────────────

type Category = "all" | "sheep" | "camels" | "rare" | "feed" | "services";
type SortOption = "newest" | "price_asc" | "price_desc" | "popular";

type Ad = {
  id: string;
  image: string;
  title: string;
  price: number;
  priceUnit: string;
  city: string;
  region: string;
  time: string;
  category: Category;
  verified: boolean;
  featured: boolean;
  hasLiveAuction?: boolean;
  views: number;
};

// ─── Mock Ads Data ─────────────────────────────────────────────────────────────

const ALL_ADS: Ad[] = [
  {
    id: "1", category: "sheep", verified: true, featured: true, hasLiveAuction: true,
    image: "https://images.unsplash.com/photo-1761299148204-8f04efdc92cd?w=400&q=80",
    title: "10 رؤوس أغنام نجدية أصيلة — من مزرعة موثوقة",
    price: 15000, priceUnit: "ر.س", city: "الرياض", region: "الرياض",
    time: "منذ ساعتين", views: 842,
  },
  {
    id: "2", category: "camels", verified: true, featured: false, hasLiveAuction: true,
    image: "https://images.unsplash.com/photo-1615380100633-c0bcc60b7686?w=400&q=80",
    title: "ناقة مجهيم للبيع — عمر 3 سنوات بصحة ممتازة",
    price: 22000, priceUnit: "ر.س", city: "جدة", region: "مكة المكرمة",
    time: "منذ 5 ساعات", views: 1230,
  },
  {
    id: "3", category: "sheep", verified: false, featured: true,
    image: "https://images.unsplash.com/photo-1635094545846-6c9daf98ec16?w=400&q=80",
    title: "قطيع أغنام بربرية 20 رأس — سعر شامل",
    price: 28000, priceUnit: "ر.س", city: "الطائف", region: "مكة المكرمة",
    time: "منذ يوم", views: 564,
  },
  {
    id: "4", category: "services", verified: true, featured: false,
    image: "https://images.unsplash.com/photo-1680392407804-af4efe9b7611?w=400&q=80",
    title: "نقل مواشي داخل المملكة — شاحنات مجهزة",
    price: 500, priceUnit: "ر.س/رأس", city: "مكة المكرمة", region: "مكة المكرمة",
    time: "منذ 3 أيام", views: 321,
  },
  {
    id: "5", category: "sheep", verified: false, featured: false,
    image: "https://images.unsplash.com/photo-1761299147258-13a7a140c06c?w=400&q=80",
    title: "خروف شامي مميز جاهز للعيد",
    price: 2800, priceUnit: "ر.س", city: "الدمام", region: "المنطقة الشرقية",
    time: "منذ ساعة", views: 445,
  },
  {
    id: "6", category: "camels", verified: true, featured: true,
    image: "https://images.unsplash.com/photo-1653985764997-b8f463b64356?w=400&q=80",
    title: "إبل حمر نادرة — 5 رؤوس من أجود السلالات",
    price: 45000, priceUnit: "ر.س", city: "القصيم", region: "القصيم",
    time: "منذ ساعتين", views: 1870,
  },
  {
    id: "7", category: "feed", verified: true, featured: false,
    image: "https://images.unsplash.com/photo-1663161138173-b6a443033530?w=400&q=80",
    title: "علف نجيل وبرسيم طازج — توصيل للمزارع",
    price: 350, priceUnit: "ر.س/طن", city: "الرياض", region: "الرياض",
    time: "منذ 4 ساعات", views: 213,
  },
  {
    id: "8", category: "rare", verified: true, featured: true,
    image: "https://images.unsplash.com/photo-1659870458506-ddac0e9cd413?w=400&q=80",
    title: "إبل بيضاء نادرة — سلالة وضح أصيلة",
    price: 85000, priceUnit: "ر.س", city: "المدينة المنورة", region: "المدينة المنورة",
    time: "منذ 6 ساعات", views: 2341,
  },
  {
    id: "9", category: "sheep", verified: true, featured: false,
    image: "https://images.unsplash.com/photo-1635104849113-fe2659823775?w=400&q=80",
    title: "أغنام عواسي للبيع — 15 رأس بحالة ممتازة",
    price: 19500, priceUnit: "ر.س", city: "تبوك", region: "تبوك",
    time: "منذ يومين", views: 398,
  },
  {
    id: "10", category: "services", verified: false, featured: false,
    image: "https://images.unsplash.com/photo-1648837606835-0005a6e97410?w=400&q=80",
    title: "بيطري متنقل — خدمة فحص وتطعيم المواشي",
    price: 200, priceUnit: "ر.س/زيارة", city: "جدة", region: "مكة المكرمة",
    time: "منذ 3 أيام", views: 178,
  },
  {
    id: "11", category: "camels", verified: false, featured: false,
    image: "https://images.unsplash.com/photo-1659870461078-03f2c449440e?w=400&q=80",
    title: "جمل للإيجار لمناسبات وأفراح وتصوير",
    price: 800, priceUnit: "ر.س/يوم", city: "مكة المكرمة", region: "مكة المكرمة",
    time: "منذ 5 أيام", views: 512,
  },
  {
    id: "12", category: "feed", verified: true, featured: true,
    image: "https://images.unsplash.com/photo-1741666541959-57e2aaf8bca1?w=400&q=80",
    title: "شعير وذرة بالجملة — أسعار تنافسية للمزارع",
    price: 180, priceUnit: "ر.س/كيس", city: "القصيم", region: "القصيم",
    time: "منذ يوم", views: 287,
  },
  {
    id: "13", category: "rare", verified: true, featured: false,
    image: "https://images.unsplash.com/photo-1637362892841-55901cdbf94d?w=400&q=80",
    title: "خروف نادر ذو قرون مجدولة — سلالة أوروبية",
    price: 12000, priceUnit: "ر.س", city: "الرياض", region: "الرياض",
    time: "منذ ساعات", views: 934,
  },
  {
    id: "14", category: "sheep", verified: true, featured: false,
    image: "https://images.unsplash.com/photo-1744509112830-7c849d266075?w=400&q=80",
    title: "كبش مميز للتربية — وزن 65 كيلو",
    price: 3500, priceUnit: "ر.س", city: "عسير", region: "عسير",
    time: "منذ ساعة", views: 623,
  },
];

const CATEGORIES: { id: Category; label: string; icon: string }[] = [
  { id: "all", label: "الكل", icon: "🏪" },
  { id: "sheep", label: "الأغنام", icon: "🐑" },
  { id: "camels", label: "الإبل", icon: "🐪" },
  { id: "rare", label: "نادر", icon: "⭐" },
  { id: "feed", label: "الأعلاف", icon: "🌾" },
  { id: "services", label: "الخدمات", icon: "🚚" },
];

const CITIES = ["الكل", "الرياض", "جدة", "الدمام", "مكة المكرمة", "المدينة المنورة", "القصيم", "الطائف", "تبوك", "عسير"];

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: "newest", label: "الأحدث" },
  { value: "price_asc", label: "السعر: الأقل أولاً" },
  { value: "price_desc", label: "السعر: الأعلى أولاً" },
  { value: "popular", label: "الأكثر مشاهدة" },
];

// ─── Filter Sidebar Content ────────────────────────────────────────────────────

type FilterState = {
  priceRange: [number, number];
  city: string;
  verifiedOnly: boolean;
  featuredOnly: boolean;
};

function FiltersPanel({
  filters,
  onChange,
  onReset,
}: {
  filters: FilterState;
  onChange: (f: FilterState) => void;
  onReset: () => void;
}) {
  return (
    <div className="space-y-6" dir="rtl">
      {/* Price Range */}
      <div>
        <h3 className="text-sm font-bold text-foreground mb-3 flex items-center justify-between">
          نطاق السعر
          <span className="text-primary text-xs font-normal">
            {filters.priceRange[0].toLocaleString("ar-SA")} — {filters.priceRange[1].toLocaleString("ar-SA")} ر.س
          </span>
        </h3>
        <Slider
          min={0}
          max={100000}
          step={500}
          value={filters.priceRange}
          onValueChange={(v) => onChange({ ...filters, priceRange: v as [number, number] })}
          className="mt-2"
        />
        <div className="flex justify-between text-[11px] text-muted-foreground mt-1.5">
          <span>0 ر.س</span>
          <span>+100,000 ر.س</span>
        </div>
      </div>

      {/* City */}
      <div>
        <h3 className="text-sm font-bold text-foreground mb-2">المدينة</h3>
        <div className="flex flex-wrap gap-1.5">
          {CITIES.map((city) => (
            <button
              key={city}
              onClick={() => onChange({ ...filters, city })}
              className={cn(
                "px-2.5 py-1 rounded-full text-xs transition-all cursor-pointer border",
                filters.city === city
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-secondary text-secondary-foreground border-border hover:border-primary/40"
              )}
            >
              {city}
            </button>
          ))}
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-2.5">
        {[
          { key: "verifiedOnly" as const, label: "بائع موثق فقط", icon: "✅" },
          { key: "featuredOnly" as const, label: "إعلانات مميزة فقط", icon: "⭐" },
        ].map(({ key, label, icon }) => (
          <button
            key={key}
            onClick={() => onChange({ ...filters, [key]: !filters[key] })}
            className={cn(
              "w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-sm transition-all cursor-pointer",
              filters[key]
                ? "bg-primary/10 border-primary/40 text-foreground"
                : "bg-secondary border-border text-muted-foreground hover:border-primary/30"
            )}
          >
            <span className="flex items-center gap-2">
              <span>{icon}</span> {label}
            </span>
            <div className={cn(
              "w-4 h-4 rounded-full border-2 transition-all",
              filters[key] ? "bg-primary border-primary" : "border-muted-foreground"
            )} />
          </button>
        ))}
      </div>

      {/* Reset */}
      <Button variant="secondary" size="sm" className="w-full cursor-pointer" onClick={onReset}>
        <X size={13} />
        إعادة تعيين الفلاتر
      </Button>
    </div>
  );
}

// ─── Ad Card ───────────────────────────────────────────────────────────────────

function AdCard({ ad, index, view }: { ad: Ad; index: number; view: "grid" | "list" }) {
  const navigate = useNavigate();

  if (view === "list") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.04, duration: 0.35 }}
        onClick={() => navigate("/ad/detail")}
        className="flex gap-3 bg-card border border-border rounded-xl overflow-hidden hover:border-primary/30 transition-all cursor-pointer group"
      >
        <div className="relative w-28 sm:w-36 flex-shrink-0">
          <img src={ad.image} alt={ad.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          {ad.featured && (
            <div className="absolute top-1.5 right-1.5 bg-amber-500 text-black text-[9px] font-bold px-1.5 py-0.5 rounded-full">
              مميز
            </div>
          )}
          {ad.hasLiveAuction && (
            <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
              <span className="w-1 h-1 bg-white rounded-full animate-pulse" />
              مباشر
            </div>
          )}
        </div>
        <div className="flex-1 p-3 flex flex-col justify-between min-w-0">
          <div>
            <div className="flex items-start gap-1.5 mb-1">
              {ad.verified && <BadgeCheck size={13} className="text-primary mt-0.5 flex-shrink-0" />}
              <p className="text-sm font-semibold text-foreground line-clamp-2 leading-snug">{ad.title}</p>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-1">
              <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                <MapPin size={9} />{ad.city}
              </span>
              <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                <Clock size={9} />{ad.time}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-primary font-bold text-base">{ad.price.toLocaleString("ar-SA")} {ad.priceUnit}</span>
            {ad.hasLiveAuction && (
              <Badge className="bg-red-600/15 text-red-400 border-red-600/25 text-[10px] gap-1 cursor-pointer"
                onClick={(e) => { e.stopPropagation(); navigate("/auction/live"); }}>
                <Video size={9} />
                مزاد الآن
              </Badge>
            )}
          </div>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: index * 0.04, duration: 0.35 }}
      onClick={() => navigate("/ad/detail")}
      className="bg-card border border-border rounded-xl overflow-hidden hover:border-primary/30 transition-all cursor-pointer group flex flex-col"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img src={ad.image} alt={ad.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        {ad.featured && (
          <div className="absolute top-2 right-2 flex items-center gap-1 bg-amber-500 text-black text-[10px] font-bold px-2 py-0.5 rounded-full">
            <TrendingUp size={9} /> مميز
          </div>
        )}
        {ad.hasLiveAuction && (
          <div
            className="absolute top-2 left-2 flex items-center gap-1 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full cursor-pointer hover:bg-red-500 transition-colors"
            onClick={(e) => { e.stopPropagation(); navigate("/auction/live"); }}
          >
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
            مزاد مباشر
          </div>
        )}
      </div>
      <div className="p-3 flex flex-col flex-1">
        <div className="flex items-start gap-1 mb-1.5">
          {ad.verified && <BadgeCheck size={13} className="text-primary mt-0.5 flex-shrink-0" />}
          <p className="text-sm font-semibold text-foreground line-clamp-2 leading-snug">{ad.title}</p>
        </div>
        <p className="text-primary font-bold text-lg mt-auto">
          {ad.price.toLocaleString("ar-SA")}
          <span className="text-xs font-normal text-muted-foreground mr-1">{ad.priceUnit}</span>
        </p>
        <div className="flex items-center justify-between mt-1.5 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1"><MapPin size={9} />{ad.city}</span>
          <span className="flex items-center gap-1"><Clock size={9} />{ad.time}</span>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

const DEFAULT_FILTERS: FilterState = {
  priceRange: [0, 100000],
  city: "الكل",
  verifiedOnly: false,
  featuredOnly: false,
};

export default function ClassifiedsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCat = (searchParams.get("cat") as Category) ?? "all";

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<Category>(initialCat);
  const [sort, setSort] = useState<SortOption>("newest");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Fetch real ads from Convex
  const realAds = useQuery(api.ads.list, {});

  const handleCategoryChange = (cat: Category) => {
    setActiveCategory(cat);
    if (cat === "all") {
      searchParams.delete("cat");
    } else {
      searchParams.set("cat", cat);
    }
    setSearchParams(searchParams);
  };

  const activeFilterCount = [
    filters.city !== "الكل",
    filters.verifiedOnly,
    filters.featuredOnly,
    filters.priceRange[0] > 0 || filters.priceRange[1] < 100000,
  ].filter(Boolean).length;

  // Merge real ads with static fallback ads, converting real ads to Ad type
  const allAds = useMemo<Ad[]>(() => {
    if (realAds === undefined) return ALL_ADS; // loading
    if (realAds.length === 0) return ALL_ADS;  // no real ads yet, show demo
    // Map real DB ads to the Ad shape
    const mapped: Ad[] = realAds.map((a) => ({
      id: a._id,
      image: a.images[0] ?? "https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=400&q=80",
      title: a.title,
      price: a.price ?? a.startingBid ?? 0,
      priceUnit: a.adType === "rent" ? "ر.س/يوم" : "ر.س",
      city: a.city,
      region: a.city,
      time: new Date(a._creationTime).toLocaleDateString("ar-SA"),
      category: (a.category as Category) ?? "all",
      verified: false,
      featured: a.featured,
      views: a.views,
    }));
    return mapped;
  }, [realAds]);

  const filtered = useMemo(() => {
    let result = allAds;

    if (activeCategory !== "all") {
      result = result.filter((a) => a.category === activeCategory);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((a) => a.title.toLowerCase().includes(q) || a.city.includes(q));
    }
    if (filters.city !== "الكل") {
      result = result.filter((a) => a.city === filters.city);
    }
    if (filters.verifiedOnly) {
      result = result.filter((a) => a.verified);
    }
    if (filters.featuredOnly) {
      result = result.filter((a) => a.featured);
    }
    result = result.filter(
      (a) => a.price >= filters.priceRange[0] && a.price <= filters.priceRange[1]
    );

    switch (sort) {
      case "price_asc": return [...result].sort((a, b) => a.price - b.price);
      case "price_desc": return [...result].sort((a, b) => b.price - a.price);
      case "popular": return [...result].sort((a, b) => b.views - a.views);
      default: return result;
    }
  }, [allAds, activeCategory, search, filters, sort]);

  return (
    <div className="min-h-full pb-8" dir="rtl">
      {/* ── Header ── */}
      <div
        className="sticky top-0 z-20 border-b border-border"
        style={{ background: "oklch(0.118 0.03 240)" }}
      >
        {/* Search + actions bar */}
        <div className="flex items-center gap-2 px-4 py-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث في الإعلانات..."
              className="pr-9 h-9 text-sm bg-input border-border"
              dir="rtl"
            />
          </div>

          {/* Filter button */}
          <Sheet open={filtersOpen} onOpenChange={setFiltersOpen}>
            <SheetTrigger asChild>
              <Button variant="secondary" size="sm" className="gap-1.5 h-9 cursor-pointer flex-shrink-0">
                <Filter size={13} />
                <span className="hidden sm:inline">فلترة</span>
                {activeFilterCount > 0 && (
                  <span className="w-4 h-4 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center font-bold">
                    {activeFilterCount}
                  </span>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-80 overflow-y-auto">
              <SheetHeader>
                <SheetTitle>فلترة الإعلانات</SheetTitle>
              </SheetHeader>
              <div className="mt-4">
                <FiltersPanel
                  filters={filters}
                  onChange={setFilters}
                  onReset={() => setFilters(DEFAULT_FILTERS)}
                />
              </div>
            </SheetContent>
          </Sheet>

          {/* Sort */}
          <Select value={sort} onValueChange={(v) => setSort(v as SortOption)}>
            <SelectTrigger className="w-auto gap-1 h-9 text-xs border-border bg-secondary cursor-pointer flex-shrink-0 min-w-[100px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {SORT_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value} className="text-sm cursor-pointer">
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* View toggle */}
          <div className="hidden sm:flex items-center gap-0.5 bg-secondary rounded-lg p-1 flex-shrink-0">
            {(["grid", "list"] as const).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={cn(
                  "p-1.5 rounded-md transition-all cursor-pointer",
                  view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {v === "grid" ? <Grid2X2 size={14} /> : <List size={14} />}
              </button>
            ))}
          </div>

          {/* Post Ad CTA */}
          <Button size="sm" className="gap-1.5 h-9 cursor-pointer flex-shrink-0 hidden sm:flex" onClick={() => navigate("/post-ad")}>
            + نشر إعلان
          </Button>
        </div>

        {/* Category pills */}
        <div className="flex gap-2 px-4 pb-3 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => handleCategoryChange(cat.id)}
              className={cn(
                "flex-shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-all cursor-pointer border",
                activeCategory === cat.id
                  ? "bg-primary text-primary-foreground border-primary font-semibold"
                  : "bg-secondary text-secondary-foreground border-border hover:border-primary/40"
              )}
            >
              <span>{cat.icon}</span>
              <span>{cat.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      <div className="px-4 mt-4">
        {/* Results bar */}
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm text-muted-foreground">
            <span className="text-foreground font-semibold">{filtered.length}</span> إعلان
            {activeCategory !== "all" && (
              <span> في {CATEGORIES.find((c) => c.id === activeCategory)?.label}</span>
            )}
          </p>
          {activeFilterCount > 0 && (
            <button
              onClick={() => setFilters(DEFAULT_FILTERS)}
              className="text-xs text-primary hover:underline cursor-pointer flex items-center gap-1"
            >
              <X size={11} /> مسح الفلاتر
            </button>
          )}
        </div>

        {/* Live Auction Banner (shown when relevant category selected) */}
        {(activeCategory === "all" || activeCategory === "sheep" || activeCategory === "camels") && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 rounded-xl border border-red-600/30 bg-red-600/8 p-3 flex items-center justify-between gap-3 cursor-pointer hover:border-red-500/50 transition-all"
            onClick={() => navigate("/auction/live")}
          >
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5 bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-full flex-shrink-0">
                <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                مباشر الآن
              </div>
              <p className="text-sm text-foreground">
                <span className="font-semibold">3 مزادات نشطة</span>
                <span className="text-muted-foreground"> — أغنام نجدية، إبل مجاهيم، وأكثر</span>
              </p>
            </div>
            <ChevronDown size={15} className="text-muted-foreground rotate-[-90deg] flex-shrink-0" />
          </motion.div>
        )}

        {/* Ads Grid / List */}
        <AnimatePresence mode="wait">
          {filtered.length === 0 ? (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center py-20 text-center"
            >
              <div className="text-5xl mb-4">🔍</div>
              <h3 className="text-lg font-bold text-foreground mb-1">لا توجد إعلانات</h3>
              <p className="text-sm text-muted-foreground mb-4">جرب تغيير الفلاتر أو البحث بكلمات مختلفة</p>
              <Button variant="secondary" size="sm" className="cursor-pointer" onClick={() => {
                setFilters(DEFAULT_FILTERS);
                setSearch("");
                setActiveCategory("all");
              }}>
                عرض كل الإعلانات
              </Button>
            </motion.div>
          ) : (
            <motion.div
              key={`${view}-${activeCategory}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className={
                view === "grid"
                  ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
                  : "flex flex-col gap-2.5"
              }
            >
              {filtered.map((ad, i) => (
                <AdCard key={ad.id} ad={ad} index={i} view={view} />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
