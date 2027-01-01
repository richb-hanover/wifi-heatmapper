/**
 * catalogs.ts - the languages the app has. To add one: put its file in
 * locales/, import it here and add a row. The picker in Settings appears
 * once there is more than one.
 */
import en from "../../../locales/en.json" with { type: "json" };
import fr from "../../../locales/fr.json" with { type: "json" };
import zhCN from "../../../locales/zh-CN.json" with { type: "json" };
import {
  formatMessage,
  formatParts,
  type Catalog,
  type MessagePart,
  type Params,
} from "./format";
import { DEFAULT_LOCALE } from "./locale";
import { PSEUDO_LOCALE, pseudoCatalog } from "./pseudo";

/** Every key of locales/en.json; a call with any other doesn't compile. */
export type MessageKey = keyof typeof en;
export type Translate = (key: MessageKey, params?: Params) => string;

/** `name` is the language's name in that language. */
export const LANGUAGES: Record<string, { name: string; catalog: Catalog }> = {
  en: { name: "English", catalog: en },
  fr: { name: "Français", catalog: fr },
  "zh-CN": { name: "简体中文", catalog: zhCN },
};
// `npm run dev:pseudo` only: production builds drop this and pseudo.ts
if (
  process.env.NODE_ENV !== "production" &&
  process.env.NEXT_PUBLIC_PSEUDO_LOCALE === "1"
) {
  LANGUAGES[PSEUDO_LOCALE] = { name: "Pseudo", catalog: pseudoCatalog(en) };
}
export const LOCALES = Object.keys(LANGUAGES);

function languageOf(locale: string) {
  const known = Object.hasOwn(LANGUAGES, locale) ? locale : DEFAULT_LOCALE;
  return { locale: known, catalog: LANGUAGES[known].catalog, fallback: en };
}

/** The t() of one language; English for a language the app doesn't have. */
export function translator(locale: string): Translate {
  const language = languageOf(locale);
  let t = translators.get(language.locale);
  if (!t) {
    t = (key, params) => formatMessage(language, key, params);
    translators.set(language.locale, t);
  }
  return t;
}
// The same function for the same language: effects and memos depend on it
const translators = new Map<string, Translate>();

/** The same for messages with <tag>...</tag> parts (see T in client.tsx). */
export const messageParts = (
  locale: string,
  key: MessageKey,
  params?: Params,
): MessagePart[] => formatParts(languageOf(locale), key, params);

/** English, for what stays in English (logs, the MCP server). */
export const english = translator(DEFAULT_LOCALE);
