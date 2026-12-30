import React from "react";
import { RotateCw, Trash2, X } from "lucide-react";
import {
  SurveyPoint,
  HeatmapSettings,
  IperfTestProperty,
  SurveyPointActions,
} from "@/lib/types";
import { formatMacAddress, isNoSignal, snrOf, validNoise } from "@/lib/utils";
import { withMarkerNames } from "@/lib/access-points";
import { apHues, apKeyFor, apNameFor } from "@/lib/apName";
import { ApChip } from "./ApChip";
import { pointName } from "@/lib/point-label";
import { PointLabel } from "@/components/PointLabel";
import { hasSpeedData } from "@/lib/measurement-mode";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { AlertDialogModal } from "@/components/AlertDialogModal";
import { getColorAt, objectToRGBAString } from "@/lib/utils-gradient";
import { toFixedIn } from "@/lib/i18n/format";
import { networkName } from "@/lib/nearby-networks";
import { useDateLocale, useLocale, useT } from "@/lib/i18n/client";

interface PopupDetailsProps {
  point: SurveyPoint | null;
  settings: HeatmapSettings;
  surveyPointActions: SurveyPointActions;
  /** a measurement is running: only one at a time */
  measuring: boolean;
  onMeasureAgain: (point: SurveyPoint) => void;
  onClose: () => void;
}

/**
 * Details of one survey point, shown next to it on the floor plan.
 * Renders nothing when `point` is null.
 */
const PopupDetails: React.FC<PopupDetailsProps> = ({
  point,
  settings,
  surveyPointActions,
  measuring,
  onMeasureAgain,
  onClose,
}) => {
  const t = useT();
  const locale = useLocale();
  const dateLocale = useDateLocale();
  if (!point) return null;

  const wifi = point.wifiData;
  const apMapping = withMarkerNames(settings.apMapping, settings.accessPoints);
  const apName = apNameFor(wifi?.bssid, apMapping);
  const color = objectToRGBAString({
    ...getColorAt(wifi.signalStrength / 100, settings.gradient),
    a: 1,
  });

  // a test that did not run is null ("—"); a measured 0 shows as 0.0
  const mbps = (test: IperfTestProperty | null) =>
    test ? toFixedIn(locale, test.bitsPerSecond / 1_000_000, 1) : "—";
  const noise = validNoise(wifi.noise);
  const snr = snrOf(wifi);
  const hasIperf = hasSpeedData(point);

  const rows: [string, React.ReactNode][] = [
    [
      t("point.signal"),
      isNoSignal(wifi)
        ? t("point.noSignal")
        : `${wifi.signalStrength}% (${wifi.rssi} dBm)`,
    ],
    [t("point.noise"), noise === null ? "—" : `${noise} dBm`],
    [t("point.snr"), snr === null ? "—" : `${snr} dB`],
    [t("point.network"), wifi.ssid || t("point.notAvailable")],
    [
      t("point.ap"),
      wifi.bssid || apName ? (
        <ApChip
          key="ap"
          hue={apHues(
            settings.surveyPoints.map((p) => p.wifiData.bssid),
            apMapping,
          ).get(apKeyFor(wifi.bssid, apMapping))}
          mono={!apName}
        >
          {apName ?? formatMacAddress(wifi.bssid)}
        </ApChip>
      ) : (
        t("point.notAvailable")
      ),
    ],
    [
      t("point.channel"),
      wifi.channel
        ? `${wifi.channel} (${wifi.band} GHz)`
        : t("point.notAvailable"),
    ],
  ];
  if (hasIperf) {
    const { tcpDownload, tcpUpload, udpDownload, udpUpload } = point.iperfData;
    rows.push([
      t("point.speeds"),
      `${mbps(tcpDownload)} / ${mbps(tcpUpload)} Mbps`,
    ]);
    if (udpDownload || udpUpload) {
      rows.push([
        t("point.udp"),
        `${mbps(udpDownload)} / ${mbps(udpUpload)} Mbps`,
      ]);
    }
  } else {
    rows.push([t("point.speed"), t("point.notMeasured")]);
  }
  rows.push([
    t("point.measured"),
    new Date(point.timestamp).toLocaleString(dateLocale),
  ]);

  return (
    <div
      className="w-72 overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-float"
      data-testid="point-details"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-2 border-b px-3 py-2">
        <span
          className="h-3 w-3 shrink-0 rounded-full border border-black/20"
          style={{ background: color }}
          aria-hidden="true"
        />
        <h3 className="min-w-0 flex-1 text-sm font-semibold">
          <PointLabel
            point={point}
            onSave={(label) => surveyPointActions.update(point, { label })}
          />
        </h3>
        <span className="tabular shrink-0 text-xs text-muted-foreground">
          {point.label ? `${point.id} · ` : ""}x {point.x}, y {point.y}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("common.close")}
          className="rounded p-0.5 text-muted-foreground hover:bg-accent hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <dl className="tabular grid grid-cols-[fit-content(41%)_1fr] gap-x-3 gap-y-1 px-3 py-2 text-xs">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted-foreground">{k}</dt>
            <dd className="truncate text-right">{v}</dd>
          </div>
        ))}
      </dl>
      {point.nearby && (
        <details
          className="border-t px-3 py-2 text-xs"
          data-testid="point-nearby"
        >
          <summary className="cursor-pointer text-muted-foreground">
            {t("point.inRange", { count: point.nearby.length })}
          </summary>
          <ul className="tabular mt-1.5 grid max-h-36 gap-0.5 overflow-y-auto">
            {point.nearby.map((n) => (
              <li key={n.bssid} className="flex justify-between gap-2">
                <span className="truncate">
                  {apNameFor(n.bssid, apMapping) ?? networkName(n.ssid, t)}
                </span>
                <span className="shrink-0 text-muted-foreground">
                  {n.band ? `${n.band} GHz · ` : ""}
                  {n.signalStrength}%
                </span>
              </li>
            ))}
          </ul>
        </details>
      )}
      <div className="flex flex-wrap items-center justify-between gap-y-2 border-t bg-muted/40 px-3 py-2">
        <label className="flex w-full items-center gap-2 text-xs">
          <Switch
            checked={point.isEnabled}
            onCheckedChange={(v) =>
              surveyPointActions.update(point, { isEnabled: v })
            }
            aria-label={t("point.useThis")}
          />
          {point.isEnabled ? t("point.used") : t("point.ignored")}
        </label>
        <Button
          variant="outline"
          size="sm"
          disabled={measuring}
          onClick={() => onMeasureAgain(point)}
          title={t("point.againHint")}
          data-testid="point-measure-again"
        >
          <RotateCw className="h-3.5 w-3.5" />
          {t("point.measureAgain")}
        </Button>
        <AlertDialogModal
          title={t("point.deleteTitle", { name: pointName(point) })}
          description={t("point.deleteBody")}
          confirmLabel={t("point.delete")}
          destructive
          onCancel={() => {}}
          onConfirm={() => {
            surveyPointActions.delete([point]);
            onClose();
          }}
        >
          <Button
            variant="ghost"
            size="sm"
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t("common.delete")}
          </Button>
        </AlertDialogModal>
      </div>
    </div>
  );
};

export default PopupDetails;
