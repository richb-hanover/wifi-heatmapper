"use client";

import { withMarkerNames } from "@/lib/access-points";
import * as Tabs from "@radix-ui/react-tabs";
import { useEffect, useState } from "react";
import { FlaskConical } from "lucide-react";

import { useSettings } from "@/components/GlobalSettings";
import { useAppStatus } from "@/hooks/useAppStatus";
import { BrandMark } from "./BrandMark";
import { GithubIcon } from "./GithubIcon";
import { AboutDialog } from "./AboutDialog";
import { SurveyBar } from "./SurveyBar";
import { ThemeToggle } from "@/components/ThemeToggle";
import SettingsEditor from "@/components/SettingsEditor";
import ClickableFloorplan from "@/components/Floorplan";
import { Heatmaps } from "@/components/Heatmaps";
import PointsTable from "@/components/PointsTable";
import { HelpMenu } from "@/components/help/HelpMenu";
import { cn } from "@/lib/utils";
import { useLocale, useT } from "@/lib/i18n/client";
import { DEFAULT_LOCALE } from "@/lib/i18n/locale";

export const TABS = [
  { id: "floorplan", label: "tab.floorplan" },
  { id: "heatmaps", label: "tab.heatmaps" },
  { id: "points", label: "tab.points" },
  { id: "settings", label: "tab.settings" },
] as const;
export type TabId = (typeof TABS)[number]["id"];

const isTabId = (v: string): v is TabId => TABS.some((t) => t.id === v);

/** The active tab lives in the URL hash so reload and back/forward keep it. */
function useHashTab(defaultTab: TabId): [TabId, (t: TabId) => void] {
  const [tab, setTab] = useState<TabId>(defaultTab);

  useEffect(() => {
    const read = () => {
      const h = window.location.hash.replace(/^#/, "");
      if (isTabId(h)) setTab(h);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const select = (t: TabId) => {
    setTab(t);
    if (window.location.hash !== `#${t}`) {
      history.replaceState(null, "", `#${t}`);
    }
  };

  return [tab, select];
}

/**
 * The header is one row where the tabs fit, else the tabs get their own.
 * English fits from 640 px; longer languages get the room from 1024 px, or
 * the last tabs would be out of sight at the desktop app's smallest size.
 */
const ONE_ROW = {
  short: {
    header: "sm:h-14 sm:flex-nowrap",
    tabs: "sm:order-2 sm:mx-0 sm:h-14 sm:basis-auto sm:px-0",
    buttons: "sm:order-3",
  },
  long: {
    header: "lg:h-14 lg:flex-nowrap",
    tabs: "lg:order-2 lg:mx-0 lg:h-14 lg:basis-auto lg:px-0",
    buttons: "lg:order-3",
  },
};

export default function AppShell() {
  const t = useT();
  const [tab, setTab] = useHashTab("floorplan");
  const { settings, surveyPointActions } = useSettings();
  const status = useAppStatus();
  const oneRow = ONE_ROW[useLocale() === DEFAULT_LOCALE ? "short" : "long"];

  return (
    <Tabs.Root
      value={tab}
      onValueChange={(v) => isTabId(v) && setTab(v)}
      className="flex min-h-screen flex-col"
    >
      <header className="sticky top-0 z-30 border-b bg-background/95 backdrop-blur-sm supports-backdrop-filter:bg-background/80">
        <div
          className={cn(
            "mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-6 px-4 sm:px-6",
            oneRow.header,
          )}
        >
          <a
            href="#floorplan"
            onClick={() => setTab("floorplan")}
            className="order-1 flex h-14 shrink-0 items-center gap-2 rounded-md text-[15px] font-semibold tracking-tight"
          >
            <BrandMark className="h-6 w-6" />
            <span>WiFi Heatmapper</span>
          </a>

          <Tabs.List
            aria-label={t("shell.sections")}
            className={cn(
              "order-3 -mx-4 flex h-11 basis-full items-stretch gap-1 overflow-x-auto px-3",
              oneRow.tabs,
            )}
          >
            {TABS.map(({ id, label }) => (
              <Tabs.Trigger
                key={id}
                value={id}
                data-testid={`tab-${id}`}
                className={cn(
                  "relative flex items-center whitespace-nowrap px-3 text-sm text-muted-foreground transition-colors",
                  "hover:text-foreground data-[state=active]:text-foreground",
                  "after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand after:opacity-0 after:transition-opacity",
                  "data-[state=active]:after:opacity-100",
                  "focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset rounded-md",
                )}
              >
                {t(label)}
                {id === "points" && settings.surveyPoints.length > 0 && (
                  <span className="tabular ml-1.5 rounded-full bg-secondary px-1.5 py-px text-xs text-secondary-foreground">
                    {settings.surveyPoints.length}
                  </span>
                )}
              </Tabs.Trigger>
            ))}
          </Tabs.List>

          <div
            className={cn(
              "order-2 ml-auto flex items-center gap-1",
              oneRow.buttons,
            )}
          >
            {status?.mockMode && (
              <span
                className="mr-2 hidden items-center gap-1.5 rounded-full border border-warning/40 bg-warning/10 px-2.5 py-1 text-xs font-medium text-warning sm:inline-flex"
                title={t("shell.mockHint")}
                data-testid="mock-badge"
              >
                <FlaskConical className="h-3.5 w-3.5" />
                {t("shell.mock")}
              </span>
            )}
            <ThemeToggle />
            <AboutDialog />
            <a
              href="https://github.com/hnykda/wifi-heatmapper"
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-10 w-10 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              aria-label={t("shell.source")}
              title="GitHub"
            >
              <GithubIcon className="h-4 w-4" />
            </a>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 pb-16 sm:px-6">
        <SurveyBar onNavigate={setTab} />
        <Tabs.Content value="settings" className="outline-hidden">
          <SettingsEditor />
        </Tabs.Content>
        <Tabs.Content value="floorplan" className="outline-hidden">
          <ClickableFloorplan />
        </Tabs.Content>
        <Tabs.Content value="heatmaps" className="outline-hidden">
          <Heatmaps />
        </Tabs.Content>
        <Tabs.Content value="points" className="outline-hidden">
          <PointsTable
            data={settings.surveyPoints}
            surveyPointActions={surveyPointActions}
            apMapping={withMarkerNames(
              settings.apMapping,
              settings.accessPoints,
            )}
          />
        </Tabs.Content>
      </main>
      <HelpMenu tab={tab} />
    </Tabs.Root>
  );
}
