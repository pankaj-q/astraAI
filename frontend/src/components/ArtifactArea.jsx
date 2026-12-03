import { useState, useEffect, useCallback } from "react";
import {
  Copy,
  Download,
  Code2,
  Eye,
  FileText,
  Image as ImageIcon,
  Table2,
  Presentation,
  ChevronsLeft,
  ChevronsRight,
  ExternalLink,
} from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { oneLight } from "react-syntax-highlighter/dist/esm/styles/prism";

const artifactMeta = {
  code: { label: "Code", icon: Code2 },
  document: { label: "Document", icon: FileText },
  markdown: { label: "Markdown", icon: FileText },
  html: { label: "HTML", icon: Code2 },
  research: { label: "Research", icon: FileText },
  image: { label: "Image", icon: ImageIcon },
  data: { label: "Data", icon: Table2 },
  presentation: { label: "Presentation", icon: Presentation },
  pdf: { label: "PDF", icon: FileText },
  ppt: { label: "PowerPoint", icon: Presentation },
  pptx: { label: "PowerPoint", icon: Presentation },
};

const PREVIEW_FILE = /\.(html?|css|m?js|jsx)$/i;

// Preview only makes sense for web output (HTML / CSS / JS).
function isPreviewArtifact(artifact) {
  if (!artifact) return false;
  if (artifact.type === "html") return true;

  const lang = String(artifact.language || "").toLowerCase();
  if (["html", "css", "javascript", "js", "jsx"].includes(lang)) return true;

  if (
    Array.isArray(artifact.files) &&
    artifact.files.some((f) => PREVIEW_FILE.test(f.name || f.path || f.filename || ""))
  ) {
    return true;
  }

  const content = typeof artifact.content === "string" ? artifact.content : "";
  return (
    /```\s*(html|css|javascript|js|jsx)\b/i.test(content) ||
    /<!doctype\s+html|<html[\s>]/i.test(content)
  );
}

// Merge the artifact's html/css/js into a single document for the iframe.
function buildPreviewDocument(artifact) {
  let html = "";
  let css = "";
  let js = "";

  const addFile = (name, code) => {
    if (!code) return;
    const n = String(name || "").toLowerCase();
    if (n.endsWith(".css")) css += `\n${code}`;
    else if (n.endsWith(".js") || n.endsWith(".mjs") || n.endsWith(".jsx")) js += `\n${code}`;
    else if (n.endsWith(".html") || n.endsWith(".htm")) html += `\n${code}`;
  };

  const files = Array.isArray(artifact.files) ? artifact.files : [];
  files.forEach((f) =>
    addFile(f.name || f.filename || f.path, f.content ?? f.code ?? ""),
  );

  if (!files.length) {
    const content = typeof artifact.content === "string" ? artifact.content : "";
    const fenced = [
      ...content.matchAll(/```(html|css|javascript|js|jsx)\s*\n([\s\S]*?)```/gi),
    ];

    if (fenced.length) {
      fenced.forEach(([, lang, code]) => {
        const l = lang.toLowerCase();
        if (l === "css") css += `\n${code}`;
        else if (l === "js" || l === "javascript" || l === "jsx") js += `\n${code}`;
        else html += `\n${code}`;
      });
    } else {
      // The model may have been cut off before closing the fence.
      const open = content.match(/```(html|css|javascript|js|jsx)\s*\n([\s\S]*)$/i);
      if (open) {
        const l = open[1].toLowerCase();
        if (l === "css") css = open[2];
        else if (l === "js" || l === "javascript" || l === "jsx") js = open[2];
        else html = open[2];
      } else {
        const lang = String(artifact.language || "").toLowerCase();
        if (lang === "css") css = content;
        else if (lang === "js" || lang === "javascript" || lang === "jsx") js = content;
        else html = content;
      }
    }
  }

  const styleTag = css ? `<style>\n${css}\n</style>` : "";
  const scriptTag = js ? `<script>\n${js}\n</script>` : "";

  if (/<html[\s>]/i.test(html)) {
    let doc = html;
    if (css) {
      doc = /<\/head>/i.test(html)
        ? doc.replace(/<\/head>/i, `${styleTag}</head>`)
        : `${styleTag}${doc}`;
    }
    if (js) {
      doc = /<\/body>/i.test(html)
        ? doc.replace(/<\/body>/i, `${scriptTag}</body>`)
        : `${doc}${scriptTag}`;
    }
    return doc;
  }

  return `<!doctype html><html><head><meta charset="utf-8" />${styleTag}</head><body>${html}${scriptTag}</body></html>`;
}

