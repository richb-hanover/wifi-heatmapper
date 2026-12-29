import type { Metadata } from "next";

import "./globals.css";
import { SettingsProvider } from "@/components/GlobalSettings";
import { Toaster } from "@/components/ui/toaster";
import { translator } from "@/lib/i18n/catalogs";
import { LocaleProvider } from "@/lib/i18n/client";
import { chosenLocale, requestLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await requestLocale());
  return {
    title: "WiFi Heatmapper",
    description: t("app.description"),
    icons: { icon: "/favicon.ico" },
  };
}

/**
 * Applies the saved theme before first paint so there is no flash.
 * "system" (the default) follows the OS setting.
 */
const themeScript = `(function(){try{var t=localStorage.getItem("wifi-heatmapper-theme");var d=t==="dark"||((!t||t==="system")&&window.matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d);}catch(e){}})();`;

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await requestLocale();
  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <LocaleProvider locale={locale} chosen={await chosenLocale()}>
          <SettingsProvider>{children}</SettingsProvider>
          <Toaster />
        </LocaleProvider>
      </body>
    </html>
  );
}
