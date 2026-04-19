import { useState, useEffect, useRef, useCallback } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Volume2, VolumeX, Maximize2, Users, Clock, ChevronLeft,
  MapPin, BadgeCheck, Flame, Send, ArrowRight, Star, ShieldCheck, Gavel, Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { toast } from "sonner";
import { ConvexError } from "convex/values";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { SignInButton } from "@/components/ui/signin.tsx";

// ─── Types ─────────────────────────────────────────────────────────────────────

type ChatMessage = {
  id: string;
  user: string;
  text: string;
  time: Date;
  isSelf?: boolean;
};

// ─── Static simulation data ─────────────────────────────────────────────────

const AUTO_CHAT_MSGS = [
  "رائع! 🔥", "ما شاء الله", "سعر ممتاز", "هل يمكن الشحن للرياض؟",
  "جميل جداً 👍", "سوف أزايد أكثر!", "متابع المزاد 👀", "من أين السلالة؟",
];
const AUTO_CHATTERS = ["سعود", "محمد", "خالد", "عبدالله", "راشد", "نايف"];

// ─── Countdown Timer ───────────────────────────────────────────────────────────

function useCountdown(endsAt: string) {
  const calcRemaining = useCallback(() => {
    const diff = Math.max(0, new Date(endsAt).getTime() - Date.now());
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return { hours, minutes, seconds, total: diff };
  }, [endsAt]);

  const [remaining, setRemaining] = useState(calcRemaining);

  useEffect(() => {
    const id = setInterval(() => setRemaining(calcRemaining()), 1000);
    return () => clearInterval(id);
  }, [calcRemaining]);

  return remaining;
}

function CountdownTimer({ endsAt }: { endsAt: string }) {
  const { hours, minutes, seconds, total } = useCountdown(endsAt);
  const isUrgent = total < 5 * 60 * 1000;
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className={cn("flex items-center gap-1.5", isUrgent ? "text-red-400" : "text-foreground")}>
      <Clock size={14} className={isUrgent ? "animate-pulse" : ""} />
      <span className="font-mono font-bold text-sm tracking-widest">
        {pad(hours)}:{pad(minutes)}:{pad(seconds)}
      </span>
      {isUrgent && (
        <Badge variant="destructive" className="text-[10px] px-1.5 py-0 animate-pulse">
          ينتهي قريباً!
        </Badge>
      )}
    </div>
  );
}

// ─── Video Player ──────────────────────────────────────────────────────────────

function VideoPlayer({ image, viewers }: { image: string; viewers: number }) {
  const [muted, setMuted] = useState(false);

  return (
    <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden group">
      <img src={image} alt="مزاد مباشر" className="w-full h-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
      <div className="absolute top-3 right-3 left-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 bg-red-600 text-white text-xs font-bold px-2.5 py-1 rounded-full">
            <span className="w-2 h-2 bg-white rounded-full animate-pulse" />
            مباشر
          </div>
          <div className="flex items-center gap-1 bg-black/50 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm">
            <Users size={11} />
            {viewers.toLocaleString("ar-SA")}
          </div>
        </div>
      </div>
      <div className="absolute bottom-3 right-3 left-3 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity">
        <button
          onClick={() => setMuted((v) => !v)}
          className="p-2 bg-black/60 rounded-full text-white hover:bg-black/80 transition cursor-pointer backdrop-blur-sm"
        >
          {muted ? <VolumeX size={16} /> : <Volume2 size={16} />}
        </button>
        <button className="p-2 bg-black/60 rounded-full text-white hover:bg-black/80 transition cursor-pointer backdrop-blur-sm">
          <Maximize2 size={16} />
        </button>
      </div>
      <div
        className="absolute inset-0 pointer-events-none opacity-10"
        style={{
          background:
            "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(255,255,255,0.03) 2px, rgba(255,255,255,0.03) 4px)",
        }}
      />
    </div>
  );
}

// ─── Bid Feed ──────────────────────────────────────────────────────────────────

type BidRow = { _id: string; bidderName: string; amount: number; createdAt: string };

