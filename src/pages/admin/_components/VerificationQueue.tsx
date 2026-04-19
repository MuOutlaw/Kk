import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { SectionCard } from "./AdminStats.tsx";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { CheckCircle, XCircle, Clock, Shield, User } from "lucide-react";
import type { Id } from "@/convex/_generated/dataModel.d.ts";

export function VerificationQueue() {
  const pending = useQuery(api.admin.getPendingVerifications);
  const approve = useMutation(api.admin.approveVerification);
  const reject = useMutation(api.admin.rejectVerification);

  const handleApprove = async (id: Id<"users">, name?: string) => {
    await approve({ userId: id });
    toast.success(`تم توثيق ${name ?? "المستخدم"} ✓`);
  };

  const handleReject = async (id: Id<"users">, name?: string) => {
    await reject({ userId: id });
    toast.error(`تم رفض ${name ?? "المستخدم"}`);
  };

  return (
    <SectionCard
      title="طلبات التوثيق"
      action={
        pending && pending.length > 0 ? (
          <Badge variant="secondary" className="bg-amber-500/15 text-amber-400 border-amber-500/20">
            {pending.length} طلب
          </Badge>
        ) : undefined
      }
    >
      {!pending ? (
        <div className="p-4 space-y-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-12 rounded-lg bg-slate-700/30 animate-pulse" />
          ))}
        </div>
      ) : pending.length === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-slate-500">
          <Shield className="h-8 w-8 opacity-30" />
          <p className="text-sm">لا توجد طلبات معلقة</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-700/30">
          {pending.map((u) => (
            <div key={u._id} className="flex items-center justify-between gap-3 px-5 py-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500/15">
                  <User className="h-4 w-4 text-amber-400" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-200">{u.name ?? "—"}</p>
                  <p className="flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3 w-3" />
                    {u.verificationSubmittedAt
                      ? new Date(u.verificationSubmittedAt).toLocaleDateString("ar-SA")
                      : "—"}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 gap-2">
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1 px-2 text-emerald-400 hover:bg-emerald-500/10 hover:text-emerald-300 cursor-pointer"
                  onClick={() => handleApprove(u._id, u.name)}
                >
                  <CheckCircle className="h-4 w-4" />
                  قبول
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 gap-1 px-2 text-rose-400 hover:bg-rose-500/10 hover:text-rose-300 cursor-pointer"
                  onClick={() => handleReject(u._id, u.name)}
                >
                  <XCircle className="h-4 w-4" />
                  رفض
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}
