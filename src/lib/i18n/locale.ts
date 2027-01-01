/**
 * locale.ts - which language the app is shown in: the saved choice, then the
 * operating system's (the desktop shell passes it on) or the browser's, then
 * English. Pure functions.
 */
export const DEFAULT_LOCALE = "en";

/**
 * The language chosen in Settings. A cookie, because the desktop app's page
 * gets another port at each start: localStorage would be empty, while
 * cookies don't depend on the port.
 */
export const LOCALE_COOKIE = "wifi-heatmapper-locale";

/** "de_DE.UTF-8" (Linux) and "de-DE" as a canonical tag, or null. */
function parseTag(tag: string): Intl.Locale | null {
  try {
    return new Intl.Locale(
      tag
        .trim()
        .replace(/[.@].*$/, "")
        .replace(/_/g, "-"),
    );
  } catch {
    return null;
  }
}

/**
 * The available locale for a language tag: the same tag, else the same
 * language in the same script (zh-TW must not get Simplified Chinese).
 */
export function matchLocale(
  tag: string,
  available: readonly string[],
): string | null {
  const wanted = parseTag(tag);
  if (!wanted) return null;
  const exact = available.find(
    (a) => a.toLowerCase() === wanted.baseName.toLowerCase(),
  );
  if (exact) return exact;
  const full = wanted.maximize();
  return (
    available.find((a) => {
      const candidate = new Intl.Locale(a).maximize();
      return (
        candidate.language === full.language && candidate.script === full.script
      );
    }) ?? null
  );
}

/** The languages of an Accept-Language header, most wanted first. */
function acceptedTags(header: string): string[] {
  return header
    .split(",")
    .map((part) => {
      const [tag, ...options] = part.split(";").map((s) => s.trim());
      const q = options.find((o) => o.startsWith("q="));
      return { tag, weight: q ? Number(q.slice(2)) || 0 : 1 };
    })
    .filter(({ tag, weight }) => tag && weight > 0)
    .sort((a, b) => b.weight - a.weight)
    .map(({ tag }) => tag);
}

/** `os`: the system's languages, most wanted first, separated by commas. */
export function resolveLocale(
  from: { saved?: string; os?: string; accept?: string | null },
  available: readonly string[],
): string {
  if (from.saved && available.includes(from.saved)) return from.saved;
  // The desktop webview can report the wrong language, so when the shell
  // names the OS language the header isn't looked at
  const tags = from.os ? from.os.split(",") : acceptedTags(from.accept ?? "");
  for (const tag of tags) {
    const match = matchLocale(tag, available);
    if (match) return match;
  }
  return DEFAULT_LOCALE;
}

/**
 * The locale for dates. English keeps following the system's region
 * (undefined), as the app always has; another language uses the system's
 * regional variant of it if there is one, else its own.
 */
export function intlLocale(
  locale: string,
  system = new Intl.DateTimeFormat().resolvedOptions().locale,
): string | undefined {
  if (locale === DEFAULT_LOCALE) return undefined;
  return parseTag(system)?.language === new Intl.Locale(locale).language
    ? system
    : locale;
}
