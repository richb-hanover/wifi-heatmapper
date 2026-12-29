import "server-only";
import { cookies, headers } from "next/headers";
import { LOCALES } from "./catalogs";
import { LOCALE_COOKIE, resolveLocale } from "./locale";

/** The language chosen in Settings, or null to follow the system. */
export async function chosenLocale(): Promise<string | null> {
  const saved = (await cookies()).get(LOCALE_COOKIE)?.value;
  return saved && LOCALES.includes(saved) ? saved : null;
}

/**
 * The language for this request. The desktop shell passes the operating
 * system's in WIFI_HEATMAPPER_LOCALE (desktop/src-tauri/src/main.rs).
 */
export async function requestLocale(): Promise<string> {
  return resolveLocale(
    {
      saved: (await chosenLocale()) ?? undefined,
      os: process.env.WIFI_HEATMAPPER_LOCALE,
      accept: (await headers()).get("accept-language"),
    },
    LOCALES,
  );
}
