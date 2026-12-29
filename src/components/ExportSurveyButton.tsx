"use client";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/use-toast";
import { getSurveyExport } from "@/lib/fileHandler";
import { downloadText } from "@/lib/exportCsv";
import { sanitizeFilename } from "@/lib/utils";
import { useT } from "@/lib/i18n/client";

/**
 * Downloads the survey as the server has it saved (points and settings,
 * never the sudo password) with the floor plan image inside, under the same
 * name as the file on disk. The floor plan menu imports it.
 */
export function ExportSurveyButton({
  floorplan,
  variant = "outline",
  className,
  children,
  testId = "export-json",
}: {
  floorplan: string;
  variant?: "outline" | "link";
  className?: string;
  children?: React.ReactNode;
  testId?: string;
}) {
  const t = useT();
  const exportJson = async () => {
    const survey = await getSurveyExport(floorplan).catch(() => undefined);
    if (!survey) {
      toast({
        variant: "destructive",
        title: t("export.failed"),
        description:
          survey === null ? t("export.nothing") : t("error.noAnswer"),
      });
      return;
    }
    downloadText(
      JSON.stringify(survey, null, 2),
      `${sanitizeFilename(floorplan)}.json`,
      "application/json",
    );
    if (!survey.floorplanImage) {
      toast({
        title: t("export.noImage"),
        description: t("export.noImageBody"),
      });
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size="sm"
      className={className}
      onClick={() => void exportJson()}
      disabled={!floorplan}
      data-testid={testId}
      title={t("export.hint")}
    >
      {variant === "outline" && <Download className="h-3.5 w-3.5" />}
      {children ?? t("export.json")}
    </Button>
  );
}
