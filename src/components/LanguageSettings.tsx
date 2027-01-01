"use client";
import { useState } from "react";
import { toast } from "@/components/ui/use-toast";
import { LANGUAGES, LOCALES } from "@/lib/i18n/catalogs";
import { useChosenLocale, useT } from "@/lib/i18n/client";
import { FormRow, FormSection } from "./FormRow";

const SYSTEM = "";

async function saveLanguage(locale: string): Promise<boolean> {
  const res = await fetch("/api/language", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ locale: locale === SYSTEM ? null : locale }),
  }).catch(() => null);
  return res?.ok ?? false;
}

/**
 * Settings > Language. Hidden while the app has only one. Choosing another
 * reloads the page (unsaved changes are sent as it goes, GlobalSettings.tsx).
 */
export function LanguageSettings() {
  const t = useT();
  const chosen = useChosenLocale();
  const [value, setValue] = useState(chosen ?? SYSTEM);
  if (LOCALES.length < 2) return null;

  const choose = async (locale: string) => {
    setValue(locale);
    if (await saveLanguage(locale)) return window.location.reload();
    setValue(value);
    toast({
      variant: "destructive",
      title: t("language.failed"),
      description: t("error.noAnswer"),
    });
  };

  return (
    <FormSection title={t("language.title")} description={t("language.hint")}>
      <FormRow id="language" label={t("language.label")}>
        <select
          id="language"
          value={value}
          onChange={(e) => void choose(e.target.value)}
          data-testid="language-picker"
          className="h-9 w-full max-w-sm rounded-md border border-input bg-surface px-2 text-sm text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-background"
        >
          <option value={SYSTEM}>{t("language.system")}</option>
          {LOCALES.map((locale) => (
            <option key={locale} value={locale} lang={locale}>
              {LANGUAGES[locale].name}
            </option>
          ))}
        </select>
      </FormRow>
    </FormSection>
  );
}
