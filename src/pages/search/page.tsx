import { useState, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Search, MapPin, Clock, BadgeCheck, TrendingUp,
  SlidersHorizontal, X, Grid2X2, List, Filter, Video,
} from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select.tsx";
import {
  Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger,
} from "@/components/ui/sheet.tsx";
import { Slider } from "@/components/ui/slider.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { useDebounce } from "@/hooks/use-debounce.ts";

// ─── Types ─────────────────────────────────────────────────────────────────────

type Category = "all" | "sheep" | "camels" | "rare" | "feed" | "services";
type SortOption = "newest" | "price_asc" | "price_desc" | "popular";

type FilterState = {
  priceRange: [number, number];
  city: string;
  verifiedOnly: boolean;
  featuredOnly: boolean;
  adType: "all" | "sale" | "auction" | "rent";
};

const DEFAULT_FILTERS: FilterState = {
  priceRange: [0, 100000],
  city: "الكل",
  verifiedOnly: false,
  featuredOnly: false,
  adType: "all",
};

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

// ─── Filters Panel ─────────────────────────────────────────────────────────────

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
      {/* Ad Type */}
      <div>
        <h3 className="text-sm font-bold text-foreground mb-2">نوع الإعلان</h3>
        <div className="flex flex-wrap gap-1.5">
          {[
            { value: "all", label: "الكل" },
            { value: "sale", label: "بيع" },
            { value: "auction", label: "مزاد" },
            { value: "rent", label: "إيجار" },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => onChange({ ...filters, adType: opt.value as FilterState["adType"] })}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs transition-all cursor-pointer border",
                filters.adType === opt.value
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-secondary text-secondary-foreground border-border hover:border-primary/40"
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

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

type AdItem = {
  _id: string;
  title: string;
  price?: number;
  startingBid?: number;
  city: string;
  category: string;
  adType: "sale" | "auction" | "rent";
  images: string[];
  featured: boolean;
  views: number;
  _creationTime: number;
  sellerName: string;
};

function AdCard({ ad, index, view }: { ad: AdItem; index: number; view: "grid" | "list" }) {
  const navigate = useNavigate();
  const price = ad.price ?? ad.startingBid ?? 0;
  const priceUnit = ad.adType === "rent" ? "ر.س/يوم" : ad.adType === "auction" ? "ر.س (ابتداء)" : "ر.س";
  const image = ad.images[0] ?? "https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=400&q=80";

  if (view === "list") {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: index * 0.04, duration: 0.3 }}
        onClick={() => navigate("/ad/detail")}
        className="flex gap-3 bg-card border border-border rounded-xl overflow-hidden hover:border-primary/30 transition-all cursor-pointer group"
      >
        <div className="relative w-28 sm:w-36 flex-shrink-0">
          <img src={image} alt={ad.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
          {ad.featured && (
            <div className="absolute top-1.5 right-1.5 bg-amber-500 text-black text-[9px] font-bold px-1.5 py-0.5 rounded-full">
              مميز
            </div>
          )}
          {ad.adType === "auction" && (
            <div className="absolute bottom-1.5 right-1.5 flex items-center gap-1 bg-red-600 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">
              <span className="w-1 h-1 bg-white rounded-full animate-pulse" />
              مزاد
            </div>
          )}
        </div>
        <div className="flex-1 p-3 flex flex-col justify-between min-w-0">
          <div>
            <p className="text-sm font-semibold text-foreground line-clamp-2 leading-snug mb-1">{ad.title}</p>
            <div className="flex flex-wrap gap-1.5">
              <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                <MapPin size={9} />{ad.city}
              </span>
              <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                <Clock size={9} />{new Date(ad._creationTime).toLocaleDateString("ar-SA")}
              </span>
            </div>
          </div>
          <div className="flex items-center justify-between mt-2">
            <span className="text-primary font-bold text-base">{price.toLocaleString("ar-SA")} {priceUnit}</span>
            {ad.adType === "auction" && (
              <Badge className="bg-red-600/15 text-red-400 border-red-600/25 text-[10px] gap-1">
                <Video size={9} />
                مزاد مباشر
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
      transition={{ delay: index * 0.04, duration: 0.3 }}
      onClick={() => navigate("/ad/detail")}
      className="bg-card border border-border rounded-xl overflow-hidden hover:border-primary/30 transition-all cursor-pointer group flex flex-col"
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img src={image} alt={ad.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
        {ad.featured && (
          <div className="absolute top-2 right-2 flex items-center gap-1 bg-amber-500 text-black text-[10px] font-bold px-2 py-0.5 rounded-full">
            <TrendingUp size={9} /> مميز
          </div>
        )}
        {ad.adType === "auction" && (
          <div className="absolute top-2 left-2 flex items-center gap-1 bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
            مزاد
          </div>
        )}
      </div>
      <div className="p-3 flex flex-col flex-1">
        <p className="text-sm font-semibold text-foreground line-clamp-2 leading-snug mb-1.5">{ad.title}</p>
        <p className="text-primary font-bold text-lg mt-auto">
          {price.toLocaleString("ar-SA")}
          <span className="text-xs font-normal text-muted-foreground mr-1">{priceUnit}</span>
        </p>
        <div className="flex items-center justify-between mt-1.5 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1"><MapPin size={9} />{ad.city}</span>
          <span className="flex items-center gap-1"><Clock size={9} />{new Date(ad._creationTime).toLocaleDateString("ar-SA")}</span>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Main Search Page ──────────────────────────────────────────────────────────

export default function SearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialQuery = searchParams.get("q") ?? "";
  const initialCat = (searchParams.get("cat") as Category) ?? "all";

  const [search, setSearch] = useState(initialQuery);
  const [debouncedSearch] = useDebounce(search, 350);
  const [activeCategory, setActiveCategory] = useState<Category>(initialCat);
  const [sort, setSort] = useState<SortOption>("newest");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const handleSearch = (value: string) => {
    setSearch(value);
    if (value) {
      searchParams.set("q", value);
    } else {
      searchParams.delete("q");
    }
    setSearchParams(searchParams);
  };

  const handleCategoryChange = (cat: Category) => {
    setActiveCategory(cat);
    if (cat === "all") {
      searchParams.delete("cat");
    } else {
      searchParams.set("cat", cat);
    }
    setSearchParams(searchParams);
  };

  // Use search index when query is provided, otherwise use list
  const searchResults = useQuery(
    api.ads.search,
    debouncedSearch.trim()
      ? {
          query: debouncedSearch,
          category: activeCategory !== "all" ? activeCategory : undefined,
          city: filters.city !== "الكل" ? filters.city : undefined,
        }
      : "skip"
  );

  const listResults = useQuery(
    api.ads.list,
    !debouncedSearch.trim()
      ? {
          category: activeCategory !== "all" ? activeCategory : undefined,
          city: filters.city !== "الكل" ? filters.city : undefined,
          adType: filters.adType !== "all" ? filters.adType : undefined,
          priceMin: filters.priceRange[0] > 0 ? filters.priceRange[0] : undefined,
          priceMax: filters.priceRange[1] < 100000 ? filters.priceRange[1] : undefined,
          featuredOnly: filters.featuredOnly || undefined,
        }
      : "skip"
  );

  const isLoading = debouncedSearch.trim() ? searchResults === undefined : listResults === undefined;

  const sorted = useMemo(() => {
    const raw = (debouncedSearch.trim() ? searchResults : listResults) ?? [];
    const results = [...raw] as AdItem[];
    switch (sort) {
      case "price_asc": return results.sort((a, b) => (a.price ?? a.startingBid ?? 0) - (b.price ?? b.startingBid ?? 0));
      case "price_desc": return results.sort((a, b) => (b.price ?? b.startingBid ?? 0) - (a.price ?? a.startingBid ?? 0));
      case "popular": return results.sort((a, b) => b.views - a.views);
      default: return results;
    }
  }, [searchResults, listResults, debouncedSearch, sort]);

  const activeFilterCount = [
    filters.city !== "الكل",
    filters.verifiedOnly,
    filters.featuredOnly,
    filters.adType !== "all",
    filters.priceRange[0] > 0 || filters.priceRange[1] < 100000,
  ].filter(Boolean).length;

  return (
    <div className="min-h-full pb-8" dir="rtl">
      {/* ── Sticky Header ── */}
      <div
        className="sticky top-0 z-20 border-b border-border"
        style={{ background: "oklch(0.118 0.03 240)" }}
      >
        {/* Search bar */}
        <div className="flex items-center gap-2 px-4 py-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="ابحث: أغنام، إبل، أعلاف..."
              className="pr-9 h-9 text-sm bg-input border-border"
              dir="rtl"
              autoFocus
            />
            {search && (
              <button
                onClick={() => handleSearch("")}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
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
                <SheetTitle>فلترة النتائج</SheetTitle>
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

      {/* ── Results ── */}
      <div className="px-4 mt-4">
        {/* Results count + clear filters */}
        <div className="flex items-center justify-between mb-3">
          <p className="text-sm text-muted-foreground">
            {isLoading ? (
              <span>جاري البحث...</span>
            ) : (
              <>
                <span className="text-foreground font-semibold">{sorted.length}</span> نتيجة
                {debouncedSearch && (
                  <span> لـ "<span className="text-primary">{debouncedSearch}</span>"</span>
                )}
              </>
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

        {/* Loading skeletons */}
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-xl overflow-hidden">
                <Skeleton className="aspect-[4/3] w-full" />
                <div className="p-3 space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : sorted.length === 0 ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="flex flex-col items-center justify-center py-20 text-center"
          >
            <div className="text-5xl mb-4">🔍</div>
            <h3 className="text-lg font-bold text-foreground mb-1">
              {debouncedSearch ? `لا نتائج لـ "${debouncedSearch}"` : "لا توجد إعلانات"}
            </h3>
            <p className="text-sm text-muted-foreground mb-4">
              جرب كلمات مختلفة أو قم بتغيير الفلاتر
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="sm"
                className="cursor-pointer"
                onClick={() => {
                  handleSearch("");
                  setFilters(DEFAULT_FILTERS);
                  setActiveCategory("all");
                }}
              >
                عرض كل الإعلانات
              </Button>
              <Button size="sm" className="cursor-pointer" onClick={() => navigate("/post-ad")}>
                + نشر إعلان
              </Button>
            </div>
          </motion.div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={`${view}-${activeCategory}-${debouncedSearch}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.2 }}
              className={
                view === "grid"
                  ? "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3"
                  : "flex flex-col gap-2.5"
              }
            >
              {sorted.map((ad, i) => (
                <AdCard key={ad._id} ad={ad as AdItem} index={i} view={view} />
              ))}
            </motion.div>
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
