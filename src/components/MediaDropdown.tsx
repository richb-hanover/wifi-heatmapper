"use client";

import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, FileUp, ImagePlus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { AlertDialogModal } from "@/components/AlertDialogModal";
import { PdfPageDialog } from "@/components/PdfPageDialog";
import { useFilePasteDrop } from "@/hooks/useFilePasteDrop";
import {
  importSurveyFile,
  tryOpenPdf,
  uploadFloorplan,
  uploadPdfPage,
} from "@/lib/add-floorplan";
import {
  kindOfFile,
  pastedImageName,
  pdfPageName,
} from "@/lib/floorplan-files";
import type { OpenPdf } from "@/lib/pdf-floorplan";
import { cn } from "@/lib/utils";
import { pageT, useT } from "@/lib/i18n/client";

async function listFloorplans(): Promise<string[]> {
  const res = await fetch("/api/media");
  if (!res.ok) throw new Error(pageT()("floorplans.listFailed"));
  const data = await res.json();
  return data.files as string[];
}

/**
 * Pick or add a floor plan: a menu of the saved images and an Upload
 * button, compact enough for the survey bar. An image or a PDF can also be
 * pasted or dropped anywhere on the page; a page of a PDF is turned into an
 * image here, in the browser. The menu also imports an exported survey.
 * Images live in <data dir>/media and are served by /api/media/<name>.
 * The list is read again each time the menu opens, so an image deleted or
 * added elsewhere shows up.
 */
