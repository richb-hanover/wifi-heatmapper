"use client";
import { Palette } from "lucide-react";
import { useSettings } from "@/components/GlobalSettings";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { FormRow } from "./FormRow";
import { GradientEditor } from "./GradientEditor";
import { NumberField } from "./NumberField";
import { useT } from "@/lib/i18n/client";

/**
 * The heat maps' colours and how much they cover the floor plan, in a
 * dialog opened from the Heat maps tab: the maps behind it change live.
 */
export function HeatmapLookSettings() {
  const t = useT();
  const { settings, updateSettings } = useSettings();
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="w-full justify-start"
          data-testid="heatmap-look-open"
        >
          <Palette className="h-4 w-4" />
          {t("look.open")}
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("look.title")}</DialogTitle>
          <DialogDescription>{t("look.intro")}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <FormRow label={t("look.stops")}>
            <GradientEditor
              gradient={settings.gradient}
              onChange={(gradient) => updateSettings({ gradient })}
            />
          </FormRow>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormRow
              id="maxOpacity"
              label={t("look.max")}
              help={t("look.maxHelp")}
            >
              <NumberField
                id="maxOpacity"
                min={0}
                max={1}
                step={0.1}
                value={settings.maxOpacity}
                onChange={(n) => updateSettings({ maxOpacity: n })}
              />
            </FormRow>
            <FormRow
              id="minOpacity"
              label={t("look.min")}
              help={t("look.minHelp")}
            >
              <NumberField
                id="minOpacity"
                min={0}
                max={1}
                step={0.1}
                value={settings.minOpacity}
                onChange={(n) => updateSettings({ minOpacity: n })}
              />
            </FormRow>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
