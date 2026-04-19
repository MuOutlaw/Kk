import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "motion/react";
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
import { useMutation, useQuery } from "convex/react";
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
        <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 p-8" dir="rtl">
          <Radio className="w-12 h-12 text-primary opacity-50" />
          <h2 className="text-lg font-bold text-foreground">يجب تسجيل الدخول أولاً</h2>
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
  const startStream = useMutation(api.streams.startStream);
  const endStreamMutation = useMutation(api.streams.endStream);

  const agoraAppId = useQuery(api.config.getAgoraAppId);
  const agora = useAgora(agoraAppId);

  const [phase, setPhase] = useState<"setup" | "live">("setup");
  const [streamId, setStreamId] = useState<Id<"liveStreams"> | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [viewCount] = useState(47);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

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

  const isVerified = user?.isVerified === true && user?.verificationStatus === "verified";
  const isPending = user?.verificationStatus === "pending";

  const handleGoLive = async () => {
    if (!isVerified) {
      setShowVerifyModal(true);
      return;
    }
    if (!title.trim() || !category) {
      toast.error("يرجى إدخال عنوان الفئة");
      return;
    }
    try {
      const result = await startStream({ title, category, description });
      setStreamId(result.streamId);
      await agora.joinAsHost(result.channelName);
      // Register stream in streamChat table for real-time chat
      await getOrCreateStream({ channelName: result.channelName, title, category });
      setPhase("live");
      toast.success("بدأ البث المباشر!");
    } catch (err) {
      if (err instanceof ConvexError) {
        const data = err.data as { message: string };
        toast.error(data.message);
        if ((err.data as { code: string }).code === "FORBIDDEN") {
          setShowVerifyModal(true);
        }
      } else {
        toast.error(agora.error ?? "فشل بدء البث");
      }
    }
  };

  const handleEndStream = async () => {
    await agora.leave();
    if (streamId) {
      await endStreamMutation({ streamId });
      await endStreamConvex({ streamId });
    }
    setPhase("setup");
    setStreamId(null);
    toast.success("انتهى البث المباشر");
  };

  const sendChat = async () => {
    const text = chatInput.trim();
    if (!text || !streamId) return;
    setChatInput("");
    try {
      await sendStreamMessage({ streamId, text });
    } catch {
      toast.error("فشل إرسال الرسالة");
    }
  };

  if (user === undefined) {
    return (
      <div className="p-8 space-y-4">
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background" dir="rtl">
      {/* Back nav */}
      <div className="sticky top-0 z-10 bg-background/90 backdrop-blur border-b border-border px-4 py-2 flex items-center gap-2">
        <button
          onClick={() => (phase === "live" ? undefined : navigate(-1))}
          className={cn(
            "flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors",
            phase === "live" ? "opacity-30 cursor-not-allowed" : "cursor-pointer"
          )}
        >
          <ChevronLeft className="w-4 h-4 rotate-180" />
          رجوع
        </button>
        <span className="text-sm font-semibold text-foreground flex items-center gap-2">
          <Radio className="w-4 h-4 text-red-400" />
          {phase === "live" ? "جاري البث" : "بدء بث مباشر"}
        </span>
        {phase === "live" && (
          <Badge className="bg-red-500 text-white text-xs px-2 animate-pulse">
            LIVE
          </Badge>
        )}
      </div>

      <AnimatePresence mode="wait">
        {phase === "setup" ? (
          <motion.div
            key="setup"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="max-w-2xl mx-auto px-4 py-6 space-y-6"
          >
            {/* Verification status */}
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
            </div>

            {/* Agora status */}
            <div className={`flex items-start gap-2 p-3 rounded-xl border ${agoraAppId ? "bg-green-500/10 border-green-500/20" : "bg-blue-500/10 border-blue-500/20"}`}>
              <Wifi className={`w-4 h-4 mt-0.5 shrink-0 ${agoraAppId ? "text-green-400" : "text-blue-400"}`} />
              <div className="text-xs space-y-1">
                <p className={`font-semibold ${agoraAppId ? "text-green-300" : "text-blue-300"}`}>
                  {agoraAppId ? "البث مدعوم بـ Agora RTC ✓" : "البث مدعوم بـ Agora RTC"}
                </p>
                {!agoraAppId && (
                  <p className="text-blue-300/80">
                    جاري تحميل مفتاح Agora...
                  </p>
                )}
              </div>
            </div>

            {/* Go Live button */}
            <Button
              className={cn(
                "w-full h-14 text-lg font-bold gap-3",
                isVerified
                  ? "bg-red-600 hover:bg-red-500 text-white"
                  : "bg-muted text-muted-foreground cursor-not-allowed"
              )}
              onClick={handleGoLive}
              disabled={agora.isLoading}
            >
              {agora.isLoading ? (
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
          </motion.div>
        ) : (
          <motion.div
            key="live"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex flex-col lg:flex-row h-[calc(100vh-3.5rem-2.5rem)] gap-0"
          >
            {/* Video area */}
            <div className="flex-1 relative bg-black min-h-[250px] lg:min-h-0">
              {agora.localVideoTrack && !agora.isCamOff ? (
                <LocalVideoPlayer
                  track={agora.localVideoTrack}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-zinc-900">
                  <div className="text-center">
                    <VideoOff className="w-12 h-12 text-zinc-600 mx-auto mb-2" />
                    <p className="text-zinc-400 text-sm">الكاميرا متوقفة</p>
                  </div>
                </div>
              )}

              {/* Overlays */}
              <div className="absolute top-3 right-3 flex items-center gap-2">
                <Badge className="bg-red-600 text-white text-xs px-2 gap-1 animate-pulse">
                  <span className="w-1.5 h-1.5 rounded-full bg-white inline-block" />
                  LIVE
                </Badge>
                <Badge className="bg-black/60 text-white text-xs px-2 gap-1 backdrop-blur-sm">
                  <Users className="w-3 h-3" />
                  {viewCount}
                </Badge>
              </div>

              {/* Stream title overlay */}
              <div className="absolute bottom-16 right-3 left-3 lg:left-auto lg:max-w-xs">
                <div className="bg-black/60 backdrop-blur-sm rounded-xl p-3">
                  <p className="text-white font-bold text-sm">{title}</p>
                  <p className="text-white/60 text-xs flex items-center gap-1 mt-0.5">
                    <BadgeCheck className="w-3 h-3 text-primary" />
                    {user?.name ?? "بائع موثق"}
                  </p>
                </div>
              </div>

              {/* Controls bar */}
              <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-3">
                <ControlButton
                  active={!agora.isMicMuted}
                  onClick={agora.toggleMic}
                  icon={agora.isMicMuted ? MicOff : Mic}
                  activeClass="bg-white/20 text-white"
                  inactiveClass="bg-red-500/80 text-white"
                  title={agora.isMicMuted ? "تشغيل الميك" : "إيقاف الميك"}
                />
                <ControlButton
                  active={!agora.isCamOff}
                  onClick={agora.toggleCam}
                  icon={agora.isCamOff ? VideoOff : Video}
                  activeClass="bg-white/20 text-white"
                  inactiveClass="bg-red-500/80 text-white"
                  title={agora.isCamOff ? "تشغيل الكاميرا" : "إيقاف الكاميرا"}
                />
                <button
                  onClick={handleEndStream}
                  className="px-5 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-bold rounded-full flex items-center gap-2 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  إنهاء البث
                </button>
              </div>
            </div>

            {/* Chat sidebar */}
            <div className="w-full lg:w-80 flex flex-col bg-card border-r border-border max-h-64 lg:max-h-none">
              <div className="flex items-center gap-2 px-3 py-2 border-b border-border shrink-0">
                <MessageSquare className="w-4 h-4 text-primary" />
                <span className="text-sm font-semibold text-foreground">تعليقات المشاهدين</span>
                <span className="text-xs text-muted-foreground mr-auto">{streamMessages?.length ?? 0}</span>
              </div>

              <div className="flex-1 overflow-y-auto px-3 py-2 space-y-2">
                {(!streamMessages || streamMessages.length === 0) && (
                  <p className="text-xs text-muted-foreground text-center mt-4">لا توجد تعليقات بعد</p>
                )}
                {(streamMessages ?? []).map((msg) => (
                  <motion.div
                    key={msg._id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm"
                  >
                    <span className={cn("font-semibold", msg.fromMe ? "text-amber-400" : "text-primary")}>
                      {msg.fromMe ? "أنت" : msg.senderName}:{" "}
                    </span>
                    <span className="text-foreground">{msg.text}</span>
                  </motion.div>
                ))}
                <div ref={chatEndRef} />
              </div>

              <div className="p-2 border-t border-border shrink-0">
                <div className="flex gap-2">
                  <Input
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && void sendChat()}
                    placeholder="رد على المشاهدين..."
                    className="bg-background border-border text-xs h-8"
                    dir="rtl"
                  />
                  <Button size="sm" className="h-8 w-8 p-0" onClick={() => void sendChat()}>
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Verification Modal */}
      <AnimatePresence>
        {showVerifyModal && (
          <VerificationModal
            currentStatus={user?.verificationStatus ?? "unverified"}
            onClose={() => setShowVerifyModal(false)}
          />
        )}
      </AnimatePresence>
    </div>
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
        <p className="text-xs text-muted-foreground">
          يُتاح البث المباشر للحسابات الموثقة فقط لضمان الموثوقية
        </p>
      </div>
      <Button size="sm" className="shrink-0 gap-1.5" onClick={onVerify}>
        <ShieldCheck className="w-3.5 h-3.5" />
        توثيق الهوية
      </Button>
    </div>
  );
}

/* ─────────── Control Button ─────────── */
function ControlButton({
  active,
  onClick,
  icon: Icon,
  activeClass,
  inactiveClass,
  title,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ElementType;
  activeClass: string;
  inactiveClass: string;
  title: string;
}) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={cn(
        "w-11 h-11 rounded-full flex items-center justify-center transition-all cursor-pointer backdrop-blur-sm",
        active ? activeClass : inactiveClass
      )}
    >
      <Icon className="w-5 h-5" />
    </button>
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
