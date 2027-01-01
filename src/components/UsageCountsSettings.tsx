"use client";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/use-toast";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { FormSection } from "./FormRow";
import { useUsageCounts } from "@/hooks/useUsageCounts";
import { useAppStatus } from "@/hooks/useAppStatus";
import { SITE_URL } from "@/lib/diagnostics";
import {
  describeOffReason,
  isLockedOff,
  PRIVACY_DOC_PATH,
  TELEMETRY_ENV,
} from "@/lib/usage-counts";
import { T, useDateLocale, useT } from "@/lib/i18n/client";

const tags = {
  code: (text: string) => (
    <code className="rounded bg-muted px-1 py-0.5 font-mono text-xs">
      {text}
    </code>
  ),
  link: (text: string) => (
    <a
      href={`${SITE_URL}/${PRIVACY_DOC_PATH}`}
      target="_blank"
      rel="noreferrer"
      className="text-brand underline-offset-4 hover:underline"
      data-testid="usage-privacy-link"
    >
      {text}
    </a>
  ),
};

function formatTime(iso: string, locale: string | undefined): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString(locale);
}

/**
 * Settings > Usage counts: the toggle, why it is off and when the last
 * event went out, then two collapsed parts: why the app counts, and the
 * exact event (built by the server's own event builder).
 */
export function UsageCountsSettings() {
  const t = useT();
  const dateLocale = useDateLocale();
  const { info, setEnabled } = useUsageCounts();
  const status = useAppStatus();
  const locked = isLockedOff(info?.offReason ?? null);

  const toggle = async (on: boolean) => {
    if (!(await setEnabled(on))) {
      toast({
        variant: "destructive",
        title: t("usage.failed"),
        description: t("usage.failedBody"),
      });
    }
  };

  return (
    <FormSection title={t("usage.title")} description={t("usage.hint")}>
      <div className="flex items-start gap-3">
        <Switch
          id="usageCounts"
          checked={!!info?.enabled}
          disabled={!info || locked}
          onCheckedChange={toggle}
          data-testid="usage-toggle"
          aria-describedby="usage-status"
        />
        <div className="grid gap-0.5">
          <label htmlFor="usageCounts" className="text-sm font-medium">
            {t("usage.toggle")}
          </label>
          <p
            id="usage-status"
            className="text-xs text-muted-foreground"
            data-testid="usage-status"
          >
            {!info
              ? t("usage.checking")
              : info.offReason
                ? describeOffReason(info.offReason, {
                    desktopApp: status?.desktopApp,
                    t,
                  })
                : t("usage.on")}
          </p>
        </div>
      </div>

      {info && (
        <p
          className="text-sm text-muted-foreground"
          data-testid="usage-last-sent"
        >
          {info.lastSent
            ? t("usage.lastSent", {
                event: info.lastSent.event,
                time: formatTime(info.lastSent.at, dateLocale),
              })
            : t("usage.nothingSent")}
        </p>
      )}

      <Accordion type="multiple" className="max-w-[70ch]">
        <AccordionItem value="why">
          <AccordionTrigger
            className="py-2 text-sm font-medium"
            data-testid="usage-why-toggle"
          >
            {t("usage.why")}
          </AccordionTrigger>
          <AccordionContent className="leading-relaxed" data-testid="usage-why">
            {t("usage.whyBody")}
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="sent" className="border-b-0">
          <AccordionTrigger
            className="py-2 text-sm font-medium"
            data-testid="usage-sent-toggle"
          >
            {t("usage.sent")}
          </AccordionTrigger>
          <AccordionContent className="grid gap-3">
            {info && (
              <div className="grid gap-2">
                <p className="max-w-[70ch] text-sm text-muted-foreground">
                  <T k="usage.sentBody" tags={tags} />
                </p>
                <pre
                  className="max-h-80 overflow-auto whitespace-pre-wrap break-all rounded-md border bg-muted/40 p-3 font-mono text-xs"
                  data-testid="usage-sample"
                >
                  {`POST ${info.sample.endpoint}\n`}
                  {Object.entries(info.sample.headers)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join("\n")}
                  {`\n\n${JSON.stringify(info.sample.body, null, 2)}`}
                </pre>
              </div>
            )}

            <p className="max-w-[70ch] text-sm text-muted-foreground">
              <T
                k="usage.turnOff"
                params={{ variable: TELEMETRY_ENV }}
                tags={tags}
              />
            </p>
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </FormSection>
  );
}
