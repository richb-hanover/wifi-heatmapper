"use client";
import { useState } from "react";
import {
  Cable,
  Check,
  CircleHelp,
  Loader2,
  PlugZap,
  RotateCcw,
  X,
} from "lucide-react";
import { useSettings } from "@/components/GlobalSettings";
import { FormRow } from "./FormRow";
import { NumberField } from "./NumberField";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  defaultIperfCommands,
  formatArgs,
  findIperfArgsProblem,
  iperfFixedPart,
  IperfTest,
  splitArgs,
} from "@/lib/iperfUtils";
import { parseServerAddress } from "@/lib/measurement-mode";
import { cn } from "@/lib/utils";
import { tell, type MessageRefs } from "@/lib/i18n/say";
import type { MessageKey } from "@/lib/i18n/catalogs";
import { AppStatus } from "@/lib/types";
import { pageT, T, useT } from "@/lib/i18n/client";

type ConnectionCheck = {
  iperf3: string | null;
  reachable: boolean;
  reason: string;
  refs?: MessageRefs;
};

/** How to install iperf3 on the computer the app runs on. */
function installHint(status: AppStatus): MessageKey {
  if (status.docker || status.podman) return "speed.missingContainer";
  switch (status.platform) {
    case "darwin":
      return "speed.missingMac";
    case "win32":
      return "speed.missingWindows";
    default:
      return "speed.missingLinux";
  }
}

/** Ask the app whether iperf3 is installed and the server answers. */
async function checkConnection(
  server: string,
  localIperf3: string | null,
): Promise<ConnectionCheck> {
  try {
    const res = await fetch("/api/speed-test", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ server }),
    });
    if (res.ok) return (await res.json()) as ConnectionCheck;
    return {
      iperf3: localIperf3,
      reachable: false,
      reason: pageT()("error.appAnswered", { status: res.status }),
    };
  } catch (err) {
    return { iperf3: localIperf3, reachable: false, reason: String(err) };
  }
}

/**
 * "What to measure" and, for speed, the server, test length, a setup
 * checklist and the iperf3 commands. Part of the Measurement section of
 * Settings.
 */
