"use client";
/**
 * client.tsx - the page's language, for components and browser code. The
 * server picks it (layout.tsx) and choosing another reloads the page, so it
 * never changes while a page is open.
 */
import { createContext, Fragment, ReactNode, useContext } from "react";
import { messageParts, translator, type MessageKey } from "./catalogs";
import type { Params } from "./format";
import { DEFAULT_LOCALE, intlLocale } from "./locale";
import { tell, type MessageRefs } from "./say";

const LocaleContext = createContext(DEFAULT_LOCALE);
const ChosenContext = createContext<string | null>(null);

export function LocaleProvider({
  locale,
  chosen,
  children,
}: {
  locale: string;
  /** the language picked in Settings; null: the system's */
  chosen: string | null;
  children: ReactNode;
}) {
  return (
    <LocaleContext value={locale}>
      <ChosenContext value={chosen}>{children}</ChosenContext>
    </LocaleContext>
  );
}

export const useLocale = () => useContext(LocaleContext);
export const useChosenLocale = () => useContext(ChosenContext);

/** t() in a component. */
export const useT = () => translator(useLocale());

/** The locale for toLocaleString() and friends. */
export const useDateLocale = () => intlLocale(useLocale());

/** t() in browser code outside components: event handlers, requests. */
export const pageT = () =>
  translator(
    typeof document === "undefined"
      ? DEFAULT_LOCALE
      : document.documentElement.lang,
  );

/** The error of an API answer in the page's language, or null. */
export function serverError(body: unknown): string | null {
  const { error, refs } = (body ?? {}) as {
    error?: unknown;
    refs?: MessageRefs;
  };
  return typeof error === "string" ? tell(pageT(), error, refs) : null;
}

/** A message with links or code in it: `tags` draws each <tag>...</tag>. */
export function T({
  k,
  params,
  tags,
}: {
  k: MessageKey;
  params?: Params;
  tags: Record<string, (text: string) => ReactNode>;
}) {
  return messageParts(useLocale(), k, params).map((part, i) => (
    <Fragment key={i}>
      {part.tag && tags[part.tag] ? tags[part.tag](part.text) : part.text}
    </Fragment>
  ));
}