function ArtifactArea({ artifact, onCollapsedChange }) {
  const [copied, setCopied] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [view, setView] = useState("code");
  const [width, setWidth] = useState(440);
  const [dragging, setDragging] = useState(false);
  const [isDark, setIsDark] = useState(false);

  // Let the layout reserve space for the collapsed rail so the chat never
  // renders underneath the artifact pane's border.
  useEffect(() => {
    onCollapsedChange?.(collapsed);
  }, [collapsed, onCollapsedChange]);

  useEffect(() => {
    const checkTheme = () => {
      setIsDark(document.documentElement.classList.contains("dark"));
    };
    checkTheme();
    const observer = new MutationObserver(checkTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const startDrag = useCallback((e) => {
    e.preventDefault();
    setDragging(true);
  }, []);

  useEffect(() => {
    if (!dragging) return;
    const onMove = (e) => {
      const next = window.innerWidth - e.clientX;
      setWidth(Math.min(Math.max(next, 320), window.innerWidth * 0.6));
    };
    const onUp = () => setDragging(false);
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [dragging]);

  // Hidden completely until an agent produces an artifact.
  if (!artifact) return null;

  const meta = artifactMeta[artifact.type] || artifactMeta.code;
  const Icon = meta.icon;

  const handleCopy = async () => {
    try {
      const text =
        typeof artifact.content === "string"
          ? artifact.content
          : JSON.stringify(artifact.content, null, 2);
      await navigator.clipboard.writeText(text || "");
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const isFileLink =
    artifact.type === "pdf" ||
    artifact.type === "ppt" ||
    artifact.type === "pptx" ||
    artifact.type === "image";

  const downloadFileName = () => {
    const fallback =
      (artifact.title || (artifact.type === "pdf" ? "document" : "image"))
        .replace(/[^a-z0-9-_]+/gi, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 48) || "artifact";

    try {
      const base = new URL(artifact.content, window.location.href).pathname
        .split("/")
        .pop();
      if (base && /\.(pdf|pptx?|png|jpe?g|webp|gif)$/i.test(base)) return base;
    } catch {
      // fall back to the generated name below
    }

    if (artifact.type === "pdf") return `${fallback}.pdf`;
    if (artifact.type === "ppt" || artifact.type === "pptx") return `${fallback}.pptx`;
    return `${fallback}.jpg`;
  };

  const handleDownload = async () => {
    if (isFileLink) {
      try {
        const response = await fetch(artifact.content);
        if (!response.ok) throw new Error(`Download failed: ${response.status}`);
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = downloadFileName();
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
      } catch (error) {
        console.error("Artifact download failed:", error);
        window.open(artifact.content, "_blank", "noopener,noreferrer");
      }
      return;
    }

    const text =
      typeof artifact.content === "string"
        ? artifact.content
        : JSON.stringify(artifact.content, null, 2);
    const blob = new Blob([text || ""], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${artifact.title || "artifact"}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const contentText =
    typeof artifact.content === "string"
      ? artifact.content
      : JSON.stringify(artifact.content, null, 2) || "";

  // Pull fenced code blocks out of an agent reply so the "Code" tab shows
  // just the code, while "Preview" renders the full formatted answer.
  const extractCode = (text) => {
    if (typeof text !== "string") return "";
    const blocks = [...text.matchAll(/```[a-zA-Z0-9+#_.-]*\n([\s\S]*?)```/g)].map(
      (m) => m[1],
    );
    if (blocks.length) return blocks.join("\n\n");
    // Fallback for responses cut off before the closing fence.
    const open = text.match(/```[a-zA-Z0-9+#_.-]*\n([\s\S]*)$/);
    return open ? open[1] : text;
  };

  const canPreview = isPreviewArtifact(artifact);
  const previewDoc = canPreview ? buildPreviewDocument(artifact) : "";
  const activeView = canPreview ? view : "code";

  const renderImage = () => (
    <div className="absolute inset-0 flex items-center justify-center overflow-auto p-4">
      <img
        src={artifact.content || artifact.images?.[0]}
        alt={artifact.title || "Artifact"}
        className="max-h-full max-w-full rounded-lg object-contain"
      />
    </div>
  );

  const renderCodeView = () => {
    if (artifact.type === "image") return renderImage();

    return (
      <div className="absolute inset-0 overflow-y-auto overflow-x-auto">
        <SyntaxHighlighter
          language={artifact.language || "text"}
          style={isDark ? vscDarkPlus : oneLight}
          customStyle={{
            margin: 0,
            background: isDark ? "transparent" : "#f8f9fa",
            padding: "1rem",
            fontSize: "0.85rem",
            borderRadius: "0",
            overflow: "visible",
            minWidth: "100%",
          }}
          showLineNumbers
          wrapLongLines
        >
          {artifact.type === "code" ? extractCode(contentText) : contentText}
        </SyntaxHighlighter>
      </div>
    );
  };

  const renderPreviewView = () => (
    <iframe
      title={artifact.title || "Artifact preview"}
      srcDoc={previewDoc}
      sandbox="allow-scripts allow-forms allow-modals allow-popups"
      className="absolute inset-0 h-full w-full border-0 bg-white"
    />
  );

  const renderBody = () => {
    if (artifact.loading) {
      return (
        <div className="h-full space-y-3 overflow-y-auto p-4">
          <div className="h-4 w-1/3 animate-pulse rounded bg-gray-200 dark:bg-[#252A32]" />
          <div className="h-3 w-full animate-pulse rounded bg-gray-200 dark:bg-[#1E2228]" />
          <div className="h-3 w-5/6 animate-pulse rounded bg-gray-200 dark:bg-[#1E2228]" />
          <div className="h-3 w-2/3 animate-pulse rounded bg-gray-200 dark:bg-[#1E2228]" />
        </div>
      );
    }

    if (artifact.error) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
          <p className="text-sm text-[#F87171]">{artifact.error}</p>
          {artifact.onRetry && (
            <button
              onClick={artifact.onRetry}
              className="rounded-lg border border-[#252A32] px-3 py-1.5 text-xs text-gray-900 dark:text-[#F3F4F6] hover:bg-gray-100 dark:bg-[#191D24]"
            >
              Retry
            </button>
          )}
        </div>
      );
    }

    if (!artifact.content && !artifact.images?.length && !artifact.slides?.length) {
      return (
        <div className="flex h-full items-center justify-center p-6 text-center text-sm text-gray-600 dark:text-[#A7ABB1]">
          No artifact content available.
        </div>
      );
    }

    if (artifact.type === "pdf") {
      return (
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex shrink-0 items-center gap-2 border-b border-gray-200 dark:border-[#24272C] px-3 py-2">
            <span className="min-w-0 flex-1 truncate text-xs text-gray-600 dark:text-[#A7ABB1]">
              {downloadFileName()}
            </span>
            <a
              href={artifact.content}
              target="_blank"
              rel="noreferrer"
              aria-label="Open PDF in a new tab"
              title="Open in new tab"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#252A32] text-gray-600 dark:text-[#A7ABB1] transition-colors hover:border-gray-300 dark:border-[#3A3D42] hover:text-gray-900 dark:hover:text-white"
            >
              <ExternalLink size={14} strokeWidth={2} />
            </a>
            <button
              type="button"
              onClick={handleDownload}
              className="flex shrink-0 items-center gap-1.5 rounded-md bg-[#2563EB] px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8]"
            >
              <Download size={14} strokeWidth={2} />
              Download PDF
            </button>
          </div>
          <iframe
            src={artifact.content}
            title={artifact.title || "PDF document"}
            className="min-h-0 w-full flex-1 border-0 bg-white"
          />
        </div>
      );
    }

    if (artifact.type === "ppt" || artifact.type === "pptx") {
      const slides = Array.isArray(artifact.slides) ? artifact.slides : [];
      return (
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex shrink-0 items-center gap-2 border-b border-gray-200 dark:border-[#24272C] px-3 py-2">
            <span className="min-w-0 flex-1 truncate text-xs text-gray-600 dark:text-[#A7ABB1]">
              {downloadFileName()}
            </span>
            <button
              type="button"
              onClick={handleDownload}
              className="flex shrink-0 items-center gap-1.5 rounded-md bg-[#2563EB] px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8]"
            >
              <Download size={14} strokeWidth={2} />
              Download PPTX
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto p-3">
            <div className="mb-3 rounded-lg border border-[#252A32] bg-gray-100 dark:bg-[#191D24] p-3">
              <p className="text-sm font-semibold text-gray-900 dark:text-[#F3F4F6]">
                {artifact.title || "Presentation"}
              </p>
              <p className="mt-1 text-xs text-gray-600 dark:text-[#A7ABB1]">
                {slides.length} content slide{slides.length === 1 ? "" : "s"} · title slide included
              </p>
            </div>
            <ol className="space-y-2">
              {slides.map((slide, index) => (
                <li
                  key={index}
                  className="rounded-lg border border-[#252A32] bg-white dark:bg-[#111316] p-3"
                >
                  <div className="flex items-start gap-2">
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#2563EB]/15 dark:bg-[#3B82F6]/15 text-[10px] font-semibold text-[#2563EB] dark:text-[#3B82F6]">
                      {index + 2}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-gray-900 dark:text-[#F3F4F6]">
                        {slide.title || `Slide ${index + 2}`}
                      </p>
                      {Array.isArray(slide.bullets) && slide.bullets.length > 0 && (
                        <ul className="mt-1.5 space-y-1">
                          {slide.bullets.map((bullet, bulletIndex) => (
                            <li
                              key={bulletIndex}
                              className="flex items-start gap-1.5 text-xs text-gray-600 dark:text-[#A7ABB1]"
                            >
                              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#2563EB] dark:bg-[#3B82F6]" />
                              <span>{bullet}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {Array.isArray(slide.paragraphs) &&
                        slide.paragraphs.length > 0 && (
                          <p className="mt-1.5 text-xs text-gray-600 dark:text-[#A7ABB1]">
                            {slide.paragraphs.join(" ")}
                          </p>
                        )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
            {slides.length === 0 && (
              <p className="text-center text-xs text-gray-600 dark:text-[#A7ABB1]">
                No slide details available. Use Download PPTX to open the file.
              </p>
            )}
          </div>
        </div>
      );
    }

    return activeView === "preview" ? renderPreviewView() : renderCodeView();
  };

  return (
    <>
      {collapsed && (
        <button
          onClick={() => setCollapsed(false)}
          aria-label="Open artifact panel"
          className="fixed bottom-4 right-4 z-50 flex h-11 w-11 items-center justify-center rounded-full border border-[#252A32] bg-white dark:bg-[#14171C] text-gray-600 dark:text-[#A7ABB1] shadow-lg transition-colors hover:text-gray-900 dark:hover:text-white md:hidden"
        >
          <ChevronsLeft size={20} />
        </button>
      )}
      <aside
        className="flex h-screen shrink-0 flex-col overflow-hidden border-l border-gray-200 dark:border-[#24272C] bg-white dark:bg-[#14171C] text-gray-900 dark:text-[#F3F4F6] transition-[width] duration-300 ease-in-out md:absolute md:right-0 md:top-[45px] md:z-30 md:h-[calc(100vh_-_45px)]"
        style={{ width: collapsed ? 48 : (typeof window !== "undefined" && window.innerWidth < 768 ? "100%" : width), maxWidth: collapsed ? 48 : "65vw", right: 0 }}
      >
      {/* Resize handle between chat area and artifact area */}
      {!collapsed && (
        <div
          onMouseDown={startDrag}
          className="absolute left-0 top-0 z-20 hidden h-full w-1 cursor-col-resize bg-transparent transition-colors hover:bg-[#2563EB]/40 dark:hover:bg-[#3B82F6]/40 md:block"
        />
      )}

      {collapsed ? (
        <div className="flex h-full w-full flex-col items-center gap-4 py-3">
          <button
            onClick={() => setCollapsed(false)}
            aria-label="Open artifact panel"
            title="Open artifact panel"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#252A32] bg-white dark:bg-[#111316] text-gray-600 dark:text-[#A7ABB1] transition-colors hover:border-gray-300 dark:border-[#3A3D42] hover:bg-gray-100 dark:bg-[#191D24] hover:text-gray-900 dark:hover:text-white"
          >
            <ChevronsLeft size={18} />
          </button>
          <button
            onClick={() => setCollapsed(false)}
            title={artifact.title || "Artifact"}
            className="flex min-h-0 flex-1 items-center justify-center overflow-hidden hover:text-gray-900 dark:hover:text-white"
          >
            <span className="max-h-[70vh] overflow-hidden text-ellipsis whitespace-nowrap text-xs font-medium text-gray-600 dark:text-[#A7ABB1] [writing-mode:vertical-rl] rotate-180">
              {artifact.title || "Artifact"}
            </span>
          </button>
        </div>
      ) : (
        <>
          {/* Header: right panel toggle sits at the top-right corner */}
          <div className="flex shrink-0 items-start justify-between gap-2 border-b border-gray-200 dark:border-[#24272C] bg-white dark:bg-[#111316] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <Icon size={16} strokeWidth={2} className="shrink-0 text-gray-600 dark:text-[#A7ABB1]" />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-gray-900 dark:text-[#F3F4F6]">
                  {artifact.title || "Artifact"}
                </p>
                <p className="text-[11px] capitalize text-gray-600 dark:text-[#A7ABB1]">
                  {meta.label}
                  {artifact.updatedAt
                    ? ` · ${new Date(artifact.updatedAt).toLocaleTimeString()}`
                    : ""}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {artifact.type !== "pdf" &&
                artifact.type !== "ppt" &&
                artifact.type !== "pptx" && (
                <button
                  onClick={handleCopy}
                  aria-label="Copy artifact"
                  title={copied ? "Copied!" : "Copy"}
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 dark:text-[#A7ABB1] transition-colors hover:bg-gray-100 dark:bg-[#191D24] hover:text-gray-900 dark:hover:text-white"
                >
                  {copied ? (
                    <span className="text-[11px] font-medium text-[#22C55E]">Copied</span>
                  ) : (
                    <Copy size={16} strokeWidth={2} />
                  )}
                </button>
              )}
              <button
                onClick={handleDownload}
                aria-label="Download artifact"
                title="Download"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 dark:text-[#A7ABB1] transition-colors hover:bg-gray-100 dark:bg-[#191D24] hover:text-gray-900 dark:hover:text-white"
              >
                <Download size={16} strokeWidth={2} />
              </button>
              <button
                onClick={() => setCollapsed(true)}
                aria-label="Collapse artifact panel"
                title="Collapse"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#252A32] bg-white dark:bg-[#14171C] text-gray-600 dark:text-[#A7ABB1] transition-colors hover:border-gray-300 dark:border-[#3A3D42] hover:bg-gray-100 dark:bg-[#191D24] hover:text-gray-900 dark:hover:text-white"
              >
                <ChevronsRight size={18} />
              </button>
            </div>
          </div>

          {/* Code / Preview switch (images, PDFs and PPTs render directly) */}
          {artifact.type !== "image" &&
            artifact.type !== "pdf" &&
            artifact.type !== "ppt" &&
            artifact.type !== "pptx" && (
            <div className="flex shrink-0 items-center gap-1 border-b border-gray-200 dark:border-[#24272C] bg-white dark:bg-[#111316] px-2 py-1.5">
              <button
                onClick={() => setView("code")}
                className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  activeView === "code"
                    ? "bg-gray-100 dark:bg-[#191D24] text-gray-900 dark:text-[#F3F4F6]"
                    : "text-gray-600 dark:text-[#A7ABB1] hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                <Code2 size={14} strokeWidth={2} />
                Code
              </button>
              {canPreview && (
                <button
                  onClick={() => setView("preview")}
                  className={`flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    activeView === "preview"
                      ? "bg-gray-100 dark:bg-[#191D24] text-gray-900 dark:text-[#F3F4F6]"
                      : "text-gray-600 dark:text-[#A7ABB1] hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  <Eye size={14} strokeWidth={2} />
                  Preview
                </button>
              )}
            </div>
          )}

          <div className="relative min-h-0 flex-1 overflow-hidden">{renderBody()}</div>

          <div className="shrink-0 border-t border-gray-200 dark:border-[#24272C] bg-white dark:bg-[#111316] px-4 py-1.5">
            <p className="text-center text-[10px] leading-4 text-gray-500 dark:text-[#8B8F96]">
              Generated by AstraAI — verify important information.
            </p>
          </div>
        </>
      )}
    </aside>
    </>
  );
}

export default ArtifactArea;