function BidFeed({ bids }: { bids: BidRow[] }) {
  return (
    <div className="space-y-1.5">
      <AnimatePresence initial={false}>
        {bids.map((bid, i) => (
          <motion.div
            key={bid._id}
            initial={{ opacity: 0, x: -12, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.3 }}
            className={cn(
              "flex items-center justify-between p-2.5 rounded-lg text-sm border transition-all",
              i === 0
                ? "bg-primary/10 border-primary/30"
                : i === 1
                  ? "bg-card border-border/60"
                  : "bg-card/60 border-border/30 opacity-70"
            )}
          >
            <div className="flex items-center gap-2">
              {i === 0 && <Flame size={13} className="text-primary flex-shrink-0" />}
              {i !== 0 && <span className="text-muted-foreground text-xs w-4 text-center">{i + 1}</span>}
              <span className={cn("font-medium", i === 0 ? "text-foreground" : "text-muted-foreground")}>
                {bid.bidderName}
              </span>
            </div>
            <span className={cn("font-bold tabular-nums", i === 0 ? "text-primary text-base" : "text-foreground/80")}>
              {bid.amount.toLocaleString("ar-SA")} ر.س
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

// ─── Live Chat ─────────────────────────────────────────────────────────────────

function LiveChat({ messages, onSend }: { messages: ChatMessage[]; onSend: (text: string) => void }) {
  const [input, setInput] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    onSend(trimmed);
    setInput("");
  };

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto space-y-2 p-3 min-h-0" style={{ scrollbarWidth: "thin" }}>
        <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.25 }}
              className="flex gap-2 items-start"
            >
              <div className="w-6 h-6 rounded-full bg-secondary flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">
                {msg.user[0]}
              </div>
              <div className="flex-1 min-w-0">
                <span className={cn("text-[11px] font-semibold", msg.isSelf ? "text-primary" : "text-accent")}>
                  {msg.user}
                </span>
                <p className="text-xs text-foreground leading-relaxed break-words">{msg.text}</p>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        <div ref={bottomRef} />
      </div>
      <div className="p-2 border-t border-border flex gap-2">
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") handleSend(); }}
          placeholder="اكتب رسالة..."
          className="flex-1 h-8 text-xs bg-input border-border"
          dir="rtl"
        />
        <Button size="sm" className="h-8 px-2.5 cursor-pointer" onClick={handleSend}>
          <Send size={13} />
        </Button>
      </div>
    </div>
  );
}

// ─── Bid Panel ─────────────────────────────────────────────────────────────────

function BidPanel({
  auction,
  onBid,
}: {
  auction: Doc<"auctions">;
  onBid: (amount: number) => Promise<void>;
}) {
  const [customAmount, setCustomAmount] = useState("");
  const [placing, setPlacing] = useState(false);

  const quickIncrements = [auction.minIncrement, auction.minIncrement * 5, auction.minIncrement * 10] as const;

  const handleBid = async (amount: number) => {
    setPlacing(true);
    try {
      await onBid(amount);
    } finally {
      setPlacing(false);
    }
  };

  const handleCustomBid = async () => {
    const val = parseInt(customAmount.replace(/[^\d]/g, ""));
    if (!isNaN(val) && val > auction.currentBid) {
      await handleBid(val);
      setCustomAmount("");
    }
  };

  return (
    <div
      className="sticky bottom-0 border-t border-border p-3 md:p-4 z-20"
      style={{ background: "oklch(0.14 0.035 240)" }}
    >
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-muted-foreground text-xs mb-0.5">أعلى مزايدة حالية</p>
          <motion.div
            key={auction.currentBid}
            initial={{ scale: 1.08 }}
            animate={{ scale: 1 }}
            transition={{ duration: 0.4 }}
            className="text-3xl md:text-4xl font-extrabold text-primary tabular-nums"
          >
            {auction.currentBid.toLocaleString("ar-SA")} ر.س
          </motion.div>
        </div>
        <div className="text-right text-xs text-muted-foreground">
          <p>الحد الأدنى للزيادة</p>
          <p className="font-semibold text-foreground">+{auction.minIncrement.toLocaleString("ar-SA")} ر.س</p>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap items-stretch">
        {quickIncrements.map((inc) => (
          <Button
            key={inc}
            variant="secondary"
            size="sm"
            disabled={placing || auction.status !== "live"}
            onClick={() => handleBid(auction.currentBid + inc)}
            className="flex-1 min-w-[70px] cursor-pointer font-bold text-sm h-10"
          >
            +{inc.toLocaleString("ar-SA")}
          </Button>
        ))}
        <Button
          size="sm"
          disabled={placing || auction.status !== "live"}
          onClick={() => handleBid(auction.currentBid + auction.minIncrement)}
          className={cn(
            "flex-[2] min-w-[140px] h-10 text-sm font-bold cursor-pointer transition-all",
            placing ? "scale-95 opacity-70" : "hover:scale-[1.02]"
          )}
        >
          {placing ? <span className="animate-pulse">جارٍ المزايدة...</span> : <><Flame size={15} /> زايد الآن</>}
        </Button>
      </div>

      <div className="flex gap-2 mt-2">
        <Input
          value={customAmount}
          onChange={(e) => setCustomAmount(e.target.value)}
          placeholder={`مبلغ مخصص (أكثر من ${auction.currentBid.toLocaleString("ar-SA")})`}
          className="flex-1 h-8 text-xs bg-input border-border"
          dir="rtl"
          type="number"
        />
        <Button
          variant="secondary"
          size="sm"
          className="h-8 text-xs cursor-pointer whitespace-nowrap"
          onClick={handleCustomBid}
          disabled={placing}
        >
          تأكيد
        </Button>
      </div>
    </div>
  );
}

// ─── Auction List (landing) ────────────────────────────────────────────────────

function AuctionCard({ auction, onClick }: { auction: Doc<"auctions">; onClick: () => void }) {
  const { hours, minutes, seconds, total } = useCountdown(auction.endsAt);
  const isUrgent = total < 5 * 60 * 1000;
  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <motion.div
      whileHover={{ scale: 1.01 }}
      onClick={onClick}
      className="bg-card border border-border rounded-xl overflow-hidden cursor-pointer hover:border-primary/40 transition-colors"
    >
      <div className="relative aspect-video">
        <img src={auction.images[0] ?? ""} alt={auction.title} className="w-full h-full object-cover" />
        <div className="absolute top-2 right-2 flex gap-1.5">
          <Badge className="bg-red-600 text-white border-0 text-xs gap-1">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />مباشر
          </Badge>
        </div>
        <div className="absolute top-2 left-2 flex items-center gap-1 bg-black/60 text-white text-xs px-2 py-1 rounded-full backdrop-blur-sm">
          <Users size={10} />{auction.viewerCount}
        </div>
      </div>
      <div className="p-3">
        <p className="font-semibold text-sm text-foreground line-clamp-2 mb-1">{auction.title}</p>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[10px] text-muted-foreground">أعلى مزايدة</p>
            <p className="text-primary font-bold text-sm">{auction.currentBid.toLocaleString("ar-SA")} ر.س</p>
          </div>
          <div className={cn("text-right", isUrgent ? "text-red-400" : "text-muted-foreground")}>
            <p className="text-[10px]">الوقت المتبقي</p>
            <p className="font-mono font-bold text-xs">{pad(hours)}:{pad(minutes)}:{pad(seconds)}</p>
          </div>
        </div>
        <div className="flex items-center gap-1 mt-1.5 text-xs text-muted-foreground">
          <MapPin size={10} className="text-primary" />{auction.location}
        </div>
      </div>
    </motion.div>
  );
}

