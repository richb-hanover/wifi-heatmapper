import { Download, Maximize2 } from "lucide-react";
import downloadImage, { pngName } from "@/lib/downloadImage";
import { useT } from "@/lib/i18n/client";

/** One rendered heat map with hover actions: enlarge, download. */
const HeatmapImage: React.FC<{
  src: string;
  alt: string;
  onClick: () => void;
}> = ({ src, alt, onClick }) => {
  const t = useT();
  return (
    <figure className="group relative overflow-hidden rounded-md border bg-white">
      <button
        type="button"
        onClick={onClick}
        className="block w-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={t("image.enlargeThis", { title: alt })}
      >
        <img src={src} alt={alt} className="block w-full" />
      </button>
      <div className="pointer-events-none absolute right-2 top-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <button
          type="button"
          onClick={onClick}
          className="pointer-events-auto rounded-md bg-popover/90 p-1.5 text-foreground shadow-float hover:bg-popover"
          aria-label={t("image.enlarge")}
          title={t("image.enlarge")}
        >
          <Maximize2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => downloadImage(src, pngName(alt))}
          className="pointer-events-auto rounded-md bg-popover/90 p-1.5 text-foreground shadow-float hover:bg-popover"
          aria-label={t("image.download")}
          title={t("image.download")}
        >
          <Download className="h-4 w-4" />
        </button>
      </div>
    </figure>
  );
};

export default HeatmapImage;
