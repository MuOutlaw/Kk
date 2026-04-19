import { useEffect, useRef } from "react";
import type { ICameraVideoTrack, IAgoraRTCRemoteUser } from "agora-rtc-sdk-ng";
import { cn } from "@/lib/utils.ts";

/* ── Local Camera ── */
export function LocalVideoPlayer({
  track,
  className,
}: {
  track: ICameraVideoTrack | null;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!track || !el) return;
    track.play(el);
    return () => {
      try {
        track.stop();
      } catch {
        // Agora may have already removed DOM nodes; safe to ignore
      }
    };
  }, [track]);

  return (
    <div
      ref={ref}
      className={cn("w-full h-full bg-black overflow-hidden", className)}
    />
  );
}

/* ── Remote User Video ── */
export function RemoteVideoPlayer({
  user,
  className,
}: {
  user: IAgoraRTCRemoteUser;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user.videoTrack || !ref.current) return;
    user.videoTrack.play(ref.current);
    return () => {
      try {
        user.videoTrack?.stop();
      } catch {
        // Agora may have already removed DOM nodes; safe to ignore
      }
    };
  }, [user.videoTrack]);

  // Play audio separately (no DOM element needed)
  useEffect(() => {
    if (!user.audioTrack) return;
    user.audioTrack.play();
    return () => {
      try {
        user.audioTrack?.stop();
      } catch {
        // Safe to ignore
      }
    };
  }, [user.audioTrack]);

  return (
    <div
      ref={ref}
      className={cn("w-full h-full bg-black overflow-hidden", className)}
    />
  );
}
