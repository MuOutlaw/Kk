import { useEffect, useRef, useState, useCallback } from "react";
import AgoraRTC from "agora-rtc-sdk-ng";
import type {
  IAgoraRTCClient,
  ICameraVideoTrack,
  IMicrophoneAudioTrack,
  IAgoraRTCRemoteUser,
} from "agora-rtc-sdk-ng";

export type StreamStatus = "idle" | "joining" | "live" | "error" | "ended";

export type CameraInfo = {
  deviceId: string;
  label: string;
  facing: "front" | "back" | "unknown";
};

export type TokenProvider = (args: {
  channelName: string;
  uid: number;
  role: "host" | "audience";
}) => Promise<{ token: string; appId: string; uid: number }>;

export interface UseAgoraReturn {
  localVideoTrack: ICameraVideoTrack | null;
  localAudioTrack: IMicrophoneAudioTrack | null;
  remoteUsers: IAgoraRTCRemoteUser[];
  status: StreamStatus;
  isMicMuted: boolean;
  isCamOff: boolean;
  error: string | null;
  cameras: CameraInfo[];
  currentCameraId: string | null;
  startStream: (channelName: string) => Promise<void>;
  joinAsViewer: (channelName: string) => Promise<void>;
  stopStream: () => Promise<void>;
  toggleMic: () => Promise<void>;
  toggleCam: () => Promise<void>;
  switchCamera: (deviceId?: string) => Promise<void>;
  refreshCameras: () => Promise<void>;
}

// Detect if a camera is front or back based on label
function detectFacing(label: string): "front" | "back" | "unknown" {
  const l = label.toLowerCase();
  if (l.includes("back") || l.includes("rear") || l.includes("environment")) return "back";
  if (l.includes("front") || l.includes("user") || l.includes("selfie") || l.includes("facetime")) return "front";
  return "unknown";
}

function isMobile(): boolean {
  if (typeof navigator === "undefined") return false;
  return /android|iphone|ipad|ipod|mobile|tablet/i.test(navigator.userAgent);
}

// Suppress Agora's verbose SDK logs (optional)
AgoraRTC.setLogLevel(3); // WARNING only

