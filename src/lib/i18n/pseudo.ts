/**
 * pseudo.ts - a made-up language for finding text that isn't in
 * locales/en.json and layouts that only fit English. `npm run dev:pseudo`
 * shows the app in it. Made from the English messages when the app starts,
 * so it is never out of date; not in production builds (catalogs.ts).
 */
import type { Catalog } from "./format";

export const PSEUDO_LOCALE = "en-XA";

const PLAIN = "ACDEGHIJKLNORSTUWYZacdeghijklnorstuwyz";
const ACCENTED = "ÅÇÐÉĜĤÎĴĶĻÑÖŔŠŢÛŴÝŽåçðéĝĥîĵķļñöŕšţûŵýž";
const FILLER = "one two three four five six seven eight nine ten ";
const KEEP = /(\{\w+\}|<\/?\w+>)/;

const accent = (text: string) =>
  text.replace(/[A-Za-z]/g, (c) => ACCENTED[PLAIN.indexOf(c)] ?? c);

/** "Save" -> "[Šåvé öñ]": accents, 40% more text, brackets around it. */
export function pseudoText(text: string): string {
  const parts = text.split(KEEP); // the odd ones are {placeholders} and <tags>
  const length = parts.filter((_, i) => i % 2 === 0).join("").length;
  const extra = Math.max(2, Math.round(length * 0.4));
  const filler = ` ${FILLER.repeat(Math.ceil(extra / FILLER.length))}`;
  const body = parts.map((part, i) => (i % 2 ? part : accent(part))).join("");
  return `[${body}${accent(filler.slice(0, extra).trimEnd().padEnd(extra, "~"))}]`;
}

export function pseudoCatalog(english: Catalog): Catalog {
  return Object.fromEntries(
    Object.entries(english).map(([key, message]) => [
      key,
      typeof message === "string"
        ? pseudoText(message)
        : (Object.fromEntries(
            Object.entries(message).map(([form, text]) => [
              form,
              pseudoText(text),
            ]),
          ) as Catalog[string]),
    ]),
  );
}
