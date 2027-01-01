"use client";
import { MapPin, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MacosHelperStatus } from "@/lib/types";
import { T, useT } from "@/lib/i18n/client";

const APP_NAME = "WiFi Heatmapper Helper";

/**
 * Shown in Settings on macOS when the native Wi-Fi helper works: no sudo
 * needed. If macOS hides the network name (no Location access yet), explain
 * why and offer to ask for it.
 */
export function MacosHelperNotice({
  helper,
  asking,
  error,
  onAuthorize,
  onRefresh,
}: {
  helper: MacosHelperStatus;
  asking: boolean;
  error: string | null;
  onAuthorize: () => void;
  onRefresh: () => void;
}) {
  const t = useT();
  if (helper.locationAuthorized) {
    return (
      <p
        className="text-sm text-muted-foreground"
        data-testid="macos-helper-ok"
      >
        {t("helper.ok")}
      </p>
    );
  }

  const refused =
    helper.locationStatus === "denied" ||
    helper.locationStatus === "restricted";
  const servicesOff = helper.locationServicesEnabled === false;

  return (
    <div className="space-y-3 text-sm" data-testid="macos-helper-location">
      <p className="text-muted-foreground">{t("helper.signalOnly")}</p>
      <p className="max-w-[60ch]">
        <T
          k="helper.allow"
          params={{ app: APP_NAME }}
          tags={{
            b: (text) => <strong className="font-medium">{text}</strong>,
          }}
        />
      </p>
      {(refused || servicesOff) && (
        <p
          className="max-w-[60ch] text-warning"
          data-testid="macos-helper-refused"
        >
          {t(servicesOff ? "helper.servicesOff" : "helper.refused", {
            app: APP_NAME,
          })}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="brand"
          size="sm"
          onClick={onAuthorize}
          disabled={asking}
          data-testid="macos-helper-authorize"
        >
          <MapPin className="h-3.5 w-3.5" />
          {refused || servicesOff
            ? t("helper.openSettings")
            : t("helper.allowButton")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onRefresh}
          disabled={asking}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t("helper.checkAgain")}
        </Button>
      </div>
      {asking && (
        <p className="text-muted-foreground" data-testid="macos-helper-asking">
          {t("helper.asking")}
        </p>
      )}
      {error && <p className="text-destructive">{error}</p>}
    </div>
  );
}

/**
 * On the Floor plan tab, before the first click: macOS hides the network
 * name and access point from the Wi-Fi helper until it has Location access.
 * Shown only while that is missing; the full story is in Settings.
 */
export function LocationBanner({
  helper,
  asking,
  error,
  onAuthorize,
}: {
  helper: MacosHelperStatus;
  asking: boolean;
  error: string | null;
  onAuthorize: () => void;
}) {
  const t = useT();
  if (!helper.available || helper.locationAuthorized) return null;
  const blocked =
    helper.locationStatus === "denied" ||
    helper.locationStatus === "restricted" ||
    helper.locationServicesEnabled === false;
  return (
    <div
      className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-brand/30 bg-brand-soft/60 px-4 py-3 text-sm"
      data-testid="floorplan-location"
    >
      <MapPin className="h-4 w-4 shrink-0 text-brand" />
      <p className="min-w-0 flex-1">
        {t("helper.banner", { app: APP_NAME })}
        {asking && ` ${t("helper.bannerAsking")}`}
        {error && <span className="text-destructive"> {error}</span>}
      </p>
      <Button
        type="button"
        variant="brand"
        size="sm"
        onClick={onAuthorize}
        disabled={asking}
        data-testid="floorplan-location-allow"
      >
        {blocked ? t("helper.openSettings") : t("helper.allowButton")}
      </Button>
    </div>
  );
}
