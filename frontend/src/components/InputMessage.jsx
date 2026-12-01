import { useState, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import { setArtifacts } from "../pages/redux/messageSlice.js";
import { Send, Paperclip, Mic, Zap, MessageSquare, Code2, FileText, Presentation, ImageIcon, Globe, ChevronDown, Volume2, VolumeX } from "lucide-react";
import { playTypingSound, stopTypingSound, setTypingSoundEnabled } from "../utils/typingSound.js";

function InputMessage({ onSend, loading = false }) {
  const dispatch = useDispatch();
  const [value, setValue] = useState("");
  const[selectedAgent, setSelectedAgent] = useState("auto");
  const [agentMenuOpen, setAgentMenuOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [soundOn, setSoundOn] = useState(() => localStorage.getItem("astra:typingSound") !== "off");
  const dropdownRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setAgentMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();

    const text = value.trim();

    if ((!text && !selectedFile) || loading) return;
    console.log("send message", text);

    dispatch(setArtifacts([]));
    onSend(text || "Analyze this file", selectedAgent, selectedFile);
    setValue("");
    setSelectedFile(null);
  }
  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    setTypingSoundEnabled(next);
    localStorage.setItem("astra:typingSound", next ? "on" : "off");
    if (!next) stopTypingSound();
  };

  const agents = [
    {
      id: "auto",
      icon: Zap,
      lable: "Auto",
    },
    {
      id: "chat",
      icon: MessageSquare,
      lable: "Chat",
    },
    {
      id: "coding",
      icon: Code2,
      lable: "Coding",
    },
    {
      id: "pdf",
      icon: FileText,
      lable: "PDF",
    },
    {
      id: "ppt",
      icon: Presentation,
      lable: "PPT",
    },
    {
      id: "image",
      icon: ImageIcon,
      lable: "Image",
    },
    {
      id: "search",
      icon: Globe,
      lable: "Search",
    },
  ];
  

  return (
    <div className="w-full bg-gray-100 dark:bg-[#15171A] px-4 pb-5 pt-3 sm:px-6">
      <form onSubmit={handleSubmit} className="mx-auto w-full max-w-4xl">
        <div className="rounded-2xl border border-gray-300 dark:border-[#363A40] bg-white dark:bg-[#111316]">
          {selectedFile && (
            <div className="flex items-center gap-2 px-4 pt-3 pb-1">
              <span className="inline-flex items-center gap-2 rounded-lg border border-gray-300 dark:border-[#30343A] bg-gray-100 dark:bg-[#1A1C20] px-2.5 py-1 text-xs text-gray-600 dark:text-[#A7ABB1]">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={selectedFile.name}
                    className="h-9 w-9 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <Paperclip size={12} />
                )}
                <span className="max-w-[140px] truncate">{selectedFile.name}</span>
                <span className="shrink-0 text-gray-400 dark:text-[#686D75]">
                  {selectedFile.size < 1024
                    ? `${selectedFile.size} B`
                    : selectedFile.size < 1024 * 1024
                    ? `${(selectedFile.size / 1024).toFixed(1)} KB`
                    : `${(selectedFile.size / (1024 * 1024)).toFixed(1)} MB`}
                </span>
                <button
                  type="button"
                  aria-label="Remove attachment"
                  onClick={() => {
                    setSelectedFile(null);
                    if (previewUrl) URL.revokeObjectURL(previewUrl);
                    setPreviewUrl(null);
                  }}
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-gray-400 dark:text-[#686D75] hover:bg-gray-200 dark:bg-[#25282E] hover:text-white"
                >
                  ×
                </button>
              </span>
            </div>
          )}
          <textarea
            id="message"
            name="message"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              playTypingSound(e);
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            onKeyUp={stopTypingSound}
            onBlur={stopTypingSound}
            placeholder="ask whatever you want...."
            rows={1}
            disabled={loading}
            className="max-h-40 min-h-14 w-full resize-none bg-transparent px-4 py-4 text-sm leading-6 text-gray-900 dark:text-[#E8E9EB] outline-none placeholder:text-gray-400 dark:text-[#686D75] disabled:opacity-60"
          />
          <div className="flex items-center justify-between px-3 pb-3">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setSelectedFile(file);
                    if (file.type.startsWith("image/")) {
                      setPreviewUrl(URL.createObjectURL(file));
                    } else {
                      setPreviewUrl(null);
                    }
                  }
                  e.target.value = "";
                }}
              />
              <button
                type="button"
                aria-label="Attach file"
                onClick={() => fileInputRef.current?.click()}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#858A93] hover:bg-gray-200 dark:bg-[#25282E] hover:text-gray-900 dark:text-[#E8E9EB]"
              >
                <Paperclip size={18} strokeWidth={1.8} />
              </button>

              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setAgentMenuOpen((v) => !v)}
                  className="flex h-9 items-center gap-1.5 rounded-xl border border-gray-300 dark:border-[#30343A] px-2.5 text-xs text-[#858A93] hover:bg-gray-200 dark:bg-[#25282E] hover:text-gray-900 dark:text-[#E8E9EB]"
                >
                  {(() => {
                    const agent = agents.find((a) => a.id === selectedAgent) || agents[0];
                    const Icon = agent.icon;
                    return (
                      <>
                        <Icon size={14} strokeWidth={2} />
                        <span>{agent.lable}</span>
                      </>
                    );
                  })()}
                  <ChevronDown size={13} strokeWidth={2} />
                </button>

                {agentMenuOpen && (
                  <div className="absolute bottom-11 left-0 z-10 min-w-[130px] rounded-xl border border-gray-300 dark:border-[#30343A] bg-white dark:bg-[#111316] py-1 shadow-lg">
                    {agents.map((agent) => {
                      const Icon = agent.icon;
                      return (
                        <button
                          key={agent.id}
                          type="button"
                          onClick={() => {
                            setSelectedAgent(agent.id);
                            setAgentMenuOpen(false);
                          }}
                          className={`flex w-full items-center gap-2 px-3 py-2 text-xs transition-colors hover:bg-gray-200 dark:bg-[#25282E] ${
                            selectedAgent === agent.id
                              ? "text-[#A78BFA]"
                              : "text-[#858A93]"
                          }`}
                        >
                          <Icon size={13} strokeWidth={2} />
                          <span>{agent.lable}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label={soundOn ? "Mute typing sound" : "Unmute typing sound"}
                title={soundOn ? "Mute typing sound" : "Unmute typing sound"}
                onClick={toggleSound}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#858A93] hover:bg-gray-200 dark:bg-[#25282E] hover:text-gray-900 dark:text-[#E8E9EB]"
              >
                {soundOn ? <Volume2 size={19} strokeWidth={1.8} /> : <VolumeX size={19} strokeWidth={1.8} />}
              </button>

              <button
                type="button"
                aria-label="Record Voice"
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#858A93] hover:bg-gray-200 dark:bg-[#25282E] hover:text-gray-900 dark:text-[#E8E9EB]"
              >
                <Mic size={19} strokeWidth={1.8} />
              </button>

              <button
                type="submit"
                disabled={!value.trim() || loading}
                aria-label="Send message"
                className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl bg-[#E8E9EB] text-[#111316] disabled:cursor-not-allowed disabled:opacity-30"
              >
                <Send size={17} strokeWidth={2} />
              </button>
            </div>
          </div>
        </div>

        <p className="mt-3 text-center text-[11px] text-gray-400 dark:text-[#686D75]">
          AstraAI can make mistakes. Verify important information.
        </p>
      </form>
    </div>
  );
}
export default InputMessage;