import { Info } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useT } from "@/lib/i18n/client";

/** A small "i" that opens a short explanation. Keyboard and touch friendly. */
export const PopoverHelper = ({ text }: { text: string }) => {
  const t = useT();
  return (
    <Popover>
      <PopoverTrigger
        type="button"
        aria-label={t("common.moreInfo")}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Info className="h-3.5 w-3.5" />
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        className="w-72 p-3 text-sm leading-relaxed shadow-float"
      >
        {text}
      </PopoverContent>
    </Popover>
  );
};
