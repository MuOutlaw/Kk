import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { useNavigate } from "react-router-dom";
import {
  Edit2,
  Star,
  MapPin,
  Phone,
  CheckCircle,
  TrendingUp,
  Package,
  Gavel,
  Heart,
  Settings,
  Plus,
  Eye,
  MessageSquare,
  Clock,
  ChevronRight,
  Camera,
  Save,
  BadgeCheck,
  AlertCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils.ts";
import { toast } from "sonner";
import { useAuth } from "@/hooks/use-auth.ts";

function LogoutButton() {
  const { removeUser } = useAuth();
  return (
    <Button
      variant="destructive"
      className="w-full"
      onClick={() => removeUser()}
    >
      تسجيل الخروج
    </Button>
  );
}

/* ─────────── Types ─────────── */
type TabId = "ads" | "bids" | "saved" | "settings";

type AdStatus = "active" | "pending" | "expired" | "sold";

interface MyAd {
  id: string;
  title: string;
  price: string;
  status: AdStatus;
  views: number;
  inquiries: number;
  image: string;
  category: string;
  postedAt: string;
  adType: "sale" | "auction" | "rent";
}

interface MyBid {
  id: string;
  title: string;
  image: string;
  myBid: string;
  currentBid: string;
  isWinning: boolean;
  endsAt: string;
  status: "active" | "won" | "outbid" | "ended";
}

/* ─────────── Mock data ─────────── */
const MY_ADS: MyAd[] = [
  {
    id: "1",
    title: "ناقة مجهلة أصيلة - 4 سنوات",
    price: "28,000 ريال",
    status: "active",
    views: 342,
    inquiries: 18,
    image: "https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=300&q=80",
    category: "إبل",
    postedAt: "منذ 3 أيام",
    adType: "sale",
  },
  {
    id: "2",
    title: "خروف نجدي للبيع",
    price: "3,500 ريال",
    status: "active",
    views: 128,
    inquiries: 7,
    image: "https://images.unsplash.com/photo-1589923188900-85dae523342b?w=300&q=80",
    category: "أغنام",
    postedAt: "منذ 5 أيام",
    adType: "sale",
  },
  {
    id: "3",
    title: "مزاد بعير أصيل",
    price: "15,000 ريال",
    status: "sold",
    views: 891,
    inquiries: 43,
    image: "https://images.unsplash.com/photo-1551730459-92db2a308d6a?w=300&q=80",
    category: "إبل",
    postedAt: "منذ أسبوعين",
    adType: "auction",
  },
  {
    id: "4",
    title: "عنز ماعز حجازي",
    price: "1,200 ريال",
    status: "pending",
    views: 0,
    inquiries: 0,
    image: "https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=300&q=80",
    category: "ماعز",
    postedAt: "منذ ساعة",
    adType: "sale",
  },
];

const MY_BIDS: MyBid[] = [
  {
    id: "1",
    title: "ناقة وضحاء نادرة",
    image: "https://images.unsplash.com/photo-1516467508483-a7212febe31a?w=300&q=80",
    myBid: "45,000",
    currentBid: "48,000",
    isWinning: false,
    endsAt: "02:14:33",
    status: "outbid",
  },
  {
    id: "2",
    title: "حصان عربي أصيل",
    image: "https://images.unsplash.com/photo-1551730459-92db2a308d6a?w=300&q=80",
    myBid: "85,000",
    currentBid: "85,000",
    isWinning: true,
    endsAt: "05:42:10",
    status: "active",
  },
  {
    id: "3",
    title: "مجموعة أغنام نجدية",
    image: "https://images.unsplash.com/photo-1589923188900-85dae523342b?w=300&q=80",
    myBid: "22,000",
    currentBid: "22,000",
    isWinning: true,
    endsAt: "منتهي",
    status: "won",
  },
];

const STATUS_CONFIG: Record<AdStatus, { label: string; color: string }> = {
  active: { label: "نشط", color: "bg-green-500/20 text-green-400 border-green-500/30" },
  pending: { label: "قيد المراجعة", color: "bg-amber-500/20 text-amber-400 border-amber-500/30" },
  expired: { label: "منتهي", color: "bg-muted text-muted-foreground border-border" },
  sold: { label: "مُباع", color: "bg-blue-500/20 text-blue-400 border-blue-500/30" },
};

/* ─────────── Stats ─────────── */
const STATS = [
  { label: "إعلاناتي", value: "12", icon: Package, color: "text-primary" },
  { label: "المبيعات", value: "8", icon: TrendingUp, color: "text-green-400" },
  { label: "المزايدات", value: "5", icon: Gavel, color: "text-amber-400" },
  { label: "التقييم", value: "4.9", icon: Star, color: "text-yellow-400" },
];

/* ─────────── Tabs ─────────── */
const TABS: { id: TabId; label: string; icon: React.ElementType }[] = [
  { id: "ads", label: "إعلاناتي", icon: Package },
  { id: "bids", label: "مزايداتي", icon: Gavel },
  { id: "saved", label: "المحفوظات", icon: Heart },
  { id: "settings", label: "الإعدادات", icon: Settings },
];

/* ─────────── Main ─────────── */
export default function AccountPage() {
  const [activeTab, setActiveTab] = useState<TabId>("ads");
  const [editingProfile, setEditingProfile] = useState(false);

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {/* Profile Header */}
      <ProfileHeader
        editing={editingProfile}
        onEditToggle={() => setEditingProfile((v) => !v)}
      />

      {/* Stats Row */}
      <div className="max-w-4xl mx-auto px-4 -mt-6 relative z-10">
        <div className="grid grid-cols-4 gap-3">
          {STATS.map((s) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card border border-border rounded-xl p-3 text-center"
            >
              <s.icon className={cn("w-5 h-5 mx-auto mb-1", s.color)} />
              <div className="text-lg font-bold text-foreground">{s.value}</div>
              <div className="text-[10px] text-muted-foreground">{s.label}</div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="max-w-4xl mx-auto px-4 mt-6">
        <div className="flex border-b border-border gap-1">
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
              <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>

        <div className="py-5">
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
              {activeTab === "settings" && <SettingsTab />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      {/* Edit Profile Panel */}
      <AnimatePresence>
        {editingProfile && (
          <EditProfilePanel onClose={() => setEditingProfile(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}

/* ─────────── Profile Header ─────────── */
function ProfileHeader({
  editing,
  onEditToggle,
}: {
  editing: boolean;
  onEditToggle: () => void;
}) {
  return (
    <div
      className="relative pt-6 pb-12 px-4"
      style={{
        background:
          "linear-gradient(135deg, oklch(0.18 0.06 240) 0%, oklch(0.14 0.04 260) 100%)",
      }}
    >
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-5 pointer-events-none"
        style={{ backgroundImage: "radial-gradient(circle at 20% 50%, var(--primary) 0%, transparent 50%), radial-gradient(circle at 80% 20%, oklch(0.7 0.2 160) 0%, transparent 40%)" }}
      />

      <div className="max-w-4xl mx-auto flex flex-col sm:flex-row items-center sm:items-end gap-4 relative">
        {/* Avatar */}
        <div className="relative">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-primary/50 flex items-center justify-center text-3xl font-bold text-primary-foreground shadow-lg shadow-primary/20 border-2 border-primary/40">
            م
          </div>
          <button className="absolute -bottom-1 -left-1 w-6 h-6 bg-card border border-border rounded-full flex items-center justify-center cursor-pointer hover:bg-muted transition-colors">
            <Camera className="w-3 h-3 text-foreground" />
          </button>
        </div>

        {/* Info */}
        <div className="flex-1 text-center sm:text-right">
          <div className="flex items-center gap-2 justify-center sm:justify-start">
            <h1 className="text-xl font-bold text-foreground">محمد العتيبي</h1>
            <BadgeCheck className="w-5 h-5 text-primary fill-primary/20" />
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground mt-1 justify-center sm:justify-start flex-wrap">
            <span className="flex items-center gap-1">
              <MapPin className="w-3 h-3" />
              الرياض، السعودية
            </span>
            <span className="flex items-center gap-1">
              <Phone className="w-3 h-3" />
              05X XXX XXXX
            </span>
            <span className="flex items-center gap-1 text-green-400">
              <CheckCircle className="w-3 h-3" />
              بائع موثوق
            </span>
          </div>
          <div className="flex items-center gap-1 mt-1.5 justify-center sm:justify-start">
            {[1, 2, 3, 4, 5].map((i) => (
              <Star
                key={i}
                className={cn(
                  "w-3.5 h-3.5",
                  i <= 4 ? "text-yellow-400 fill-yellow-400" : "text-yellow-400 fill-yellow-400/30"
                )}
              />
            ))}
            <span className="text-xs text-muted-foreground mr-1">4.9 (127 تقييم)</span>
          </div>
        </div>

        {/* Edit button */}
        <Button
          size="sm"
          variant="secondary"
          className="gap-1.5 shrink-0"
          onClick={onEditToggle}
        >
          <Edit2 className="w-3.5 h-3.5" />
          {editing ? "إغلاق" : "تعديل الملف"}
        </Button>
      </div>
    </div>
  );
}

/* ─────────── My Ads Tab ─────────── */
function MyAdsTab() {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"all" | AdStatus>("all");

  const filtered =
    filter === "all" ? MY_ADS : MY_ADS.filter((a) => a.status === filter);

  return (
    <div className="space-y-4">
      {/* Filter + Post */}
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
              {f === "all"
                ? "الكل"
                : STATUS_CONFIG[f as AdStatus]?.label ?? f}
            </button>
          ))}
        </div>
        <Button
          size="sm"
          className="gap-1.5 shrink-0"
          onClick={() => navigate("/post-ad")}
        >
          <Plus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">إعلان جديد</span>
        </Button>
      </div>

      {/* Ads list */}
      <div className="space-y-3">
        {filtered.map((ad, i) => (
          <motion.div
            key={ad.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.05 }}
            className="bg-card border border-border rounded-xl overflow-hidden flex gap-0 cursor-pointer hover:border-primary/30 transition-colors"
            onClick={() => navigate("/ad/detail")}
          >
            <div className="w-24 h-24 shrink-0">
              <img
                src={ad.image}
                alt={ad.title}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex-1 p-3 min-w-0">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-semibold text-foreground text-sm truncate">{ad.title}</p>
                  <p className="text-xs text-muted-foreground">{ad.category} · {ad.postedAt}</p>
                </div>
                <Badge
                  className={cn(
                    "text-[10px] border shrink-0",
                    STATUS_CONFIG[ad.status].color
                  )}
                >
                  {STATUS_CONFIG[ad.status].label}
                </Badge>
              </div>
              <p className="text-primary font-bold text-sm mt-1">{ad.price}</p>
              <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Eye className="w-3 h-3" />
                  {ad.views}
                </span>
                <span className="flex items-center gap-1">
                  <MessageSquare className="w-3 h-3" />
                  {ad.inquiries}
                </span>
                <span className="flex items-center gap-1 mr-auto text-primary">
                  <Edit2 className="w-3 h-3" />
                  تعديل
                </span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Package className="w-10 h-10 mx-auto mb-3 opacity-30" />
          <p>لا توجد إعلانات</p>
        </div>
      )}
    </div>
  );
}

/* ─────────── My Bids Tab ─────────── */
function MyBidsTab() {
  return (
    <div className="space-y-3">
      {MY_BIDS.map((bid, i) => (
        <motion.div
          key={bid.id}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: i * 0.06 }}
          className="bg-card border border-border rounded-xl overflow-hidden flex"
        >
          <div className="w-20 h-20 shrink-0">
            <img src={bid.image} alt={bid.title} className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 p-3 min-w-0">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold text-foreground text-sm truncate">{bid.title}</p>
              <BidStatusBadge status={bid.status} />
            </div>
            <div className="flex gap-4 mt-1.5 text-xs">
              <div>
                <span className="text-muted-foreground">مزايدتي: </span>
                <span className="text-foreground font-bold">{bid.myBid} ﷼</span>
              </div>
              <div>
                <span className="text-muted-foreground">الحالية: </span>
                <span
                  className={cn(
                    "font-bold",
                    bid.isWinning ? "text-green-400" : "text-red-400"
                  )}
                >
                  {bid.currentBid} ﷼
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between mt-1.5">
              <span className="flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="w-3 h-3" />
                {bid.status === "won" ? "فاز" : bid.status === "ended" ? "منتهي" : bid.endsAt}
              </span>
              {bid.status === "outbid" && (
                <Button size="sm" className="h-6 text-[10px] px-2 gap-1 bg-primary/90">
                  <Gavel className="w-3 h-3" />
                  زد مزايدتك
                </Button>
              )}
              {bid.status === "won" && (
                <span className="flex items-center gap-1 text-xs text-green-400 font-bold">
                  <CheckCircle className="w-3 h-3" />
                  أنت الفائز
                </span>
              )}
            </div>
          </div>
        </motion.div>
      ))}
    </div>
  );
}

function BidStatusBadge({ status }: { status: MyBid["status"] }) {
  const map = {
    active: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    won: "bg-green-500/20 text-green-400 border-green-500/30",
    outbid: "bg-red-500/20 text-red-400 border-red-500/30",
    ended: "bg-muted text-muted-foreground border-border",
  };
  const labels = {
    active: "جارٍ",
    won: "فائز",
    outbid: "تجاوزوك",
    ended: "منتهي",
  };
  return (
    <Badge className={cn("text-[10px] border shrink-0", map[status])}>
      {labels[status]}
    </Badge>
  );
}

/* ─────────── Saved Tab ─────────── */
function SavedTab() {
  const navigate = useNavigate();
  const items = MY_ADS.slice(0, 3);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">الإعلانات التي حفظتها</p>
        <Button size="sm" variant="ghost" className="text-xs text-primary gap-1" onClick={() => navigate("/saved")}>
          عرض الكل
        </Button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {items.map((ad, i) => (
          <motion.div
            key={ad.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.07 }}
            className="bg-card border border-border rounded-xl overflow-hidden cursor-pointer hover:border-primary/30 transition-colors group"
            onClick={() => navigate("/ad/detail")}
          >
            <div className="aspect-[4/3] overflow-hidden">
              <img
                src={ad.image}
                alt={ad.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
            <div className="p-2.5">
              <p className="text-xs font-semibold text-foreground truncate">{ad.title}</p>
              <p className="text-xs text-primary font-bold mt-0.5">{ad.price}</p>
              <div className="flex items-center justify-between mt-1.5">
                <span className="text-[10px] text-muted-foreground">{ad.category}</span>
                <button className="text-red-400 hover:text-red-300 transition-colors cursor-pointer">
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
function SettingsTab() {
  const [notifications, setNotifications] = useState({
    newBid: true,
    outbid: true,
    messages: true,
    priceAlert: false,
    newsletter: false,
  });

  return (
    <div className="space-y-6 max-w-lg">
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
            <div
              key={item.key}
              className="flex items-center justify-between p-3 bg-card rounded-xl border border-border"
            >
              <span className="text-sm text-foreground">{item.label}</span>
              <Switch
                checked={notifications[item.key]}
                onCheckedChange={(v) =>
                  setNotifications((prev) => ({ ...prev, [item.key]: v }))
                }
              />
            </div>
          ))}
        </div>
      </section>

      {/* Account actions */}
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
            { label: "التحقق من الهوية", action: () => toast.success("تم تقديم طلب التحقق") },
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

/* ─────────── Edit Profile Slide Panel ─────────── */
function EditProfilePanel({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState("محمد العتيبي");
  const [phone, setPhone] = useState("0501234567");
  const [city, setCity] = useState("الرياض");
  const [bio, setBio] = useState("مربي إبل وخيول أصيلة منذ 15 عاماً. متخصص في السلالات النادرة.");
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    await new Promise((r) => setTimeout(r, 1000));
    setSaving(false);
    toast.success("تم حفظ الملف الشخصي");
    onClose();
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/60 z-40"
        onClick={onClose}
      />
      <motion.div
        initial={{ x: "-100%" }}
        animate={{ x: 0 }}
        exit={{ x: "-100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="fixed top-0 right-0 h-full w-full max-w-sm bg-background border-l border-border z-50 flex flex-col"
        dir="rtl"
      >
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="font-bold text-foreground">تعديل الملف الشخصي</h2>
          <button onClick={onClose} className="text-muted-foreground hover:text-foreground cursor-pointer">
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <Field label="الاسم الكامل">
            <Input value={name} onChange={(e) => setName(e.target.value)} className="bg-card border-border" dir="rtl" />
          </Field>
          <Field label="رقم الجوال">
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} className="bg-card border-border" dir="ltr" />
          </Field>
          <Field label="المدينة">
            <Input value={city} onChange={(e) => setCity(e.target.value)} className="bg-card border-border" dir="rtl" />
          </Field>
          <Field label="نبذة عنك">
            <Textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={4}
              className="bg-card border-border resize-none"
              dir="rtl"
            />
          </Field>
        </div>

        <div className="p-4 border-t border-border">
          <Button
            className="w-full gap-2 bg-primary hover:bg-primary/90"
            onClick={save}
            disabled={saving}
          >
            {saving ? (
              <span className="animate-pulse">جاري الحفظ...</span>
            ) : (
              <>
                <Save className="w-4 h-4" />
                حفظ التغييرات
              </>
            )}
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
