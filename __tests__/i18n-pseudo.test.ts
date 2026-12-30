import { describe, expect, it } from "vitest";
import en from "../locales/en.json";
import { LOCALES } from "@/lib/i18n/catalogs";
import { formatMessage, type Catalog } from "@/lib/i18n/format";
import { PSEUDO_LOCALE, pseudoCatalog, pseudoText } from "@/lib/i18n/pseudo";
import { checkCatalog } from "../scripts/check-i18n.mjs";

describe("the pseudo-locale", () => {
  it("accents and brackets the text, about 40% longer", () => {
    const text = pseudoText("Start a measurement now");
    expect(text).toMatch(/^\[Šţåŕţ å .*\]$/);
    const added = text.length - 2 - "Start a measurement now".length;
    expect(added / "Start a measurement now".length).toBeCloseTo(0.4, 1);
  });

  it("leaves placeholders and markup alone", () => {
    const text = pseudoText("Open <link>{name}</link> now");
    expect(text).toContain("<link>{name}</link>");
  });

  it("passes the same check a translation does", () => {
    expect(checkCatalog(PSEUDO_LOCALE, pseudoCatalog(en), en)).toEqual([]);
  });

  it("keeps plural forms", () => {
    const language = {
      locale: PSEUDO_LOCALE,
      catalog: pseudoCatalog(en as Catalog),
      fallback: {},
    };
    expect(formatMessage(language, "ap.points", { count: 1 })).toMatch(/^\[1 /);
  });

  it("is not a language of the app unless asked for", () => {
    expect(LOCALES).not.toContain(PSEUDO_LOCALE);
  });
});
