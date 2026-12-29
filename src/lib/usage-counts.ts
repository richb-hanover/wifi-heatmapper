/**
 * usage-counts.ts - what the browser needs to know about usage counts
 * (anonymous telemetry): the answer of GET /api/telemetry and why it is off.
 *
 * Pure, no Node APIs. The server side (sending, the install id) is in
 * telemetry.ts.
 */

import { english, type Translate } from "./i18n/catalogs";

/** The env var that turns usage counts off (0, false, off) or on in `npm run dev` (1). */
export const TELEMETRY_ENV = "WIFI_HEATMAPPER_TELEMETRY";

/**
 * Why usage counts are off, or null when they are on.
 * - env: WIFI_HEATMAPPER_TELEMETRY=0 (or false, off, no)
 * - dnt: DO_NOT_TRACK is set
 * - mock: WIFI_HEATMAPPER_MOCK (made-up measurements, e2e tests)
 * - ci: CI is set
 * - dev: the development server (npm run dev), unless WIFI_HEATMAPPER_TELEMETRY=1
 * - test: unit tests (NODE_ENV=test), unless WIFI_HEATMAPPER_TELEMETRY=1
 * - setting: turned off in Settings
 */
export type UsageCountsOffReason =
  "env" | "dnt" | "mock" | "ci" | "dev" | "test" | "setting";

export interface UsageCountsSample {
  /** where events go */
  endpoint: string;
  /** the request headers; the install id is shown as a placeholder */
  headers: Record<string, string>;
  /** the exact JSON body of a Measurement event from this computer */
  body: unknown;
}

/** GET and PATCH /api/telemetry */
export interface UsageCountsInfo {
  /** events are sent */
  enabled: boolean;
  /** the Settings toggle (true unless turned off there) */
  setting: boolean;
  /** why it is off, null when on */
  offReason: UsageCountsOffReason | null;
  /** the last event that was sent, if any */
  lastSent: { event: string; at: string } | null;
  sample: UsageCountsSample;
}

/** Plain-language explanation of why usage counts are off. */
export function describeOffReason(
  reason: UsageCountsOffReason,
  {
    desktopApp = false,
    t = english,
  }: { desktopApp?: boolean; t?: Translate } = {},
): string {
  const key = reason === "mock" && desktopApp ? "mockApp" : reason;
  return t(`usage.off.${key}`, { variable: TELEMETRY_ENV });
}

/** Reasons the Settings toggle can't change: an env var or the mode decides. */
export function isLockedOff(reason: UsageCountsOffReason | null): boolean {
  return reason !== null && reason !== "setting";
}

/** The guide page that lists everything that is sent. */
export const PRIVACY_DOC_PATH = "docs/privacy";
