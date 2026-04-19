import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Heart, Search, Trash2, Bell, BellOff, Grid2X2, List,
  Package, MapPin, Eye, ChevronDown,
} from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import { toast } from "sonner";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { SignInButton } from "@/components/ui/signin.tsx";

type SortKey = "newest" | "price_asc" | "price_desc";
const SORT_OPTIONS: { key: SortKey; label: string }[] = [
  { key: "newest", label: "الأحدث" },
  { key: "price_asc", label: "السعر: الأقل" },
  { key: "price_desc", label: "السعر: الأعلى" },
];

export default function SavedPage() {
  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <Unauthenticated>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8">
          <Heart className="w-12 h-12 text-muted-foreground opacity-40" />
          <p className="text-lg font-bold text-foreground">سجّل دخولك لعرض إعلاناتك المحفوظة</p>
          <SignInButton signInText="تسجيل الدخول" />
        </div>
      </Unauthenticated>
      <AuthLoading>
        <div className="p-8 space-y-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-28 w-full" />)}
        </div>
      </AuthLoading>
      <Authenticated>
        <SavedPageInner />
      </Authenticated>
    </div>
  );
}

function SavedPageInner() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<SortKey>("newest");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [removing, setRemoving] = useState<string | null>(null);

  const savedAds = useQuery(api.ads.getSavedAds, {});
  const toggleSave = useMutation(api.ads.toggleSave);

  const removeAd = async (adId: string) => {
    setRemoving(adId);
    try {
      await toggleSave({ adId: adId as Parameters<typeof toggleSave>[0]["adId"] });
      toast.success("تم إزالة الإعلان من المحفوظات");
    } catch {
      toast.error("حدث خطأ");
    } finally {
      setRemoving(null);
    }
  };

  if (savedAds === undefined) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        {[1, 2, 3].map((i) => <Skeleton key={i} className="h-28 w-full" />)}
      </div>
    );
  }

  // Filter & sort
  const filtered = (savedAds as NonNullable<typeof savedAds[0]>[])
    .filter((ad) => !search || ad.title.toLowerCase().includes(search.toLowerCase()) || ad.city.includes(search))
    .sort((a, b) => {
      if (sort === "price_asc") return (a.price ?? 0) - (b.price ?? 0);
      if (sort === "price_desc") return (b.price ?? 0) - (a.price ?? 0);
      return (b._creationTime ?? 0) - (a._creationTime ?? 0);
    });

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 pb-24 md:pb-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">المحفوظات</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{savedAds.length} إعلان محفوظ</p>
        </div>
        {savedAds.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive gap-1.5 cursor-pointer"
            onClick={async () => {
              for (const ad of savedAds as NonNullable<typeof savedAds[0]>[]) {
                await toggleSave({ adId: ad._id }).catch(() => null);
              }
              toast.success("تم مسح جميع المحفوظات");
            }}
          >
            <Trash2 className="w-3.5 h-3.5" />
            مسح الكل
          </Button>
        )}
      </div>

      {savedAds.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center">
            <Heart className="w-8 h-8 text-muted-foreground opacity-50" />
          </div>
          <div className="text-center">
            <p className="text-lg font-semibold text-foreground">لا توجد إعلانات محفوظة</p>
            <p className="text-sm text-muted-foreground mt-1">اضغط على أيقونة القلب في أي إعلان لحفظه هنا</p>
          </div>
          <Button onClick={() => navigate("/classifieds")} className="gap-2 cursor-pointer">
            تصفح الإعلانات
          </Button>
        </div>
      ) : (
        <>
          {/* Toolbar */}
          <div className="flex items-center gap-3 mb-5 flex-wrap">
            <div className="relative flex-1 min-w-48">
              <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="ابحث في المحفوظات..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pr-9 bg-card border-border h-9"
                dir="rtl"
              />
            </div>
            <div className="relative">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as SortKey)}
                className="h-9 px-3 pr-8 rounded-md border border-border bg-card text-sm text-foreground appearance-none cursor-pointer"
                dir="rtl"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.key} value={o.key}>{o.label}</option>
                ))}
              </select>
              <ChevronDown size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            </div>
            <div className="flex gap-1 bg-muted/30 p-1 rounded-lg border border-border">
              <button onClick={() => setViewMode("grid")} className={cn("p-1.5 rounded cursor-pointer transition-colors", viewMode === "grid" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                <Grid2X2 size={14} />
              </button>
              <button onClick={() => setViewMode("list")} className={cn("p-1.5 rounded cursor-pointer transition-colors", viewMode === "list" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                <List size={14} />
              </button>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Search className="w-10 h-10 mx-auto mb-3 opacity-30" />
              <p>لا توجد نتائج للبحث</p>
            </div>
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <AnimatePresence>
                {filtered.map((ad, i) => (
                  <motion.div
                    key={ad._id}
                    layout
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: removing === ad._id ? 0.4 : 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ delay: i * 0.04 }}
                    className="bg-card border border-border rounded-xl overflow-hidden cursor-pointer hover:border-primary/30 transition-colors group"
                    onClick={() => navigate("/ad/detail")}
                  >
                    <div className="relative aspect-[4/3] overflow-hidden">
                      {ad.images?.[0] ? (
                        <img src={ad.images[0]} alt={ad.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      ) : (
                        <div className="w-full h-full bg-muted flex items-center justify-center">
                          <Package className="w-8 h-8 text-muted-foreground" />
                        </div>
                      )}
                      {ad.featured && (
                        <Badge className="absolute top-2 right-2 text-[10px] bg-amber-500/90 text-white border-0">مميز</Badge>
                      )}
                      <button
                        className="absolute top-2 left-2 w-7 h-7 bg-black/50 backdrop-blur rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer hover:bg-red-500/80"
                        onClick={(e) => { e.stopPropagation(); removeAd(ad._id); }}
                      >
                        <Trash2 size={12} className="text-white" />
                      </button>
                    </div>
                    <div className="p-3">
                      <p className="text-sm font-semibold text-foreground truncate">{ad.title}</p>
                      <p className="text-sm font-bold text-primary mt-1">
                        {ad.price ? `${ad.price.toLocaleString()} ﷼` : "—"}
                      </p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <MapPin size={10} />{ad.city}
                        </span>
                        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
                          <Eye size={10} />{ad.views}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          ) : (
            <div className="space-y-3">
              <AnimatePresence>
                {filtered.map((ad, i) => (
                  <motion.div
                    key={ad._id}
                    layout
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: removing === ad._id ? 0.4 : 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ delay: i * 0.04 }}
                    className="flex gap-3 bg-card border border-border rounded-xl overflow-hidden cursor-pointer hover:border-primary/30 transition-colors group"
                    onClick={() => navigate("/ad/detail")}
                  >
                    <div className="w-28 h-24 shrink-0">
                      {ad.images?.[0] ? (
                        <img src={ad.images[0]} alt={ad.title} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-muted flex items-center justify-center">
                          <Package className="w-7 h-7 text-muted-foreground" />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 py-3 pr-0 pl-3 min-w-0">
                      <p className="font-semibold text-foreground text-sm truncate">{ad.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{ad.category} · {ad.city}</p>
                      <p className="text-primary font-bold text-sm mt-1">
                        {ad.price ? `${ad.price.toLocaleString()} ﷼` : "—"}
                      </p>
                      <div className="flex items-center gap-3 mt-1.5">
                        <span className="flex items-center gap-1 text-[11px] text-muted-foreground"><Eye size={10} />{ad.views}</span>
                        <button
                          className="flex items-center gap-1 text-[11px] text-red-400 mr-auto cursor-pointer"
                          onClick={(e) => { e.stopPropagation(); removeAd(ad._id); }}
                        >
                          <Trash2 size={10} />إزالة
                        </button>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}
        </>
      )}
    </div>
  );
}
