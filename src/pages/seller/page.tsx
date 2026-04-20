import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { motion } from "motion/react";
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
  Video,
  Send,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils.ts";
import { toast } from "sonner";
import { useQuery, useMutation } from "convex/react";
import { Authenticated, Unauthenticated } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { ConvexError } from "convex/values";

/* ─────────── Types ─────────── */
type TabId = "ads" | "reviews" | "about";

const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: "ads", label: "الإعلانات", icon: Package },
  { id: "reviews", label: "التقييمات", icon: Star },
  { id: "about", label: "عن البائع", icon: ShieldCheck },
];

/* ─────────── Main ─────────── */
export default function SellerPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const sellerId = searchParams.get("id") as Id<"users"> | null;

  const [activeTab, setActiveTab] = useState<TabId>("ads");

  if (!sellerId) {
    return (
      <div className="min-h-screen flex items-center justify-center" dir="rtl">
        <div className="text-center space-y-3">
          <p className="text-muted-foreground">لم يتم تحديد بائع</p>
          <Button onClick={() => navigate(-1)}>رجوع</Button>
        </div>
      </div>
    );
  }

  return (
    <SellerPageInner
      sellerId={sellerId}
      activeTab={activeTab}
      setActiveTab={setActiveTab}
      navigate={navigate}
    />
  );
}

