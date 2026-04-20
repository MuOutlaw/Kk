import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router-dom";
import {
  Edit2, Star, MapPin, Phone, CheckCircle, TrendingUp,
  Package, Gavel, Heart, Settings, Plus, Eye, MessageSquare,
  Clock, ChevronRight, Camera, Save, BadgeCheck, AlertCircle, Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils.ts";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth.ts";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Authenticated, Unauthenticated } from "convex/react";
import { SignInButton } from "@/components/ui/signin.tsx";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";

function LogoutButton() {
  const { removeUser } = useAuth();
  return (
    <Button variant="destructive" className="w-full" onClick={() => removeUser()}>
      تسجيل الخروج
    </Button>
  );
}

type TabId = "ads" | "bids" | "saved" | "settings";

type AdStatus = "active" | "pending" | "expired" | "sold";

const STATUS_CONFIG: Record<AdStatus, { label: string; color: string }> = {
  active: { label: "نشط", color: "bg-green-500/20 text-green-400 border-green-500/30" },
  pending: { label: "قيد المراجعة", color: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  expired: { label: "منتهي", color: "bg-muted text-muted-foreground border-border" },
  sold: { label: "تم البيع", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
};

/* ─────────── Main Page ─────────── */
export default function AccountPage() {
  return (
    <>
      <Unauthenticated>
        <div className="min-h-screen flex flex-col items-center justify-center gap-4 p-8" dir="rtl">
          <p className="text-lg font-bold text-foreground">يجب تسجيل الدخول لعرض حسابك</p>
          <SignInButton signInText="تسجيل الدخول" />
        </div>
      </Unauthenticated>
      <Authenticated>
        <AccountPageInner />
      </Authenticated>
    </>
  );
}

function AccountPageInner() {
  const [activeTab, setActiveTab] = useState<TabId>("ads");
  const [editingProfile, setEditingProfile] = useState(false);
  const user = useQuery(api.users.getCurrentUser, {});
  const stats = useQuery(api.users.getMyStats, {});

  const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
    { id: "ads", label: "إعلاناتي", icon: Package },
    { id: "bids", label: "مزايداتي", icon: Gavel },
    { id: "saved", label: "المحفوظة", icon: Heart },
    { id: "settings", label: "الإعدادات", icon: Settings },
  ];

  if (user === undefined) {
    return (
      <div className="min-h-screen bg-background" dir="rtl">
        <div className="h-48 bg-muted animate-pulse" />
        <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      </div>
    );
  }

  const displayName = user?.name ?? "مستخدم";
  const firstLetter = displayName.charAt(0);

  return (
    <div className="min-h-screen bg-background pb-20 md:pb-8" dir="rtl">
      {/* Profile Header */}
      <div
        className="relative pt-6 pb-12 px-4"
        style={{ background: "linear-gradient(135deg, oklch(0.18 0.06 240) 0%, oklch(0.14 0.04 260) 100%)" }}
      >
        <div className="absolute inset-0 opacity-5 pointer-events-none"
          style={{ backgroundImage: "radial-gradient(circle at 20% 50%, var(--primary) 0%, transparent 50%), radial-gradient(circle at 80% 20%, oklch(0.7 0.2 160) 0%, transparent 40%)" }}
        />
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center sm:items-end gap-4 relative">
          {/* Avatar */}
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center text-3xl font-bold text-primary-foreground shadow-lg shadow-primary/20 border-2 border-primary/40">
              {firstLetter}
            </div>
            <button className="absolute -bottom-1 -left-1 w-6 h-6 bg-card border border-border rounded-full flex items-center justify-center cursor-pointer hover:bg-muted transition-colors">
              <Camera className="w-3 h-3 text-foreground" />
            </button>
          </div>

          {/* Info */}
          <div className="flex-1 text-center sm:text-right">
            <div className="flex items-center gap-2 justify-center sm:justify-start">
              <h1 className="text-xl font-bold text-foreground">{displayName}</h1>
              {user?.isVerified && <BadgeCheck className="w-5 h-5 text-primary fill-primary/20" />}
            </div>
            <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1 justify-center sm:justify-start flex-wrap">
              {user?.city && (
                <span className="flex items-center gap-1">
                  <MapPin className="w-3 h-3" />
                  {user.city}
                </span>
              )}
              {user?.phone && (
                <span className="flex items-center gap-1">
                  <Phone className="w-3 h-3" />
                  {user.phone}
                </span>
              )}
              {user?.email && (
                <span className="text-xs opacity-70">{user.email}</span>
              )}
              {user?.isVerified && (
                <span className="flex items-center gap-1 text-green-400">
                  <CheckCircle className="w-3 h-3" />
                  بائع موثوق
                </span>
              )}
            </div>
            {user?.bio && (
              <p className="text-xs text-muted-foreground mt-1.5 max-w-sm">{user.bio}</p>
            )}
          </div>

          {/* Edit button */}
          <Button size="sm" variant="secondary" className="gap-1.5 shrink-0" onClick={() => setEditingProfile(true)}>
            <Edit2 className="w-3.5 h-3.5" />
            تعديل الملف
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="max-w-4xl mx-auto px-4 -mt-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            { icon: Package, label: "إعلاناتي", value: stats?.totalAds ?? 0 },
            { icon: TrendingUp, label: "المبيعات", value: stats?.soldAds ?? 0 },
            { icon: Gavel, label: "المزايدات", value: stats?.totalBids ?? 0 },
            { icon: Heart, label: "المحفوظة", value: stats?.savedCount ?? 0 },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.07 }}
              className="bg-card border border-border rounded-xl p-3 text-center"
            >
              <stat.icon className="w-5 h-5 mx-auto mb-1 text-primary" />
              <p className="text-lg font-bold text-foreground">{stat.value}</p>
              <p className="text-xs text-muted-foreground">{stat.label}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-4xl mx-auto px-4 mt-6">
        <div className="flex gap-1 bg-muted/30 p-1 rounded-xl border border-border overflow-x-auto">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap flex-1 justify-center cursor-pointer",
                activeTab === tab.id
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50"
              )}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeTab === "ads" && <MyAdsTab />}
              {activeTab === "bids" && <MyBidsTab />}
              {activeTab === "saved" && <SavedTab />}
              {activeTab === "settings" && <SettingsTab user={user} />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Edit Profile Panel */}
      <AnimatePresence>
        {editingProfile && (
          <EditProfilePanel user={user} onClose={() => setEditingProfile(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────── My Ads Tab (real data) ─────────── */
function MyAdsTab() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"all" | AdStatus>("all");
  const myAds = useQuery(api.ads.getMyAds, {});
  const updateStatus = useMutation(api.ads.updateStatus);
  const deleteAd = useMutation(api.ads.deleteAd);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  if (myAds === undefined) {
    return <div className="space-y-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-24 w-full" />)}</div>;
  }

  const filtered = filter === "all" ? myAds : myAds.filter((a) => a.status === filter);

  const handleDelete = async (adId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!confirm("هل أنت متأكد من حذف هذا الإعلان؟")) return;
    setDeletingId(adId);
    try {
      await deleteAd({ adId: adId as Id<"ads"> });
      toast.success("تم حذف الإعلان");
    } catch {
      toast.error("حدث خطأ أثناء الحذف");
    } finally {
      setDeletingId(null);
    }
  };

  const handleMarkSold = async (adId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await updateStatus({ adId: adId as Id<"ads">, status: "sold" });
      toast.success("تم تحديد الإعلان كمباع");
    } catch {
      toast.error("حدث خطأ");
    }
  };

  const handleReactivate = async (adId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await updateStatus({ adId: adId as Id<"ads">, status: "active" });
      toast.success("تم إعادة تفعيل الإعلان");
    } catch {
      toast.error("حدث خطأ");
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          {(["all", "active", "pending", "sold", "expired"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                "px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap border transition-all cursor-pointer",
                filter === f
                  ? "bg-primary text-primary-foreground border-primary"
                  : "bg-card border-border text-muted-foreground hover:border-primary/40"
              )}
            >
              {f === "all" ? "الكل" : STATUS_CONFIG[f as AdStatus]?.label ?? f}
            </button>
          ))}
        </div>
        <Button size="sm" className="gap-1.5 shrink-0" onClick={() => navigate("/post-ad")}>
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">إعلان جديد</span>
        </Button>
      </div>

      <div className="space-y-3">
        {filtered.map((ad, i) => (
          <motion.div
            key={ad._id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            className="bg-card border border-border rounded-xl overflow-hidden hover:border-primary/30 transition-colors"
          >
            <div className="flex gap-0 cursor-pointer" onClick={() => navigate("/ad/detail")}>
              <div className="w-24 h-24 shrink-0">
                {ad.images[0] ? (
                  <img src={ad.images[0]} alt={ad.title} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-muted flex items-center justify-center">
                    <Package className="w-8 h-8 text-muted-foreground" />
                  </div>
                )}
              </div>
              <div className="flex-1 p-3 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-foreground text-sm truncate">{ad.title}</p>
                    <p className="text-xs text-muted-foreground">{ad.category} · {ad.city}</p>
                  </div>
                  <Badge className={cn("text-[10px] border shrink-0", STATUS_CONFIG[ad.status as AdStatus]?.color)}>
                    {STATUS_CONFIG[ad.status as AdStatus]?.label ?? ad.status}
                  </Badge>
                </div>
                <p className="text-primary font-bold text-sm mt-1">
                  {ad.price ? `${ad.price.toLocaleString()} ﷼` : ad.startingBid ? `يبدأ من ${ad.startingBid.toLocaleString()} ﷼` : "—"}
                </p>
                <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Eye className="w-3 h-3" />{ad.views}</span>
                  <span className="flex items-center gap-1"><MessageSquare className="w-3 h-3" />{ad.inquiries}</span>
                </div>
              </div>
            </div>

            {/* Action buttons row */}
            <div className="flex border-t border-border divide-x divide-border rtl:divide-x-reverse">
              <button
                onClick={(e) => { e.stopPropagation(); navigate(`/edit-ad?id=${ad._id}`); }}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
              >
                <Edit2 className="w-3 h-3" />
                تعديل
              </button>

              {ad.status === "active" ? (
                <button
                  onClick={(e) => handleMarkSold(ad._id, e)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs text-blue-400 hover:bg-blue-500/10 transition-colors cursor-pointer"
                >
                  <CheckCircle className="w-3 h-3" />
                  تم البيع
                </button>
              ) : ad.status === "sold" || ad.status === "expired" ? (
                <button
                  onClick={(e) => handleReactivate(ad._id, e)}
                  className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs text-green-400 hover:bg-green-500/10 transition-colors cursor-pointer"
                >
                  <TrendingUp className="w-3 h-3" />
                  إعادة نشر
                </button>
              ) : (
                <div className="flex-1" />
              )}

              <button
                onClick={(e) => handleDelete(ad._id, e)}
                disabled={deletingId === ad._id}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3 h-3" />
                {deletingId === ad._id ? "..." : "حذف"}
              </button>
            </div>
          </motion.div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p className="mb-3">لا توجد إعلانات</p>
          <Button size="sm" onClick={() => navigate("/post-ad")}>نشر إعلان جديد</Button>
        </div>
      )}
    </div>
  );
}

/* ─────────── My Bids Tab (real data) ─────────── */
function MyBidsTab() {
  const myBids = useQuery(api.auctions.getMyBids, {});

  if (myBids === undefined) {
    return <div className="space-y-3">{[1, 2].map((i) => <Skeleton key={i} className="h-24 w-full" />)}</div>;
  }

  if (myBids.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Gavel className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p>لم تشارك في أي مزاد بعد</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {myBids.map((item, i) => (
        <motion.div
          key={item.bid._id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.06 }}
          className="bg-card border border-border rounded-xl overflow-hidden flex"
        >
          <div className="w-20 h-20 shrink-0">
            {item.auction?.images?.[0] ? (
              <img src={item.auction.images[0]} alt={item.auction.title} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full bg-muted flex items-center justify-center">
                <Gavel className="w-6 h-6 text-muted-foreground" />
              </div>
            )}
          </div>
          <div className="flex-1 p-3 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-foreground text-sm truncate">{item.auction?.title ?? "مزاد"}</p>
              <Badge className={cn("text-[10px] border shrink-0",
                item.auction?.status === "live" ? "bg-green-500/20 text-green-400 border-green-500/30" :
                item.auction?.status === "ended" ? "bg-muted text-muted-foreground border-border" :
                "bg-blue-500/20 text-blue-400 border-blue-500/30"
              )}>
                {item.auction?.status === "live" ? "جارٍ" : item.auction?.status === "ended" ? "منتهي" : "قادم"}
              </Badge>
            </div>
            <div className="flex gap-4 mt-1.5 text-xs">
              <div>
                <span className="text-muted-foreground">مزايدتي: </span>
                <span className="text-foreground font-bold">{item.bid.amount.toLocaleString()} ﷼</span>
              </div>
              <div>
                <span className="text-muted-foreground">الحالية: </span>
                <span className={cn("font-bold",
                  item.isWinning ? "text-green-400" : "text-red-400"
                )}>
                  {item.auction?.currentBid.toLocaleString() ?? "—"} ﷼
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between mt-1.5">
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                {item.auction?.endsAt ? new Date(item.auction.endsAt).toLocaleDateString("ar-SA") : "—"}
              </span>
              {item.isWinning && (
                <span className="flex items-center gap-1 text-xs text-green-400 font-bold">
                  <CheckCircle className="w-3 h-3" />
                  أنت الأعلى
                </span>
              )}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/* ─────────── Saved Tab (real data) ─────────── */
function SavedTab() {
  const navigate = useNavigate();
  const savedAds = useQuery(api.ads.getSavedAds, {});
  const toggleSave = useMutation(api.ads.toggleSave);

  if (savedAds === undefined) {
    return <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-36" />)}</div>;
  }

  if (savedAds.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        <Heart className="w-10 h-10 mx-auto mb-3 opacity-30" />
        <p className="mb-3">لا توجد إعلانات محفوظة</p>
        <Button size="sm" onClick={() => navigate("/classifieds")}>تصفح الإعلانات</Button>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{savedAds.length} إعلان محفوظ</p>
        <Button size="sm" variant="ghost" className="text-xs text-primary gap-1" onClick={() => navigate("/saved")}>
          عرض الكل
        </Button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {(savedAds as NonNullable<typeof savedAds[0]>[]).slice(0, 6).map((ad, i) => (
          <motion.div
            key={ad._id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.07 }}
            className="bg-card border border-border rounded-xl overflow-hidden cursor-pointer hover:border-primary/30 transition-colors group"
            onClick={() => navigate("/ad/detail")}
          >
            <div className="aspect-[4/3] overflow-hidden">
              {ad.images?.[0] ? (
                <img src={ad.images[0]} alt={ad.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
              ) : (
                <div className="w-full h-full bg-muted flex items-center justify-center">
                  <Package className="w-8 h-8 text-muted-foreground" />
                </div>
              )}
            </div>
            <div className="p-2.5">
              <p className="text-xs font-semibold text-foreground truncate">{ad.title}</p>
              <p className="text-xs text-primary font-bold mt-0.5">
                {ad.price ? `${ad.price.toLocaleString()} ﷼` : "—"}
              </p>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-[10px] text-muted-foreground">{ad.city}</span>
                <button
                  className="text-red-400 hover:text-red-300 transition-colors cursor-pointer"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleSave({ adId: ad._id }).catch(() => toast.error("حدث خطأ"));
                  }}
                >
                  <Heart className="w-3.5 h-3.5 fill-red-400" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

/* ─────────── Settings Tab ─────────── */
function SettingsTab({ user }: { user: Doc<"users"> | null | undefined }) {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState({
    newBid: true, outbid: true, messages: true, priceAlert: false, newsletter: false,
  });

  return (
    <div className="space-y-6 max-w-lg">
      {/* Verification status */}
      {user && !user.isVerified && (
        <div className="flex items-center gap-3 p-4 bg-amber-500/10 rounded-xl border border-amber-500/30">
          <AlertCircle className="w-5 h-5 text-amber-400 shrink-0" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-amber-300">حسابك غير موثّق</p>
            <p className="text-xs text-muted-foreground">وثّق هويتك لبدء البث المباشر ورفع ثقة المشترين</p>
          </div>
          {user.verificationStatus === "pending" ? (
            <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-xs">قيد المراجعة</Badge>
          ) : (
            <Button size="sm" variant="secondary" onClick={() => navigate("/verify")}>
              توثيق الهوية
            </Button>
          )}
        </div>
      )}
      {user?.isVerified && (
        <div className="flex items-center gap-3 p-4 bg-green-500/10 rounded-xl border border-green-500/30">
          <CheckCircle className="w-5 h-5 text-green-400 shrink-0" />
          <p className="text-sm font-semibold text-green-300">حسابك موثّق ✓</p>
        </div>
      )}

      {/* Notifications */}
      <section>
        <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-primary" />
          إشعارات
        </h3>
        <div className="space-y-2">
          {[
            { key: "newBid" as const, label: "مزايدة جديدة على إعلاناتي" },
            { key: "outbid" as const, label: "تجاوز أحدهم مزايدتي" },
            { key: "messages" as const, label: "رسائل جديدة" },
            { key: "priceAlert" as const, label: "تنبيهات الأسعار" },
            { key: "newsletter" as const, label: "النشرة الأسبوعية" },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between p-3 bg-card rounded-xl border border-border">
              <span className="text-sm text-foreground">{item.label}</span>
              <Switch
                checked={notifications[item.key]}
                onCheckedChange={(v) => setNotifications((prev) => ({ ...prev, [item.key]: v }))}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Account */}
      <section>
        <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2">
          <Settings className="w-4 h-4 text-primary" />
          الحساب
        </h3>
        <div className="space-y-2">
          {[
            { label: "تغيير كلمة المرور", action: () => toast.info("إدارة كلمة المرور تتم عبر بريدك الإلكتروني") },
            { label: "إدارة طرق الدفع", action: () => toast.info("إدارة طرق الدفع — قريباً") },
            { label: "سجل المعاملات", action: () => toast.info("سجل المعاملات — قريباً") },
          ].map((item) => (
            <button
              key={item.label}
              onClick={item.action}
              className="w-full flex items-center justify-between p-3 bg-card rounded-xl border border-border hover:border-primary/30 transition-colors cursor-pointer text-right"
            >
              <span className="text-sm text-foreground">{item.label}</span>
              <ChevronRight className="w-4 h-4 text-muted-foreground rotate-180" />
            </button>
          ))}
        </div>
      </section>

      <LogoutButton />
    </div>
  );
}

/* ─────────── Edit Profile Panel (real save) ─────────── */
function EditProfilePanel({ user, onClose }: { user: Doc<"users"> | null | undefined; onClose: () => void }) {
  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [city, setCity] = useState(user?.city ?? "");
  const [bio, setBio] = useState(user?.bio ?? "");
  const [saving, setSaving] = useState(false);
  const updateProfile = useMutation(api.users.updateProfile);

  const save = async () => {
    setSaving(true);
    try {
      await updateProfile({ name, phone, city, bio });
      toast.success("تم حفظ الملف الشخصي");
      onClose();
    } catch {
      toast.error("حدث خطأ أثناء الحفظ");
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 z-40" onClick={onClose} />
      <motion.div
        initial={{ x: "-100%" }} animate={{ x: 0 }} exit={{ x: "-100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="fixed top-0 right-0 h-full w-full max-w-sm bg-background border-l border-border z-50 flex flex-col"
        dir="rtl"
      >
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="font-bold text-foreground">تعديل الملف الشخصي</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground cursor-pointer">✕</button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <Field label="الاسم الكامل">
            <Input value={name} onChange={(e) => setName(e.target.value)} className="bg-card border-border" dir="rtl" />
          </Field>
          <Field label="رقم الجوال">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} className="bg-card border-border" dir="ltr" placeholder="05XXXXXXXX" />
          </Field>
          <Field label="المدينة">
            <Input value={city} onChange={(e) => setCity(e.target.value)} className="bg-card border-border" dir="rtl" placeholder="الرياض" />
          </Field>
          <Field label="نبذة عنك">
            <Textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={4} className="bg-card border-border resize-none" dir="rtl" placeholder="اكتب نبذة مختصرة عنك..." />
          </Field>
        </div>

        <div className="p-4 border-t border-border">
          <Button className="w-full gap-2 bg-primary hover:bg-primary/90" onClick={save} disabled={saving}>
            {saving ? <span className="animate-pulse">جاري الحفظ...</span> : <><Save className="w-4 h-4" />حفظ التغييرات</>}
          </Button>
        </div>
      </motion.div>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-semibold text-foreground">{label}</Label>
      {children}
    </div>
  );
}
