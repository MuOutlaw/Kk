import { useState, useEffect, useRef, useCallback } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
import {
  Volume2, VolumeX, Maximize2, Users, Clock, ChevronLeft,
  MapPin, BadgeCheck, Flame, Send, ArrowRight, Star, ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Input } from "@/components/ui/input.tsx";
import { cn } from "@/lib/utils.ts";

// ─── Types ─────────────────────────────────────────────────────────────────────

type BidEntry = {
  id: string;
  user: string;
  amount: number;
  time: Date;
  isHighest: boolean;
  isNew?: boolean;
};

type ChatMessage = {
  id: string;
  user: string;
  text: string;
  time: Date;
  isSelf?: boolean;
};

// ─── Mock Data ─────────────────────────────────────────────────────────────────

const AUCTION_INFO = {
  title: "أغنام نجدية أصيلة — 5 رؤوس",
  seller: "مزرعة الأمير",
  sellerVerified: true,
  sellerRating: 4.9,
  livestockType: "أغنام نجدية",
  breed: "نجدية أصيلة",
  age: "2-3 سنوات",
  location: "الرياض، المملكة العربية السعودية",
  description:
    "5 رؤوس أغنام نجدية أصيلة بصحة ممتازة، تم تطعيمها وفحصها طبياً، مناسبة للتربية أو المناسبات. الأغنام من أصل معروف وسلالة نقية.",
  startingBid: 3000,
  minIncrement: 100,
  endsAt: new Date(Date.now() + 23 * 60 * 1000 + 47 * 1000), // ~23 min from now
  thumbnail: "https://images.unsplash.com/photo-1761299148204-8f04efdc92cd?w=800&q=80",
  viewers: 312,
};

const INITIAL_BIDS: BidEntry[] = [
  { id: "b5", user: "فيصل المطيري", amount: 4800, time: new Date(Date.now() - 30000), isHighest: true },
  { id: "b4", user: "سعود القحطاني", amount: 4700, time: new Date(Date.now() - 75000), isHighest: false },
  { id: "b3", user: "محمد العتيبي", amount: 4500, time: new Date(Date.now() - 120000), isHighest: false },
  { id: "b2", user: "خالد الدوسري", amount: 4200, time: new Date(Date.now() - 200000), isHighest: false },
  { id: "b1", user: "عبدالله الشمري", amount: 4000, time: new Date(Date.now() - 300000), isHighest: false },
];

const INITIAL_CHAT: ChatMessage[] = [
  { id: "c1", user: "مشتري1", text: "ما هو عمر الأغنام؟", time: new Date(Date.now() - 180000) },
  { id: "c2", user: "مزرعة الأمير", text: "عمرها بين سنتين و3 سنوات", time: new Date(Date.now() - 150000) },
  { id: "c3", user: "مشتري2", text: "هل لديها شهادة صحية؟", time: new Date(Date.now() - 90000) },
  { id: "c4", user: "مزرعة الأمير", text: "نعم، مفحوصة ومطعمة بالكامل ✅", time: new Date(Date.now() - 60000) },
  { id: "c5", user: "فيصل المطيري", text: "🔥🔥🔥", time: new Date(Date.now() - 20000) },
];

const AUTO_BIDDERS = ["سعود القحطاني", "محمد العتيبي", "خالد الدوسري", "عبدالله الشمري", "راشد الحربي", "نايف العنزي"];
const AUTO_CHAT_MSGS = [
  "رائع! 🔥", "ما شاء الله", "سعر ممتاز", "هل يمكن الشحن للرياض؟", "جميل جداً 👍", "سوف أزايد أكثر!", "متابع المزاد 👀",
];

const RELATED_ADS = [
  { id: "r1", image: "https://images.unsplash.com/photo-1635104849113-fe2659823775?w=300&q=80", title: "6 رؤوس أغنام بربرية", price: 9000, city: "الرياض" },
  { id: "r2", image: "https://images.unsplash.com/photo-1761299147258-13a7a140c06c?w=300&q=80", title: "خروف شامي مميز", price: 2800, city: "جدة" },
  { id: "r3", image: "https://images.unsplash.com/photo-1744509112830-7c849d266075?w=300&q=80", title: "10 خراف عواسي للبيع", price: 14000, city: "الطائف" },
];

// ─── Countdown Timer ───────────────────────────────────────────────────────────