function SellerPageInner({
  sellerId,
  activeTab,
  setActiveTab,
  navigate,
}: {
  sellerId: Id<"users">;
  activeTab: TabId;
  setActiveTab: (t: TabId) => void;
  navigate: ReturnType<typeof useNavigate>;
}) {
  const profile = useQuery(api.sellerProfile.getPublicProfile, { userId: sellerId });
  const reviewSummary = useQuery(api.reviews.getSummary, { sellerId });

  if (profile === undefined || reviewSummary === undefined) {
    return <SellerSkeleton />;
  }

  if (profile === null) {
    return (
      <div className="min-h-screen flex items-center justify-center" dir="rtl">
        <p className="text-muted-foreground">البائع غير موجود</p>
      </div>
    );
  }

  const initials = profile.name.charAt(0);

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
        <span className="text-sm text-foreground font-medium truncate">{profile.name}</span>
        <div className="flex-1" />
        <button
          onClick={() => {
            void navigator.clipboard.writeText(window.location.href);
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
              {initials}
            </div>
            {profile.isVerified && (
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-background rounded-full flex items-center justify-center">
                <BadgeCheck className="w-5 h-5 text-primary fill-primary/20" />
              </div>
            )}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-foreground">{profile.name}</h1>
              {profile.isVerified && (
                <Badge className="bg-green-500/15 text-green-400 border-green-500/30 border text-[10px]">
                  <CheckCircle className="w-2.5 h-2.5 mr-0.5" />
                  بائع موثوق
                </Badge>
              )}
              {profile.isPremium && (
                <Badge className="bg-amber-500/15 text-amber-400 border-amber-500/30 border text-[10px]">
                  مميز
                </Badge>
              )}
            </div>
            {profile.city && (
              <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                <MapPin className="w-3 h-3" />
                {profile.city}
              </div>
            )}
            <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
              <Clock className="w-3 h-3" />
              عضو منذ {profile.stats.memberYears}
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-2 shrink-0">
            <Button
              size="sm"
              className="gap-1.5"
              onClick={() => navigate("/messages")}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              مراسلة
            </Button>
          </div>
        </div>

        {/* Badges */}
        <div className="flex flex-wrap gap-2 mb-5">
          {profile.isVerified && (
            <span className="px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium">
              موثق الهوية
            </span>
          )}
          {profile.isPremium && (
            <span className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 text-xs font-medium">
              بائع مميز
            </span>
          )}
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { label: "إعلان نشط", value: profile.stats.adsCount, icon: Package, color: "text-primary" },
            { label: "مُباع", value: profile.stats.soldCount, icon: TrendingUp, color: "text-green-400" },
            {
              label: "التقييم",
              value: reviewSummary.average > 0 ? reviewSummary.average.toFixed(1) : "–",
              icon: Star,
              color: "text-yellow-400",
            },
            { label: "تقييمات", value: reviewSummary.total, icon: ThumbsUp, color: "text-blue-400" },
          ].map((s) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card border border-border rounded-xl p-3 text-center"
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

        <div className="pb-10">
          {activeTab === "ads" && <AdsTab sellerId={sellerId} />}
          {activeTab === "reviews" && (
            <ReviewsTab sellerId={sellerId} summary={reviewSummary} />
          )}
          {activeTab === "about" && <AboutTab profile={profile} />}
        </div>
      </div>
    </div>
  );
}

/* ─────────── Ads Tab ─────────── */
function AdsTab({ sellerId }: { sellerId: Id<"users"> }) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"all" | "sale" | "auction">("all");
  const [saved, setSaved] = useState<Set<string>>(new Set());

  const profile = useQuery(api.sellerProfile.getPublicProfile, { userId: sellerId });
  const ads = profile?.recentAds ?? [];

  const filtered =
    filter === "all" ? ads : ads.filter((a) => a.adType === filter);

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
      {filtered.length === 0 ? (
        <div className="text-center py-12 text-muted-foreground text-sm">
          لا توجد إعلانات
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {filtered.map((ad, i) => (
            <motion.div
              key={ad._id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.06 }}
              className="bg-card border border-border rounded-xl overflow-hidden cursor-pointer hover:border-primary/40 transition-all group"
              onClick={() => navigate(`/ad/detail?id=${ad._id}`)}
            >
              {/* Image */}
              <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                {ad.images[0] ? (
                  <img
                    src={ad.images[0]}
                    alt={ad.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-400"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <Package className="w-8 h-8 text-muted-foreground/30" />
                  </div>
                )}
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
                    setSaved((prev) => {
                      const next = new Set(prev);
                      if (next.has(ad._id)) next.delete(ad._id);
                      else next.add(ad._id);
                      return next;
                    });
                  }}
                  className="absolute bottom-1.5 left-1.5 w-6 h-6 bg-black/50 backdrop-blur-sm rounded-full flex items-center justify-center cursor-pointer transition-colors hover:bg-black/70"
                >
                  <Heart
                    className={cn(
                      "w-3.5 h-3.5 transition-colors",
                      saved.has(ad._id) ? "text-red-400 fill-red-400" : "text-white"
                    )}
                  />
                </button>
              </div>

              {/* Info */}
              <div className="p-2.5">
                <p className="text-xs font-semibold text-foreground truncate">{ad.title}</p>
                <div className="flex items-center justify-between mt-0.5">
                  <span className="text-sm font-bold text-primary">
                    {ad.price !== undefined ? `${ad.price.toLocaleString("ar-SA")} ﷼` : "راجع الإعلان"}
                  </span>
                  <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
                    <Eye className="w-3 h-3" />
                    {ad.views}
                  </span>
                </div>
                <div className="flex items-center justify-between mt-1">
                  <span className="text-[10px] text-muted-foreground">{ad.category}</span>
                  <span className="text-[10px] text-muted-foreground">{ad.city}</span>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─────────── Reviews Tab ─────────── */
function ReviewsTab({
  sellerId,
  summary,
}: {
  sellerId: Id<"users">;
  summary: { average: number; total: number; distribution: number[] };
}) {
  const reviews = useQuery(api.reviews.getBySeller, { sellerId });
  const [showForm, setShowForm] = useState(false);

  const ratingBreakdown = [5, 4, 3, 2, 1];
  const dist = [...summary.distribution].reverse(); // index 0 = 5 stars

  return (
    <div className="space-y-5">
      {/* Summary */}
      <div className="bg-card border border-border rounded-2xl p-5">
        <div className="flex gap-6 items-center">
          <div className="text-center shrink-0">
            <div className="text-5xl font-black text-foreground">
              {summary.average > 0 ? summary.average.toFixed(1) : "–"}
            </div>
            <div className="flex items-center gap-0.5 mt-1 justify-center">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  className={cn(
                    "w-3.5 h-3.5",
                    i <= Math.round(summary.average)
                      ? "text-yellow-400 fill-yellow-400"
                      : "text-muted fill-muted"
                  )}
                />
              ))}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5">
              {summary.total} تقييم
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
                    animate={{
                      width: summary.total > 0 ? `${(dist[i] / summary.total) * 100}%` : "0%",
                    }}
                    transition={{ delay: i * 0.08, duration: 0.5 }}
                    className="h-full bg-yellow-400 rounded-full"
                  />
                </div>
                <span className="text-muted-foreground w-5 text-left">{dist[i]}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Add review button (authenticated only) */}
      <Authenticated>
        <Button
          size="sm"
          className="gap-2 w-full sm:w-auto"
          onClick={() => setShowForm(true)}
        >
          <Star className="w-4 h-4" />
          أضف تقييمك
        </Button>
        <AddReviewDialog
          sellerId={sellerId}
          open={showForm}
          onClose={() => setShowForm(false)}
        />
      </Authenticated>
      <Unauthenticated>
        <p className="text-xs text-muted-foreground">
          سجّل الدخول لتتمكن من إضافة تقييم
        </p>
      </Unauthenticated>

      {/* Reviews list */}
      {reviews === undefined ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-24 w-full rounded-xl" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground text-sm">
          لا توجد تقييمات بعد. كن أول من يقيّم هذا البائع!
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review, i) => (
            <motion.div
              key={review._id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              className="bg-card border border-border rounded-xl p-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-sm font-bold text-primary shrink-0">
                  {review.reviewerInitials}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-foreground">
                      {review.reviewerName}
                    </span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {new Date(review.createdAt).toLocaleDateString("ar-SA")}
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
                  </div>
                  {review.comment && (
                    <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                      {review.comment}
                    </p>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─────────── Add Review Dialog ─────────── */
function AddReviewDialog({
  sellerId,
  open,
  onClose,
}: {
  sellerId: Id<"users">;
  open: boolean;
  onClose: () => void;
}) {
  const [rating, setRating] = useState(0);
  const [hovered, setHovered] = useState(0);
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  const alreadyReviewed = useQuery(api.reviews.hasReviewed, { sellerId });
  const addReview = useMutation(api.reviews.addReview);

  const handleSubmit = async () => {
    if (rating === 0) {
      toast.error("يرجى اختيار تقييم");
      return;
    }
    setLoading(true);
    try {
      await addReview({ sellerId, rating, comment: comment.trim() || undefined });
      toast.success("تم إضافة تقييمك بنجاح!");
      onClose();
    } catch (err) {
      if (err instanceof ConvexError) {
        const data = err.data as { message: string };
        toast.error(data.message);
      } else {
        toast.error("حدث خطأ، يرجى المحاولة لاحقاً");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent dir="rtl" className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Star className="w-5 h-5 text-yellow-400" />
            تقييم البائع
          </DialogTitle>
        </DialogHeader>

        {alreadyReviewed ? (
          <div className="py-4 text-center space-y-3">
            <CheckCircle className="w-10 h-10 text-green-400 mx-auto" />
            <p className="text-sm text-muted-foreground">لقد قيّمت هذا البائع سابقاً</p>
            <Button size="sm" onClick={onClose}>إغلاق</Button>
          </div>
        ) : (
          <div className="space-y-5 py-2">
            {/* Stars */}
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((s) => (
                <button
                  key={s}
                  onClick={() => setRating(s)}
                  onMouseEnter={() => setHovered(s)}
                  onMouseLeave={() => setHovered(0)}
                  className="cursor-pointer transition-transform hover:scale-110"
                >
                  <Star
                    className={cn(
                      "w-8 h-8 transition-colors",
                      s <= (hovered || rating)
                        ? "text-yellow-400 fill-yellow-400"
                        : "text-muted fill-muted"
                    )}
                  />
                </button>
              ))}
            </div>
            {rating > 0 && (
              <p className="text-center text-sm font-medium text-foreground">
                {["ضعيف", "مقبول", "جيد", "جيد جداً", "ممتاز"][rating - 1]}
              </p>
            )}

            <Textarea
              dir="rtl"
              placeholder="أضف تعليقاً (اختياري)..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              className="resize-none"
            />

            <div className="flex gap-2">
              <Button
                className="flex-1 gap-2"
                onClick={() => void handleSubmit()}
                disabled={loading || rating === 0}
              >
                <Send className="w-4 h-4" />
                {loading ? "جارٍ الإرسال..." : "إرسال التقييم"}
              </Button>
              <Button variant="secondary" onClick={onClose} disabled={loading}>
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

/* ─────────── About Tab ─────────── */
function AboutTab({
  profile,
}: {
  profile: NonNullable<ReturnType<typeof useQuery<typeof api.sellerProfile.getPublicProfile>>>;
}) {
  return (
    <div className="space-y-5 max-w-lg">
      {/* Bio */}
      {profile && "bio" in profile && profile.bio && (
        <div className="bg-card border border-border rounded-xl p-4 space-y-2">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            نبذة
          </h3>
          <p className="text-sm text-muted-foreground leading-relaxed">{profile.bio}</p>
        </div>
      )}

      {/* Stats */}
      <div className="bg-card border border-border rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <TrendingUp className="w-4 h-4 text-primary" />
          الإحصائيات
        </h3>
        {[
          { label: "الإعلانات النشطة", value: profile?.stats.adsCount ?? 0 },
          { label: "المباعات", value: profile?.stats.soldCount ?? 0 },
          { label: "البثوث المباشرة", value: profile?.stats.streamsCount ?? 0, icon: Video },
          { label: "عضو منذ", value: profile?.stats.memberYears ?? "–" },
        ].map((item) => (
          <div key={item.label} className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{item.label}</span>
            <span className="text-sm font-semibold text-foreground">{item.value}</span>
          </div>
        ))}
      </div>

      {/* Verification */}
      <div className="bg-card border border-border rounded-xl p-4 space-y-3">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <BadgeCheck className="w-4 h-4 text-primary" />
          التحقق والموثوقية
        </h3>
        {[
          { label: "هوية موثقة", done: profile?.isVerified ?? false },
          { label: "بائع مميز", done: profile?.isPremium ?? false },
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

      {/* Contact */}
      {profile?.phone && (
        <div className="bg-card border border-border rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Phone className="w-4 h-4 text-primary" />
            التواصل
          </h3>
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">رقم الجوال</span>
            <span className="text-sm font-semibold text-foreground">{profile.phone}</span>
          </div>
        </div>
      )}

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

/* ─────────── Skeleton ─────────── */
function SellerSkeleton() {
  return (
    <div className="min-h-screen bg-background" dir="rtl">
      <div className="h-28 bg-muted" />
      <div className="max-w-4xl mx-auto px-4 -mt-12 space-y-4">
        <div className="flex gap-4 items-end">
          <Skeleton className="w-20 h-20 rounded-2xl" />
          <div className="space-y-2 flex-1">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>
        <div className="grid grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="aspect-[4/3] rounded-xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
