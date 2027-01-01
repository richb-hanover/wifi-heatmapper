"use client";
import { useSettings, DEFAULT_FLOORPLAN } from "@/components/GlobalSettings";
import { useAppStatus } from "@/hooks/useAppStatus";
import { useMacosHelper } from "@/hooks/useMacosHelper";
import { MacosHelperNotice } from "./MacosHelperNotice";
import { PasswordInput } from "./PasswordInput";
import { FormRow, FormSection } from "./FormRow";
import { SpeedSettings } from "./SpeedSettings";
import { toast } from "@/components/ui/use-toast";
import { DeleteFloorplanButton } from "./MediaDropdown";
import EditableApMapping from "./ApMapping";
import { CopySettingsDialog } from "./CopySettingsDialog";
import { LanguageSettings } from "./LanguageSettings";
import { UsageCountsSettings } from "./UsageCountsSettings";
import { ExportSurveyButton } from "./ExportSurveyButton";
import { unnamedBssids } from "@/lib/access-points";
import { sanitizeFilename } from "@/lib/utils";
import { tell } from "@/lib/i18n/say";
import { AppStatus } from "@/lib/types";
import { serverError, useT } from "@/lib/i18n/client";

export default function SettingsEditor() {
  const t = useT();
  const {
    settings,
    updateSettings,
    readNewSettingsFromFile,
    speedSettingsFrom,
  } = useSettings();
  const status = useAppStatus();

  // On macOS the native Wi-Fi helper, when built, replaces wdutil + sudo
  const macHelper = useMacosHelper(
    !!status && status.platform === "darwin" && !!status.macosHelper,
  );
  const helperWorks = !!macHelper.helper?.available;
  const helperPending =
    !!status?.macosHelper && status.platform === "darwin" && !macHelper.helper;

  // sudo is only needed where wdutil/iw require it
  // (mock mode: only when an e2e scenario asks for one)
  const needsSudo =
    !status ||
    (status.mockMode
      ? !!status.mockNeedsSudo
      : !status.docker &&
        status.platform !== "win32" &&
        !helperWorks &&
        !helperPending);

  const deleteFloorplan = async (name: string) => {
    const res = await fetch(`/api/media/${encodeURIComponent(name)}`, {
      method: "DELETE",
    });
    if (!res.ok && res.status !== 404) {
      toast({
        variant: "destructive",
        title: t("settings.deleteFailed"),
        description:
          serverError(await res.json().catch(() => null)) ?? res.statusText,
      });
      return;
    }
    await fetch(`/api/settings?name=${encodeURIComponent(name)}`, {
      method: "DELETE",
    });
    toast({ title: t("settings.deleted"), description: name });
    readNewSettingsFromFile(DEFAULT_FLOORPLAN);
  };

  return (
    <div className="mx-auto max-w-5xl">
      <FormSection
        title={t("settings.measurement")}
        description={t("settings.measurementHint")}
      >
        {speedSettingsFrom && (
          <p
            className="text-sm text-muted-foreground"
            data-testid="speed-settings-copied"
          >
            {t("settings.speedCopied", { survey: speedSettingsFrom })}
          </p>
        )}
        <SpeedSettings status={status} />

        {helperWorks && macHelper.helper && (
          <MacosHelperNotice
            helper={macHelper.helper}
            asking={macHelper.asking}
            error={macHelper.error}
            onAuthorize={macHelper.authorize}
            onRefresh={macHelper.refresh}
          />
        )}
        {status && !needsSudo && !helperWorks && !helperPending && (
          <p
            className="text-sm text-muted-foreground"
            data-testid="sudo-not-needed"
          >
            {t(
              status.mockMode
                ? status.desktopApp
                  ? "sudo.notNeededMockApp"
                  : "sudo.notNeededMock"
                : status.docker
                  ? "sudo.notNeededDocker"
                  : "sudo.notNeededWindows",
            )}
          </p>
        )}
        {needsSudo && (
          <FormRow
            id="sudoPassword"
            label={t("sudo.label")}
            help={t("sudo.help")}
            hint={
              status?.platform === "darwin"
                ? macHelper.helper?.error
                  ? t("sudo.hintHelperFailed", {
                      error: tell(
                        t,
                        macHelper.helper.error,
                        macHelper.helper.refs,
                      ),
                    })
                  : status.desktopApp
                    ? t("sudo.hintHelperMissing")
                    : t("sudo.hintNoHelper")
                : t("sudo.hintLinux")
            }
          >
            <div className="max-w-sm">
              <PasswordInput
                id="sudoPassword"
                value={settings.sudoerPassword}
                onChange={(v) => updateSettings({ sudoerPassword: v })}
              />
            </div>
          </FormRow>
        )}
      </FormSection>

      <FormSection
        title={t("settings.survey")}
        description={t("settings.surveyHint")}
      >
        <FormRow label={t("settings.file")} hint={t("settings.fileHint")}>
          {settings.floorplanImageName ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <code
                className="break-all rounded bg-muted px-1.5 py-0.5 font-mono text-xs"
                data-testid="survey-path"
              >
                {surveyPath(status, settings.floorplanImageName)}
              </code>
              <ExportSurveyButton
                floorplan={settings.floorplanImageName}
                variant="outline"
                testId="export-json-settings"
              >
                {t("common.download")}
              </ExportSurveyButton>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {t("settings.noFloorplan")}
            </p>
          )}
        </FormRow>
        <FormRow
          label={t("settings.copyFrom")}
          help={t("settings.copyFromHelp")}
        >
          <div>
            <CopySettingsDialog />
          </div>
        </FormRow>
        <FormRow label={t("common.delete")} hint={t("settings.deleteHint")}>
          <div>
            <DeleteFloorplanButton
              value={settings.floorplanImageName}
              pointCount={settings.surveyPoints.length}
              onDelete={deleteFloorplan}
            />
          </div>
        </FormRow>
      </FormSection>

      <h2
        className="border-b pb-3 pt-6 text-sm font-medium uppercase tracking-wide text-muted-foreground"
        data-testid="settings-advanced"
      >
        {t("settings.advanced")}
      </h2>

      <FormSection title={t("apNames.title")} description={t("apNames.hint")}>
        <EditableApMapping
          apMapping={settings.apMapping}
          unnamed={unnamedBssids(
            settings.surveyPoints,
            settings.apMapping,
            settings.accessPoints,
          )}
          onSave={(apMapping) => updateSettings({ apMapping })}
        />
      </FormSection>

      <LanguageSettings />

      <UsageCountsSettings />
    </div>
  );
}

/** Where the survey for this floor plan is saved, as the user's OS writes paths. */
function surveyPath(status: AppStatus | null, floorplan: string): string {
  const file = `${sanitizeFilename(floorplan)}.json`;
  if (!status) return `data/surveys/${file}`;
  const sep = status.platform === "win32" ? "\\" : "/";
  return [status.dataDir, "surveys", file].join(sep);
}
