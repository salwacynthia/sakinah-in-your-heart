import { describe, expect, it } from "vitest";
import { buildShareText, buildShortText, facebookShareUrl, whatsappShareUrl } from "./share";

const sample = {
  ayat: "Verily, with hardship comes ease.",
  ayatReference: "Quran 94:6",
  bengaliTranslation: "নিশ্চয়ই কষ্টের সাথে স্বস্তি আছে।",
  reflection: "A".repeat(300),
  hadithBengali: "",
  hadithNarrator: "",
  hadithSource: "",
};
const url = "https://sakinah-in-your-heart.app";

describe("share helpers", () => {
  it("always ends the full text with the app link", () => {
    expect(buildShareText(sample, url).endsWith(url)).toBe(true);
  });

  it("includes the hadith only when there is one", () => {
    expect(buildShareText(sample, url)).not.toContain("Hadith");
    expect(buildShareText({ ...sample, hadithBengali: "হাদিস", hadithSource: "Bukhari" }, url)).toContain("Hadith (Bukhari)");
  });

  it("shortens long reflections but keeps the link", () => {
    const short = buildShortText(sample, url);
    expect(short.length).toBeLessThan(400);
    expect(short).toContain("…");
    expect(short.endsWith(url)).toBe(true);
  });

  it("builds encoded share links", () => {
    const fb = facebookShareUrl(url, "a b&c");
    expect(fb).toContain("u=https%3A%2F%2Fsakinah-in-your-heart.app");
    expect(fb).toContain("quote=a%20b%26c");
    expect(whatsappShareUrl("hi there")).toBe("https://wa.me/?text=hi%20there");
  });
});
