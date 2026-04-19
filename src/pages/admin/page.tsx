import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { AdminStatsRow, SectionCard } from "./_components/AdminStats.tsx";
import { VerificationQueue } from "./_components/VerificationQueue.tsx";
import { RecentAuctions } from "./_components/RecentAuctions.tsx";
import { RecentUsers } from "./_components/RecentUsers.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils";
import { isAdminEmail } from "@/lib/admin-config.ts";
import { useAuth } from "@/hooks/use-auth.ts";
import {
  LayoutDashboard,
  Users,
  Gavel,
  ShieldCheck,
  Radio,
  Settings,
  ChevronRight,
  Menu,
  X,
  RefreshCw,
  ShieldOff,
  Crown,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronLeft,
  Receipt,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { toast } from "sonner";

type Section = "overview" | "users" | "auctions" | "verifications" | "streams" | "subscriptions";

const navItems: { id: Section; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "overview",       label: "نظرة عامة",       icon: LayoutDashboard },
  { id: "users",          label: "المستخدمون",      icon: Users },
  { id: "auctions",       label: "المزادات",         icon: Gavel },
  { id: "verifications",  label: "التوثيق",          icon: ShieldCheck },
  { id: "subscriptions",  label: "الاشتراكات",       icon: Crown },
  { id: "streams",        label: "البث المباشر",     icon: Radio },
];

function AdminSidebar({
  active,
  onChange,
  open,
  onClose,
}: {
  active: Section;
  onChange: (s: Section) => void;
  open: boolean;
  onClose: () => void;
}) {
  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-black/60 md:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 right-0 z-50 flex w-64 flex-col border-l border-slate-700/50 bg-[#0a1628] transition-transform duration-300",
          "md:relative md:translate-x-0",
          open ? "translate-x-0" : "translate-x-full md:translate-x-0"
        )}
        dir="rtl"
      >
        {/* Logo */}
        <div className="flex items-center gap-3 border-b border-slate-700/50 px-5 py-4">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/15">
            <span className="text-sm font-bold text-amber-400">ص</span>
          </div>
          <div>
            <p className="text-sm font-bold text-white">الصفاة</p>
            <p className="text-xs text-slate-500">لوحة الإدارة</p>
          </div>
          <button
            className="mr-auto md:hidden cursor-pointer text-slate-400 hover:text-white"
            onClick={onClose}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          <p className="px-3 py-2 text-[10px] font-semibold uppercase tracking-widest text-slate-600">
            الرئيسي
          </p>
          {navItems.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => { onChange(id); onClose(); }}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors cursor-pointer",
                active === id
                  ? "bg-sky-500/15 text-sky-300 font-medium"
                  : "text-slate-400 hover:bg-slate-700/40 hover:text-slate-200"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
              {active === id && <ChevronRight className="mr-auto h-3.5 w-3.5 opacity-50" />}
            </button>
          ))}
          <p className="mt-4 px-3 py-2 text-[10px] font-semibold uppercase tracking-widest text-slate-600">
            الإعدادات
          </p>
          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-400 hover:bg-slate-700/40 hover:text-slate-200 cursor-pointer transition-colors">
            <Settings className="h-4 w-4 shrink-0" />
            إعدادات الموقع
          </button>
        </nav>

        {/* Footer */}
        <div className="border-t border-slate-700/50 p-4 space-y-2">
          <BackToMainButton />
          <p className="text-center text-xs text-slate-600">الصفاة © {new Date().getFullYear()}</p>
        </div>
      </aside>
    </>
  );
}

function BackToMainButton() {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate("/")}
      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-400 hover:bg-slate-700/40 hover:text-slate-200 cursor-pointer transition-colors"
    >
      <ChevronLeft className="h-4 w-4 shrink-0" />
      العودة للمنصة
    </button>
  );
}

