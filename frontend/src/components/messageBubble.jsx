import { useState } from "react";
import { Copy, Check } from "lucide-react";
import MarkdownRenderer from "./markdown/MarkdownRenderer.jsx";
import ZoomableImage from "./markdown/ZoomableImage.jsx";

function MessageBubble({ message }) {
  const isUser = message.role === "user";
  const content = message.content || message.message || "";
  const images = Array.isArray(message.images) ? message.images : [];
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div className={`group ${isUser ? "max-w-[85%]" : "max-w-full"}`}>
        <div
          className={`px-4 py-3 text-sm ${
            isUser
              ? "w-fit max-w-full rounded-2xl bg-gray-200 dark:bg-[#292D35] text-gray-900 dark:text-[#F3F4F6]"
              : "w-full rounded-none bg-gray-100 dark:bg-[#15171A] text-gray-700 dark:text-[#D1D5DB]"
          }`}
        >
          <MarkdownRenderer content={content} />

          {images.length > 0 && (
            <div className="mt-2 flex flex-row flex-wrap gap-2">
              {images.map((src, idx) => (
                <ZoomableImage key={idx} src={src} alt={`result-${idx}`} />
              ))}
            </div>
          )}
        </div>

        {isUser && (
          <div className={`mt-1 flex ${isUser ? "justify-end" : "justify-start"}`}>
            <button
              type="button"
              onClick={handleCopy}
              aria-label="Copy message"
              className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs text-gray-500 dark:text-[#858990] opacity-0 transition-opacity group-hover:opacity-100 hover:text-gray-900 dark:hover:text-[#E8E9EB]"
            >
              {copied ? <Check size={12} /> : <Copy size={12} />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

export default MessageBubble;