export function useAgora(
  appId?: string | null,
  tokenProvider?: TokenProvider
): UseAgoraReturn {
  const clientRef = useRef<IAgoraRTCClient | null>(null);
  const videoTrackRef = useRef<ICameraVideoTrack | null>(null);
  const audioTrackRef = useRef<IMicrophoneAudioTrack | null>(null);

  const [localVideoTrack, setLocalVideoTrack] = useState<ICameraVideoTrack | null>(null);
  const [localAudioTrack, setLocalAudioTrack] = useState<IMicrophoneAudioTrack | null>(null);
  const [remoteUsers, setRemoteUsers] = useState<IAgoraRTCRemoteUser[]>([]);
  const [status, setStatus] = useState<StreamStatus>("idle");
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<CameraInfo[]>([]);
  const [currentCameraId, setCurrentCameraId] = useState<string | null>(null);

  // Initialize client once — mode "rtc" works with App ID only (no certificate)
  useEffect(() => {
    const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
    clientRef.current = client;

    client.on("user-published", async (user, mediaType) => {
      try {
        await client.subscribe(user, mediaType);
        setRemoteUsers((prev) => {
          const filtered = prev.filter((u) => u.uid !== user.uid);
          return [...filtered, user];
        });
        if (mediaType === "audio") {
          user.audioTrack?.play();
        }
      } catch {
        // Ignore subscribe errors (transient)
      }
    });

    client.on("user-unpublished", (user) => {
      setRemoteUsers((prev) => prev.filter((u) => u.uid !== user.uid));
    });

    client.on("user-left", (user) => {
      setRemoteUsers((prev) => prev.filter((u) => u.uid !== user.uid));
    });

    // Auto-reconnect on connection state changes
    client.on("connection-state-change", (cur, _prev, reason) => {
      if (cur === "DISCONNECTED" && reason !== "LEAVE") {
        setError("انقطع الاتصال بالبث. يرجى إعادة المحاولة.");
      }
    });

    return () => {
      client.removeAllListeners();
    };
  }, []);

  const refreshCameras = useCallback(async () => {
    try {
      const devices = await AgoraRTC.getCameras();
      const list: CameraInfo[] = devices.map((d) => ({
        deviceId: d.deviceId,
        label: d.label || "كاميرا",
        facing: detectFacing(d.label ?? ""),
      }));
      setCameras(list);
    } catch {
      /* permission not granted yet */
    }
  }, []);

  const startStream = useCallback(
    async (channelName: string) => {
      const client = clientRef.current;
      if (!client) {
        setError("فشل تهيئة عميل البث");
        setStatus("error");
        return;
      }
      if (!appId) {
        setError("لم يتم ضبط مفتاح Agora. تأكد من إضافة AGORA_APP_ID في Secrets.");
        setStatus("error");
        return;
      }

      setStatus("joining");
      setError(null);

      try {
        // Generate a random numeric uid (required by Agora)
        const uid = Math.floor(Math.random() * 1_000_000) + 1;

        // Fetch dynamic token if provider given, otherwise try token-less join
        let token: string | null = null;
        let useAppId = appId;
        if (tokenProvider) {
          const result = await tokenProvider({
            channelName,
            uid,
            role: "host",
          });
          token = result.token;
          useAppId = result.appId;
        }

        // Join channel with token (or null for App-ID-only mode)
        await client.join(useAppId, channelName, token, uid);

        // Enumerate cameras
        const devices = await AgoraRTC.getCameras();
        const list: CameraInfo[] = devices.map((d) => ({
          deviceId: d.deviceId,
          label: d.label || "كاميرا",
          facing: detectFacing(d.label ?? ""),
        }));
        setCameras(list);

        // Pick back camera on mobile, first otherwise
        let chosenId: string | undefined;
        if (isMobile()) {
          const back = list.find((c) => c.facing === "back");
          chosenId = back?.deviceId ?? list[0]?.deviceId;
        } else {
          chosenId = list[0]?.deviceId;
        }
        setCurrentCameraId(chosenId ?? null);

        // Create audio + video tracks
        const audioTrack = await AgoraRTC.createMicrophoneAudioTrack({
          encoderConfig: "music_standard",
        });
        const videoTrack = await AgoraRTC.createCameraVideoTrack({
          cameraId: chosenId,
          encoderConfig: {
            width: 1280,
            height: 720,
            frameRate: 24,
            bitrateMin: 800,
            bitrateMax: 2000,
          },
          optimizationMode: "detail",
        });

        audioTrackRef.current = audioTrack;
        videoTrackRef.current = videoTrack;

        // Publish tracks
        await client.publish([audioTrack, videoTrack]);

        setLocalAudioTrack(audioTrack);
        setLocalVideoTrack(videoTrack);
        setIsMicMuted(false);
        setIsCamOff(false);
        setStatus("live");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "فشل الاتصال بخادم البث";
        // Friendly message for certificate error
        if (msg.includes("dynamic use static key") || msg.includes("CAN_NOT_GET_GATEWAY")) {
          setError(
            "إعدادات مشروع Agora تتطلب رمز تحقق (Token). يجب تعطيل App Certificate في لوحة Agora لاستخدام App ID فقط."
          );
        } else if (msg.includes("PERMISSION_DENIED") || msg.includes("NotAllowed")) {
          setError("تم رفض الوصول للكاميرا/الميكروفون. يرجى السماح من إعدادات المتصفح.");
        } else {
          setError(msg);
        }
        setStatus("error");
        // Cleanup any partial tracks
        try {
          videoTrackRef.current?.close();
          audioTrackRef.current?.close();
        } catch {
          /* ignore */
        }
        videoTrackRef.current = null;
        audioTrackRef.current = null;
        try {
          await client.leave();
        } catch {
          /* ignore */
        }
      }
    },
    [appId, tokenProvider]
  );

  const joinAsViewer = useCallback(
    async (channelName: string) => {
      const client = clientRef.current;
      if (!client || !appId) {
        setError("لم يتم ضبط مفتاح Agora.");
        setStatus("error");
        return;
      }
      setStatus("joining");
      setError(null);
      try {
        const uid = Math.floor(Math.random() * 1_000_000) + 1;
        let token: string | null = null;
        let useAppId = appId;
        if (tokenProvider) {
          const result = await tokenProvider({
            channelName,
            uid,
            role: "audience",
          });
          token = result.token;
          useAppId = result.appId;
        }
        await client.join(useAppId, channelName, token, uid);
        setStatus("live");
      } catch (err) {
        const msg = err instanceof Error ? err.message : "فشل الاتصال بالبث";
        setError(msg);
        setStatus("error");
      }
    },
    [appId, tokenProvider]
  );

  const stopStream = useCallback(async () => {
    const client = clientRef.current;
    try {
      // Unpublish first
      if (client && videoTrackRef.current && audioTrackRef.current) {
        try {
          await client.unpublish([audioTrackRef.current, videoTrackRef.current]);
        } catch {
          /* ignore */
        }
      }
      // Stop + close tracks
      try {
        videoTrackRef.current?.stop();
        videoTrackRef.current?.close();
      } catch {
        /* ignore */
      }
      try {
        audioTrackRef.current?.stop();
        audioTrackRef.current?.close();
      } catch {
        /* ignore */
      }
      videoTrackRef.current = null;
      audioTrackRef.current = null;

      // Leave channel
      if (client) {
        try {
          await client.leave();
        } catch {
          /* ignore */
        }
      }
    } finally {
      setLocalVideoTrack(null);
      setLocalAudioTrack(null);
      setRemoteUsers([]);
      setIsMicMuted(false);
      setIsCamOff(false);
      setStatus("ended");
    }
  }, []);

  const toggleMic = useCallback(async () => {
    const track = audioTrackRef.current;
    if (!track) return;
    const newMuted = !isMicMuted;
    try {
      await track.setMuted(newMuted);
      setIsMicMuted(newMuted);
    } catch {
      /* ignore */
    }
  }, [isMicMuted]);

  const toggleCam = useCallback(async () => {
    const track = videoTrackRef.current;
    if (!track) return;
    const newOff = !isCamOff;
    try {
      await track.setMuted(newOff);
      setIsCamOff(newOff);
    } catch {
      /* ignore */
    }
  }, [isCamOff]);

  const switchCamera = useCallback(
    async (deviceId?: string) => {
      const track = videoTrackRef.current;
      if (!track) return;
      try {
        // If no specific deviceId, cycle to the next camera
        let target = deviceId;
        if (!target) {
          const devices = await AgoraRTC.getCameras();
          if (devices.length < 2) return;
          const idx = devices.findIndex((d) => d.deviceId === currentCameraId);
          const next = devices[(idx + 1) % devices.length];
          target = next?.deviceId;
        }
        if (!target) return;
        await track.setDevice(target);
        setCurrentCameraId(target);
      } catch {
        /* ignore */
      }
    },
    [currentCameraId]
  );

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      try {
        videoTrackRef.current?.stop();
        videoTrackRef.current?.close();
        audioTrackRef.current?.stop();
        audioTrackRef.current?.close();
        void clientRef.current?.leave();
      } catch {
        /* ignore */
      }
    };
  }, []);

  return {
    localVideoTrack,
    localAudioTrack,
    remoteUsers,
    status,
    isMicMuted,
    isCamOff,
    error,
    cameras,
    currentCameraId,
    startStream,
    joinAsViewer,
    stopStream,
    toggleMic,
    toggleCam,
    switchCamera,
    refreshCameras,
  };
}
