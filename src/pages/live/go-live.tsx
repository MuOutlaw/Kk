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

const CATEGORIES = ["إبل", "أغنام", "ماعز", "أبقار", "خيول", "طيور", "أخرى"];

/* ─────────── Main Page ─────────── */
export default function GoLivePage() {
  return (
    <>
      <Unauthenticated>
        <div
          className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8"
          dir="rtl"
        >
          <Radio className="w-12 h-12 text-primary opacity-50" />
          <h2 className="text-lg font-bold text-foreground">
            يجب تسجيل الدخول أولاً
          </h2>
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

function GoLiveInner() {
  const navigate = useNavigate();
  const user = useQuery(api.users.getCurrentUser);
  const startStreamMutation = useMutation(api.streams.startStream);
  const endStreamMutation = useMutation(api.streams.endStream);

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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showChat, setShowChat] = useState(true);
  const [viewCount] = useState(0);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Real-time stream chat from Convex
  const streamMessages = useQuery(
    api.streamChat.getStreamMessages,
    streamId ? { streamId } : "skip"
  );
  const sendStreamMessage = useMutation(api.streamChat.sendStreamMessage);
  const getOrCreateStream = useMutation(api.streamChat.getOrCreateStream);
  const endStreamConvex = useMutation(api.streamChat.endStream);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [streamMessages]);

  const isVerified =
    user?.isVerified === true && user?.verificationStatus === "verified";
  const isPending = user?.verificationStatus === "pending";

  const phase: "setup" | "live" = agora.status === "live" ? "live" : "setup";

  const handleStartStream = useCallback(async () => {
    if (!isVerified) {
      setShowVerifyModal(true);
      return;
    }
    if (!title.trim() || !category) {
      toast.error("يرجى إدخال عنوان الفئة");
      return;
    }
    try {
      const result = await startStreamMutation({ title, category, description });
      setStreamId(result.streamId);
      await agora.startStream(result.channelName);
      await getOrCreateStream({
        channelName: result.channelName,
        title,
        category,
      });
      toast.success("بدأ البث المباشر!");
    } catch (err) {
      if (err instanceof ConvexError) {
        const data = err.data as { message: string; code: string };
        toast.error(data.message);
        if (data.code === "FORBIDDEN") {
          setShowVerifyModal(true);
        }
      } else {
        toast.error("فشل بدء البث");
      }
    }
  }, [
    isVerified,
    title,
    category,
    description,
    startStreamMutation,
    agora,
    getOrCreateStream,
  ]);

  const handleStopStream = useCallback(async () => {
    await agora.stopStream();
    if (streamId) {
      try {
        await endStreamMutation({ streamId });
        await endStreamConvex({ streamId });
      } catch {
        /* ignore */
      }
    }
    setStreamId(null);
    toast.success("انتهى البث المباشر");
  }, [agora, streamId, endStreamMutation, endStreamConvex]);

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

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      void el.requestFullscreen().catch(() => {
        /* ignore */
      });
      setIsFullscreen(true);
    } else {
      void document.exitFullscreen().catch(() => {
        /* ignore */
      });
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

  /* ─────────── Setup Phase ─────────── */
  if (phase === "setup") {
    return (
      <div className="min-h-screen bg-background" dir="rtl">
        {/* Header */}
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

          {/* Stream setup form */}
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
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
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
          </div>

          {/* Agora status */}
          <div
            className={cn(
              "flex items-start gap-2 p-3 rounded-xl border",
              agoraAppId
                ? "bg-green-500/10 border-green-500/20"
                : "bg-blue-500/10 border-blue-500/20"
            )}
          >
            <Wifi
              className={cn(
                "w-4 h-4 mt-0.5 shrink-0",
                agoraAppId ? "text-green-400" : "text-blue-400"
              )}
            />
            <div className="text-xs space-y-1">
              <p
                className={cn(
                  "font-semibold",
                  agoraAppId ? "text-green-300" : "text-blue-300"
                )}
              >
                {agoraAppId
                  ? "البث مدعوم بـ Agora RTC (App ID جاهز) ✓"
                  : "جاري تحميل مفتاح Agora..."}
              </p>
              <p className="text-muted-foreground">
                سيتم طلب إذن الكاميرا والميكروفون عند الضغط على ابدأ البث
              </p>
            </div>
          </div>

          {/* Go Live button */}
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
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                جاري الاتصال...
              </>
            ) : (
              <>
                <Radio className="w-5 h-5" />
                {isVerified ? "ابدأ البث الآن" : "يجب التحقق من الهوية أولاً"}
              </>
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
      </div>
    );
  }

  /* ─────────── Live Phase (Twitch-style) ─────────── */
  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-50 bg-black flex flex-col lg:flex-row"
      dir="rtl"
    >
      {/* Video Area */}
      <div className="relative flex-1 bg-black overflow-hidden">
        {agora.localVideoTrack && !agora.isCamOff ? (
          <LocalVideoPlayer
            track={agora.localVideoTrack}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-zinc-900">
            <div className="text-center">
              <VideoOff className="w-16 h-16 text-zinc-600 mx-auto mb-3" />
              <p className="text-zinc-400 text-sm">الكاميرا متوقفة</p>
            </div>
          </div>
        )}

        {/* Top Overlay — LIVE badge + viewer count + title */}
        <div className="absolute top-0 inset-x-0 p-4 bg-gradient-to-b from-black/80 to-transparent pointer-events-none">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 pointer-events-auto">
              <Badge className="bg-red-600 text-white text-xs px-2.5 py-1 gap-1.5 animate-pulse font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-white inline-block" />
                LIVE
              </Badge>
              <Badge className="bg-black/60 text-white text-xs px-2.5 py-1 gap-1 backdrop-blur-sm">
                <Users className="w-3 h-3" />
                {viewCount.toLocaleString("ar-SA")}
              </Badge>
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

        {/* Bottom-left — Stream title + host */}
        <div className="absolute bottom-24 lg:bottom-20 right-4 max-w-md pointer-events-none">
          <div className="bg-black/60 backdrop-blur-sm rounded-xl p-3">
            <p className="text-white font-bold text-sm truncate">{title}</p>
            <p className="text-white/70 text-xs flex items-center gap-1 mt-1">
              <BadgeCheck className="w-3 h-3 text-primary" />
              {user?.name ?? "بائع موثق"}
              <span className="text-white/40 mx-1">•</span>
              <span className="text-white/60">{category}</span>
            </p>
          </div>
        </div>

        {/* Bottom Controls Bar */}
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 to-transparent px-4 pb-4 pt-10">
          <div className="flex items-center justify-center gap-2 sm:gap-3">
            {/* Mic */}
            <ControlButton
              onClick={() => void agora.toggleMic()}
              icon={agora.isMicMuted ? MicOff : Mic}
              label={agora.isMicMuted ? "مقفل" : "صوت"}
              active={!agora.isMicMuted}
              danger={agora.isMicMuted}
            />

            {/* Camera */}
            <ControlButton
              onClick={() => void agora.toggleCam()}
              icon={agora.isCamOff ? VideoOff : Video}
              label={agora.isCamOff ? "مقفل" : "كاميرا"}
              active={!agora.isCamOff}
              danger={agora.isCamOff}
            />

            {/* Switch camera (only if more than one) */}
            {agora.cameras.length > 1 && (
              <ControlButton
                onClick={() => void agora.switchCamera()}
                icon={SwitchCamera}
                label="تبديل"
                active
              />
            )}

            {/* Fullscreen */}
            <ControlButton
              onClick={toggleFullscreen}
              icon={isFullscreen ? Minimize2 : Maximize2}
              label={isFullscreen ? "إغلاق" : "تكبير"}
              active
            />

            {/* Chat toggle (mobile only) */}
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

        {/* Error toast */}
        {agora.error && (
          <div className="absolute top-20 left-4 right-4 lg:left-auto lg:right-4 lg:max-w-sm">
            <div className="flex items-start gap-2 p-3 bg-destructive/95 text-destructive-foreground rounded-xl shadow-lg">
              <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
              <p className="text-xs font-semibold">{agora.error}</p>
            </div>
          </div>
        )}
      </div>

      {/* Chat + Bids sidebar */}
      <div
        className={cn(
          "flex flex-col bg-zinc-950 border-r border-zinc-800 shrink-0 transition-all",
          "w-full lg:w-80 xl:w-96",
          showChat ? "max-h-80 lg:max-h-none" : "max-h-0 lg:max-h-none overflow-hidden"
        )}
      >
        {/* Tabs */}
        <div className="flex items-center border-b border-zinc-800 shrink-0">
          <div className="flex-1 px-4 py-3 text-sm font-bold text-white flex items-center gap-2 border-b-2 border-primary">
            <MessageSquare className="w-4 h-4 text-primary" />
            الدردشة
            <span className="text-xs text-zinc-500 mr-auto">
              {streamMessages?.length ?? 0}
            </span>
          </div>
          <button
            className="px-4 py-3 text-sm font-semibold text-zinc-500 hover:text-white flex items-center gap-2 cursor-pointer"
            onClick={() => toast.info("قريباً — لوحة المزايدات الحية")}
          >
            <Gavel className="w-4 h-4" />
            المزايدات
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1.5 min-h-0">
          {(!streamMessages || streamMessages.length === 0) && (
            <div className="flex flex-col items-center justify-center h-full text-center py-8">
              <Heart className="w-8 h-8 text-zinc-700 mb-2" />
              <p className="text-xs text-zinc-500">
                لا توجد رسائل بعد. شارك البث مع أصدقائك!
              </p>
            </div>
          )}
          {(streamMessages ?? []).map((msg) => (
            <div key={msg._id} className="text-sm py-0.5">
              <span
                className={cn(
                  "font-bold",
                  msg.fromMe ? "text-amber-400" : "text-primary"
                )}
              >
                {msg.fromMe ? "أنت" : msg.senderName}:{" "}
              </span>
              <span className="text-zinc-200 break-words">{msg.text}</span>
            </div>
          ))}
          <div ref={chatEndRef} />
        </div>

        {/* Chat input */}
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
            <Button
              size="sm"
              className="h-9 w-9 p-0 bg-primary hover:bg-primary/90 cursor-pointer"
              onClick={() => void sendChat()}
            >
              <Send className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {showVerifyModal && (
        <VerificationModal
          currentStatus={user?.verificationStatus ?? "unverified"}
          onClose={() => setShowVerifyModal(false)}
        />
      )}
    </div>
  );
}

/* ─────────── Control Button ─────────── */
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
      <span className="text-[10px] font-semibold leading-none pb-1">
        {label}
      </span>
    </button>
  );
}

/* ─────────── Verification Banner ─────────── */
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
          <p className="text-xs text-green-400/70">
            يمكنك بدء البث المباشر الآن
          </p>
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
          <p className="text-sm font-semibold text-amber-300">
            طلب التحقق قيد المراجعة
          </p>
          <p className="text-xs text-amber-400/70">
            سيتم إشعارك خلال 24 ساعة
          </p>
        </div>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-3 p-4 bg-primary/5 border border-primary/20 rounded-xl">
      <ShieldCheck className="w-5 h-5 text-primary shrink-0" />
      <div className="flex-1">
        <p className="text-sm font-semibold text-foreground">
          التحقق من الهوية مطلوب
        </p>
        <p className="text-xs text-muted-foreground">
          يُتاح البث المباشر للحسابات الموثقة فقط لضمان الموثوقية
        </p>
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
