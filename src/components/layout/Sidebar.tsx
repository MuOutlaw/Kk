import { Link, useLocation } from "react-router-dom";
import { cn } from "@/lib/utils.ts";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Authenticated } from "convex/react";

type SidebarProps = {
  isOpen: boolean;
  onClose: () => void;
};

const navItems = [
  { label: "المزادات المباشرة", labelEn: "Live Auctions", icon: "🔴", href: "/auction/live", color: "text-red-400" },
  { label: "بدء بث مباشر", labelEn: "Go Live", icon: "📡", href: "/go-live", color: "text-red-400" },
  { label: "الإعلانات", labelEn: "Classifieds", icon: "🟡", href: "/classifieds", color: "text-yellow-400" },
  { type: "divider" as const },
  { label: "الأغنام", labelEn: "Sheep", icon: "🐑", href: "/classifieds?cat=sheep" },
  { label: "الإبل", labelEn: "Camels", icon: "🐪", href: "/classifieds?cat=camels" },
  { label: "السلالات النادرة", labelEn: "Rare Breeds", icon: "⭐", href: "/classifieds?cat=rare" },
  { label: "الأعلاف", labelEn: "Feed", icon: "🌾", href: "/classifieds?cat=feed" },
  { label: "الخدمات", labelEn: "Services", icon: "🚚", href: "/classifieds?cat=services" },
  { type: "divider" as const },
  { label: "الرسائل", labelEn: "Messages", icon: "💬", href: "/messages" },
  { label: "المحفوظات", labelEn: "Saved Ads", icon: "❤️", href: "/saved" },
  { label: "حسابي", labelEn: "My Account", icon: "👤", href: "/account" },
];

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const location = useLocation();
  const unreadMessages = useQuery(api.chat.totalUnreadCount, {}) ?? 0;

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/60 z-40 md:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed top-14 bottom-0 z-40 w-60 flex flex-col border-l border-border transition-transform duration-300",
          "md:relative md:top-0 md:translate-x-0 md:flex-shrink-0",
          isOpen ? "translate-x-0 right-0" : "translate-x-full md:translate-x-0 right-0",
        )}
        style={{ background: "var(--sidebar)" }}
        dir="rtl"
      >
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {navItems.map((item, i) => {
            if (item.type === "divider") {
              return <div key={i} className="border-t border-border my-2 mx-2" />;
            }
            const isActive = location.pathname === item.href || location.search.includes(item.href?.split("?")[1] ?? "___");
            return (
              <Link
                key={item.href}
                to={item.href!}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-md text-sm transition-all cursor-pointer group",
                  isActive
                    ? "bg-primary/15 text-primary font-semibold"
                    : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground"
                )}
              >
                <span className="text-base leading-none">{item.icon}</span>
                <div className="flex flex-col flex-1 min-w-0">
                  <span className={cn("font-medium", item.color)}>{item.label}</span>
                  <span className="text-[10px] text-muted-foreground">{item.labelEn}</span>
                </div>
                {item.href === "/messages" && unreadMessages > 0 && (
                  <Authenticated>
                    <span className="ml-auto shrink-0 min-w-[18px] h-[18px] px-1 bg-primary text-primary-foreground text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                      {unreadMessages > 99 ? "99+" : unreadMessages}
                    </span>
                  </Authenticated>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border">
          <div className="text-[10px] text-muted-foreground text-center">
            AlSafat © 2025 — الصفات للمزادات
          </div>
        </div>
      </aside>
    </>
  );
}