export function SpeedSettings({ status }: { status: AppStatus | null }) {
  const t = useT();
  const { settings, updateSettings } = useSettings();
  const speed = settings.measureSpeed;
  const [checked, setChecked] = useState<{
    server: string;
    result: ConnectionCheck;
  } | null>(null);
  const [checking, setChecking] = useState(false);

  // a result belongs to the address it was made for
  const check =
    checked?.server === settings.iperfServerAdrs ? checked.result : null;

  const testConnection = async () => {
    const server = settings.iperfServerAdrs;
    setChecking(true);
    const result = await checkConnection(server, status?.iperf3Version ?? null);
    setChecked({ server, result });
    setChecking(false);
  };

  const setOptions = (key: IperfTest, value: string[]) =>
    updateSettings({
      iperfCommands: { ...settings.iperfCommands, [key]: value },
    });

  const address = settings.iperfServerAdrs;
  const parsed = parseServerAddress(address);
  const iperf3 = check ? check.iperf3 : (status?.iperf3Version ?? null);
  const isLocal =
    !!parsed && /^(localhost|127\.|::1$)/i.test(parsed.host.toLowerCase());

  return (
    <>
      <div
        role="radiogroup"
        aria-labelledby="measure-mode-label"
        className="grid gap-1.5"
      >
        <span id="measure-mode-label" className="text-sm font-medium">
          {t("speed.what")}
        </span>
        <div className="grid gap-2 sm:grid-cols-2">
          <ModeOption
            id="measure-mode-signal"
            checked={!speed}
            onSelect={() => updateSettings({ measureSpeed: false })}
            title={t("mode.signal")}
            body={t("speed.signalBody")}
          />
          <ModeOption
            id="measure-mode-speed"
            checked={speed}
            onSelect={() => updateSettings({ measureSpeed: true })}
            title={t("mode.speed")}
            body={t("speed.speedBody")}
          />
        </div>
      </div>

      <FormRow
        id="scanNearby"
        label={t("speed.scan")}
        help={t("speed.scanHelp")}
        hint={
          settings.scanNearby && status?.platform === "darwin"
            ? t("speed.scanMac")
            : undefined
        }
      >
        <label className="flex items-center gap-2.5 text-sm">
          <Switch
            id="scanNearby"
            checked={settings.scanNearby}
            onCheckedChange={(on) => updateSettings({ scanNearby: on })}
            data-testid="scan-nearby"
          />
          {settings.scanNearby ? t("speed.scanOn") : t("speed.scanOff")}
        </label>
      </FormRow>

      {speed && (
        <>
          <FormRow
            id="iperfServer"
            label={t("speed.server")}
            help={t("speed.serverHelp")}
            hint={
              !address
                ? t("speed.serverEmpty")
                : !parsed
                  ? t("speed.serverInvalid")
                  : isLocal
                    ? t("speed.serverLocal")
                    : undefined
            }
          >
            <div className="flex max-w-xl flex-wrap items-center gap-2">
              <Input
                id="iperfServer"
                type="text"
                autoComplete="off"
                spellCheck={false}
                placeholder="192.168.1.10"
                className="max-w-sm"
                value={address}
                onChange={(e) =>
                  updateSettings({ iperfServerAdrs: e.target.value.trim() })
                }
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={testConnection}
                disabled={!parsed || checking}
                data-testid="speed-test-connection"
              >
                {checking ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <PlugZap className="h-3.5 w-3.5" />
                )}
                {t("speed.test")}
              </Button>
            </div>
          </FormRow>

          <ul
            className="grid max-w-xl gap-2 rounded-md border bg-surface p-3 text-sm"
            aria-label={t("speed.setup")}
            data-testid="speed-checklist"
          >
            <ChecklistItem
              state={!status ? "unknown" : iperf3 ? "ok" : "bad"}
              testid="check-iperf3"
              title={t("speed.checkIperf")}
              detail={
                !status
                  ? t("speed.checking")
                  : iperf3
                    ? status.mockMode
                      ? t("speed.mock")
                      : iperf3
                    : t(installHint(status))
              }
            />
            <ChecklistItem
              state={!check ? "unknown" : check.reachable ? "ok" : "bad"}
              testid="check-server"
              title={t("speed.checkServer")}
              detail={
                !check
                  ? t("speed.notChecked")
                  : check.reachable
                    ? t("speed.accepted", { address })
                    : tell(t, check.reason, check.refs)
              }
            />
            <ChecklistItem
              state="advice"
              testid="check-wired"
              title={t("speed.checkWired")}
              detail={t("speed.wiredHint")}
            />
          </ul>

          <FormRow
            id="testDuration"
            label={t("speed.duration")}
            help={t("speed.durationHelp")}
          >
            <NumberField
              id="testDuration"
              min={1}
              max={60}
              step={1}
              className="max-w-32"
              value={settings.testDuration}
              onChange={(n) => updateSettings({ testDuration: Math.round(n) })}
            />
          </FormRow>

          <FormRow
            id="udpTests"
            label={t("speed.jitter")}
            help={t("speed.jitterHelp")}
          >
            <label className="flex items-center gap-2.5 text-sm">
              <Switch
                id="udpTests"
                checked={settings.udpTests}
                onCheckedChange={(on) => updateSettings({ udpTests: on })}
                data-testid="udp-tests"
              />
              {settings.udpTests ? t("speed.jitterOn") : t("speed.jitterOff")}
            </label>
          </FormRow>

          <Accordion type="single" collapsible className="max-w-xl">
            <AccordionItem value="commands" className="border-b-0">
              <AccordionTrigger
                className="py-1 text-sm font-medium"
                data-testid="iperf-commands-toggle"
              >
                {t("speed.advanced")}
              </AccordionTrigger>
              <AccordionContent className="space-y-4 pt-3">
                <p className="text-sm text-muted-foreground">
                  <T
                    k="speed.advancedHint"
                    tags={{
                      code: (text) => (
                        <code className="font-mono text-xs">{text}</code>
                      ),
                    }}
                  />
                </p>
                {(
                  [
                    ["tcpDownload", "speed.tcpDownload", "speed.optionsHelp"],
                    ["tcpUpload", "speed.tcpUpload", "speed.optionsHelp"],
                    ["udpDownload", "metric.udpDownload", "speed.udpHelp"],
                    ["udpUpload", "metric.udpUpload", "speed.udpHelp"],
                  ] as [IperfTest, MessageKey, MessageKey][]
                ).map(([key, label, help]) => (
                  <IperfOptionsField
                    key={key}
                    test={key}
                    label={t(label)}
                    help={t(help)}
                    value={
                      settings.iperfCommands?.[key] ?? defaultIperfCommands[key]
                    }
                    onChange={(args) => setOptions(key, args)}
                  />
                ))}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    updateSettings({
                      iperfCommands: { ...defaultIperfCommands },
                    })
                  }
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  {t("speed.reset")}
                </Button>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </>
      )}
    </>
  );
}

