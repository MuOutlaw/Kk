import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { SectionCard } from "./AdminStats.tsx";
import { Badge } from "@/components/ui/badge";
import { Users, ShieldCheck, UserCheck } from "lucide-react";

const verificationBadge: Record<string, { label: string; className: string }> = {
  verified:   { label: "موثق",    className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20" },
  pending:    { label: "قيد المراجعة", className: "bg-amber-500/15 text-amber-400 border-amber-500/20" },
  unverified: { label: "غير موثق", className: "bg-slate-500/15 text-slate-400 border-slate-500/20" },
  rejected:   { label: "مرفوض",   className: "bg-rose-500/15 text-rose-400 border-rose-500/20" },
};

export function RecentUsers() {
  const users = useQuery(api.admin.getRecentUsers);

  return (
    <SectionCard title="أحدث المستخدمين">
      {!users ? (
        <div className="p-4 space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-12 rounded-lg bg-slate-700/30 animate-pulse" />
          ))}
        </div>
      ) : users.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-slate-500">
          <Users className="h-8 w-8 opacity-30" />
          <p className="text-sm">لا يوجد مستخدمون</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-700/30">
          {users.map((u) => {
            const vs = verificationBadge[u.verificationStatus ?? "unverified"] ?? verificationBadge.unverified;
            return (
              <div key={u._id} className="flex items-center gap-3 px-5 py-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-sky-500/15 text-sky-400">
                  {u.isVerified ? <ShieldCheck className="h-4 w-4" /> : <UserCheck className="h-4 w-4 opacity-50" />}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-200">{u.name ?? "مستخدم"}</p>
                  <p className="truncate text-xs text-slate-500">{u.email ?? "—"}</p>
                </div>
                <Badge variant="outline" className={vs.className}>{vs.label}</Badge>
              </div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}
