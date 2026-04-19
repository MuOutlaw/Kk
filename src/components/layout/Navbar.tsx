import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, ChevronDown, Menu, Plus, Search, Video, X } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import AlSafatLogo from "@/components/layout/AlSafatLogo.tsx";

type NavbarProps = {
  onMenuToggle: () => void;
};

export default function Navbar({ onMenuToggle }: NavbarProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <header
      className="sticky top-0 z-50 flex items-center gap-3 px-3 md:px-5 h-14 border-b border-border"
      style={{ background: "oklch(0.14 0.035 240)" }}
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
          onClick={() => navigate("/auction/live")}
        >
          <Video size={13} />
          <span>بدء مزاد</span>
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

      {/* Notifications */}
      <button
        className="relative text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
        onClick={() => navigate("/messages")}
      >
        <Bell size={18} />
        <span className="absolute -top-0.5 -right-0.5 w-2 h-2 bg-red-500 rounded-full" />
      </button>

      {/* User Dropdown */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button className="flex items-center gap-1.5 cursor-pointer">
            <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground text-xs font-bold">
              م
            </div>
            <ChevronDown size={13} className="text-muted-foreground hidden sm:block" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem className="cursor-pointer" onClick={() => navigate("/account")}>حسابي</DropdownMenuItem>
          <DropdownMenuItem className="cursor-pointer" onClick={() => navigate("/account")}>مزاداتي</DropdownMenuItem>
          <DropdownMenuItem className="cursor-pointer" onClick={() => navigate("/account")}>إعلاناتي</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem className="cursor-pointer text-destructive">تسجيل الخروج</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Mobile search bar overlay */}
      {searchOpen && (
        <div className="absolute top-14 left-0 right-0 p-3 border-b border-border md:hidden z-50"
          style={{ background: "oklch(0.14 0.035 240)" }}>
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