function SubscriptionsAdminSection() {
  const subs = useQuery(api.subscriptions.getAllSubscriptions);
  const approveSub = useMutation(api.subscriptions.approveSubscription);
  const rejectSub = useMutation(api.subscriptions.rejectSubscription);

  const handleApprove = async (id: Id<"subscriptions">) => {
    try {
      await approveSub({ subscriptionId: id });
      toast.success("تم قبول الاشتراك");
    } catch {
      toast.error("فشل القبول");
    }
  };

  const handleReject = async (id: Id<"subscriptions">) => {
    try {
      await rejectSub({ subscriptionId: id, reason: "لم يتم إثبات الدفع" });
      toast.success("تم رفض الاشتراك");
    } catch {
      toast.error("فشل الرفض");
    }
  };

  const pending = (subs ?? []).filter((s) => s.status === "pending");
  const others = (subs ?? []).filter((s) => s.status !== "pending");

  return (
    <div className="space-y-5">
      {/* Pending */}
      <SectionCard title={`طلبات الاشتراك المعلقة (${pending.length})`}>
        {!subs ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-16 rounded-lg bg-slate-700/30 animate-pulse" />
            ))}
          </div>
        ) : pending.length === 0 ? (
          <div className="flex flex-col items-center py-10 gap-2 text-slate-500">
            <CheckCircle2 className="h-8 w-8 opacity-30" />
            <p className="text-sm">لا توجد طلبات معلقة</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-700/30">
            {pending.map((sub) => (
              <SubscriptionRow
                key={sub._id}
                sub={sub}
                onApprove={() => void handleApprove(sub._id)}
                onReject={() => void handleReject(sub._id)}
              />
            ))}
          </div>
        )}
      </SectionCard>

      {/* All */}
      <SectionCard title={`جميع الاشتراكات (${(subs ?? []).length})`}>
        {!subs ? (
          <div className="p-4 space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-12 rounded-lg bg-slate-700/30 animate-pulse" />
            ))}
          </div>
        ) : others.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-500">لا توجد اشتراكات</div>
        ) : (
          <div className="divide-y divide-slate-700/30">
            {others.map((sub) => (
              <SubscriptionRow
                key={sub._id}
                sub={sub}
                onApprove={() => void handleApprove(sub._id)}
                onReject={() => void handleReject(sub._id)}
              />
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}

import type { Id } from "@/convex/_generated/dataModel.js";

type SubRowData = {
  _id: Id<"subscriptions">;
  userName: string;
  userEmail?: string;
  plan: "weekly" | "monthly";
  price: number;
  status: "pending" | "approved" | "rejected" | "expired";
  submittedAt: string;
  receiptStorageId?: string;
  notes?: string;
};

function SubscriptionRow({
  sub,
  onApprove,
  onReject,
}: {
  sub: SubRowData;
  onApprove: () => void;
  onReject: () => void;
}) {
  const receiptUrl = useQuery(
    api.subscriptions.getReceiptUrl,
    sub.receiptStorageId ? { storageId: sub.receiptStorageId } : "skip"
  );

  const statusMap: Record<string, { label: string; cls: string }> = {
    pending:  { label: "معلق",   cls: "bg-amber-500/20 text-amber-300" },
    approved: { label: "مقبول",  cls: "bg-emerald-500/20 text-emerald-300" },
    rejected: { label: "مرفوض", cls: "bg-rose-500/20 text-rose-300" },
    expired:  { label: "منتهي", cls: "bg-slate-700 text-slate-400" },
  };
  const st = statusMap[sub.status] ?? statusMap["pending"];

  return (
    <div className="flex flex-wrap items-center gap-3 px-5 py-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-400 text-sm font-bold">
        {(sub.userName).charAt(0)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-slate-200">{sub.userName}</span>
          <Badge className={cn("text-[10px] px-1.5 py-0 border-0", st.cls)}>{st.label}</Badge>
          <Badge className="text-[10px] px-1.5 py-0 bg-slate-700/60 text-slate-300 border-0">
            {sub.plan === "weekly" ? "أسبوعية" : "شهرية"} – {sub.price} ر.س
          </Badge>
        </div>
        <div className="flex items-center gap-3 mt-0.5">
          <span className="text-xs text-slate-500">{sub.userEmail ?? "—"}</span>
          <span className="text-xs text-slate-600">
            {new Date(sub.submittedAt).toLocaleDateString("ar-SA")}
          </span>
          {receiptUrl && (
            <a
              href={receiptUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-sky-400 hover:underline flex items-center gap-1"
            >
              <Receipt className="w-3 h-3" />
              عرض الوصل
            </a>
          )}
        </div>
        {sub.notes && <p className="text-xs text-slate-500 mt-0.5">{sub.notes}</p>}
      </div>
      {sub.status === "pending" && (
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onApprove}
            className="flex items-center gap-1 rounded-lg bg-emerald-500/15 px-3 py-1.5 text-xs font-medium text-emerald-400 hover:bg-emerald-500/25 transition-colors cursor-pointer"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            قبول
          </button>
          <button
            onClick={onReject}
            className="flex items-center gap-1 rounded-lg bg-rose-500/15 px-3 py-1.5 text-xs font-medium text-rose-400 hover:bg-rose-500/25 transition-colors cursor-pointer"
          >
            <XCircle className="h-3.5 w-3.5" />
            رفض
          </button>
        </div>
      )}
    </div>
  );
}

function OverviewSection() {
  return (
    <div className="space-y-5">
      <AdminStatsRow />
      <div className="grid gap-5 lg:grid-cols-2">
        <VerificationQueue />
        <RecentAuctions />
      </div>
      <RecentUsers />
    </div>
  );
}

function UsersSection() {
  const users = useQuery(api.admin.getAllUsers);
  return (
    <SectionCard title={`جميع المستخدمين (${users?.length ?? "..."})`}>
      {!users ? (
        <div className="p-4 space-y-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-12 rounded-lg bg-slate-700/30 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="divide-y divide-slate-700/30">
          {users.map((u) => (
            <div key={u._id} className="flex items-center gap-4 px-5 py-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-sky-400 text-sm font-bold">
                {(u.name ?? "م").charAt(0)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-200">{u.name ?? "مستخدم"}</p>
                <p className="text-xs text-slate-500">{u.email ?? "—"}</p>
              </div>
              <span className={cn(
                "rounded-full px-2 py-0.5 text-xs font-medium",
                u.isVerified ? "bg-emerald-500/15 text-emerald-400" : "bg-slate-700 text-slate-400"
              )}>
                {u.isVerified ? "موثق" : "غير موثق"}
              </span>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}

function AuctionsSection() {
  const auctions = useQuery(api.admin.getRecentAuctions);
  return (
    <div className="space-y-5">
      <RecentAuctions />
      {auctions && (
        <div className="rounded-xl border border-slate-700/50 bg-slate-800/60 p-5">
          <h3 className="mb-4 text-sm font-semibold text-slate-200">توزيع الحالات</h3>
          <div className="space-y-3">
            {(["live", "upcoming", "ended"] as const).map((s) => {
              const count = auctions.filter((a) => a.status === s).length;
              const pct = auctions.length ? Math.round((count / auctions.length) * 100) : 0;
              const colors: Record<string, string> = {
                live:     "bg-emerald-500",
                upcoming: "bg-sky-500",
                ended:    "bg-slate-600",
              };
              const labels: Record<string, string> = { live: "نشط", upcoming: "قادم", ended: "منتهي" };
              return (
                <div key={s} className="flex items-center gap-3">
                  <span className="w-20 text-xs text-slate-400">{labels[s]}</span>
                  <div className="flex-1 h-2 rounded-full bg-slate-700/50 overflow-hidden">
                    <div
                      className={cn("h-full rounded-full transition-all", colors[s])}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-8 text-right text-xs font-medium text-slate-300">{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function AdminDashboardInner() {
  const [section, setSection] = useState<Section>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const sectionTitles: Record<Section, string> = {
    overview:       "نظرة عامة على النظام",
    users:          "إدارة المستخدمين",
    auctions:       "إدارة المزادات",
    verifications:  "طلبات التوثيق",
    streams:        "إدارة البث المباشر",
    subscriptions:  "إدارة الاشتراكات المميزة",
  };

  return (
    <div className="flex min-h-screen bg-[#060f1e]" dir="rtl">
      <AdminSidebar
        active={section}
        onChange={setSection}
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-700/50 bg-[#060f1e]/90 px-4 py-3 backdrop-blur-sm">
          <div className="flex items-center gap-3">
            <button
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-700/50 hover:text-white md:hidden cursor-pointer"
              onClick={() => setSidebarOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-sm font-semibold text-slate-200">{sectionTitles[section]}</h1>
              <p className="text-xs text-slate-500">
                {new Date().toLocaleDateString("ar-SA", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}
              </p>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="gap-1.5 text-slate-400 hover:text-slate-200 cursor-pointer"
            onClick={() => window.location.reload()}
          >
            <RefreshCw className="h-4 w-4" />
            تحديث
          </Button>
        </header>

        {/* Content */}
        <main className="flex-1 overflow-auto p-4 md:p-6">
          {section === "overview"       && <OverviewSection />}
          {section === "users"          && <UsersSection />}
          {section === "auctions"       && <AuctionsSection />}
          {section === "verifications"  && <VerificationQueue />}
          {section === "subscriptions"  && <SubscriptionsAdminSection />}
          {section === "streams"        && (
            <SectionCard title="البث المباشر">
              <div className="flex flex-col items-center gap-2 py-12 text-slate-500">
                <Radio className="h-10 w-10 opacity-30" />
                <p className="text-sm">إدارة البث المباشر — قريباً</p>
              </div>
            </SectionCard>
          )}
        </main>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const { user, isLoading } = useAuth();
  const isAdmin = isAdminEmail(user?.profile.email);

  return (
    <>
      <AuthLoading>
        <div className="flex min-h-screen items-center justify-center bg-[#060f1e]">
          <Skeleton className="h-12 w-48" />
        </div>
      </AuthLoading>
      <Unauthenticated>
        <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#060f1e]" dir="rtl">
          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-amber-500/15">
            <span className="text-2xl font-bold text-amber-400">ص</span>
          </div>
          <p className="text-slate-400">يرجى تسجيل الدخول للوصول للوحة الإدارة</p>
          <SignInButton />
        </div>
      </Unauthenticated>
      <Authenticated>
        {isLoading ? (
          <div className="flex min-h-screen items-center justify-center bg-[#060f1e]">
            <Skeleton className="h-12 w-48" />
          </div>
        ) : !isAdmin ? (
          <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#060f1e]" dir="rtl">
            <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-rose-500/15">
              <ShieldOff className="h-7 w-7 text-rose-400" />
            </div>
            <p className="text-lg font-semibold text-slate-200">غير مصرح بالوصول</p>
            <p className="text-sm text-slate-500">هذه الصفحة مخصصة لمديري المنصة فقط</p>
            <a href="/" className="mt-2 text-sm text-sky-400 hover:underline cursor-pointer">العودة للرئيسية</a>
          </div>
        ) : (
          <AdminDashboardInner />
        )}
      </Authenticated>
    </>
  );
}
