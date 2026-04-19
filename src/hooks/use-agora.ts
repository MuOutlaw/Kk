import { useEffect, useRef, useState, useCallback } from "react";
import AgoraRTC from "agora-rtc-sdk-ng";
import type {
  IAgoraRTCClient,
  ICameraVideoTrack,
  IMicrophoneAudioTrack,
  IAgoraRTCRemoteUser,
} from "agora-rtc-sdk-ng";

// Agora App ID — stored as env var, falls back to placeholder for demo
const APP_ID = import.meta.env.VITE_AGORA_APP_ID as string | undefined;

export type StreamRole = "host" | "audience";

export interface UseAgoraReturn {
  localVideoTrack: ICameraVideoTrack | null;
  localAudioTrack: IMicrophoneAudioTrack | null;
  remoteUsers: IAgoraRTCRemoteUser[];
  isJoined: boolean;
  isMicMuted: boolean;
  isCamOff: boolean;
  isLoading: boolean;
  error: string | null;
  joinAsHost: (channelName: string) => Promise<void>;
  joinAsAudience: (channelName: string) => Promise<void>;
  leave: () => Promise<void>;
  toggleMic: () => Promise<void>;
  toggleCam: () => Promise<void>;
}

export function useAgora(): UseAgoraReturn {
  const clientRef = useRef<IAgoraRTCClient | null>(null);
  const [localVideoTrack, setLocalVideoTrack] = useState<ICameraVideoTrack | null>(null);
  const [localAudioTrack, setLocalAudioTrack] = useState<IMicrophoneAudioTrack | null>(null);
  const [remoteUsers, setRemoteUsers] = useState<IAgoraRTCRemoteUser[]>([]);
  const [isJoined, setIsJoined] = useState(false);
  const [isMicMuted, setIsMicMuted] = useState(false);
  const [isCamOff, setIsCamOff] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialize client once
  useEffect(() => {
    const client = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
    clientRef.current = client;

    client.on("user-published", async (user, mediaType) => {
      await client.subscribe(user, mediaType);
      setRemoteUsers((prev) => {
        const filtered = prev.filter((u) => u.uid !== user.uid);
        return [...filtered, user];
      });
    });

    client.on("user-unpublished", (user) => {
      setRemoteUsers((prev) => prev.filter((u) => u.uid !== user.uid));
    });

    client.on("user-left", (user) => {
      setRemoteUsers((prev) => prev.filter((u) => u.uid !== user.uid));
    });

    return () => {
      client.removeAllListeners();
    };
  }, []);

  const joinAsHost = useCallback(async (channelName: string) => {
    const client = clientRef.current;
    if (!client || !APP_ID) {
      setError("VITE_AGORA_APP_ID غير مضبوط. أضفه في إعدادات المشروع (Secrets).");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await client.join(APP_ID, channelName, null, null);
      client.setClientRole("host");
      const [audio, video] = await AgoraRTC.createMicrophoneAndCameraTracks();
      await client.publish([audio, video]);
      setLocalAudioTrack(audio);
      setLocalVideoTrack(video);
      setIsJoined(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "فشل الاتصال بخادم البث";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const joinAsAudience = useCallback(async (channelName: string) => {
    const client = clientRef.current;
    if (!client || !APP_ID) {
      setError("VITE_AGORA_APP_ID غير مضبوط.");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await client.join(APP_ID, channelName, null, null);
      client.setClientRole("audience", { level: 2 });
      setIsJoined(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "فشل الاتصال بالبث";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const leave = useCallback(async () => {
    localVideoTrack?.stop();
    localVideoTrack?.close();
    localAudioTrack?.stop();
    localAudioTrack?.close();
    setLocalVideoTrack(null);
    setLocalAudioTrack(null);
    setRemoteUsers([]);
    await clientRef.current?.leave();
    setIsJoined(false);
    setIsMicMuted(false);
    setIsCamOff(false);
  }, [localVideoTrack, localAudioTrack]);

  const toggleMic = useCallback(async () => {
    if (!localAudioTrack) return;
    await localAudioTrack.setMuted(!isMicMuted);
    setIsMicMuted((v) => !v);
  }, [localAudioTrack, isMicMuted]);

  const toggleCam = useCallback(async () => {
    if (!localVideoTrack) return;
    await localVideoTrack.setMuted(!isCamOff);
    setIsCamOff((v) => !v);
  }, [localVideoTrack, isCamOff]);

  return {
    localVideoTrack,
    localAudioTrack,
    remoteUsers,
    isJoined,
    isMicMuted,
    isCamOff,
    isLoading,
    error,
    joinAsHost,
    joinAsAudience,
    leave,
    toggleMic,
    toggleCam,
  };
}
