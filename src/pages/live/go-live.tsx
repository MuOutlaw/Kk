import { useState, useRef, useEffect, useCallback } from "react";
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
  CameraIcon,
  CameraOff,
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
import AgoraRTC from "agora-rtc-sdk-ng";
import type { ICameraVideoTrack, IMicrophoneAudioTrack } from "agora-rtc-sdk-ng";

/* ─────────── Camera Preview Hook ─────────── */
function useCameraPreview() {
  const [videoTrack, setVideoTrack] = useState<ICameraVideoTrack | null>(null);
  const [audioTrack, setAudioTrack] = useState<IMicrophoneAudioTrack | null>(null);
  const [camOn, setCamOn] = useState(false);
  const [micOn, setMicOn] = useState(false);
  const [loading, setLoading] = useState(false);
  const [permError, setPermError] = useState<string | null>(null);

  const startCamera = useCallback(async () => {
    setLoading(true);
    setPermError(null);
    try {
      const [audio, video] = await AgoraRTC.createMicrophoneAndCameraTracks();
      setAudioTrack(audio);
      setVideoTrack(video);
      setCamOn(true);
      setMicOn(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "";
      if (msg.includes("Permission") || msg.includes("NotAllowed") || msg.includes("denied")) {
        setPermError("لم يتم السماح بالوصول للكاميرا أو الميكروفون. يرجى السماح في إعدادات المتصفح.");
      } else {
        setPermError("تعذّر فتح الكاميرا: " + msg);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const stopCamera = useCallback(() => {
    videoTrack?.stop();
    videoTrack?.close();
    audioTrack?.stop();
    audioTrack?.close();
    setVideoTrack(null);
    setAudioTrack(null);
    setCamOn(false);
    setMicOn(false);
  }, [videoTrack, audioTrack]);

  const toggleCam = useCallback(async () => {
    if (!videoTrack) return;
    await videoTrack.setMuted(camOn);
    setCamOn((v) => !v);
  }, [videoTrack, camOn]);

  const toggleMic = useCallback(async () => {
    if (!audioTrack) return;
    await audioTrack.setMuted(micOn);
    setMicOn((v) => !v);
  }, [audioTrack, micOn]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      videoTrack?.stop();
      videoTrack?.close();
      audioTrack?.stop();
      audioTrack?.close();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { videoTrack, audioTrack, camOn, micOn, loading, permError, startCamera, stopCamera, toggleCam, toggleMic };
}

/* ─────────── Camera Preview Component ─────────── */
function CameraPreview({ preview }: { preview: ReturnType<typeof useCameraPreview> }) {
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = previewRef.current;
    if (!preview.videoTrack || !el || !preview.camOn) return;
    preview.videoTrack.play(el);
    return () => {
      try { preview.videoTrack?.stop(); } catch { /* ignore */ }
    };
  }, [preview.videoTrack, preview.camOn]);

  return (
    <div className="bg-card border border-border rounded-2xl overflow-hidden">
      {/* Preview video area */}
      <div className="relative bg-zinc-900 aspect-video flex items-center justify-center">
        {preview.videoTrack && preview.camOn ? (
          <div ref={previewRef} className="w-full h-full" />
        ) : (
          <div className="text-center space-y-2">
            <VideoOff className="w-10 h-10 text-zinc-600 mx-auto" />
            <p className="text-zinc-500 text-sm">
              {preview.loading ? "جاري تشغيل الكاميرا..." : "الكاميرا متوقفة"}
            </p>
          </div>
        )}

        {/* Mic indicator overlay */}
        {preview.videoTrack && (
          <div className="absolute top-3 left-3">
            <div className={cn(
              "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold backdrop-blur-sm",
              preview.micOn
                ? "bg-green-600/80 text-white"
                : "bg-red-600/80 text-white"
            )}>
              {preview.micOn ? <Mic className="w-3 h-3" /> : <MicOff className="w-3 h-3" />}
              {preview.micOn ? "الميك مفعّل" : "الميك مقفل"}
            </div>
          </div>
        )}

        {/* Loading overlay */}
        {preview.loading && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <Loader2 className="w-8 h-8 text-white animate-spin" />
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="p-4 space-y-3">
        {preview.permError && (
          <div className="flex items-start gap-2 p-3 bg-destructive/10 rounded-xl border border-destructive/20">
            <AlertTriangle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
            <p className="text-xs text-destructive">{preview.permError}</p>
          </div>
        )}

        {!preview.videoTrack ? (
          <Button
            className="w-full gap-2 bg-primary hover:bg-primary/90 text-primary-foreground"
            onClick={preview.startCamera}
            disabled={preview.loading}
          >
            {preview.loading ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> جاري الفتح...</>
            ) : (
              <><CameraIcon className="w-4 h-4" /> فتح الكاميرا والصوت</>
            )}
          </Button>
        ) : (
          <div className="flex gap-2">
            {/* Toggle Camera */}
            <button
              onClick={() => void preview.toggleCam()}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer border",
                preview.camOn
                  ? "bg-zinc-800 border-zinc-600 text-white hover:bg-zinc-700"
                  : "bg-red-600/20 border-red-600/40 text-red-400 hover:bg-red-600/30"
              )}
            >
              {preview.camOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
              {preview.camOn ? "إيقاف الكاميرا" : "تشغيل الكاميرا"}
            </button>

            {/* Toggle Mic */}
            <button
              onClick={() => void preview.toggleMic()}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer border",
                preview.micOn
                  ? "bg-zinc-800 border-zinc-600 text-white hover:bg-zinc-700"
                  : "bg-red-600/20 border-red-600/40 text-red-400 hover:bg-red-600/30"
              )}
            >
              {preview.micOn ? <Mic className="w-4 h-4" /> : <MicOff className="w-4 h-4" />}
              {preview.micOn ? "إيقاف الميك" : "تشغيل الميك"}
            </button>

            {/* Stop preview */}
            <button
              onClick={preview.stopCamera}
              className="px-3 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer border bg-zinc-800 border-zinc-600 text-zinc-400 hover:bg-zinc-700 hover:text-white"
              title="إيقاف المعاينة"
            >
              <CameraOff className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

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
  const preview = useCameraPreview();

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
      // Stop preview tracks — Agora hook will create its own
      preview.stopCamera();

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

            {/* Camera Preview */}
            <div>
              <h2 className="font-bold text-foreground flex items-center gap-2 mb-3">
                <CameraIcon className="w-4 h-4 text-primary" />
                معاينة الكاميرا والصوت
              </h2>
              <CameraPreview preview={preview} />
            </div>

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
              <div className="absolute bottom-3 left-0 right-0 flex items-center justify-center gap-4 px-4">
                {/* Mic */}
                <button
                  onClick={() => void agora.toggleMic()}
                  title={agora.isMicMuted ? "تشغيل الميك" : "إيقاف الميك"}
                  className={cn(
                    "flex flex-col items-center gap-1 w-16 h-16 rounded-2xl transition-all cursor-pointer backdrop-blur-sm border",
                    agora.isMicMuted
                      ? "bg-red-600/90 border-red-500 text-white"
                      : "bg-white/15 border-white/20 text-white hover:bg-white/25"
                  )}
                >
                  {agora.isMicMuted ? <MicOff className="w-5 h-5 mt-3" /> : <Mic className="w-5 h-5 mt-3" />}
                  <span className="text-[10px] font-semibold leading-none pb-1">
                    {agora.isMicMuted ? "مقفل" : "صوت"}
                  </span>
                </button>

                {/* Camera */}
                <button
                  onClick={() => void agora.toggleCam()}
                  title={agora.isCamOff ? "تشغيل الكاميرا" : "إيقاف الكاميرا"}
                  className={cn(
                    "flex flex-col items-center gap-1 w-16 h-16 rounded-2xl transition-all cursor-pointer backdrop-blur-sm border",
                    agora.isCamOff
                      ? "bg-red-600/90 border-red-500 text-white"
                      : "bg-white/15 border-white/20 text-white hover:bg-white/25"
                  )}
                >
                  {agora.isCamOff ? <VideoOff className="w-5 h-5 mt-3" /> : <Video className="w-5 h-5 mt-3" />}
                  <span className="text-[10px] font-semibold leading-none pb-1">
                    {agora.isCamOff ? "مقفل" : "كاميرا"}
                  </span>
                </button>

                {/* End stream */}
                <button
                  onClick={() => void handleEndStream()}
                  className="flex flex-col items-center gap-1 w-20 h-16 rounded-2xl bg-red-600 hover:bg-red-700 text-white transition-all cursor-pointer border border-red-500"
                >
                  <X className="w-5 h-5 mt-3" />
                  <span className="text-[10px] font-bold leading-none pb-1">إنهاء البث</span>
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
