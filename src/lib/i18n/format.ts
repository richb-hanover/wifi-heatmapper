/**
 * format.ts - turns a message from locales/<code>.json into text. No
 * dependencies and no React, so the server, the browser and the tests share it.
 *
 * A message is a string with {named} placeholders, or an object of plural
 * forms ({ "one": ..., "other": ... }) picked by the `count` parameter.
 */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & {
  other: string;
};
export type Catalog = Record<string, string | PluralForms>;
/** A number shown with a fixed number of decimals: 312.10 */
export interface Decimal {
  value: number;
  digits: number;
}
export type Params = Record<string, string | number | Decimal>;

export interface Language {
  locale: string;
  catalog: Catalog;
  /** English: used for keys the catalog doesn't have */
  fallback: Catalog;
}

const own = (catalog: Catalog, key: string) =>
  Object.hasOwn(catalog, key) ? catalog[key] : undefined;

/** The message's text for these parameters, not filled in yet. */
function pick(language: Language, key: string, params: Params) {
  const translated = own(language.catalog, key);
  const message = translated ?? own(language.fallback, key) ?? key;
  // English text needs English plurals and numbers, whatever the UI language
  const locale = translated === undefined ? "en" : language.locale;
  const text =
    typeof message === "string"
      ? message
      : (message[new Intl.PluralRules(locale).select(Number(params.count))] ??
        message.other);
  return { text, locale };
}

function fill(text: string, params: Params, locale: string): string {
  return text.replace(/\{(\w+)\}/g, (placeholder, name: string) => {
    if (!Object.hasOwn(params, name)) return placeholder;
    const value = params[name];
    if (typeof value === "string") return value;
    return typeof value === "number"
      ? formatNumber(locale, value)
      : toFixedIn(locale, value.value, value.digits);
  });
}

/** The text of a message; the key itself if no language has it. */
export function formatMessage(
  language: Language,
  key: string,
  params: Params = {},
): string {
  const { text, locale } = pick(language, key, params);
  return fill(text, params, locale);
}

/** A piece of a message: plain text, or the text inside <tag>...</tag>. */
export interface MessagePart {
  tag: string | null;
  text: string;
}

/**
 * A message with <tag>...</tag> parts (a link, code), split at its tags.
 * Split before the values go in, so a value is never read as a tag.
 */
export function formatParts(
  language: Language,
  key: string,
  params: Params = {},
): MessagePart[] {
  const { text, locale } = pick(language, key, params);
  const parts: MessagePart[] = [];
  let end = 0;
  for (const match of text.matchAll(/<(\w+)>(.*?)<\/\1>/g)) {
    parts.push({ tag: null, text: text.slice(end, match.index) });
    parts.push({ tag: match[1], text: match[2] });
    end = match.index + match[0].length;
  }
  parts.push({ tag: null, text: text.slice(end) });
  return parts
    .filter((part) => part.text !== "")
    .map((part) => ({ ...part, text: fill(part.text, params, locale) }));
}

/** A number in the language's digits and decimal mark, never grouped. */
function formatNumber(locale: string, value: number): string {
  return new Intl.NumberFormat(locale, {
    useGrouping: false,
    maximumFractionDigits: 20,
  }).format(value);
}

/** toFixed() with the language's decimal mark; English is toFixed() itself. */
export function toFixedIn(
  locale: string,
  value: number,
  digits: number,
): string {
  const text = value.toFixed(digits);
  if (locale === "en" || !Number.isFinite(value)) return text;
  return new Intl.NumberFormat(locale, {
    useGrouping: false,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(Number(text));
}
