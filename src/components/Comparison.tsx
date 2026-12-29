import { AlertDialogModal } from "@/components/AlertDialogModal";
import { useSettings } from "@/components/GlobalSettings";
import { Button } from "@/components/ui/button";
import { compareReadings } from "@/lib/comparison";
import { useLocale, useT } from "@/lib/i18n/client";

/** Starts a comparison, next to "What this shows". */
export function StartComparison() {
  const t = useT();
  const { settings, surveyPointActions } = useSettings();
  const points = settings.surveyPoints;
  if (points.length === 0 || points.some((p) => p.before)) return null;
  return (
    <section
      aria-label={t("comparison.title")}
      className="max-w-80 space-y-1.5"
      data-testid="comparison-start"
    >
      <h2 className="text-sm font-medium">{t("comparison.title")}</h2>
      <p className="text-xs text-muted-foreground">{t("comparison.intro")}</p>
      <Button
        variant="outline"
        size="sm"
        onClick={() => surveyPointActions.compare(true)}
        data-testid="comparison-keep"
      >
        {t("comparison.keep")}
      </Button>
    </section>
  );
}

/** What changed since the readings were kept, above the heat maps. */
export function ComparisonResult() {
  const t = useT();
  const { settings, surveyPointActions } = useSettings();
  const locale = useLocale();
  if (!settings.surveyPoints.some((p) => p.before)) return null;
  const result = compareReadings(settings.surveyPoints, t, locale);
  return (
    <section
      aria-label={t("comparison.title")}
      className="space-y-1 text-sm"
      data-testid="comparison"
    >
      <h2 className="font-medium">{t("comparison.title")}</h2>
      {result && (
        <p className="max-w-prose">
          {t("comparison.progress", {
            again: result.again,
            count: result.kept,
          })}
          {result.again < result.kept && ` ${t("comparison.howTo")}`}
        </p>
      )}
      {result?.findings.map((text) => (
        <p key={text} className="max-w-prose wrap-break-word">
          {text}
        </p>
      ))}
      <AlertDialogModal
        title={t("comparison.endTitle")}
        description={t("comparison.endBody")}
        onConfirm={() => surveyPointActions.compare(false)}
        onCancel={() => {}}
        confirmLabel={t("comparison.end")}
        destructive
      >
        <Button variant="outline" size="sm" data-testid="comparison-end">
          {t("comparison.end")}
        </Button>
      </AlertDialogModal>
    </section>
  );
}
