export interface HeroMediaConfig {
  desktopVideoUrl: string;
  mobileVideoUrl: string;
  posterUrl: string;
  fallbackImageUrl: string;
}

export const HERO_MEDIA_STORAGE_KEY = "bijou-hero-media";

export const defaultHeroMedia: HeroMediaConfig = {
  desktopVideoUrl: process.env.NEXT_PUBLIC_HERO_VIDEO_URL ?? "",
  mobileVideoUrl: process.env.NEXT_PUBLIC_HERO_MOBILE_VIDEO_URL ?? "",
  posterUrl: process.env.NEXT_PUBLIC_HERO_POSTER_URL ?? "",
  fallbackImageUrl: process.env.NEXT_PUBLIC_HERO_FALLBACK_IMAGE_URL ?? "",
};

function readLocalOverride(): Partial<HeroMediaConfig> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(HERO_MEDIA_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as Partial<HeroMediaConfig>;
  } catch {
    return null;
  }
}

export async function loadHeroMediaConfig(): Promise<HeroMediaConfig> {
  let fileConfig: Partial<HeroMediaConfig> = {};
  try {
    const res = await fetch("/hero-media.json", { cache: "no-store" });
    if (res.ok) fileConfig = (await res.json()) as Partial<HeroMediaConfig>;
  } catch {
    // ignore
  }
  const local = readLocalOverride() ?? {};
  return {
    desktopVideoUrl: local.desktopVideoUrl || fileConfig.desktopVideoUrl || defaultHeroMedia.desktopVideoUrl,
    mobileVideoUrl: local.mobileVideoUrl || fileConfig.mobileVideoUrl || defaultHeroMedia.mobileVideoUrl,
    posterUrl: local.posterUrl || fileConfig.posterUrl || defaultHeroMedia.posterUrl,
    fallbackImageUrl: local.fallbackImageUrl || fileConfig.fallbackImageUrl || defaultHeroMedia.fallbackImageUrl,
  };
}

export function saveHeroMediaOverride(config: HeroMediaConfig) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(HERO_MEDIA_STORAGE_KEY, JSON.stringify(config));
}

export function clearHeroMediaOverride() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(HERO_MEDIA_STORAGE_KEY);
}