function AuctionListView({
  onSelect,
  onSeedDemo,
}: {
  onSelect: (id: string) => void;
  onSeedDemo: () => void;
}) {
  const auctions = useQuery(api.auctions.list, { status: "live" });

  if (auctions === undefined) {
    return (
      <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <Skeleton key={i} className="h-60 w-full rounded-xl" />
        ))}
      </div>
    );
  }

  if (auctions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Gavel size={48} className="text-muted-foreground/30" />
        <p className="text-muted-foreground text-sm">لا توجد مزادات مباشرة حالياً</p>
        <Authenticated>
          <Button size="sm" className="cursor-pointer gap-2" onClick={onSeedDemo}>
            <Plus size={14} />
            إضافة مزادات تجريبية
          </Button>
        </Authenticated>
        <Unauthenticated>
          <SignInButton />
        </Unauthenticated>
      </div>
    );
  }

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-lg font-bold">المزادات المباشرة</h1>
        <Authenticated>
          <Button size="sm" variant="secondary" className="cursor-pointer gap-1.5 text-xs" onClick={onSeedDemo}>
            <Plus size={12} />
            إضافة تجريبية
          </Button>
        </Authenticated>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {auctions.map((a) => (
          <AuctionCard key={a._id} auction={a} onClick={() => onSelect(a._id)} />
        ))}
      </div>
    </div>
  );
}

