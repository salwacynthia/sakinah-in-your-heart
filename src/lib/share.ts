export interface ShareableGuidance {
  ayat: string;
  ayatReference: string;
  bengaliTranslation: string;
  reflection: string;
  hadithBengali: string;
  hadithNarrator: string;
  hadithSource: string;
}

/** Public address of the app, put into every share so the reader can open it. */
export function appUrl(): string {
  const configured = import.meta.env.VITE_SITE_URL as string | undefined;
  if (configured) return configured.replace(/\/$/, "");
  return typeof window !== "undefined" ? window.location.origin : "https://sakinah-in-your-heart.app";
}

/** The text that goes into a share. Ends with the link so the reader can get the app. */
export function buildShareText(r: ShareableGuidance, url: string): string {
  const lines = [`📖 ${r.ayatReference}`, `"${r.ayat}"`, "", `↳ ${r.bengaliTranslation}`, "", `✦ ${r.reflection}`];
  if (r.hadithBengali) {
    lines.push("", `🕌 Hadith (${r.hadithSource || "Sahih"})`, r.hadithBengali, `— ${r.hadithNarrator || ""}`);
  }
  lines.push("", `Find your own peace with Sakinah: ${url}`);
  return lines.join("\n");
}

/** Short version for places with small limits (Facebook quote, WhatsApp). */
export function buildShortText(r: ShareableGuidance, url: string): string {
  const reflection = r.reflection.length > 220 ? `${r.reflection.slice(0, 217).trimEnd()}…` : r.reflection;
  return `📖 ${r.ayatReference}\n✦ ${reflection}\n\nSakinah: ${url}`;
}

export function facebookShareUrl(url: string, quote: string): string {
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(quote)}`;
}

export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
