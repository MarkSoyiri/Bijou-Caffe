/**
 * True only when the site is running as an installed app (home-screen icon,
 * standalone window). Regular browser tabs return false.
 */
export function isStandalonePwa() {
  if (typeof window === "undefined") return false;

  const matches = (query: string) => {
    try {
      return window.matchMedia?.(query).matches ?? false;
    } catch {
      return false;
    }
  };

  return (
    matches("(display-mode: standalone)") ||
    matches("(display-mode: fullscreen)") ||
    matches("(display-mode: minimal-ui)") ||
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}
