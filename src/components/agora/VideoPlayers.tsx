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
    if (!track || !ref.current) return;
    track.play(ref.current);
    return () => {
      track.stop();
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
      user.videoTrack?.stop();
    };
  }, [user.videoTrack]);

  // Play audio separately (no DOM element needed)
  useEffect(() => {
    if (!user.audioTrack) return;
    user.audioTrack.play();
    return () => {
      user.audioTrack?.stop();
    };
  }, [user.audioTrack]);

  return (
    <div
      ref={ref}
      className={cn("w-full h-full bg-black overflow-hidden", className)}
    />
  );
}
