"use client";
import { useEffect, useState } from "react";
import { Info } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { canOpenDataFolder } from "@/lib/data-folder";
import { useAppStatus } from "@/hooks/useAppStatus";
import { DialogClose } from "@/components/ui/dialog";
import { openReport } from "@/components/help/report-store";
import { pageT, T, useT } from "@/lib/i18n/client";

/** Open the data folder on this computer; a toast says if it failed. */
async function openDataFolder() {
  const res = await fetch("/api/data-folder", { method: "POST" }).catch(
    () => null,
  );
  if (res?.ok) return;
  const t = pageT();
  toast({
    variant: "destructive",
    title: t("about.folderFailed"),
    description: t("about.folderFailedBody"),
  });
}

const SITE = "https://wifi-heatmapper.danielalder.cz";

function docLink(page: string) {
  return function DocLink(text: string) {
    return (
      <a
        className="prose-link"
        href={`${SITE}/docs/${page}`}
        target="_blank"
        rel="noreferrer"
      >
        {text}
      </a>
    );
  };
}

/**
 * Dispatched on `window` to open About. The desktop app's native
 * "About WiFi Heatmapper" menu item sends it (desktop/src-tauri/src/main.rs).
 */
export const SHOW_ABOUT_EVENT = "wifi-heatmapper:show-about";

/**
 * About: what is running, where the data lives, where to get help.
 * The same facts the server prints at start-up, for bug reports.
 */
export function AboutDialog() {
  const t = useT();
  const status = useAppStatus();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const show = () => setOpen(true);
    window.addEventListener(SHOW_ABOUT_EVENT, show);
    return () => window.removeEventListener(SHOW_ABOUT_EVENT, show);
  }, []);

  const rows: [string, string][] = status
    ? [
        [t("about.version"), status.version],
        [t("about.os"), status.osName],
        ["Node", status.nodeVersion],
        ["iperf3", status.iperf3Version ?? t("about.notInstalled")],
        [t("about.dataDir"), status.dataDir],
        ["Docker", t(status.docker ? "common.yes" : "common.no")],
        [
          t("about.measurements"),
          t(status.mockMode ? "about.mock" : "about.real"),
        ],
        ...(status.platform === "darwin" && !status.mockMode
          ? ([
              [
                t("about.helper"),
                status.macosHelper ?? t("about.helperMissing"),
              ],
            ] as [string, string][])
          : []),
      ]
    : [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("about.title")}
          title={t("about.short")}
        >
          <Info className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>WiFi Heatmapper</DialogTitle>
          <DialogDescription>{t("about.what")}</DialogDescription>
        </DialogHeader>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-muted-foreground">{k}</dt>
              <dd className="break-all">
                {v}
                {k === t("about.dataDir") &&
                  canOpenDataFolder(
                    window.location.hostname,
                    status?.docker ?? true,
                  ) && (
                    <>
                      {" "}
                      <button
                        type="button"
                        className="prose-link whitespace-nowrap"
                        onClick={() => void openDataFolder()}
                        data-testid="open-data-folder"
                      >
                        {t("about.openFolder")}
                      </button>
                    </>
                  )}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-muted-foreground">
          <T
            k="about.help"
            tags={{
              report: (text) => (
                <DialogClose asChild>
                  <button
                    type="button"
                    className="prose-link"
                    onClick={() => openReport()}
                    data-testid="about-report"
                  >
                    {text}
                  </button>
                </DialogClose>
              ),
              guide: docLink("using-the-app"),
              faq: docLink("faq"),
            }}
          />
        </p>
        <p className="text-sm text-muted-foreground">
          <T k="about.agent" tags={{ link: docLink("mcp") }} />
        </p>
      </DialogContent>
    </Dialog>
  );
}
