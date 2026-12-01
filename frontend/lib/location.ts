export const LIVE_ADDRESS_STORAGE_KEY = "skyb_live_address";
export const PINCODE_STORAGE_KEY = "skyb_pincode";

export interface LiveAddress {
  pincode: string;
  city: string;
  state: string;
  streetAddress: string;
  formattedAddress: string;
  lat: number;
  lon: number;
  updatedAt: string;
}

export function getStoredLiveAddress(): LiveAddress | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(LIVE_ADDRESS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    return parsed as LiveAddress;
  } catch {
    return null;
  }
}

export function clearStoredLiveAddress(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(LIVE_ADDRESS_STORAGE_KEY);
    window.dispatchEvent(new Event("skyb-location-updated"));
  } catch {
    // ignore storage errors
  }
}

export async function detectLiveAddress(): Promise<LiveAddress> {
  if (typeof window === "undefined" || !("geolocation" in navigator)) {
    throw new Error("Location detection is not supported by this browser. Please enter your PIN code manually.");
  }

  const coords = await new Promise<GeolocationCoordinates>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(pos.coords),
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error("Location permission denied. Please allow location access or enter your PIN code manually."));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error("Location request timed out. Please try again or enter your PIN code manually."));
        } else {
          reject(new Error("Unable to detect your current location. Please enter your PIN code manually."));
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 60000,
      }
    );
  });

  const lat = coords.latitude;
  const lon = coords.longitude;
  const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
    lat
  )}&lon=${encodeURIComponent(lon)}`;

  const res = await fetch(url, {
    headers: {
      "Accept-Language": "en",
    },
  });

  if (!res.ok) {
    throw new Error("Could not look up your address from coordinates. Please enter your PIN code manually.");
  }

  const data = await res.json();
  const addr = data?.address || {};

  const rawPostcode = String(addr.postcode || "").replace(/\D/g, "");
  const pincode = rawPostcode.length >= 6 ? rawPostcode.slice(0, 6) : rawPostcode;
  const city = String(
    addr.city || addr.town || addr.village || addr.state_district || addr.county || ""
  ).trim();
  const state = String(addr.state || "").trim();
  const streetParts = [addr.house_number, addr.road, addr.neighbourhood, addr.suburb]
    .map((x) => (x ? String(x).trim() : ""))
    .filter(Boolean);
  const streetAddress = streetParts.join(", ");

  const formattedParts = [streetAddress, city, state, pincode].filter(Boolean);
  const formattedAddress = formattedParts.join(", ") || String(data?.display_name || "");

  const result: LiveAddress = {
    pincode,
    city,
    state,
    streetAddress,
    formattedAddress,
    lat,
    lon,
    updatedAt: new Date().toISOString(),
  };

  try {
    localStorage.setItem(LIVE_ADDRESS_STORAGE_KEY, JSON.stringify(result));
    if (/^\d{6}$/.test(pincode)) {
      localStorage.setItem(PINCODE_STORAGE_KEY, pincode);
    }
    window.dispatchEvent(new Event("skyb-location-updated"));
  } catch {
    // ignore storage errors
  }

  return result;
}
