import { useEffect, useRef, useState, useCallback } from "react";
import AgoraRTC from "agora-rtc-sdk-ng";
import type {
  IAgoraRTCClient,
  ICameraVideoTrack,
  IMicrophoneAudioTrack,
  IAgoraRTCRemoteUser,
} from "agora-rtc-sdk-ng";

// Agora App ID — passed in from caller (fetched from Convex backend secret)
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

export function useAgora(appId?: string | null): UseAgoraReturn {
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
    if (!client || !appId) {
      setError("لم يتم ضبط مفتاح Agora. تأكد من إضافة AGORA_APP_ID في Secrets.");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await client.join(appId, channelName, null, null);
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
  }, [appId]);

  const joinAsAudience = useCallback(async (channelName: string) => {
    const client = clientRef.current;
    if (!client || !appId) {
      setError("لم يتم ضبط مفتاح Agora.");
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      await client.join(appId, channelName, null, null);
      client.setClientRole("audience", { level: 2 });
      setIsJoined(true);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "فشل الاتصال بالبث";
      setError(msg);
    } finally {
      setIsLoading(false);
    }
  }, [appId]);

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
