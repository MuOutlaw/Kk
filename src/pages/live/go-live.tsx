import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import {
  Video,
  Mic,
  MicOff,
  VideoOff,
  Users,
  MessageSquare,
  Send,
  X,
  ShieldCheck,
  Loader2,
  Radio,
  Settings,
  ChevronLeft,
  BadgeCheck,
  AlertTriangle,
  Wifi,
  SwitchCamera,
  Maximize2,
  Minimize2,
  Heart,
  Gavel,
  TrendingUp,
  Trophy,
  BarChart3,
  Clock,
  Plus,
  Minus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useMutation, useQuery, useAction } from "convex/react";
import { Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel";
import { ConvexError } from "convex/values";
import { useAgora } from "@/hooks/use-agora.ts";
import { LocalVideoPlayer } from "@/components/agora/VideoPlayers.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { toast } from "sonner";
import { cn } from "@/lib/utils.ts";
import VerificationModal from "./VerificationModal.tsx";
import CommitmentContractModal from "./_components/CommitmentContractModal.tsx";

const CATEGORIES = ["إبل", "أغنام", "ماعز", "أبقار", "خيول", "طيور", "أخرى"];

/* ─────────── Main Page ─────────── */
export default function GoLivePage() {
  return (
    <>
      <Unauthenticated>
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8" dir="rtl">
          <Radio className="w-12 h-12 text-primary opacity-50" />
          <h2 className="text-lg font-bold text-foreground">يجب تسجيل الدخول أولاً</h2>
          <p className="text-sm text-muted-foreground text-center">المزادات الحية متاحة للأعضاء المسجلين فقط</p>
          <SignInButton />
        </div>
      </Unauthenticated>
      <AuthLoading>
        <div className="p-8 space-y-4">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AuthLoading>
      <Authenticated>
        <GoLiveInner />
      </Authenticated>
    </>
  );
}

/* ─────────── نوع المزايدة ─────────── */
type LiveBid = {
  id: string;
  bidderName: string;
  amount: number;
  time: string;
};

/* ─────────── إحصائيات ما بعد البث ─────────── */
type StreamStats = {
  duration: number; // ثواني
  peakViewers: number;
  totalBids: number;
  winnerName: string;
  winningAmount: number;
};

function GoLiveInner() {
  const navigate = useNavigate();
  const user = useQuery(api.users.getCurrentUser);
  const startStreamMutation = useMutation(api.streams.startStream);
  const endStreamMutation = useMutation(api.streams.endStream);
  const placeLiveBid = useMutation(api.streams.placeLiveBid);
  const recordCommission = useMutation(api.contracts.recordCommission);
  const hasContract = useQuery(api.contracts.hasSignedContract);

  const agoraAppId = useQuery(api.config.getAgoraAppId);
  const generateAgoraToken = useAction(api.agoraToken.generateAgoraToken);

  const tokenProvider = useCallback(
    async (args: { channelName: string; uid: number; role: "host" | "audience" }) => {
      const result = await generateAgoraToken(args);
      return { token: result.token, appId: result.appId, uid: result.uid };
    },
    [generateAgoraToken]
  );

  const agora = useAgora(agoraAppId, tokenProvider);

  const [streamId, setStreamId] = useState<Id<"liveStreams"> | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [showContractModal, setShowContractModal] = useState(false);
  const [contractAction, setContractAction] = useState("");
  const [pendingAction, setPendingAction] = useState<(() => Promise<void>) | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTab, setActiveTab] = useState<"chat" | "bids">("chat");
  const [showChat, setShowChat] = useState(true);

  // نظام المزايدات الحية
  const [startingBidInput, setStartingBidInput] = useState("1000");
  const [bidIncrement, setBidIncrement] = useState(100);
  const [currentHighest, setCurrentHighest] = useState(0);
  const [customBidInput, setCustomBidInput] = useState("");
  const [liveBids, setLiveBids] = useState<LiveBid[]>([]);
  const [isAuctionOpen, setIsAuctionOpen] = useState(false);
  const [isBidding, setIsBidding] = useState(false);
  const [auctionStartTime, setAuctionStartTime] = useState<Date | null>(null);

  // إحصائيات البث
  const [streamStats, setStreamStats] = useState<StreamStats | null>(null);
  const [streamStartTime, setStreamStartTime] = useState<Date | null>(null);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const bidsEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const streamMessages = useQuery(
    api.streamChat.getStreamMessages,
    streamId ? { streamId } : "skip"
  );
  const currentStream = useQuery(
    api.streams.getStream,
    streamId ? { streamId } : "skip"
  );
  const sendStreamMessage = useMutation(api.streamChat.sendStreamMessage);
  const getOrCreateStream = useMutation(api.streamChat.getOrCreateStream);
  const endStreamConvex = useMutation(api.streamChat.endStream);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [streamMessages]);

  useEffect(() => {
    bidsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [liveBids]);

  const isVerified =
    user?.isVerified === true && user?.verificationStatus === "verified";
  const isPending = user?.verificationStatus === "pending";

  const phase: "setup" | "live" | "ended" =
    streamStats ? "ended" : agora.status === "live" ? "live" : "setup";

  // تنفيذ إجراء بعد التحقق من العقد
  const requireContract = useCallback(
    (action: string, fn: () => Promise<void>) => {
      if (hasContract) {
        void fn();
      } else {
        setContractAction(action);
        setPendingAction(() => fn);
        setShowContractModal(true);
      }
    },
    [hasContract]
  );

  const handleStartStream = useCallback(async () => {
    if (!isVerified) {
      setShowVerifyModal(true);
      return;
    }
    if (!title.trim() || !category) {
      toast.error("يرجى إدخال عنوان الفئة");
      return;
    }

    const doStart = async () => {
      try {
        const result = await startStreamMutation({ title, category, description });
        setStreamId(result.streamId);
        setStreamStartTime(new Date());
        await agora.startStream(result.channelName);
        await getOrCreateStream({ channelName: result.channelName, title, category });
        toast.success("بدأ البث المباشر!");
      } catch (err) {
        if (err instanceof ConvexError) {
          const data = err.data as { message: string; code: string };
          toast.error(data.message);
          if (data.code === "FORBIDDEN") setShowVerifyModal(true);
        } else {
          toast.error("فشل بدء البث");
        }
      }
    };

    requireContract("بدء البث المباشر", doStart);
  }, [isVerified, title, category, description, startStreamMutation, agora, getOrCreateStream, requireContract]);

  const handleStopStream = useCallback(async () => {
    const endTime = new Date();
    const duration = streamStartTime
      ? Math.floor((endTime.getTime() - streamStartTime.getTime()) / 1000)
      : 0;

    const stats: StreamStats = {
      duration,
      peakViewers: currentStream?.peakViewerCount ?? currentStream?.viewerCount ?? 0,
      totalBids: liveBids.length,
      winnerName: liveBids[liveBids.length - 1]?.bidderName ?? "—",
      winningAmount: currentHighest,
    };

    await agora.stopStream();
    if (streamId) {
      try {
        await endStreamMutation({
          streamId,
          totalBids: liveBids.length,
          totalBidAmount: liveBids.reduce((s, b) => s + b.amount, 0),
          winnerName: stats.winnerName,
          winningAmount: currentHighest > 0 ? currentHighest : undefined,
        });
        await endStreamConvex({ streamId });

        // تسجيل عمولة 5% إذا كانت هناك صفقة
        if (currentHighest > 0) {
          try {
            await recordCommission({ streamId, saleAmount: currentHighest });
          } catch {
            /* ignore */
          }
        }
      } catch {
        /* ignore */
      }
    }
    setStreamId(null);
    setStreamStats(stats);
  }, [agora, streamId, endStreamMutation, endStreamConvex, recordCommission, liveBids, currentHighest, currentStream, streamStartTime]);

  const sendChat = useCallback(async () => {
    const text = chatInput.trim();
    if (!text || !streamId) return;
    setChatInput("");
    try {
      await sendStreamMessage({ streamId, text });
    } catch {
      toast.error("فشل إرسال الرسالة");
    }
  }, [chatInput, streamId, sendStreamMessage]);

  const handlePlaceBid = useCallback(
    async (amount: number) => {
      if (!streamId) return;

      const doBid = async () => {
        if (!isVerified) {
          setShowVerifyModal(true);
          return;
        }
        setIsBidding(true);
        try {
          const result = await placeLiveBid({ streamId, amount, currentHighest });
          setCurrentHighest(result.newHighest);
          setLiveBids((prev) => [
            ...prev,
            {
              id: Date.now().toString(),
              bidderName: result.bidderName,
              amount: result.newHighest,
              time: new Date().toLocaleTimeString("ar-SA"),
            },
          ]);
          toast.success(`تم تسجيل مزايدتك: ${amount.toLocaleString("ar-SA")} ر.س`);
        } catch (err) {
          if (err instanceof ConvexError) {
            const data = err.data as { message: string; code: string };
            toast.error(data.message);
            if (data.code === "FORBIDDEN" && data.message.includes("OTP")) {
              setShowVerifyModal(true);
            } else if (data.code === "FORBIDDEN" && data.message.includes("عقد")) {
              setShowContractModal(true);
              setContractAction("المزايدة");
            }
          } else {
            toast.error("فشل تسجيل المزايدة");
          }
        } finally {
          setIsBidding(false);
        }
      };

      requireContract("المزايدة في البث", doBid);
    },
    [streamId, placeLiveBid, currentHighest, isVerified, requireContract]
  );

  const openAuction = useCallback(() => {
    const starting = parseInt(startingBidInput, 10);
    if (!starting || starting <= 0) {
      toast.error("يرجى إدخال سعر ابتدائي صحيح");
      return;
    }
    setCurrentHighest(starting);
    setIsAuctionOpen(true);
    setAuctionStartTime(new Date());
    toast.success(`تم فتح المزاد — السعر الابتدائي: ${starting.toLocaleString("ar-SA")} ر.س`);
  }, [startingBidInput]);

  const closeAuction = useCallback(() => {
    setIsAuctionOpen(false);
    if (liveBids.length > 0) {
      const winner = liveBids[liveBids.length - 1];
      toast.success(`انتهى المزاد! الفائز: ${winner.bidderName} بمبلغ ${winner.amount.toLocaleString("ar-SA")} ر.س`);
    }
  }, [liveBids]);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen().catch(() => { /* ignore */ });
      setIsFullscreen(true);
    } else {
      void document.exitFullscreen().catch(() => { /* ignore */ });
      setIsFullscreen(false);
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onFsChange);
    return () => document.removeEventListener("fullscreenchange", onFsChange);
  }, []);

  if (user === undefined) {
    return (
      <div className="p-8 space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  /* ─────────── إحصائيات ما بعد البث ─────────── */
  if (phase === "ended" && streamStats) {
    const mins = Math.floor(streamStats.duration / 60);
    const secs = streamStats.duration % 60;
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4" dir="rtl">
        <div className="max-w-md w-full space-y-4">
          {/* رأس */}
          <div className="text-center space-y-2">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
              <BarChart3 className="w-8 h-8 text-primary" />
            </div>
            <h2 className="text-xl font-bold text-foreground">انتهى البث المباشر</h2>
            <p className="text-sm text-muted-foreground">ملخص إحصائيات بثك</p>
          </div>

          {/* بطاقات الإحصائيات */}
          <div className="grid grid-cols-2 gap-3">
            <StatCard
              icon={<Clock className="w-5 h-5 text-blue-400" />}
              label="مدة البث"
              value={`${mins}:${secs.toString().padStart(2, "0")}`}
              bg="bg-blue-500/10 border-blue-500/20"
            />
            <StatCard
              icon={<Users className="w-5 h-5 text-emerald-400" />}
              label="أعلى عدد مشاهدين"
              value={streamStats.peakViewers.toLocaleString("ar-SA")}
              bg="bg-emerald-500/10 border-emerald-500/20"
            />
            <StatCard
              icon={<Gavel className="w-5 h-5 text-amber-400" />}
              label="عدد المزايدين"
              value={streamStats.totalBids.toLocaleString("ar-SA")}
              bg="bg-amber-500/10 border-amber-500/20"
            />
            <StatCard
              icon={<TrendingUp className="w-5 h-5 text-red-400" />}
              label="أعلى مزايدة"
              value={streamStats.winningAmount > 0 ? `${streamStats.winningAmount.toLocaleString("ar-SA")} ر.س` : "—"}
              bg="bg-red-500/10 border-red-500/20"
            />
          </div>

          {/* الفائز */}
          {streamStats.winningAmount > 0 && (
            <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center gap-3">
              <Trophy className="w-6 h-6 text-amber-400 shrink-0" />
              <div>
                <p className="text-xs text-amber-400/70">الفائز بالمزاد</p>
                <p className="font-bold text-amber-300">{streamStats.winnerName}</p>
                <p className="text-xs text-amber-400/70">
                  بمبلغ {streamStats.winningAmount.toLocaleString("ar-SA")} ر.س
                </p>
              </div>
            </div>
          )}

          {/* تنبيه العمولة */}
          {streamStats.winningAmount > 0 && (
            <div className="p-3 bg-card border border-border rounded-xl text-xs text-muted-foreground">
              <p className="font-semibold text-foreground mb-1">نظام العمولة (5%)</p>
              <p>
                عمولة المنصة المستحقة:{" "}
                <span className="text-primary font-bold">
                  {(streamStats.winningAmount * 0.05).toLocaleString("ar-SA")} ر.س
                </span>{" "}
                — مسجلة كذمة مالية تُسدَّد لاحقاً.
              </p>
            </div>
          )}

          <Button className="w-full cursor-pointer" onClick={() => navigate("/")}>
            العودة للرئيسية
          </Button>
        </div>
      </div>
    );
  }

  /* ─────────── Setup Phase ─────────── */
  if (phase === "setup") {
    return (
      <div className="min-h-screen bg-background" dir="rtl">
        <div className="sticky top-0 z-10 bg-background/90 backdrop-blur border-b border-border px-4 py-2 flex items-center gap-2">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 rotate-180" />
            رجوع
          </button>
          <span className="text-sm font-semibold text-foreground flex items-center gap-2">
            <Radio className="w-4 h-4 text-red-400" />
            بدء بث مباشر
          </span>
        </div>

        <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
          <VerificationBanner
            isVerified={isVerified}
            isPending={isPending}
            onVerify={() => setShowVerifyModal(true)}
          />

          {/* عقد الالتزام */}
          {hasContract === false && (
            <div className="flex items-start gap-3 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl">
              <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="flex-1">
                <p className="text-sm font-semibold text-amber-300">عقد الالتزام مطلوب</p>
                <p className="text-xs text-amber-400/70 mt-0.5">
                  يجب الموافقة على عقد الالتزام قبل بدء البث أو المزايدة
                </p>
              </div>
            </div>
          )}
          {hasContract === true && (
            <div className="flex items-center gap-3 p-3 bg-green-500/10 border border-green-500/20 rounded-xl">
              <ShieldCheck className="w-4 h-4 text-green-400 shrink-0" />
              <p className="text-xs text-green-300">تم توقيع عقد الالتزام — يمكنك بدء البث</p>
              <BadgeCheck className="w-4 h-4 text-green-400 mr-auto" />
            </div>
          )}

          {/* نموذج البث */}
          <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
            <h2 className="font-bold text-foreground flex items-center gap-2">
              <Settings className="w-4 h-4 text-primary" />
              إعداد البث
            </h2>

            <Field label="عنوان البث *">
              <Input
                placeholder="مثال: مزاد حي – إبل مجاهيم نادرة"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="bg-background border-border"
                dir="rtl"
              />
            </Field>

            <Field label="الفئة *">
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="bg-background border-border">
                  <SelectValue placeholder="اختر فئة" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{c}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>

            <Field label="وصف البث (اختياري)">
              <Textarea
                placeholder="وصف مختصر عن البث..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={3}
                className="bg-background border-border resize-none"
                dir="rtl"
              />
            </Field>

            <Field label="السعر الابتدائي للمزاد (ر.س)">
              <Input
                type="number"
                placeholder="1000"
                value={startingBidInput}
                onChange={(e) => setStartingBidInput(e.target.value)}
                className="bg-background border-border"
                dir="rtl"
              />
            </Field>

            <Field label="حد الزيادة الدنيا (ر.س)">
              <Input
                type="number"
                placeholder="100"
                value={bidIncrement}
                onChange={(e) => setBidIncrement(parseInt(e.target.value, 10) || 100)}
                className="bg-background border-border"
                dir="rtl"
              />
            </Field>
          </div>

          {/* حالة Agora */}
          <div className={cn(
            "flex items-start gap-2 p-3 rounded-xl border",
            agoraAppId ? "bg-green-500/10 border-green-500/20" : "bg-blue-500/10 border-blue-500/20"
          )}>
            <Wifi className={cn("w-4 h-4 mt-0.5 shrink-0", agoraAppId ? "text-green-400" : "text-blue-400")} />
            <div className="text-xs space-y-1">
              <p className={cn("font-semibold", agoraAppId ? "text-green-300" : "text-blue-300")}>
                {agoraAppId ? "البث مدعوم بـ Agora RTC ✓" : "جاري تحميل مفتاح Agora..."}
              </p>
              <p className="text-muted-foreground">سيتم طلب إذن الكاميرا والميكروفون عند الضغط على ابدأ البث</p>
            </div>
          </div>

          <Button
            className={cn(
              "w-full h-14 text-lg font-bold gap-3 cursor-pointer",
              isVerified
                ? "bg-red-600 hover:bg-red-500 text-white"
                : "bg-muted text-muted-foreground cursor-not-allowed"
            )}
            onClick={() => void handleStartStream()}
            disabled={agora.status === "joining" || !agoraAppId}
          >
            {agora.status === "joining" ? (
              <><Loader2 className="w-5 h-5 animate-spin" />جاري الاتصال...</>
            ) : (
              <><Radio className="w-5 h-5" />{isVerified ? "ابدأ البث الآن" : "يجب التحقق من الهوية أولاً"}</>
            )}
          </Button>

          {agora.error && (
            <div className="flex items-start gap-2 p-3 bg-destructive/10 rounded-xl border border-destructive/20">
              <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
              <p className="text-xs text-destructive">{agora.error}</p>
            </div>
          )}
        </div>

        {showVerifyModal && (
          <VerificationModal
            currentStatus={user?.verificationStatus ?? "unverified"}
            onClose={() => setShowVerifyModal(false)}
          />
        )}
        {showContractModal && (
          <CommitmentContractModal
            action={contractAction}
            onAccepted={() => {
              setShowContractModal(false);
              if (pendingAction) {
                void pendingAction();
                setPendingAction(null);
              }
            }}
            onClose={() => {
              setShowContractModal(false);
              setPendingAction(null);
            }}
          />
        )}
      </div>
    );
  }

  /* ─────────── Live Phase (Twitch-style) ─────────── */
  const viewerCount = currentStream?.viewerCount ?? 0;
  const quickBidAmounts = [
    currentHighest + bidIncrement,
    currentHighest + bidIncrement * 2,
    currentHighest + bidIncrement * 5,
  ];

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-black flex flex-col lg:flex-row"
      dir="rtl"
    >
      {/* منطقة الفيديو */}
      <div className="relative flex-1 bg-black overflow-hidden">
        {agora.localVideoTrack && !agora.isCamOff ? (
          <LocalVideoPlayer track={agora.localVideoTrack} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-zinc-900">
            <div className="text-center">
              <VideoOff className="w-16 h-16 text-zinc-600 mx-auto mb-3" />
              <p className="text-zinc-400 text-sm">الكاميرا متوقفة</p>
            </div>
          </div>
        )}

        {/* الشريط العلوي */}
        <div className="absolute top-0 inset-x-0 p-4 bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 pointer-events-auto">
              <Badge className="bg-red-600 text-white text-xs px-2.5 py-1 gap-1.5 animate-pulse font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-white inline-block" />
                LIVE
              </Badge>
              <Badge className="bg-black/60 text-white text-xs px-2.5 py-1 gap-1 backdrop-blur-sm">
                <Users className="w-3 h-3" />
                {viewerCount.toLocaleString("ar-SA")}
              </Badge>
              {isAuctionOpen && (
                <Badge className="bg-amber-600 text-white text-xs px-2.5 py-1 gap-1 backdrop-blur-sm animate-pulse">
                  <Gavel className="w-3 h-3" />
                  مزاد مفتوح
                </Badge>
              )}
            </div>
            <button
              onClick={() => void handleStopStream()}
              className="pointer-events-auto flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600/90 hover:bg-red-600 text-white text-xs font-bold cursor-pointer transition-all backdrop-blur-sm"
            >
              <X className="w-3.5 h-3.5" />
              إنهاء البث
            </button>
          </div>
        </div>

        {/* معلومات البث */}
        <div className="absolute bottom-24 lg:bottom-20 right-4 max-w-md pointer-events-none">
          <div className="bg-black/60 backdrop-blur-sm rounded-xl p-3 space-y-1">
            <p className="text-white font-bold text-sm truncate">{title}</p>
            <p className="text-white/70 text-xs flex items-center gap-1">
              <BadgeCheck className="w-3 h-3 text-primary" />
              {user?.name ?? "بائع موثق"}
              <span className="text-white/40 mx-1">•</span>
              <span className="text-white/60">{category}</span>
            </p>
            {isAuctionOpen && (
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs text-amber-300 font-bold">
                  أعلى مزايدة: {currentHighest.toLocaleString("ar-SA")} ر.س
                </span>
                {liveBids.length > 0 && (
                  <span className="text-[10px] text-white/50">
                    — {liveBids[liveBids.length - 1]?.bidderName}
                  </span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* أزرار التحكم */}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 to-transparent px-4 pb-4 pt-10">
          <div className="flex items-center justify-center gap-2 sm:gap-3 flex-wrap">
            <ControlButton onClick={() => void agora.toggleMic()} icon={agora.isMicMuted ? MicOff : Mic} label={agora.isMicMuted ? "مقفل" : "صوت"} active={!agora.isMicMuted} danger={agora.isMicMuted} />
            <ControlButton onClick={() => void agora.toggleCam()} icon={agora.isCamOff ? VideoOff : Video} label={agora.isCamOff ? "مقفل" : "كاميرا"} active={!agora.isCamOff} danger={agora.isCamOff} />
            {agora.cameras.length > 1 && (
              <ControlButton onClick={() => void agora.switchCamera()} icon={SwitchCamera} label="تبديل" active />
            )}
            {/* زر فتح/إغلاق المزاد */}
            <button
              onClick={isAuctionOpen ? closeAuction : openAuction}
              className={cn(
                "flex flex-col items-center gap-1 w-16 h-16 rounded-2xl transition-all cursor-pointer backdrop-blur-sm border",
                isAuctionOpen
                  ? "bg-amber-600/90 border-amber-500 text-white hover:bg-amber-600"
                  : "bg-white/15 border-white/20 text-white hover:bg-white/25"
              )}
            >
              <Gavel className="w-5 h-5 mt-3" />
              <span className="text-[10px] font-semibold leading-none pb-1">
                {isAuctionOpen ? "إغلاق" : "مزاد"}
              </span>
            </button>
            <ControlButton onClick={toggleFullscreen} icon={isFullscreen ? Minimize2 : Maximize2} label={isFullscreen ? "إغلاق" : "تكبير"} active />
            <button
              onClick={() => setShowChat((v) => !v)}
              className="lg:hidden flex flex-col items-center gap-1 w-16 h-16 rounded-2xl transition-all cursor-pointer backdrop-blur-sm border bg-white/15 border-white/20 text-white hover:bg-white/25"
            >
              <MessageSquare className="w-5 h-5 mt-3" />
              <span className="text-[10px] font-semibold leading-none pb-1">
                {showChat ? "إخفاء" : "دردشة"}
              </span>
            </button>
          </div>
        </div>

        {agora.error && (
          <div className="absolute top-20 left-4 right-4 lg:left-auto lg:right-4 lg:max-w-sm">
            <div className="flex items-start gap-2 p-3 bg-destructive/95 text-destructive-foreground rounded-xl shadow-lg">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <p className="text-xs font-semibold">{agora.error}</p>
            </div>
          </div>
        )}
      </div>

      {/* الشريط الجانبي: الدردشة + المزايدات */}
      <div
        className={cn(
          "flex flex-col bg-zinc-950 border-r border-zinc-800 shrink-0 transition-all",
          "w-full lg:w-80 xl:w-96",
          showChat ? "max-h-96 lg:max-h-none" : "max-h-0 lg:max-h-none overflow-hidden"
        )}
      >
        {/* تبويبات */}
        <div className="flex items-center border-b border-zinc-800 shrink-0">
          <button
            onClick={() => setActiveTab("chat")}
            className={cn(
              "flex-1 px-4 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer border-b-2",
              activeTab === "chat"
                ? "text-white border-primary"
                : "text-zinc-500 border-transparent hover:text-zinc-300"
            )}
          >
            <MessageSquare className="w-4 h-4" />
            الدردشة
            <span className="text-xs text-zinc-500">{streamMessages?.length ?? 0}</span>
          </button>
          <button
            onClick={() => setActiveTab("bids")}
            className={cn(
              "flex-1 px-4 py-3 text-sm font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer border-b-2",
              activeTab === "bids"
                ? "text-amber-400 border-amber-500"
                : "text-zinc-500 border-transparent hover:text-zinc-300"
            )}
          >
            <Gavel className="w-4 h-4" />
            المزايدات
            {liveBids.length > 0 && (
              <span className="text-xs bg-amber-600 text-white px-1.5 rounded-full">{liveBids.length}</span>
            )}
          </button>
        </div>

        {/* محتوى تبويب الدردشة */}
        {activeTab === "chat" && (
          <>
            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5 min-h-0">
              {(!streamMessages || streamMessages.length === 0) && (
                <div className="flex flex-col items-center justify-center h-full text-center py-8">
                  <Heart className="w-8 h-8 text-zinc-700 mb-2" />
                  <p className="text-xs text-zinc-500">لا توجد رسائل بعد. شارك البث مع أصدقائك!</p>
                </div>
              )}
              {(streamMessages ?? []).map((msg) => (
                <div key={msg._id} className="text-sm py-0.5">
                  <span className={cn("font-bold", msg.fromMe ? "text-amber-400" : "text-primary")}>
                    {msg.fromMe ? "أنت" : msg.senderName}:{" "}
                  </span>
                  <span className="text-zinc-200 break-words">{msg.text}</span>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className="p-2 border-t border-zinc-800 shrink-0">
              <div className="flex gap-2">
                <Input
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && void sendChat()}
                  placeholder="رد على المشاهدين..."
                  className="bg-zinc-900 border-zinc-800 text-white text-xs h-9"
                  dir="rtl"
                />
                <Button size="sm" className="h-9 w-9 p-0 bg-primary hover:bg-primary/90 cursor-pointer" onClick={() => void sendChat()}>
                  <Send className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </>
        )}

        {/* محتوى تبويب المزايدات */}
        {activeTab === "bids" && (
          <>
            {/* لوحة المزاد للبائع */}
            {isAuctionOpen ? (
              <div className="p-3 border-b border-zinc-800 space-y-2 shrink-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-400">أعلى مزايدة</span>
                  <span className="text-lg font-black text-amber-400">
                    {currentHighest.toLocaleString("ar-SA")} ر.س
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>زيادة دنيا: {bidIncrement.toLocaleString("ar-SA")} ر.س</span>
                  <span>{liveBids.length} مزايدة</span>
                </div>
                {/* أزرار مزايدة سريعة */}
                <p className="text-[10px] text-zinc-500">مزايدة سريعة (للمشاهدين):</p>
                <div className="grid grid-cols-3 gap-1">
                  {quickBidAmounts.map((amt) => (
                    <button
                      key={amt}
                      onClick={() => void handlePlaceBid(amt)}
                      disabled={isBidding}
                      className="py-1.5 px-1 rounded-lg bg-amber-600/20 hover:bg-amber-600/40 border border-amber-600/30 text-amber-300 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                    >
                      {amt.toLocaleString("ar-SA")}
                    </button>
                  ))}
                </div>
                {/* مزايدة مخصصة */}
                <div className="flex gap-1">
                  <button
                    onClick={() => setCustomBidInput((prev) => {
                      const n = parseInt(prev, 10) || currentHighest + bidIncrement;
                      return Math.max(currentHighest + bidIncrement, n - bidIncrement).toString();
                    })}
                    className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <Input
                    type="number"
                    value={customBidInput}
                    onChange={(e) => setCustomBidInput(e.target.value)}
                    placeholder={`${currentHighest + bidIncrement}`}
                    className="flex-1 bg-zinc-900 border-zinc-700 text-white text-xs h-8"
                    dir="rtl"
                  />
                  <button
                    onClick={() => setCustomBidInput((prev) => {
                      const n = parseInt(prev, 10) || currentHighest + bidIncrement;
                      return (n + bidIncrement).toString();
                    })}
                    className="w-8 h-8 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white flex items-center justify-center cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
                <Button
                  size="sm"
                  className="w-full bg-amber-600 hover:bg-amber-500 text-white gap-1.5 cursor-pointer"
                  disabled={isBidding}
                  onClick={() => {
                    const amt = parseInt(customBidInput, 10);
                    if (amt > currentHighest) {
                      void handlePlaceBid(amt);
                      setCustomBidInput("");
                    } else {
                      toast.error(`يجب أن تكون المزايدة أعلى من ${currentHighest.toLocaleString("ar-SA")} ر.س`);
                    }
                  }}
                >
                  {isBidding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Gavel className="w-3.5 h-3.5" />}
                  زايد الآن
                </Button>
              </div>
            ) : (
              <div className="p-3 border-b border-zinc-800 shrink-0">
                <div className="flex items-center gap-2 p-3 bg-zinc-900 rounded-xl">
                  <Gavel className="w-4 h-4 text-zinc-600" />
                  <p className="text-xs text-zinc-500">
                    اضغط على زر <span className="text-amber-400 font-bold">مزاد</span> أسفل الشاشة لفتح المزايدة
                  </p>
                </div>
              </div>
            )}

            {/* قائمة المزايدات */}
            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5 min-h-0">
              {liveBids.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-8">
                  <Gavel className="w-8 h-8 text-zinc-700 mb-2" />
                  <p className="text-xs text-zinc-500">لا توجد مزايدات بعد</p>
                </div>
              ) : (
                [...liveBids].reverse().map((bid, idx) => (
                  <div
                    key={bid.id}
                    className={cn(
                      "flex items-center justify-between p-2 rounded-lg",
                      idx === 0 ? "bg-amber-600/20 border border-amber-600/30" : "bg-zinc-900"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      {idx === 0 && <Trophy className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                      <div>
                        <p className="text-xs font-bold text-white">{bid.bidderName}</p>
                        <p className="text-[10px] text-zinc-500">{bid.time}</p>
                      </div>
                    </div>
                    <span className={cn("text-sm font-black", idx === 0 ? "text-amber-400" : "text-zinc-300")}>
                      {bid.amount.toLocaleString("ar-SA")} ر.س
                    </span>
                  </div>
                ))
              )}
              <div ref={bidsEndRef} />
            </div>
          </>
        )}
      </div>

      {showVerifyModal && (
        <VerificationModal
          currentStatus={user?.verificationStatus ?? "unverified"}
          onClose={() => setShowVerifyModal(false)}
        />
      )}
      {showContractModal && (
        <CommitmentContractModal
          action={contractAction}
          onAccepted={() => {
            setShowContractModal(false);
            if (pendingAction) {
              void pendingAction();
              setPendingAction(null);
            }
          }}
          onClose={() => {
            setShowContractModal(false);
            setPendingAction(null);
          }}
        />
      )}
    </div>
  );
}

/* ─────────── مكوّنات مساعدة ─────────── */
function ControlButton({
  onClick,
  icon: Icon,
  label,
  active,
  danger,
}: {
  onClick: () => void;
  icon: React.ElementType;
  label: string;
  active: boolean;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 w-16 h-16 rounded-2xl transition-all cursor-pointer backdrop-blur-sm border",
        danger
          ? "bg-red-600/90 border-red-500 text-white hover:bg-red-600"
          : active
            ? "bg-white/15 border-white/20 text-white hover:bg-white/25"
            : "bg-zinc-800/60 border-zinc-700 text-zinc-400"
      )}
    >
      <Icon className="w-5 h-5 mt-3" />
      <span className="text-[10px] font-semibold leading-none pb-1">{label}</span>
    </button>
  );
}

function StatCard({
  icon,
  label,
  value,
  bg,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  bg: string;
}) {
  return (
    <div className={cn("p-4 rounded-2xl border space-y-2", bg)}>
      {icon}
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-black text-foreground">{value}</p>
    </div>
  );
}

function VerificationBanner({
  isVerified,
  isPending,
  onVerify,
}: {
  isVerified: boolean;
  isPending: boolean;
  onVerify: () => void;
}) {
  if (isVerified) {
    return (
      <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/20 rounded-xl">
        <ShieldCheck className="w-5 h-5 text-green-400 shrink-0" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-green-300">هويتك موثقة</p>
          <p className="text-xs text-green-400/70">يمكنك بدء البث المباشر الآن</p>
        </div>
        <BadgeCheck className="w-5 h-5 text-green-400" />
      </div>
    );
  }
  if (isPending) {
    return (
      <div className="flex items-center gap-3 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
        <ShieldCheck className="w-5 h-5 text-amber-400 shrink-0" />
        <div className="flex-1">
          <p className="text-sm font-semibold text-amber-300">طلب التحقق قيد المراجعة</p>
          <p className="text-xs text-amber-400/70">سيتم إشعارك خلال 24 ساعة</p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3 p-4 bg-primary/5 border border-primary/20 rounded-xl">
      <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
      <div className="flex-1">
        <p className="text-sm font-semibold text-foreground">التحقق من الهوية مطلوب</p>
        <p className="text-xs text-muted-foreground">يُتاح البث المباشر للتجار الموثقين فقط</p>
      </div>
      <Button size="sm" className="shrink-0 gap-1.5 cursor-pointer" onClick={onVerify}>
        <ShieldCheck className="w-3.5 h-3.5" />
        توثيق الهوية
      </Button>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-semibold text-foreground">{label}</Label>
      {children}
    </div>
  );
}
