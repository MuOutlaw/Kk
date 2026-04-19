import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { cn } from "@/lib/utils";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string | number;
  icon: ReactNode;
  sub?: string;
  trend?: "up" | "down" | "neutral";
  accent?: "green" | "blue" | "amber" | "red" | "teal";
}

const accentMap = {
  green: "from-emerald-500/20 to-emerald-500/5 border-emerald-500/20 text-emerald-400",
  blue:  "from-sky-500/20 to-sky-500/5 border-sky-500/20 text-sky-400",
  amber: "from-amber-500/20 to-amber-500/5 border-amber-500/20 text-amber-400",
  red:   "from-rose-500/20 to-rose-500/5 border-rose-500/20 text-rose-400",
  teal:  "from-teal-500/20 to-teal-500/5 border-teal-500/20 text-teal-400",
};

export function StatCard({ label, value, icon, sub, trend, accent = "blue" }: StatCardProps) {
  const colors = accentMap[accent];
  return (
    <div className={cn(
      "relative rounded-xl border bg-gradient-to-br p-5 overflow-hidden",
      colors
    )}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-medium text-slate-400 mb-1">{label}</p>
          <p className="text-2xl font-bold text-white">{value}</p>
          {sub && (
            <p className="mt-1 flex items-center gap-1 text-xs text-slate-400">
              {trend === "up" && <TrendingUp className="h-3 w-3 text-emerald-400" />}
              {trend === "down" && <TrendingDown className="h-3 w-3 text-rose-400" />}
              {trend === "neutral" && <Minus className="h-3 w-3 text-slate-400" />}
              {sub}
            </p>
          )}
        </div>
        <div className={cn("rounded-lg p-2 bg-white/5", colors.split(" ")[3])}>
          {icon}
        </div>
      </div>
    </div>
  );
}

interface SectionCardProps {
  title: string;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
}

export function SectionCard({ title, children, className, action }: SectionCardProps) {
  return (
    <div className={cn(
      "rounded-xl border border-slate-700/50 bg-slate-800/60 overflow-hidden",
      className
    )}>
      <div className="flex items-center justify-between border-b border-slate-700/50 px-5 py-3">
        <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

export function AdminStatsRow() {
  const stats = useQuery(api.admin.getStats);

  const items: StatCardProps[] = [
    {
      label: "إجمالي المستخدمين",
      value: stats?.totalUsers ?? "—",
      icon: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
      sub: `${stats?.newUsersToday ?? 0} جديد اليوم`,
      trend: "up",
      accent: "blue",
    },
    {
      label: "المزادات النشطة",
      value: stats?.liveAuctions ?? "—",
      icon: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>,
      sub: `${stats?.totalAuctions ?? 0} إجمالي`,
      trend: "neutral",
      accent: "green",
    },
    {
      label: "إجمالي المزايدات",
      value: stats?.totalBids ?? "—",
      icon: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
      sub: `${(stats?.totalBidVolume ?? 0).toLocaleString("ar-SA")} ر.س حجم`,
      trend: "up",
      accent: "teal",
    },
    {
      label: "بث مباشر الآن",
      value: stats?.activeStreams ?? "—",
      icon: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.069A1 1 0 0121 8.82v6.36a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>,
      sub: "قنوات مباشرة",
      accent: "red",
    },
    {
      label: "طلبات التوثيق",
      value: stats?.pendingVerifications ?? "—",
      icon: <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>,
      sub: "تنتظر المراجعة",
      trend: stats?.pendingVerifications ? "up" : "neutral",
      accent: "amber",
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((item) => (
        <StatCard key={item.label} {...item} />
      ))}
    </div>
  );
}
