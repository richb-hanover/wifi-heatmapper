/**
 * PUT /api/language { locale: "de" | null } - remember the language chosen
 * in Settings; null follows the system again. The server sets the cookie,
 * because WebKit forgets one set by a page's script after 7 days.
 */
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { readBody } from "@/lib/api-helpers";
import { LOCALES } from "@/lib/i18n/catalogs";
import { LOCALE_COOKIE } from "@/lib/i18n/locale";

export const dynamic = "force-dynamic";

const schema = z.strictObject({ locale: z.enum(LOCALES).nullable() });

export async function PUT(request: NextRequest) {
  const body = await readBody(request, schema);
  if (!body.ok) return body.response;
  const { locale } = body.data;
  const response = NextResponse.json({ locale });
  if (locale === null) response.cookies.delete(LOCALE_COOKIE);
  else {
    response.cookies.set(LOCALE_COOKIE, locale, {
      maxAge: 400 * 24 * 60 * 60, // the longest browsers keep one
      sameSite: "lax",
      httpOnly: true,
      path: "/",
    });
  }
  return response;
}
