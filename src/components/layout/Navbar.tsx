import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, ChevronDown, Menu, Plus, Search, Video, X, Sun, Moon, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover.tsx";
import AlSafatLogo from "@/components/layout/AlSafatLogo.tsx";
import NotificationsPanel from "@/components/layout/NotificationsPanel.tsx";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Authenticated } from "convex/react";
import { useTheme } from "next-themes";
import { useAuth } from "@/hooks/use-auth.ts";
import { isAdminEmail } from "@/lib/admin-config.ts";
import { Unauthenticated, AuthLoading } from "convex/react";
import { SignInButton } from "@/components/ui/signin.tsx";

type NavbarProps = {
  onMenuToggle: () => void;
};

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const unreadCount = useQuery(api.notifications.unreadCount, {});

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          className="relative text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          aria-label="الإشعارات"
        >
          <Bell size={18} />
          {(unreadCount ?? 0) > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
              {unreadCount! > 99 ? "99+" : unreadCount}
            </span>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="end"
        sideOffset={8}
        className="w-[340px] p-0 max-h-[480px] flex flex-col overflow-hidden"
      >
        <NotificationsPanel onClose={() => setOpen(false)} />
      </PopoverContent>
    </Popover>
  );
}

export default function Navbar({ onMenuToggle }: NavbarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();
  const { theme, setTheme } = useTheme();
  const { user, removeUser } = useAuth();

  const isDark = theme === "dark";
  // Only show admin button when user is fully loaded AND email is in the allowed list
  const isAdmin = !!user && isAdminEmail(user.profile.email);

  return (
    <header
      className="sticky top-0 z-50 flex items-center gap-3 px-3 md:px-5 h-14 border-b border-border bg-sidebar"
    >
      {/* Hamburger + Logo */}
      <button
        onClick={onMenuToggle}
        className="text-muted-foreground hover:text-foreground transition-colors cursor-pointer flex-shrink-0"
        aria-label="Toggle sidebar"
      >
        <Menu size={20} />
      </button>

      <Link to="/" className="flex-shrink-0">
        <AlSafatLogo />
      </Link>

      {/* Search — desktop */}
      <div className="hidden md:flex flex-1 max-w-lg mx-4">
        <div className="relative w-full">
          <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="ابحث عن ماشية، سلالات، خدمات..."
            className="bg-input border-border text-foreground placeholder:text-muted-foreground pr-9 text-sm h-9"
            dir="rtl"
          />
        </div>
      </div>

      {/* Spacer */}
      <div className="flex-1 md:hidden" />

      {/* Mobile search toggle */}
      <button
        className="md:hidden text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        onClick={() => setSearchOpen(!searchOpen)}
      >
        {searchOpen ? <X size={18} /> : <Search size={18} />}
      </button>

      {/* CTA Buttons */}
      <div className="hidden sm:flex items-center gap-2">
        <Button
          size="sm"
          className="gap-1.5 bg-red-600 hover:bg-red-500 text-white border-0 text-xs h-8 cursor-pointer"
          onClick={() => navigate("/go-live")}
        >
          <Video size={13} />
          <span>بدء بث</span>
        </Button>
        <Button
          size="sm"
          className="gap-1.5 text-xs h-8 cursor-pointer"
          onClick={() => navigate("/post-ad")}
        >
          <Plus size={13} />
          <span>نشر إعلان</span>
        </Button>
      </div>

      {/* Notifications — only when authenticated */}
      <Authenticated>
        <NotificationBell />
      </Authenticated>

      {/* Admin Dashboard button — only for authorized admins */}
      <Authenticated>
        {isAdmin && (
          <button
            onClick={() => navigate("/admin")}
            className="relative flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-xs font-medium text-amber-400 hover:bg-amber-500/20 transition-colors cursor-pointer border border-amber-500/20"
            title="لوحة الإدارة"
          >
            <LayoutDashboard size={14} />
            <span className="hidden sm:inline">الإدارة</span>
          </button>
        )}
      </Authenticated>

      {/* Dark/Light mode toggle */}
      <button
        onClick={() => setTheme(isDark ? "light" : "dark")}
        className="relative text-muted-foreground hover:text-foreground transition-colors cursor-pointer p-1 rounded-md hover:bg-muted/50"
        aria-label="تبديل المظهر"
      >
        {isDark ? <Sun size={17} /> : <Moon size={17} />}
      </button>

      {/* Sign in button for unauthenticated users */}
      <Unauthenticated>
        <SignInButton
          signInText="دخول"
          size="sm"
          className="h-8 text-xs gap-1.5 cursor-pointer"
          showIcon={false}
        />
      </Unauthenticated>
      <AuthLoading>
        <div className="w-16 h-8 rounded-md bg-muted animate-pulse" />
      </AuthLoading>

      {/* User Dropdown — only for authenticated users */}
      <Authenticated>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex items-center gap-1.5 cursor-pointer">
              <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold">
                {user?.profile.name?.charAt(0) ?? "م"}
              </div>
              <ChevronDown size={13} className="text-muted-foreground hidden sm:block" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuItem className="cursor-pointer" onClick={() => navigate("/account")}>حسابي</DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer" onClick={() => navigate("/account")}>مزاداتي</DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer" onClick={() => navigate("/account")}>إعلاناتي</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer text-destructive" onClick={() => { removeUser(); }}>تسجيل الخروج</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </Authenticated>

      {/* Mobile search bar overlay */}
      {searchOpen && (
        <div className="absolute top-14 left-0 right-0 p-3 border-b border-border md:hidden z-50 bg-sidebar">
          <div className="relative">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              autoFocus
              placeholder="ابحث..."
              className="bg-input border-border text-foreground placeholder:text-muted-foreground pr-9 text-sm h-9 w-full"
              dir="rtl"
            />
          </div>
        </div>
      )}
    </header>
  );
}
