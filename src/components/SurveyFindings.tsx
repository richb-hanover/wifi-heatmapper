import { useSettings } from "@/components/GlobalSettings";
import { withMarkerNames } from "@/lib/access-points";
import { SITE_URL } from "@/lib/diagnostics";
import { DEFAULT_THRESHOLDS, surveyFindings } from "@/lib/survey-findings";
import { useT } from "@/lib/i18n/client";

/** "What this shows": the survey's findings in words, above the heat maps. */
export function SurveyFindings() {
  const t = useT();
  const { settings } = useSettings();
  const findings = surveyFindings(
    settings.surveyPoints,
    withMarkerNames(settings.apMapping, settings.accessPoints),
    DEFAULT_THRESHOLDS,
    t,
  );
  if (findings.length === 0) return null;
  return (
    <section
      aria-label={t("finding.title")}
      className="space-y-1 text-sm"
      data-testid="survey-findings"
    >
      <h2 className="font-medium">{t("finding.title")}</h2>
      {findings.map((f) => (
        <p key={f.kind} className="max-w-prose wrap-break-word">
          {f.text}
        </p>
      ))}
      {findings.some((f) => f.kind !== "none") && (
        <a
          href={`${SITE_URL}/docs/getting-started#weak-or-slow-spots`}
          target="_blank"
          rel="noreferrer"
          className="prose-link"
        >
          {t("finding.help")}
        </a>
      )}
    </section>
  );
}
