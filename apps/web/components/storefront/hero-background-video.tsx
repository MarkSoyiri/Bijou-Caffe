"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { defaultHeroMedia, loadHeroMediaConfig, type HeroMediaConfig } from "@/lib/hero-media";
import { images } from "@/lib/images";

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);
  return reduced;
}

export function HeroBackgroundVideo() {
  const [config, setConfig] = useState<HeroMediaConfig>(defaultHeroMedia);
  const [isMobile, setIsMobile] = useState(false);
  const [ready, setReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const reducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  useEffect(() => {
    loadHeroMediaConfig().then(setConfig);
  }, []);

  const desktopVideo = config.desktopVideoUrl?.trim();
  const mobileVideo = config.mobileVideoUrl?.trim();
  const videoSrc = isMobile ? mobileVideo || desktopVideo : desktopVideo || mobileVideo;
  const poster = config.posterUrl?.trim() || config.fallbackImageUrl?.trim() || images.burgerClose;
  const showVideo = Boolean(videoSrc) && !reducedMotion;

  useEffect(() => {
    if (!showVideo) return;
    const video = videoRef.current;
    if (!video) return;
    const play = async () => {
      try {
        await video.play();
      } catch {
        // Autoplay may be blocked; poster/fallback remains visible.
      }
    };
    if (video.readyState >= 2) void play();
    else video.addEventListener("loadeddata", play, { once: true });
    return () => video.removeEventListener("loadeddata", play);
  }, [showVideo, videoSrc]);

  return (
    <div className="absolute inset-0 overflow-hidden bg-brand-black">
      <Image
        src={poster}
        alt=""
        fill
        priority
        sizes="100vw"
        className="object-cover"
        aria-hidden="true"
      />
      {showVideo && (
        <video
          ref={videoRef}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          poster={poster}
          onLoadedData={() => setReady(true)}
          aria-hidden="true"
        >
          <source src={videoSrc} />
        </video>
      )}
      <div className="absolute inset-0 bg-brand-black/45" />
      <div className="absolute inset-0 bg-gradient-to-r from-brand-black/70 via-brand-black/40 to-brand-black/20" />
      <div className="absolute inset-0 bg-gradient-to-t from-brand-black/55 via-transparent to-brand-black/20" />
    </div>
  );
}