export default function FloorplanPicker({
  value,
  onChange,
}: {
  value: string; // current floor plan file name
  onChange: (name: string) => void;
}) {
  const t = useT();
  const [files, setFiles] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  // the same, readable at once by a second paste or drop
  const busy = useRef(false);
  // a PDF with several pages, waiting for one to be chosen
  const [pdf, setPdf] = useState<{ doc: OpenPdf; name: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  const showFiles = (list: string[]) => {
    setFiles(list);
    setError(null);
  };
  const showError = (err: unknown) => setError((err as Error).message);
  const fetchFiles = () => listFloorplans().then(showFiles, showError);

  useEffect(() => {
    let current = true;
    listFloorplans().then(
      (list) => current && showFiles(list),
      (err: unknown) => current && showError(err),
    );
    return () => {
      current = false;
    };
  }, []);

  const start = () => {
    busy.current = true;
    setUploading(true);
  };
  const stop = () => {
    busy.current = false;
    setUploading(false);
  };
  const fail = (title: string, description: string) => {
    stop();
    toast({ variant: "destructive", title, description });
  };
  /** Show the floor plan that was just saved. */
  const finish = async (name: string, title: string, description: string) => {
    await fetchFiles();
    onChange(name);
    stop();
    toast({ title, description });
  };

  const finishUpload = (result: { name: string } | { error: string }) =>
    "error" in result
      ? fail(t("floorplans.uploadFailed"), result.error)
      : finish(
          result.name,
          t("floorplans.added"),
          t("floorplans.addedBody", { name: result.name }),
        );

  const addPdfPage = async (doc: OpenPdf, fileName: string, page: number) => {
    setPdf(null);
    start();
    const name = pdfPageName(fileName, page, doc.pageCount);
    await finishUpload(await uploadPdfPage(doc, page, name));
  };

  const addFile = async (file: File, pasted = false) => {
    if (busy.current) return;
    const kind = kindOfFile(file);
    if (!kind)
      return fail(t("floorplans.notAFloorplan"), t("floorplans.whatWorks"));
    start();
    if (kind === "image") {
      const name = pasted ? pastedImageName(file, new Date()) : file.name;
      const result = await uploadFloorplan(file, name, {
        findFreeName: pasted,
      });
      return finishUpload(result);
    }
    if (kind === "pdf") {
      const doc = await tryOpenPdf(file);
      if ("error" in doc) return fail(t("floorplans.pdfFailed"), doc.error);
      if (doc.pageCount === 1) return addPdfPage(doc, file.name, 1);
      stop();
      return setPdf({ doc, name: file.name });
    }
    const result = await importSurveyFile(file);
    if ("error" in result) {
      return fail(t("floorplans.importFailed"), result.error);
    }
    const { name, points } = result;
    return finish(
      name,
      t("floorplans.imported"),
      t("floorplans.importedBody", { name, count: points }),
    );
  };

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) void addFile(file);
  };

  const { dropping } = useFilePasteDrop((dropped, how) => {
    if (busy.current) return;
    if (dropped.length > 1) {
      fail(t("floorplans.oneAtATime"), t("floorplans.whatWorks"));
    } else {
      void addFile(dropped[0], how === "paste");
    }
  });

  const filteredFiles = files.filter((f) =>
    f.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <DropdownMenu.Root
        onOpenChange={(open) => {
          setSearch("");
          if (open) void fetchFiles();
        }}
      >
        <DropdownMenu.Trigger asChild>
          <button
            type="button"
            data-testid="floorplan-picker"
            aria-label={
              value
                ? t("floorplans.current", { name: value })
                : t("floorplans.none")
            }
            className="field inline-flex h-9 w-auto max-w-[min(22rem,70vw)] items-center justify-between gap-2 text-left"
          >
            <span className="truncate">{value || t("floorplans.choose")}</span>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
          </button>
        </DropdownMenu.Trigger>

        <DropdownMenu.Content
          align="start"
          sideOffset={4}
          className="z-50 min-w-[16rem] max-w-[90vw] rounded-md border bg-popover p-1 text-popover-foreground shadow-float"
        >
          {files.length > 6 && (
            <div className="p-1 pb-2">
              <input
                type="text"
                placeholder={t("common.filter")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="field h-8"
                onKeyDown={(e) => e.stopPropagation()}
              />
            </div>
          )}

          <div className="max-h-[50vh] overflow-y-auto">
            {filteredFiles.length === 0 && (
              <div className="px-2 py-3 text-sm text-muted-foreground">
                {t("floorplans.noMatch")}
              </div>
            )}
            {filteredFiles.map((item) => (
              <DropdownMenu.Item
                key={item}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden",
                  "data-highlighted:bg-accent",
                  item === value && "font-medium",
                )}
                onSelect={() => onChange(item)}
              >
                <Check
                  className={cn(
                    "h-4 w-4 shrink-0 text-brand",
                    item !== value && "invisible",
                  )}
                />
                <span className="truncate">{item}</span>
              </DropdownMenu.Item>
            ))}
          </div>

          <DropdownMenu.Separator className="my-1 h-px bg-border" />

          <DropdownMenu.Item
            onSelect={() => fileInputRef.current?.click()}
            className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden data-highlighted:bg-accent"
          >
            <ImagePlus className="h-4 w-4 shrink-0 text-muted-foreground" />
            {t("floorplans.uploadMenu")}
          </DropdownMenu.Item>
          <DropdownMenu.Item
            onSelect={() => importInputRef.current?.click()}
            data-testid="survey-import"
            className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden data-highlighted:bg-accent"
          >
            <FileUp className="h-4 w-4 shrink-0 text-muted-foreground" />
            {t("floorplans.import")}
          </DropdownMenu.Item>
          <p className="px-2 py-1.5 text-xs text-muted-foreground">
            {t("floorplans.pasteHint")}
          </p>
        </DropdownMenu.Content>
      </DropdownMenu.Root>

      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        data-testid="floorplan-upload"
        title={t("floorplans.uploadHint")}
      >
        <ImagePlus className="h-4 w-4" />
        {uploading ? t("floorplans.uploading") : t("floorplans.upload")}
      </Button>

      <input
        type="file"
        accept="image/png,image/jpeg,image/webp,application/pdf"
        ref={fileInputRef}
        onChange={onFileInput}
        className="hidden"
        data-testid="floorplan-file-input"
      />
      <input
        type="file"
        accept="application/json,.json"
        ref={importInputRef}
        onChange={onFileInput}
        className="hidden"
        data-testid="survey-import-input"
      />
      {pdf && (
        <PdfPageDialog
          pdf={pdf.doc}
          fileName={pdf.name}
          onChoose={(page) => void addPdfPage(pdf.doc, pdf.name, page)}
          onCancel={() => {
            pdf.doc.close();
            setPdf(null);
          }}
        />
      )}
      {dropping && (
        <div
          className="pointer-events-none fixed inset-2 z-50 flex items-center justify-center rounded-lg border-2 border-dashed border-brand bg-background/80"
          data-testid="drop-highlight"
        >
          <p className="rounded-md border bg-popover px-4 py-2 font-medium text-popover-foreground shadow-float">
            {t("floorplans.drop")}
          </p>
        </div>
      )}
      {error && <p className="basis-full text-xs text-destructive">{error}</p>}
    </div>
  );
}

/** Delete the current floor plan and its survey, after asking. */
export function DeleteFloorplanButton({
  value,
  pointCount,
  onDelete,
}: {
  value: string;
  pointCount: number;
  onDelete: (name: string) => Promise<void>;
}) {
  const t = useT();
  return (
    <AlertDialogModal
      title={t("floorplans.deleteTitle", { name: value })}
      description={
        pointCount > 0
          ? t("floorplans.deleteBody", { count: pointCount })
          : t("floorplans.deleteEmpty")
      }
      confirmLabel={t("floorplans.delete")}
      destructive
      onConfirm={() => onDelete(value)}
      onCancel={() => {}}
      disabled={!value}
    >
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={!value}
        data-testid="floorplan-delete"
      >
        <Trash2 className="h-4 w-4" />
        {t("floorplans.deleteThis")}
      </Button>
    </AlertDialogModal>
  );
}
