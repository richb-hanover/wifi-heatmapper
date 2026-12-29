import type { HeatmapProperty, MeasurementTestType } from "./types";
import { metricFormatter, percentageToRssi } from "./utils";
import { english, type Translate } from "./i18n/catalogs";

/** The text a point's label shows, in the units of the map's legend. */
export function pointValueText(
  value: number,
  metric: MeasurementTestType,
  property: HeatmapProperty,
  asPercentage: boolean,
  t: Translate = english,
  locale = "en",
): string {
  // 0% is nothing heard (or -100 dBm and below), not a dBm reading
  if (metric === "signalStrength" && !asPercentage && value <= 0) {
    return t("point.noSignal");
  }
  const shown =
    metric === "signalStrength" && !asPercentage
      ? percentageToRssi(value)
      : value;
  return metricFormatter(shown, metric, property, asPercentage, locale);
}

/**
 * Font size for the reading labels, from the map's caption font. `scale` is
 * a percentage: 75 makes the label a little smaller than the caption.
 */
export function labelFontSize(fontPx: number, scale: number): number {
  return Math.max(6, Math.round((fontPx * scale) / 100));
}