function useCountdown(targetDate: Date) {
  const calcRemaining = useCallback(() => {
    const diff = Math.max(0, targetDate.getTime() - Date.now());
    const hours = Math.floor(diff / 3600000);
    const minutes = Math.floor((diff % 3600000) / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return { hours, minutes, seconds, total: diff };
  }, [targetDate]);

  const [remaining, setRemaining] = useState(calcRemaining);

  useEffect(() => {
    const id = setInterval(() => setRemaining(calcRemaining()), 1000);
    return () => clearInterval(id);
  }, [calcRemaining]);

  return remaining;
}

// ─── Timer Display ─────────────────────────────────────────────────────────────

function CountdownTimer({ endsAt }: { endsAt: Date }) {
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

function VideoPlayer({ thumbnail, viewers }: { thumbnail: string; viewers: number }) {
  const [muted, setMuted] = useState(false);

  return (
    <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden group">
      {/* Fake stream — static image with overlay */}
      <img src={thumbnail} alt="Live stream" className="w-full h-full object-cover" />

      {/* Dark gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

      {/* Top bar */}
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
        <Badge className="bg-black/60 text-white border-0 text-xs backdrop-blur-sm">
          مزرعة الأمير
        </Badge>
      </div>

      {/* Bottom controls */}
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

      {/* Scanning lines effect */}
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

function BidFeed({ bids }: { bids: BidEntry[] }) {
  return (
    <div className="space-y-1.5">
      <AnimatePresence initial={false}>
        {bids.map((bid, i) => (
          <motion.div
            key={bid.id}
            initial={{ opacity: 0, x: -12, scale: 0.97 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{ duration: 0.3 }}
            className={cn(
              "flex items-center justify-between p-2.5 rounded-lg text-sm border transition-all",
              bid.isHighest
                ? "bg-primary/10 border-primary/30"
                : i === 1
                  ? "bg-card border-border/60"
                  : "bg-card/60 border-border/30 opacity-70"
            )}
          >
            <div className="flex items-center gap-2">
              {bid.isHighest && <Flame size={13} className="text-primary flex-shrink-0" />}
              {!bid.isHighest && <span className="text-muted-foreground text-xs w-4 text-center">{bids.indexOf(bid) + 1}</span>}
              <span className={cn("font-medium", bid.isHighest ? "text-foreground" : "text-muted-foreground")}>
                {bid.user}
              </span>
            </div>
            <span className={cn("font-bold tabular-nums", bid.isHighest ? "text-primary text-base" : "text-foreground/80")}>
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
      {/* Messages */}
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

      {/* Input */}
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

// ─── Bid Panel (Sticky Bottom) ──────────────────────────────────────────────────

function BidPanel({
  currentBid,
  minIncrement,
  onBid,
}: {
  currentBid: number;
  minIncrement: number;
  onBid: (amount: number) => void;
}) {
  const [customAmount, setCustomAmount] = useState("");
  const [placing, setPlacing] = useState(false);
  const [lastBid, setLastBid] = useState<number | null>(null);

  const quickAmounts = [minIncrement, minIncrement * 5, minIncrement * 10] as const;

  const handleBid = (amount: number) => {
    setPlacing(true);
    setLastBid(amount);
    setTimeout(() => {
      onBid(currentBid + amount);
      setPlacing(false);
    }, 500);
  };

  const handleCustomBid = () => {
    const val = parseInt(customAmount.replace(/[^\d]/g, ""));
    if (!isNaN(val) && val > currentBid) {
      handleBid(val - currentBid);
      setCustomAmount("");
    }
  };

  return (
    <div
      className="sticky bottom-0 border-t border-border p-3 md:p-4 z-20"
      style={{ background: "oklch(0.14 0.035 240)" }}
    >
      {/* Current Price */}
      <div className="flex items-center justify-between mb-3">
        <div>
          <p className="text-muted-foreground text-xs mb-0.5">أعلى مزايدة حالية</p>
          <motion.div
            key={currentBid}
            initial={{ scale: 1.1, color: "oklch(0.72 0.18 152)" }}
            animate={{ scale: 1, color: "oklch(0.72 0.18 152)" }}
            transition={{ duration: 0.4 }}
            className="text-3xl md:text-4xl font-extrabold text-primary tabular-nums"
          >
            {currentBid.toLocaleString("ar-SA")} ر.س
          </motion.div>
        </div>
        {lastBid && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-1 text-primary text-sm font-bold"
          >
            <Flame size={16} />
            +{lastBid.toLocaleString("ar-SA")}
          </motion.div>
        )}
      </div>

      {/* Quick Bid Buttons + Main CTA */}
      <div className="flex gap-2 flex-wrap items-stretch">
        {quickAmounts.map((amt) => (
          <Button
            key={amt}
            variant="secondary"
            size="sm"
            disabled={placing}
            onClick={() => handleBid(amt)}
            className="flex-1 min-w-[70px] cursor-pointer font-bold text-sm h-10"
          >
            +{amt.toLocaleString("ar-SA")}
          </Button>
        ))}

        <Button
          size="sm"
          disabled={placing}
          onClick={() => handleBid(minIncrement)}
          className={cn(
            "flex-[2] min-w-[140px] h-10 text-sm font-bold cursor-pointer transition-all",
            placing ? "scale-95 opacity-70" : "hover:scale-[1.02]"
          )}
        >
          {placing ? (
            <span className="animate-pulse">جارٍ المزايدة...</span>
          ) : (
            <>
              <Flame size={15} />
              زايد الآن
            </>
          )}
        </Button>
      </div>

      {/* Custom bid input */}
      <div className="flex gap-2 mt-2">
        <Input
          value={customAmount}
          onChange={(e) => setCustomAmount(e.target.value)}
          placeholder={`أدخل مبلغ مخصص (أكثر من ${currentBid.toLocaleString("ar-SA")})`}
          className="flex-1 h-8 text-xs bg-input border-border"
          dir="rtl"
          type="number"
        />
        <Button
          variant="secondary"
          size="sm"
          className="h-8 text-xs cursor-pointer whitespace-nowrap"
          onClick={handleCustomBid}
        >
          تأكيد
        </Button>
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function LiveAuctionPage() {
  const [bids, setBids] = useState<BidEntry[]>(INITIAL_BIDS);
  const [chat, setChat] = useState<ChatMessage[]>(INITIAL_CHAT);
  const [activeTab, setActiveTab] = useState<"bids" | "chat">("bids");
  const currentBid = bids[0]?.amount ?? AUCTION_INFO.startingBid;
  const idCounter = useRef(100);

  // Simulate live activity
  useEffect(() => {
    const interval = setInterval(() => {
      const roll = Math.random();

      if (roll < 0.3) {
        // New auto-bid
        const bidder = AUTO_BIDDERS[Math.floor(Math.random() * AUTO_BIDDERS.length)];
        const increment = [100, 200, 300, 500][Math.floor(Math.random() * 4)];
        const newBid: BidEntry = {
          id: `auto-${idCounter.current++}`,
          user: bidder,
          amount: bids[0].amount + increment,
          time: new Date(),
          isHighest: true,
          isNew: true,
        };
        setBids((prev) =>
          [newBid, ...prev.map((b) => ({ ...b, isHighest: false }))]
            .slice(0, 8)
        );
      } else if (roll < 0.7) {
        // New chat message
        const sender = AUTO_BIDDERS[Math.floor(Math.random() * AUTO_BIDDERS.length)];
        const text = AUTO_CHAT_MSGS[Math.floor(Math.random() * AUTO_CHAT_MSGS.length)];
        const newMsg: ChatMessage = {
          id: `auto-${idCounter.current++}`,
          user: sender,
          text,
          time: new Date(),
        };
        setChat((prev) => [...prev, newMsg].slice(-30));
      }
    }, 3500);
    return () => clearInterval(interval);
  }, [bids]);

  const handlePlaceBid = (amount: number) => {
    const newBid: BidEntry = {
      id: `my-${idCounter.current++}`,
      user: "أنت",
      amount,
      time: new Date(),
      isHighest: true,
    };
    setBids((prev) =>
      [newBid, ...prev.map((b) => ({ ...b, isHighest: false }))].slice(0, 8)
    );
    const chatMsg: ChatMessage = {
      id: `my-chat-${idCounter.current++}`,
      user: "أنت",
      text: `🔥 زايدت بـ ${amount.toLocaleString("ar-SA")} ر.س`,
      time: new Date(),
      isSelf: true,
    };
    setChat((prev) => [...prev, chatMsg].slice(-30));
  };

  const handleSendChat = (text: string) => {
    const msg: ChatMessage = {
      id: `my-msg-${idCounter.current++}`,
      user: "أنت",
      text,
      time: new Date(),
      isSelf: true,
    };
    setChat((prev) => [...prev, msg].slice(-30));
  };

  return (
    <div className="flex flex-col min-h-full" dir="rtl">
      {/* ── Top Bar: Breadcrumb + Timer ── */}
      <div
        className="flex items-center justify-between px-4 py-2.5 border-b border-border text-sm flex-shrink-0"
        style={{ background: "oklch(0.14 0.035 240)" }}
      >
        <div className="flex items-center gap-2 text-muted-foreground">
          <Link to="/" className="hover:text-foreground transition-colors flex items-center gap-1 cursor-pointer">
            <ArrowRight size={14} />
            الرئيسية
          </Link>
          <ChevronLeft size={12} />
          <span className="text-foreground font-medium truncate max-w-[140px] sm:max-w-xs">
            {AUCTION_INFO.title}
          </span>
        </div>
        <CountdownTimer endsAt={AUCTION_INFO.endsAt} />
      </div>

      {/* ── Main Content ── */}
      {/* Desktop: 3-column, Mobile: stacked */}
      <div className="flex flex-col lg:flex-row flex-1 min-h-0 gap-0">

        {/* ── LEFT COLUMN: Livestock Details — desktop only ── */}
        <aside className="hidden lg:block lg:w-64 xl:w-72 border-b lg:border-b-0 lg:border-l border-border flex-shrink-0 overflow-y-auto">
          <div className="p-4 space-y-4">
            {/* Seller info */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border">
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center text-lg font-bold text-primary">
                م
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-sm text-foreground truncate">{AUCTION_INFO.seller}</span>
                  {AUCTION_INFO.sellerVerified && (
                    <ShieldCheck size={13} className="text-primary flex-shrink-0" />
                  )}
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Star size={10} className="text-amber-400 fill-amber-400" />
                  <span>{AUCTION_INFO.sellerRating}</span>
                  <span>· بائع موثق</span>
                </div>
              </div>
            </div>

            {/* Details grid */}
            <div>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-2">تفاصيل الحيوان</h3>
              <div className="space-y-2">
                {[
                  { label: "النوع", value: AUCTION_INFO.livestockType },
                  { label: "السلالة", value: AUCTION_INFO.breed },
                  { label: "العمر", value: AUCTION_INFO.age },
                ].map((item) => (
                  <div key={item.label} className="flex justify-between items-center text-sm py-1.5 border-b border-border/50">
                    <span className="text-muted-foreground">{item.label}</span>
                    <span className="font-medium text-foreground">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Location */}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin size={13} className="text-primary" />
              <span>{AUCTION_INFO.location}</span>
            </div>

            {/* Description */}
            <div>
              <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-widest mb-1.5">الوصف</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{AUCTION_INFO.description}</p>
            </div>

            {/* Badges */}
            <div className="flex flex-wrap gap-2">
              <Badge variant="secondary" className="gap-1 text-xs"><BadgeCheck size={11} />مطعمة</Badge>
              <Badge variant="secondary" className="gap-1 text-xs"><ShieldCheck size={11} />مفحوصة</Badge>
              <Badge variant="secondary" className="gap-1 text-xs"><Star size={11} />أصيلة</Badge>
            </div>
          </div>
        </aside>

        {/* ── CENTER COLUMN: Video + Bid Panel ── */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Video */}
          <div className="p-3 md:p-4">
            <VideoPlayer thumbnail={AUCTION_INFO.thumbnail} viewers={AUCTION_INFO.viewers} />
            {/* Title below video */}
            <div className="mt-3 flex items-start justify-between gap-2">
              <h1 className="text-base md:text-lg font-bold text-foreground leading-snug">
                {AUCTION_INFO.title}
              </h1>
              <Badge className="bg-red-600/20 text-red-400 border-red-600/30 flex-shrink-0 text-xs">
                مزاد مباشر
              </Badge>
            </div>
          </div>

          {/* Mobile: inline livestock details */}
          <div className="lg:hidden px-3 pb-3 space-y-3">
            {/* Seller */}
            <div className="flex items-center gap-3 p-3 rounded-xl bg-card border border-border">
              <div className="w-9 h-9 rounded-full bg-primary/20 flex items-center justify-center text-base font-bold text-primary">م</div>
              <div>
                <div className="flex items-center gap-1">
                  <span className="font-semibold text-sm text-foreground">{AUCTION_INFO.seller}</span>
                  {AUCTION_INFO.sellerVerified && <ShieldCheck size={13} className="text-primary" />}
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                  <Star size={10} className="text-amber-400 fill-amber-400" />
                  <span>{AUCTION_INFO.sellerRating} · بائع موثق</span>
                </div>
              </div>
            </div>
            {/* Quick details */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "النوع", value: AUCTION_INFO.livestockType },
                { label: "السلالة", value: AUCTION_INFO.breed },
                { label: "العمر", value: AUCTION_INFO.age },
              ].map((item) => (
                <div key={item.label} className="bg-card border border-border rounded-lg p-2 text-center">
                  <p className="text-[10px] text-muted-foreground mb-0.5">{item.label}</p>
                  <p className="text-xs font-semibold text-foreground">{item.value}</p>
                </div>
              ))}
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <MapPin size={12} className="text-primary" />
              <span>{AUCTION_INFO.location}</span>
            </div>
          </div>

          {/* Mobile: Tabs for Bids / Chat */}
          <div className="lg:hidden border-t border-border">
            <div className="flex">
              {(["bids", "chat"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={cn(
                    "flex-1 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
                    activeTab === tab
                      ? "text-primary border-b-2 border-primary"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  {tab === "bids" ? "🔥 المزايدات" : "💬 الدردشة"}
                </button>
              ))}
            </div>
            <div className="h-64 overflow-hidden">
              {activeTab === "bids" ? (
                <div className="p-3 h-full overflow-y-auto">
                  <BidFeed bids={bids} />
                </div>
              ) : (
                <LiveChat messages={chat} onSend={handleSendChat} />
              )}
            </div>
          </div>

          {/* Bid Panel */}
          <BidPanel
            currentBid={currentBid}
            minIncrement={AUCTION_INFO.minIncrement}
            onBid={handlePlaceBid}
          />
        </div>

        {/* ── RIGHT COLUMN: Chat + Bids (desktop) ── */}
        <aside className="hidden lg:flex lg:w-72 xl:w-80 flex-col border-r border-border flex-shrink-0">
          {/* Tabs */}
          <div className="flex border-b border-border flex-shrink-0">
            {(["bids", "chat"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  "flex-1 py-2.5 text-sm font-semibold transition-colors cursor-pointer",
                  activeTab === tab
                    ? "text-primary border-b-2 border-primary bg-primary/5"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {tab === "bids" ? "🔥 المزايدات" : "💬 الدردشة"}
              </button>
            ))}
          </div>

          {/* Content */}
          <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
            {activeTab === "bids" ? (
              <div className="flex-1 overflow-y-auto p-3">
                {/* Highest bidder callout */}
                <div className="mb-3 p-2.5 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-between">
                  <div>
                    <p className="text-[10px] text-muted-foreground">أعلى مزايد</p>
                    <p className="text-sm font-bold text-foreground">{bids[0]?.user}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] text-muted-foreground">المبلغ</p>
                    <p className="text-sm font-extrabold text-primary">{bids[0]?.amount.toLocaleString("ar-SA")} ر.س</p>
                  </div>
                </div>
                <BidFeed bids={bids} />
              </div>
            ) : (
              <LiveChat messages={chat} onSend={handleSendChat} />
            )}
          </div>
        </aside>
      </div>

      {/* ── Related Ads ── */}
      <section className="border-t border-border p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-bold text-foreground">إعلانات مشابهة</h2>
          <Link to="/classifieds" className="text-primary text-xs hover:underline cursor-pointer">
            عرض الكل
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {RELATED_ADS.map((ad) => (
            <Link
              key={ad.id}
              to="/ad/detail"
              className="flex gap-2.5 p-2 rounded-lg bg-card border border-border hover:border-primary/30 transition-all cursor-pointer group"
            >
              <img
                src={ad.image}
                alt={ad.title}
                className="w-14 h-14 rounded-lg object-cover flex-shrink-0 group-hover:scale-105 transition-transform"
              />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium text-foreground line-clamp-2 leading-snug">{ad.title}</p>
                <p className="text-primary text-xs font-bold mt-1">{ad.price.toLocaleString("ar-SA")} ر.س</p>
                <p className="text-[10px] text-muted-foreground flex items-center gap-0.5 mt-0.5">
                  <MapPin size={9} />{ad.city}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
