export const MENU_ENTERED_KEY = "bijou_has_entered_menu";

export function hasEnteredMenu(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(MENU_ENTERED_KEY) === "1";
  } catch {
    return false;
  }
}

export function markMenuEntered(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MENU_ENTERED_KEY, "1");
  } catch {}
}
