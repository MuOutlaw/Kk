import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { useNavigate } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import { ar } from "date-fns/locale";
import { Bell, Check, CheckCheck, Trash2, Gavel, Trophy, MessageSquare, ShieldCheck, Info } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { ScrollArea } from "@/components/ui/scroll-area.tsx";
import { cn } from "@/lib/utils.ts";
import { toast } from "sonner";

type NotificationType = "bid" | "auction_won" | "auction_ended" | "new_message" | "verification" | "system";

const typeIcon: Record<NotificationType, React.ReactNode> = {
  bid: <Gavel size={15} className="text-primary" />,
  auction_won: <Trophy size={15} className="text-yellow-400" />,
  auction_ended: <Gavel size={15} className="text-muted-foreground" />,
  new_message: <MessageSquare size={15} className="text-blue-400" />,
  verification: <ShieldCheck size={15} className="text-primary" />,
  system: <Info size={15} className="text-muted-foreground" />,
};

type Notification = {
  _id: Id<"notifications">;
  type: NotificationType;
  title: string;
  body: string;
  isRead: boolean;
  link?: string;
  createdAt: string;
};

type Props = { onClose: () => void };

export default function NotificationsPanel({ onClose }: Props) {
  const navigate = useNavigate();
  const notifications = useQuery(api.notifications.list, { limit: 30 });
  const markAsRead = useMutation(api.notifications.markAsRead);
  const markAllAsRead = useMutation(api.notifications.markAllAsRead);
  const deleteNotification = useMutation(api.notifications.deleteNotification);
  const seedDemo = useMutation(api.notifications.seedDemo);

  const handleClick = async (n: Notification) => {
    if (!n.isRead) await markAsRead({ notificationId: n._id });
    if (n.link) {
      navigate(n.link);
      onClose();
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: Id<"notifications">) => {
    e.stopPropagation();
    await deleteNotification({ notificationId: id });
  };

  const handleMarkAll = async () => {
    await markAllAsRead();
    toast.success("تم تحديد جميع الإشعارات كمقروءة");
  };

  const handleSeedDemo = async () => {
    const result = await seedDemo();
    toast.success(`تمت إضافة ${result.count} إشعارات تجريبية`);
  };

  const unread = notifications?.filter((n) => !n.isRead).length ?? 0;

  return (
    <div className="flex flex-col h-full" dir="rtl">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border">
        <div className="flex items-center gap-2">
          <Bell size={16} className="text-primary" />
          <span className="font-semibold text-sm">الإشعارات</span>
          {unread > 0 && (
            <span className="bg-primary text-primary-foreground text-xs rounded-full px-1.5 py-0.5 leading-none font-bold">
              {unread}
            </span>
          )}
        </div>
        {unread > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="text-xs h-7 gap-1 cursor-pointer"
            onClick={handleMarkAll}
          >
            <CheckCheck size={13} />
            تحديد الكل كمقروء
          </Button>
        )}
      </div>

      {/* List */}
      <ScrollArea className="flex-1">
        {notifications === undefined ? (
          <div className="p-6 text-center text-muted-foreground text-sm">جاري التحميل...</div>
        ) : notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-12 px-4 text-center">
            <Bell size={36} className="text-muted-foreground/40" />
            <p className="text-muted-foreground text-sm">لا توجد إشعارات بعد</p>
            <Button variant="secondary" size="sm" className="cursor-pointer text-xs" onClick={handleSeedDemo}>
              إضافة إشعارات تجريبية
            </Button>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {notifications.map((n) => (
              <div
                key={n._id}
                onClick={() => handleClick(n)}
                className={cn(
                  "flex gap-3 px-4 py-3 cursor-pointer transition-colors group",
                  n.isRead
                    ? "hover:bg-muted/30"
                    : "bg-primary/5 hover:bg-primary/10"
                )}
              >
                {/* Icon */}
                <div className="flex-shrink-0 mt-0.5 w-7 h-7 rounded-full bg-muted flex items-center justify-center">
                  {typeIcon[n.type]}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <p className={cn("text-sm leading-snug", !n.isRead && "font-semibold")}>
                      {n.title}
                    </p>
                    <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                      {!n.isRead && (
                        <button
                          onClick={async (e) => {
                            e.stopPropagation();
                            await markAsRead({ notificationId: n._id });
                          }}
                          className="p-1 rounded hover:bg-muted cursor-pointer text-muted-foreground hover:text-foreground"
                          title="تحديد كمقروء"
                        >
                          <Check size={12} />
                        </button>
                      )}
                      <button
                        onClick={(e) => handleDelete(e, n._id)}
                        className="p-1 rounded hover:bg-destructive/20 cursor-pointer text-muted-foreground hover:text-destructive"
                        title="حذف"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.body}</p>
                  <p className="text-xs text-muted-foreground/60 mt-1">
                    {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true, locale: ar })}
                  </p>
                </div>

                {/* Unread dot */}
                {!n.isRead && (
                  <div className="flex-shrink-0 mt-2">
                    <span className="w-2 h-2 rounded-full bg-primary block" />
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </ScrollArea>
    </div>
  );
}