const sameArgs = (a: readonly string[] | null, b: readonly string[]) =>
  !!a && a.length === b.length && a.every((arg, i) => arg === b[i]);

/**
 * The extra options of one test, typed as text. What is typed stays as
 * typed; it is saved whenever it reads as valid options.
 */
function IperfOptionsField({
  test,
  label,
  help,
  value,
  onChange,
}: {
  test: IperfTest;
  label: string;
  help: string;
  value: readonly string[];
  onChange: (args: string[]) => void;
}) {
  const t = useT();
  const [draft, setDraft] = useState(() => formatArgs(value));
  const [error, setError] = useState("");
  // the saved options changed elsewhere (reset, another tab): show them
  const [shown, setShown] = useState(value);
  if (!sameArgs(shown, value)) {
    setShown(value);
    if (!sameArgs(splitArgs(draft), value)) {
      setDraft(formatArgs(value));
      setError("");
    }
  }

  const change = (text: string) => {
    setDraft(text);
    const args = splitArgs(text);
    if (!args) return setError(t("speed.openQuote"));
    const problem = findIperfArgsProblem(args);
    if (problem) {
      return setError(
        t(`speed.problem.${problem.code}`, {
          option: "option" in problem ? problem.option : "",
        }),
      );
    }
    setError("");
    if (!sameArgs(args, value)) onChange(args);
  };

  const fixed = iperfFixedPart(test);
  const id = `cmd-${test}`;
  return (
    <FormRow
      id={id}
      label={label}
      help={help}
      hint={
        error ? (
          <span
            className="text-destructive"
            role="alert"
            data-testid={`iperf-options-error-${test}`}
          >
            {error}
          </span>
        ) : (
          <span className="font-mono">
            {t("speed.runs")} {fixed.before}{" "}
            {draft.trim() && (
              <span className="text-foreground">{draft.trim()} </span>
            )}
            {fixed.after}
          </span>
        )
      }
    >
      <Input
        id={id}
        type="text"
        spellCheck={false}
        className="font-mono text-xs"
        placeholder={t("speed.noOptions")}
        aria-invalid={!!error}
        value={draft}
        onChange={(e) => change(e.target.value)}
      />
    </FormRow>
  );
}

function ModeOption({
  id,
  checked,
  onSelect,
  title,
  body,
}: {
  id: string;
  checked: boolean;
  onSelect: () => void;
  title: string;
  body: string;
}) {
  return (
    <label
      htmlFor={id}
      className={cn(
        "flex cursor-pointer gap-3 rounded-md border p-3 transition-colors",
        "hover:border-brand/50 has-focus-visible:ring-2 has-focus-visible:ring-ring",
        checked ? "border-brand bg-brand-soft/60" : "bg-surface",
      )}
      data-testid={id}
      data-state={checked ? "checked" : "unchecked"}
    >
      <input
        id={id}
        type="radio"
        name="measure-mode"
        className="mt-0.5 h-4 w-4 shrink-0 accent-brand dark:scheme-dark"
        checked={checked}
        onChange={onSelect}
      />
      <span className="grid gap-0.5">
        <span className="text-sm font-medium">{title}</span>
        <span className="text-xs text-muted-foreground">{body}</span>
      </span>
    </label>
  );
}

function ChecklistItem({
  state,
  title,
  detail,
  testid,
}: {
  state: "ok" | "bad" | "unknown" | "advice";
  title: string;
  detail: string;
  testid: string;
}) {
  const Icon =
    state === "ok"
      ? Check
      : state === "bad"
        ? X
        : state === "advice"
          ? Cable
          : CircleHelp;
  return (
    <li className="flex gap-2.5" data-testid={testid} data-state={state}>
      <Icon
        className={cn(
          "mt-0.5 h-4 w-4 shrink-0",
          state === "ok" && "text-success",
          state === "bad" && "text-destructive",
          (state === "unknown" || state === "advice") &&
            "text-muted-foreground",
        )}
        aria-hidden="true"
      />
      <span className="grid min-w-0 gap-0.5">
        <span className="font-medium">{title}</span>
        <span className="wrap-break-word text-xs text-muted-foreground">
          {detail}
        </span>
      </span>
    </li>
  );
}
