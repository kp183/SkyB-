/**
 * Helper to manage Recently Viewed product IDs in localStorage (max 20 items).
 */

const STORAGE_KEY = "skyb_recently_viewed";
const MAX_ITEMS = 20;

export function getRecentlyViewedIds(): number[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((id) => typeof id === "number");
    }
  } catch (err) {
    console.error("Failed to read recently viewed from localStorage", err);
  }
  return [];
}

export function trackRecentlyViewed(productId: number): void {
  if (typeof window === "undefined" || !productId) return;
  try {
    const existing = getRecentlyViewedIds();
    const filtered = existing.filter((id) => id !== productId);
    const updated = [productId, ...filtered].slice(0, MAX_ITEMS);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new Event("recently-viewed-updated"));
  } catch (err) {
    console.error("Failed to track recently viewed product", err);
  }
}

export function clearRecentlyViewed(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new Event("recently-viewed-updated"));
  } catch (err) {
    console.error("Failed to clear recently viewed products", err);
  }
}
