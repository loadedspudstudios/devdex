// The only module allowed to touch window.__TAURI__ or browser-only APIs (CLAUDE.md rule 9).

type TauriWindow = Window & { __TAURI__?: { opener?: { openUrl(url: string): Promise<void> } } };

export function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export function isDesktop(): boolean {
  return isBrowser() && !!(window as TauriWindow).__TAURI__;
}

/** Open a link outside the app: system browser on desktop, new tab on web. */
export async function openExternal(url: string): Promise<void> {
  if (!/^https?:\/\//i.test(url)) return;
  const tauri = isBrowser() ? (window as TauriWindow).__TAURI__ : undefined;
  if (tauri?.opener) return tauri.opener.openUrl(url);
  if (isBrowser()) window.open(url, "_blank", "noopener,noreferrer");
}

export function currentOrigin(): string {
  return isBrowser() ? window.location.origin : "";
}

export function navigateTo(url: string): void {
  if (isBrowser()) window.location.assign(url);
}

const SFX: Record<string, string> = { click: "/sfx/click.wav", chime: "/sfx/chime.wav" };
const cache = new Map<string, HTMLAudioElement>();

/** Play a short UI sound. Callers check the user's sound preference first. */
export function playSound(name: keyof typeof SFX | string): void {
  if (!isBrowser() || typeof Audio === "undefined") return;
  const src = SFX[name];
  if (!src) return;
  let el = cache.get(src);
  if (!el) {
    el = new Audio(src);
    el.volume = 0.4;
    cache.set(src, el);
  }
  el.currentTime = 0;
  void el.play().catch(() => {});
}

export function prefersReducedMotion(): boolean {
  return isBrowser() && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export function setRootAttribute(name: string, value: string): void {
  if (isBrowser()) document.documentElement.setAttribute(name, value);
}

export function setRootStyle(name: string, value: string): void {
  if (isBrowser()) document.documentElement.style.setProperty(name, value);
}

export function readImageSize(file: File): Promise<{ width: number; height: number } | null> {
  if (!isBrowser() || typeof createImageBitmap === "undefined") return Promise.resolve(null);
  return createImageBitmap(file)
    .then((bmp) => {
      const size = { width: bmp.width, height: bmp.height };
      bmp.close();
      return size;
    })
    .catch(() => null);
}

export function storageGet(key: string): string | null {
  try {
    return isBrowser() ? window.localStorage.getItem(key) : null;
  } catch {
    return null;
  }
}

export function storageSet(key: string, value: string | null): void {
  try {
    if (!isBrowser()) return;
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* storage full or blocked */
  }
}

/** Subscribe to window keydown events. Returns an unsubscribe function. */
export function onWindowKeyDown(handler: (e: KeyboardEvent) => void): () => void {
  if (!isBrowser()) return () => {};
  window.addEventListener("keydown", handler);
  return () => window.removeEventListener("keydown", handler);
}

