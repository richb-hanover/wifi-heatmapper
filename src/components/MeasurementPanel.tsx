"use client";
import { useEffect, useState } from "react";
import { Check, CircleAlert, TriangleAlert, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { MeasurementFields } from "@/lib/types";
import type { MeasurementPhase } from "@/hooks/useMeasurement";
import { cn } from "@/lib/utils";
import { tell, type MessageRefs } from "@/lib/i18n/say";
import { openReport } from "@/components/help/report-store";
import { PasswordInput } from "@/components/PasswordInput";
import { needsSudoPassword } from "@/lib/sudo-messages";
import { useT } from "@/lib/i18n/client";

interface MeasurementPanelProps {
  phase: Exclude<MeasurementPhase, "idle">;
  header: string;
  fields: MeasurementFields | null;
  /** set when the point is (being) saved without speed, and why */
  warning: string;
  /** why it failed or was cancelled */
  message: string;
  /** which messages the server's texts are; they stay English for checks */
  refs?: MessageRefs;
  /** Called when the panel wants to go away (done, cancelled, dismissed). */
  onClose: () => void;
  /** Called when the user cancels. */
  onCancel: () => void;
  /** The survey's choice, shown until the server confirms it. */
  measureSpeed?: boolean;
  /** Measure the same spot again with this sudo password. */
  onRetryWithPassword?: (password: string) => void;
  /** Save the spot as no signal; set only when Wi-Fi is not connected. */
  onSaveNoSignal?: () => void;
}

const DONE_AUTOCLOSE_MS = 2500;
const NO_FIELDS: MeasurementFields = { strength: "-", tcp: "-", udp: "-" };

/**
 * Progress of one measurement, anchored to the bottom-right corner.
 * The measurement itself (and its event stream) is useMeasurement's.
 */
export default function MeasurementPanel({
  phase,
  header,
  fields: shown,
  warning,
  message,
  refs,
  onClose,
  onCancel,
  measureSpeed = false,
  onRetryWithPassword,
  onSaveNoSignal,
}: MeasurementPanelProps) {
  const t = useT();
  const [password, setPassword] = useState("");
  const say = (text: string) => tell(t, text, refs);
  const fields = shown ?? NO_FIELDS;
  const mode = shown?.mode ?? (measureSpeed ? "speed" : "signal");
  // why the scan of access points failed; the point is saved without it
  const scanNote = fields.nearbyNote ?? "";

  // Success closes itself; a warning stays until it is dismissed
  useEffect(() => {
    if (phase !== "done" || warning || scanNote) return;
    const t = setTimeout(onClose, DONE_AUTOCLOSE_MS);
    return () => clearTimeout(t);
  }, [phase, warning, scanNote, onClose]);

  const cancel = onCancel;

  const running = phase === "connecting" || phase === "running";
  const savedWithWarning = phase === "done" && !!warning;

  const title =
    phase === "done"
      ? warning
        ? t("measure.savedNoSpeed")
        : t("measure.saved")
      : phase === "error"
        ? t("measure.failed")
        : phase === "cancelled"
          ? t("measure.cancelled")
          : say(header);

  return (
    <aside
      role="status"
      aria-live="polite"
      data-testid="measurement-panel"
      data-phase={phase}
      data-mode={mode}
      data-warning={savedWithWarning ? "true" : undefined}
      className={cn(
        "fixed bottom-4 right-4 z-40 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-float",
        "animate-in slide-in-from-bottom-2 fade-in-0 duration-200",
      )}
    >
      <div className="flex items-center gap-2.5 border-b px-4 py-3">
        {running && (
          <span className="measuring-dot h-2.5 w-2.5 shrink-0 rounded-full bg-brand" />
        )}
        {phase === "done" && !warning && (
          <Check className="h-4 w-4 shrink-0 text-success" />
        )}
        {savedWithWarning && (
          <TriangleAlert className="h-4 w-4 shrink-0 text-warning" />
        )}
        {(phase === "error" || phase === "cancelled") && (
          <CircleAlert className="h-4 w-4 shrink-0 text-destructive" />
        )}
        <h3 className="truncate text-sm font-semibold">{title}</h3>
        {!running && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.dismiss")}
            className="ml-auto rounded p-1 text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {phase === "error" &&
      onRetryWithPassword &&
      needsSudoPassword(message) ? (
        <form
          className="space-y-3 px-4 py-3 text-sm"
          data-testid="measurement-sudo"
          onSubmit={(e) => {
            e.preventDefault();
            if (password) onRetryWithPassword(password);
          }}
        >
          <p>
            {message.includes("valid")
              ? t("measure.wrongPassword")
              : t("measure.needsPassword")}
          </p>
          <PasswordInput
            id="measurement-sudo-password"
            value={password}
            onChange={setPassword}
          />
          <p className="text-xs text-muted-foreground">
            {t("measure.passwordKept")}
          </p>
          <Button
            type="submit"
            size="sm"
            variant="brand"
            disabled={!password}
            data-testid="measurement-sudo-retry"
          >
            {t("point.measureAgain")}
          </Button>
        </form>
      ) : phase === "error" || phase === "cancelled" ? (
        <div className="px-4 py-3 text-sm">
          <p className="whitespace-pre-line">{say(message)}</p>
          {phase === "error" && onSaveNoSignal && (
            <div className="mt-3 space-y-2">
              <p className="text-muted-foreground">
                {t("measure.noSignalHint")}
              </p>
              <Button
                size="sm"
                variant="brand"
                onClick={onSaveNoSignal}
                data-testid="measurement-save-no-signal"
              >
                {t("measure.saveNoSignal")}
              </Button>
            </div>
          )}
          {phase === "error" && (
            <button
              type="button"
              onClick={() => openReport(message)}
              className="mt-2 text-xs text-brand underline-offset-4 hover:underline"
              data-testid="measurement-report"
            >
              {t("measure.report")}
            </button>
          )}
        </div>
      ) : (
        <>
          <dl className="tabular grid grid-cols-[fit-content(40%)_1fr] gap-x-4 gap-y-1.5 px-4 py-3 text-sm">
            <dt className="text-muted-foreground">{t("point.signal")}</dt>
            <dd className="text-right font-medium">{say(fields.strength)}</dd>
            {mode === "signal" ? (
              <>
                <dt className="text-muted-foreground">{t("point.speed")}</dt>
                <dd
                  className="text-right text-muted-foreground"
                  data-testid="measurement-speed-off"
                >
                  {t("measure.speedOff")}
                </dd>
              </>
            ) : (
              <>
                <dt className="text-muted-foreground">{t("point.speeds")}</dt>
                <dd className="truncate text-right font-medium">
                  {say(fields.tcp)}
                </dd>
                {fields.udp !== "Off" && (
                  <>
                    <dt className="text-muted-foreground">{t("point.udp")}</dt>
                    <dd className="truncate text-right font-medium">
                      {say(fields.udp)}
                    </dd>
                  </>
                )}
              </>
            )}
            {fields.nearby && (
              <>
                <dt className="text-muted-foreground">
                  {t("measure.inRange")}
                </dt>
                <dd
                  className="text-right font-medium"
                  data-testid="measurement-nearby"
                >
                  {say(fields.nearby)}
                </dd>
              </>
            )}
          </dl>
          {scanNote && (
            <p
              className="border-t px-4 py-3 text-sm text-muted-foreground"
              data-testid="measurement-scan-note"
            >
              {t("measure.noScan", { reason: say(scanNote) })}
            </p>
          )}
          {warning && (
            <p
              className="border-t bg-warning/10 px-4 py-3 text-sm"
              data-testid="measurement-warning"
            >
              {say(warning)}{" "}
              <a href="#settings" className="prose-link whitespace-nowrap">
                {t("measure.openSettings")}
              </a>
              <button
                type="button"
                onClick={() => openReport(`Saved without speed: ${warning}`)}
                className="mt-2 block text-xs text-brand underline-offset-4 hover:underline"
                data-testid="measurement-warning-report"
              >
                {t("measure.report")}
              </button>
            </p>
          )}
        </>
      )}

      {running && (
        <div className="flex items-center justify-between border-t px-4 py-2.5">
          <span className="text-xs text-muted-foreground">
            {t("measure.stay")}
          </span>
          <Button
            size="sm"
            variant="outline"
            onClick={cancel}
            data-testid="measurement-cancel"
          >
            {t("common.cancel")}
          </Button>
        </div>
      )}
    </aside>
  );
}
