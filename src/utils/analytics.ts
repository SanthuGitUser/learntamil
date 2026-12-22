/**
 * Privacy-friendly page-view analytics via GoatCounter (no cookies, no
 * personal data). Off unless VITE_GOATCOUNTER_URL is set at build time,
 * e.g. https://learntamil.goatcounter.com/count
 */
const ENDPOINT = import.meta.env.VITE_GOATCOUNTER_URL as string | undefined;

type GoatCounter = {
  count: (opts: { path: string; title?: string }) => void;
  no_onload?: boolean;
};

declare global {
  interface Window {
    goatcounter?: GoatCounter;
  }
}

let loaded: Promise<void> | undefined;

function load(): Promise<void> {
  if (!ENDPOINT || typeof document === "undefined") return Promise.resolve();
  if (!loaded) {
    // The app counts page views itself on route changes.
    window.goatcounter = { no_onload: true } as GoatCounter;
    loaded = new Promise((resolve) => {
      const s = document.createElement("script");
      s.async = true;
      s.src = "https://gc.zgo.at/count.js";
      s.dataset.goatcounter = ENDPOINT;
      s.onload = () => resolve();
      s.onerror = () => resolve();
      document.head.appendChild(s);
    });
  }
  return loaded;
}

export const analyticsEnabled = Boolean(ENDPOINT);

/** Count one page view; path is relative to the app (no base prefix). */
export function trackPageView(path: string): void {
  if (!ENDPOINT || navigator.doNotTrack === "1") return;
  void load().then(() => window.goatcounter?.count?.({ path, title: document.title }));
}
