import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { SectionCard } from "./AdminStats.tsx";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Gavel, MapPin, TrendingUp, StopCircle } from "lucide-react";
import type { Id } from "@/convex/_generated/dataModel.d.ts";

const statusLabel: Record<string, { label: string; className: string }> = {
  live:     { label: "نشط",    className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/20" },
  upcoming: { label: "قادم",   className: "bg-sky-500/15 text-sky-400 border-sky-500/20" },
  ended:    { label: "منتهي",  className: "bg-slate-500/15 text-slate-400 border-slate-500/20" },
};

export function RecentAuctions() {
  const auctions = useQuery(api.admin.getRecentAuctions);
  const endAuction = useMutation(api.admin.endAuction);

  const handleEnd = async (id: Id<"auctions">, title: string) => {
    await endAuction({ auctionId: id });
    toast.success(`تم إنهاء المزاد: ${title}`);
  };

  return (
    <SectionCard title="آخر المزادات">
      {!auctions ? (
        <div className="p-4 space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-14 rounded-lg bg-slate-700/30 animate-pulse" />
          ))}
        </div>
      ) : auctions.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-slate-500">
          <Gavel className="h-8 w-8 opacity-30" />
          <p className="text-sm">لا توجد مزادات</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-700/30">
          {auctions.map((a) => {
            const s = statusLabel[a.status] ?? statusLabel.ended;
            return (
              <div key={a._id} className="flex items-center gap-3 px-5 py-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-700/50 overflow-hidden">
                  {a.images[0] ? (
                    <img src={a.images[0]} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Gavel className="h-4 w-4 text-slate-500" />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-200">{a.title}</p>
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="flex items-center gap-0.5">
                      <MapPin className="h-3 w-3" />{a.location}
                    </span>
                    <span className="flex items-center gap-0.5">
                      <TrendingUp className="h-3 w-3 text-teal-400" />
                      {a.currentBid.toLocaleString("ar-SA")} ر.س
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant="outline" className={s.className}>{s.label}</Badge>
                  {a.status === "live" && (
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 gap-1 px-2 text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      onClick={() => handleEnd(a._id, a.title)}
                    >
                      <StopCircle className="h-3.5 w-3.5" />
                      إيقاف
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </SectionCard>
  );
}
