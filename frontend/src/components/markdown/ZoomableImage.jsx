import { useState } from "react";
import { Download, Loader2, X } from "lucide-react";

const filenameFrom = (src, alt) => {
  try {
    const path = new URL(src, window.location.href).pathname;
    const base = path.split("/").pop();
    if (base && /\.(png|jpe?g|webp|gif)$/i.test(base)) return base;
  } catch {
    // fall through to the generated name
  }
  const safeAlt = (alt || "astraai-image")
    .replace(/[^a-z0-9-_]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return `${safeAlt || "astraai-image"}.jpg`;
};

function ZoomableImage({ src, alt }) {
  const [open, setOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async (event) => {
    event.stopPropagation();
    if (downloading) return;
    setDownloading(true);

    try {
      const response = await fetch(src, { mode: "cors" });
      if (!response.ok) throw new Error(`Download failed: ${response.status}`);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filenameFrom(src, alt);
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Image download failed:", error);
      window.open(src, "_blank", "noopener,noreferrer");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <>
      <div className="group relative h-24 w-24 overflow-hidden rounded-lg">
        <img
          src={src}
          alt={alt || "image"}
          onClick={() => setOpen(true)}
          className="h-full w-full cursor-pointer object-cover transition hover:opacity-80"
        />
        <button
          type="button"
          onClick={handleDownload}
          aria-label="Download image"
          title="Download image"
          className="absolute bottom-1 right-1 flex h-7 w-7 items-center justify-center rounded-md bg-black/70 text-white opacity-0 transition-opacity hover:bg-black/85 group-hover:opacity-100 focus:opacity-100"
        >
          {downloading ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Download size={14} strokeWidth={2} />
          )}
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          onClick={() => setOpen(false)}
        >
          <div className="absolute right-4 top-4 flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownload}
              aria-label="Download image"
              title="Download image"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-black/50 text-white transition-colors hover:bg-black/70"
            >
              {downloading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Download size={18} strokeWidth={2} />
              )}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close image"
              title="Close"
              className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/15 bg-black/50 text-white transition-colors hover:bg-black/70"
            >
              <X size={18} strokeWidth={2} />
            </button>
          </div>
          <img
            src={src}
            alt={alt || "image"}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90vh] max-w-[90vw] object-contain"
          />
        </div>
      )}
    </>
  );
}

export default ZoomableImage;