// ─── Auction Detail View ──────────────────────────────────────────────────────

function AuctionDetailView({ auctionId, onBack }: { auctionId: string; onBack: () => void }) {
  const [activeTab, setActiveTab] = useState<"bids" | "chat">("bids");
  const [chat, setChat] = useState<ChatMessage[]>([
    { id: "c1", user: "مشتري1", text: "ما هو عمر الحيوان؟", time: new Date(Date.now() - 180000) },
    { id: "c2", user: "مشتري2", text: "هل لديه شهادة صحية؟", time: new Date(Date.now() - 90000) },
  ]);
  const idCounter = useRef(100);
  const placeBidMutation = useMutation(api.auctions.placeBid);
  const seedDemoMutation = useMutation(api.auctions.seedDemo);

  const auction = useQuery(api.auctions.getWithSeller, {
    auctionId: auctionId as Doc<"auctions">["_id"],
  });
  const bids = useQuery(api.auctions.getBids, {
    auctionId: auctionId as Doc<"auctions">["_id"],
  });

  // Simulate chat activity
  useEffect(() => {
    const interval = setInterval(() => {
      if (Math.random() < 0.5) {
        const sender = AUTO_CHATTERS[Math.floor(Math.random() * AUTO_CHATTERS.length)];
        const text = AUTO_CHAT_MSGS[Math.floor(Math.random() * AUTO_CHAT_MSGS.length)];
        setChat((prev) => [
          ...prev,
          { id: `auto-${idCounter.current++}`, user: sender, text, time: new Date() },
        ].slice(-30));
      }
    }, 4000);
    return () => clearInterval(interval);
  }, []);

  const handlePlaceBid = async (amount: number) => {
    try {
      await placeBidMutation({ auctionId: auctionId as Doc<"auctions">["_id"], amount });
      toast.success(`تمت المزايدة بـ ${amount.toLocaleString("ar-SA")} ر.س`);
      setChat((prev) => [
        ...prev,
        {
          id: `my-${idCounter.current++}`,
          user: "أنت",
          text: `🔥 زايدت بـ ${amount.toLocaleString("ar-SA")} ر.س`,
          time: new Date(),
          isSelf: true,
        },
      ].slice(-30));
    } catch (error) {
      if (error instanceof ConvexError) {
        const data = error.data as { message: string };
        toast.error(data.message);
      } else {
        toast.error("فشل تقديم العرض");
      }
    }
  };

  const handleSendChat = (text: string) => {
    setChat((prev) => [
      ...prev,
      { id: `my-msg-${idCounter.current++}`, user: "أنت", text, time: new Date(), isSelf: true },
    ].slice(-30));
  };

  if (auction === undefined || bids === undefined) {
    return (
      <div className="p-4 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!auction) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        <p>المزاد غير موجود</p>
        <Button variant="secondary" size="sm" className="mt-4 cursor-pointer" onClick={onBack}>
          العودة
        </Button>
      </div>
    );
  }

  const bidRows: BidRow[] = bids.map((b) => ({
    _id: b._id,
    bidderName: b.bidderName,
    amount: b.amount,
    createdAt: b.createdAt,
  }));

  return (
    <div className="flex flex-col min-h-full">
      {/* Top bar */}
      <div
        className="flex items-center justify-between px-4 py-2.5 border-b border-border text-sm flex-shrink-0"
        style={{ background: "oklch(0.14 0.035 240)" }}
      >
        <div className="flex items-center gap-2 text-muted-foreground">
          <button onClick={onBack} className="hover:text-foreground transition-colors flex items-center gap-1 cursor-pointer">
            <ArrowRight size={14} />
            المزادات
          </button>
          <ChevronLeft size={12} />
          <span className="text-foreground font-medium truncate max-w-[140px] sm:max-w-xs">
            {auction.title}
          </span>
        </div>
        {auction.status === "live" && <CountdownTimer endsAt={auction.endsAt} />}
        {auction.status === "ended" && (
          <Badge variant="secondary" className="text-xs">انتهى المزاد</Badge>
        )}
      </div>

      {/* Main layout */}
      <div className="flex flex-col lg:flex-row flex-1 min-h-0 gap-0">

        {/* Left: Details (desktop) */}
        <aside className="hidden lg:block lg:w-64 xl:w-72 border-l border-border flex-shrink-0 overflow-y-auto">
          <div className="p-4 space-y-4">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-lg font-bold text-primary">
                {(auction.sellerName ?? "ب")[0]}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-sm text-foreground truncate">{auction.sellerName}</span>
                  {auction.sellerVerified && <ShieldCheck size={13} className="text-primary flex-shrink-0" />}
                </div>
                <p className="text-xs text-muted-foreground">بائع موثق</p>
              </div>
            </div>
            <div>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2">تفاصيل الحيوان</h3>
              <div className="space-y-2">
                {[
                  { label: "النوع", value: auction.animalType },
                  auction.breed ? { label: "السلالة", value: auction.breed } : null,
                  auction.age ? { label: "العمر", value: auction.age } : null,
                ].filter(Boolean).map((item) => (
                  <div key={item!.label} className="flex justify-between items-center text-sm py-1.5 border-b border-border/50">
                    <span className="text-muted-foreground">{item!.label}</span>
                    <span className="font-medium text-foreground">{item!.value}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin size={13} className="text-primary" />
              <span>{auction.location}</span>
            </div>
            {auction.description && (
              <div>
                <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-1.5">الوصف</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{auction.description}</p>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary" className="gap-1 text-xs"><BadgeCheck size={11} />مطعمة</Badge>
              <Badge variant="secondary" className="gap-1 text-xs"><ShieldCheck size={11} />مفحوصة</Badge>
              <Badge variant="secondary" className="gap-1 text-xs"><Star size={11} />أصيلة</Badge>
            </div>
          </div>
        </aside>

        {/* Center: Video + BidPanel */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="p-3 md:p-4">
            <VideoPlayer image={auction.images[0] ?? ""} viewers={auction.viewerCount} />
            <div className="mt-3 flex items-start justify-between gap-2">
              <h1 className="text-base md:text-lg font-bold text-foreground leading-snug">{auction.title}</h1>
              <Badge className="bg-red-600/20 text-red-400 border-red-600/30 flex-shrink-0 text-xs">مزاد مباشر</Badge>
            </div>
          </div>

          {/* Mobile details */}
          <div className="lg:hidden px-3 pb-3 space-y-3">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border">
              <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-base font-bold text-primary">
                {(auction.sellerName ?? "ب")[0]}
              </div>
              <div>
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-sm">{auction.sellerName}</span>
                  {auction.sellerVerified && <ShieldCheck size={13} className="text-primary" />}
                </div>
                <p className="text-xs text-muted-foreground">بائع موثق</p>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "النوع", value: auction.animalType },
                { label: "السلالة", value: auction.breed ?? "—" },
                { label: "العمر", value: auction.age ?? "—" },
              ].map((item) => (
                <div key={item.label} className="bg-card border border-border rounded-lg p-2 text-center">
                  <p className="text-[10px] text-muted-foreground mb-0.5">{item.label}</p>
                  <p className="text-xs font-semibold">{item.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Mobile Tabs */}
          <div className="lg:hidden border-t border-border">
            <div className="flex">
              {(["bids", "chat"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "flex-1 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
                    activeTab === tab ? "text-primary border-b-2 border-primary" : "text-muted-foreground"
                  )}
                >
                  {tab === "bids" ? "🔥 المزايدات" : "💬 الدردشة"}
                </button>
              ))}
            </div>
            <div className="h-64 overflow-hidden">
              {activeTab === "bids" ? (
                <div className="p-3 h-full overflow-y-auto">
                  <BidFeed bids={bidRows} />
                </div>
              ) : (
                <LiveChat messages={chat} onSend={handleSendChat} />
              )}
            </div>
          </div>

          {/* Bid panel — authenticated only */}
          <Authenticated>
            <BidPanel auction={auction} onBid={handlePlaceBid} />
          </Authenticated>
          <Unauthenticated>
            <div className="sticky bottom-0 border-t border-border p-4 flex items-center justify-between gap-4"
              style={{ background: "oklch(0.14 0.035 240)" }}>
              <p className="text-sm text-muted-foreground">سجّل دخولك للمزايدة</p>
              <SignInButton />
            </div>
          </Unauthenticated>
          <AuthLoading>
            <div className="sticky bottom-0 border-t border-border p-4">
              <Skeleton className="h-12 w-full" />
            </div>
          </AuthLoading>
        </div>

        {/* Right: bids+chat (desktop) */}
        <aside className="hidden lg:flex lg:w-72 xl:w-80 flex-col border-r border-border flex-shrink-0">
          <div className="flex border-b border-border flex-shrink-0">
            {(["bids", "chat"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "flex-1 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
                  activeTab === tab ? "text-primary border-b-2 border-primary bg-primary/5" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab === "bids" ? "🔥 المزايدات" : "💬 الدردشة"}
              </button>
            ))}
          </div>
          <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
            {activeTab === "bids" ? (
              <div className="flex-1 overflow-y-auto p-3">
                {bidRows.length > 0 && (
                  <div className="mb-3 p-2.5 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-between">
                    <div>
                      <p className="text-[10px] text-muted-foreground">أعلى مزايد</p>
                      <p className="text-sm font-bold text-foreground">{bidRows[0]?.bidderName}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-muted-foreground">المبلغ</p>
                      <p className="text-sm font-extrabold text-primary">
                        {bidRows[0]?.amount.toLocaleString("ar-SA")} ر.س
                      </p>
                    </div>
                  </div>
                )}
                {bidRows.length === 0 && (
                  <p className="text-center text-muted-foreground text-xs py-8">لا توجد مزايدات بعد — كن الأول!</p>
                )}
                <BidFeed bids={bidRows} />
              </div>
            ) : (
              <LiveChat messages={chat} onSend={handleSendChat} />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

// ─── Page Root ─────────────────────────────────────────────────────────────────

export default function LiveAuctionPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const auctionId = searchParams.get("id");
  const seedDemo = useMutation(api.auctions.seedDemo);

  const handleSeedDemo = async () => {
    try {
      const result = await seedDemo();
      toast.success(`تمت إضافة ${result.count} مزادات تجريبية`);
    } catch {
      toast.error("فشل الإضافة — تأكد من تسجيل الدخول");
    }
  };

  if (auctionId) {
    return (
      <div dir="rtl" className="flex flex-col min-h-full">
        <AuctionDetailView
          auctionId={auctionId}
          onBack={() => setSearchParams({})}
        />
        <section className="border-t border-border p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-foreground">مزادات أخرى</h2>
            <Link to="/classifieds" className="text-primary text-xs hover:underline cursor-pointer">
              عرض الكل
            </Link>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div dir="rtl" className="flex flex-col min-h-full">
      <AuctionListView
        onSelect={(id) => setSearchParams({ id })}
        onSeedDemo={handleSeedDemo}
      />
    </div>
  );
}
