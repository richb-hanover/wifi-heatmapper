"use client";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { Check, ChevronDown, Settings2, TriangleAlert } from "lucide-react";
import { useSettings } from "@/components/GlobalSettings";
import { ApChip } from "@/components/ApChip";
import FloorplanPicker from "@/components/MediaDropdown";
import { hasSpeedData, parseServerAddress } from "@/lib/measurement-mode";
import { withMarkerNames } from "@/lib/access-points";
import { apHues, apKeyFor, apNameFor } from "@/lib/apName";
import { SurveyPoint } from "@/lib/types";
import { cn, formatMacAddress, isNoSignal } from "@/lib/utils";
import { useDateLocale, useT } from "@/lib/i18n/client";
import type { TabId } from "./AppShell";

/** The time today, else the date and time (the year only if not this year). */
function measuredAt(ts: number, locale: string | undefined): string {
  const d = new Date(ts);
  const now = new Date();
  const time = d.toLocaleTimeString(locale, {
    hour: "2-digit",
    minute: "2-digit",
  });
  if (d.toDateString() === now.toDateString()) return time;
  const date = d.toLocaleDateString(locale, {
    day: "numeric",
    month: "short",
    ...(d.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  });
  return `${date}, ${time}`;
}

const itemClass =
  "flex cursor-pointer items-start gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden data-highlighted:bg-accent";

/**
 * The survey you are working on, above every tab: which floor plan (pick
 * or upload one here), how many points, what a click measures, and a
 * warning when speed results are going missing.
 */
export function SurveyBar({
  onNavigate,
}: {
  onNavigate: (tab: TabId) => void;
}) {
  const t = useT();
  const dateLocale = useDateLocale();
  const { settings, updateSettings, readNewSettingsFromFile, loading } =
    useSettings();
  const points = settings.surveyPoints;
  const enabled = points.filter((p) => p.isEnabled).length;
  const lastPoint = points.reduce<SurveyPoint | null>(
    (latest, p) => (!latest || p.timestamp > latest.timestamp ? p : latest),
    null,
  );
  const lastBssid = lastPoint?.wifiData.bssid;
  const apMapping = withMarkerNames(settings.apMapping, settings.accessPoints);
  const lastApName = apNameFor(lastBssid, apMapping);
  // Hues come from the whole survey, so the chip matches the points table.
  const lastApHue = apHues(
    points.map((p) => p.wifiData.bssid),
    apMapping,
  ).get(apKeyFor(lastBssid, apMapping));

  const speed = settings.measureSpeed;
  const serverSet = !!parseServerAddress(settings.iperfServerAdrs);
  const mode = speed
    ? serverSet
      ? t("mode.speedWithServer", { server: settings.iperfServerAdrs })
      : t("mode.speed")
    : t("mode.signal");
  // A survey that wants speed but whose newest point has none: say so, or
  // a whole survey can end up without speed data.
  const newest = points.reduce<(typeof points)[number] | null>(
    (m, p) => (!m || p.timestamp > m.timestamp ? p : m),
    null,
  );
  const speedProblem = !speed
    ? null
    : !serverSet
      ? t("surveyBar.noServer")
      : newest && !hasSpeedData(newest) && !isNoSignal(newest.wifiData)
        ? t("surveyBar.noSpeed")
        : null;

  const label = (text: string) => (
    <span className="text-sm text-muted-foreground">{text}</span>
  );

  return (
    <section
      aria-label={t("surveyBar.title")}
      className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3"
      data-testid="survey-bar"
    >
      <div
        className="flex min-w-0 flex-wrap items-center gap-2"
        data-testid="summary-floorplan"
      >
        {label(t("surveyBar.floorplan"))}
        {loading && !settings.floorplanImageName ? (
          <span className="text-sm">{t("common.loading")}</span>
        ) : (
          <FloorplanPicker
            value={settings.floorplanImageName}
            onChange={readNewSettingsFromFile}
          />
        )}
      </div>

      <div className="flex items-center gap-2">
        {label(t("surveyBar.measuring"))}
        <DropdownMenu.Root>
          <DropdownMenu.Trigger asChild>
            <button
              type="button"
              data-testid="summary-iperf"
              className="field inline-flex h-9 w-auto max-w-[min(20rem,70vw)] items-center gap-2 text-left"
            >
              <span className="truncate">{mode}</span>
              <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
            </button>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content
            align="start"
            sideOffset={4}
            className="z-50 w-80 max-w-[90vw] rounded-md border bg-popover p-1 text-popover-foreground shadow-float"
          >
            <DropdownMenu.Item
              className={itemClass}
              onSelect={() => updateSettings({ measureSpeed: false })}
              data-testid="bar-mode-signal"
            >
              <Check
                className={cn(
                  "mt-0.5 h-4 w-4 shrink-0 text-brand",
                  speed && "invisible",
                )}
              />
              <span className="grid gap-0.5">
                <span className="font-medium">{t("mode.signal")}</span>
                <span className="text-xs text-muted-foreground">
                  {t("surveyBar.signalHint")}
                </span>
              </span>
            </DropdownMenu.Item>
            <DropdownMenu.Item
              className={itemClass}
              onSelect={() => {
                updateSettings({ measureSpeed: true });
                // the server address is set in Settings: go there if missing
                if (!serverSet) onNavigate("settings");
              }}
              data-testid="bar-mode-speed"
            >
              <Check
                className={cn(
                  "mt-0.5 h-4 w-4 shrink-0 text-brand",
                  !speed && "invisible",
                )}
              />
              <span className="grid gap-0.5">
                <span className="font-medium">{t("mode.speed")}</span>
                <span className="text-xs text-muted-foreground">
                  {t("surveyBar.speedHint")}
                </span>
              </span>
            </DropdownMenu.Item>
            <DropdownMenu.Separator className="my-1 h-px bg-border" />
            <DropdownMenu.Item
              className={itemClass}
              onSelect={() => onNavigate("settings")}
            >
              <Settings2 className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
              {t("surveyBar.speedSettings")}
            </DropdownMenu.Item>
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </div>

      {speedProblem && (
        <button
          type="button"
          onClick={() => onNavigate("settings")}
          className="flex items-center gap-1.5 rounded-md py-1 text-sm font-medium text-warning hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
          data-testid="summary-speed-warning"
        >
          <TriangleAlert className="h-4 w-4 shrink-0" />
          {speedProblem}
        </button>
      )}

      <button
        type="button"
        onClick={() => onNavigate("points")}
        className="group flex items-baseline gap-2 rounded-md py-1 text-left focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        data-testid="summary-points"
      >
        {label(t("surveyBar.points"))}
        <span className="tabular text-sm font-medium underline-offset-4 group-hover:underline">
          {points.length === 0
            ? t("surveyBar.noPoints")
            : enabled === points.length
              ? String(points.length)
              : t("surveyBar.enabled", { enabled, total: points.length })}
        </span>
      </button>

      {lastPoint && lastPoint.timestamp > 0 && (
        <span className="flex items-baseline gap-2" data-testid="summary-last">
          {label(t("surveyBar.last"))}
          <span className="tabular text-sm">
            {measuredAt(lastPoint.timestamp, dateLocale)}
          </span>
          {lastBssid && (
            <ApChip hue={lastApHue} mono={!lastApName}>
              {lastApName || formatMacAddress(lastBssid)}
            </ApChip>
          )}
        </span>
      )}
    </section>
  );
}
