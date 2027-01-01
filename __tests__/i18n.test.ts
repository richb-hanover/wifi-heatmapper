import { describe, expect, it } from "vitest";
import { formatMessage, formatParts, type Catalog } from "@/lib/i18n/format";
import { intlLocale, matchLocale, resolveLocale } from "@/lib/i18n/locale";

const en: Catalog = {
  hello: "Hello {name}",
  points: { one: "{count} point", other: "{count} points" },
  onlyEnglish: "Only {n} in English",
};

describe("formatMessage", () => {
  const say = (
    key: string,
    params?: Record<string, string | number>,
    catalog: Catalog = en,
    locale = "en",
  ) => formatMessage({ locale, catalog, fallback: en }, key, params);

  it("fills named placeholders", () => {
    expect(say("hello", { name: "Hall" })).toBe("Hello Hall");
  });

  it("does not expand placeholders inside a value", () => {
    expect(say("hello", { name: "{name} $& {count}" })).toBe(
      "Hello {name} $& {count}",
    );
  });

  it("leaves an unknown placeholder visible", () => {
    expect(say("hello")).toBe("Hello {name}");
  });

  it("picks the plural form, 0 and 1 included", () => {
    expect([0, 1, 2].map((count) => say("points", { count }))).toEqual([
      "0 points",
      "1 point",
      "2 points",
    ]);
  });

  it("writes English numbers as before, without grouping", () => {
    expect(say("points", { count: 1234 })).toBe("1234 points");
  });

  it("uses the language's own plural categories", () => {
    const cs: Catalog = {
      points: {
        one: "{count} bod",
        few: "{count} body",
        other: "{count} bodů",
      },
    };
    expect(
      [1, 3, 5].map((count) => say("points", { count }, cs, "cs")),
    ).toEqual(["1 bod", "3 body", "5 bodů"]);
  });

  it("falls back to English text with English plural rules", () => {
    expect(say("points", { count: 0 }, {}, "fr")).toBe("0 points");
    expect(say("onlyEnglish", { n: 1.5 }, {}, "de")).toBe(
      "Only 1.5 in English",
    );
  });

  it("shows the key when no language has it", () => {
    expect(say("no.such.key")).toBe("no.such.key");
    expect(say("toString")).toBe("toString");
  });
});

describe("formatParts", () => {
  it("splits at tags and never reads a value as one", () => {
    const catalog: Catalog = { m: "Open <link>{name}</link>, {name}." };
    expect(
      formatParts({ locale: "en", catalog, fallback: {} }, "m", {
        name: "<link>x</link>",
      }),
    ).toEqual([
      { tag: null, text: "Open " },
      { tag: "link", text: "<link>x</link>" },
      { tag: null, text: ", <link>x</link>." },
    ]);
  });
});

describe("locale choice", () => {
  const available = ["en", "de", "pt-BR", "zh-CN"];

  it("matches exactly, then by language", () => {
    expect(matchLocale("pt-br", available)).toBe("pt-BR");
    expect(matchLocale("de-AT", available)).toBe("de");
    expect(matchLocale("de_DE.UTF-8", available)).toBe("de");
    expect(matchLocale("fr-FR", available)).toBeNull();
  });

  it("does not give Traditional Chinese readers Simplified", () => {
    expect(matchLocale("zh-Hans-CN", available)).toBe("zh-CN");
    expect(matchLocale("zh-TW", available)).toBeNull();
    expect(matchLocale("zh-Hant-HK", available)).toBeNull();
  });

  it("saved choice, then the OS, then the browser, then English", () => {
    const accept = "fr-FR,fr;q=0.9,de;q=0.8";
    expect(resolveLocale({ saved: "pt-BR", os: "de", accept }, available)).toBe(
      "pt-BR",
    );
    expect(resolveLocale({ saved: "xx", os: "de-DE", accept }, available)).toBe(
      "de",
    );
    expect(resolveLocale({ accept }, available)).toBe("de");
    // the desktop app knows the OS language: its webview is not asked
    expect(resolveLocale({ os: "fr-FR", accept }, available)).toBe("en");
    expect(resolveLocale({ os: "fr-FR,de-DE" }, available)).toBe("de");
    expect(resolveLocale({ os: "fr-FR,en-US,de-DE" }, available)).toBe("en");
    expect(resolveLocale({}, available)).toBe("en");
  });

  it("reads Accept-Language by weight and skips q=0", () => {
    expect(
      resolveLocale({ accept: "de;q=0.2, pt-BR;q=0.9, zh-CN;q=0" }, available),
    ).toBe("pt-BR");
  });

  it("English keeps the system's date format; others use their own", () => {
    expect(intlLocale("en", "de-DE")).toBeUndefined();
    expect(intlLocale("de", "de-AT")).toBe("de-AT");
    expect(intlLocale("de", "en-US")).toBe("de");
  });
});
