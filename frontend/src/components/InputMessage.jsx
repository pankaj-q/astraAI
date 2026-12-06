import { useState, useEffect, useRef } from "react";
import { useDispatch } from "react-redux";
import { setArtifacts } from "../pages/redux/messageSlice.js";
import { Send, Paperclip, Mic, Zap, MessageSquare, Code2, FileText, Presentation, ImageIcon, Globe, ChevronDown } from "lucide-react";
import { playTypingSound, stopTypingSound } from "../utils/typingSound.js";
import api from "../utils/axios.js";

const AUDIO_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4",
];

function pickAudioMimeType() {
  if (typeof MediaRecorder === "undefined") return "";
  return AUDIO_MIME_TYPES.find((type) => MediaRecorder.isTypeSupported(type)) || "";
}

function InputMessage({ onSend, loading = false }) {
  const dispatch = useDispatch();
  const [value, setValue] = useState("");
  const [selectedAgent, setSelectedAgent] = useState("auto");
  const [agentMenuOpen, setAgentMenuOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isFocused, setIsFocused] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [speechError, setSpeechError] = useState("");
  const dropdownRef = useRef(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);
  const valueRef = useRef("");
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const discardRecordingRef = useRef(false);
  const transcribeControllerRef = useRef(null);
  const mountedRef = useRef(true);

  const audioSupported =
    typeof window !== "undefined" &&
    typeof navigator !== "undefined" &&
    typeof MediaRecorder !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setAgentMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      const scrollHeight = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(scrollHeight, 160)}px`;
    }
  }, [value]);

  useEffect(() => {
    valueRef.current = value;
  }, [value]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      transcribeControllerRef.current?.abort();
      discardRecordingRef.current = true;
      const recorder = mediaRecorderRef.current;
      mediaRecorderRef.current = null;
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // recorder may already be stopped
        }
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    };
  }, []);

  const stopStream = () => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  };

  const transcribeRecording = async (chunks, mimeType) => {
    if (!chunks.length) return;

    const blob = new Blob(chunks, { type: mimeType });
    if (blob.size < 1200) {
      setSpeechError("Recording too short");
      return;
    }

    const controller = new AbortController();
    transcribeControllerRef.current = controller;
    setIsTranscribing(true);
    setSpeechError("");

    try {
      const extension = mimeType.includes("mp4")
        ? "mp4"
        : mimeType.includes("ogg")
        ? "ogg"
        : "webm";
      const form = new FormData();
      form.append("audio", blob, `speech.${extension}`);

      const { data } = await api.post("/api/agent/transcribe", form, {
        signal: controller.signal,
      });
      if (!mountedRef.current) return;

      const text = (data?.text || "").trim();
      if (!text) {
        setSpeechError("No speech detected");
        return;
      }

      const base = valueRef.current;
      const separator = base && !/\s$/.test(base) ? " " : "";
      const nextValue = `${base}${separator}${text}`;
      valueRef.current = nextValue;
      setValue(nextValue);
      textareaRef.current?.focus();
    } catch (error) {
      if (!mountedRef.current) return;
      if (error?.code === "ERR_CANCELED" || error?.name === "CanceledError") return;
      setSpeechError(error?.response?.data?.message || "Transcription failed. Try again.");
    } finally {
      if (transcribeControllerRef.current === controller) {
        transcribeControllerRef.current = null;
      }
      if (mountedRef.current) setIsTranscribing(false);
    }
  };

  const startRecording = async () => {
    if (!audioSupported) {
      setSpeechError("Voice input is not supported in this browser");
      return;
    }

    setSpeechError("");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;

      const mimeType = pickAudioMimeType();
      const recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
      chunksRef.current = [];
      discardRecordingRef.current = false;

      recorder.ondataavailable = (event) => {
        if (event.data?.size) chunksRef.current.push(event.data);
      };

      recorder.onstop = () => {
        const chunks = chunksRef.current;
        chunksRef.current = [];
        stopStream();

        if (discardRecordingRef.current) {
          discardRecordingRef.current = false;
          return;
        }
        if (chunks.length) {
          void transcribeRecording(chunks, chunks[0].type || mimeType || "audio/webm");
        }
      };

      recorder.onerror = () => {
        stopStream();
        mediaRecorderRef.current = null;
        setIsListening(false);
        setSpeechError("Recording failed. Try again.");
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsListening(true);
    } catch (error) {
      stopStream();
      mediaRecorderRef.current = null;
      setIsListening(false);

      if (error?.name === "NotAllowedError" || error?.name === "SecurityError") {
        setSpeechError("Microphone access denied");
      } else if (error?.name === "NotFoundError" || error?.name === "DevicesNotFoundError") {
        setSpeechError("No microphone found");
      } else {
        setSpeechError("Could not start recording");
      }
    }
  };

  const stopRecording = () => {
    const recorder = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    setIsListening(false);

    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        stopStream();
      }
    } else {
      stopStream();
    }
  };

  const cancelRecording = () => {
    discardRecordingRef.current = true;
    const recorder = mediaRecorderRef.current;
    mediaRecorderRef.current = null;
    setIsListening(false);

    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        stopStream();
      }
    } else {
      stopStream();
    }
  };

  const toggleListening = () => {
    if (isTranscribing) return;
    if (mediaRecorderRef.current) stopRecording();
    else startRecording();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const text = value.trim();
    if ((!text && !selectedFile) || loading) return;
    if (mediaRecorderRef.current) cancelRecording();
    transcribeControllerRef.current?.abort();
    dispatch(setArtifacts([]));
    onSend(text || "Analyze this file", selectedAgent, selectedFile);
    setValue("");
    setSelectedFile(null);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
  };

  const agents = [
    { id: "auto", icon: Zap, label: "Auto" },
    { id: "chat", icon: MessageSquare, label: "Chat" },
    { id: "coding", icon: Code2, label: "Coding" },
    { id: "pdf", icon: FileText, label: "PDF" },
    { id: "ppt", icon: Presentation, label: "PPT" },
    { id: "image", icon: ImageIcon, label: "Image" },
    { id: "search", icon: Globe, label: "Search" },
  ];

  const hasContent = value.trim() || selectedFile;

  const composerBoxShadow = isFocused
    ? "0 0 0 2px #2563EB, 0 0 0 4px white, 0 12px 32px -12px rgba(15, 18, 34, 0.18)"
    : "0 2px 8px rgba(15, 18, 34, 0.06), 0 24px 48px -24px rgba(15, 18, 34, 0.18)";

  return (
    <div className="w-full bg-transparent px-4 pb-5 pt-3 sm:px-6">
      <form onSubmit={handleSubmit} className="mx-auto w-full max-w-[720px]">
        <div className="relative w-full">
          <div
            className="relative w-full flex flex-col rounded-[var(--r-composer)] border border-gray-200 dark:border-[#24272C] bg-white dark:bg-[#12152A] shadow-[var(--shadow-composer)] transition-all duration-200 ease-out"
            style={{ boxShadow: composerBoxShadow }}
          >
            {selectedFile && (
              <>
                <div className="flex items-center gap-2 px-4 py-2 border-b border-gray-200 dark:border-[#24272C] rounded-t-[var(--r-composer)]">
                  <span className="inline-flex items-center gap-2 rounded-lg border border-gray-200 dark:border-[#30343A] bg-gray-50 dark:bg-[#1E2024] px-3 py-1.5 text-xs text-gray-700 dark:text-[#D1D5DB]">
                    {previewUrl ? (
                      <img src={previewUrl} alt={selectedFile.name} className="h-8 w-8 shrink-0 rounded-lg object-cover" />
                    ) : (
                      <Paperclip size={14} />
                    )}
                    <span className="max-w-[160px] truncate">{selectedFile.name}</span>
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
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-gray-400 hover:text-red-500"
                    >
                      ×
                    </button>
                  </span>
                </div>
              </>
            )}

            <div className="flex items-end gap-2 p-3">
              <div className="flex-1 min-h-[48px] max-h-[160px]">
                <textarea
                  ref={textareaRef}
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
                  onBlur={() => { stopTypingSound(); setIsFocused(false); }}
                  onFocus={() => setIsFocused(true)}
                  placeholder="Message Astra…"
                  rows={1}
                  disabled={loading}
                  className="w-full min-h-[48px] max-h-[160px] resize-none bg-transparent text-base leading-relaxed text-gray-900 dark:text-white outline-none placeholder:text-gray-400 dark:text-[#686D75] disabled:opacity-60"
                  style={{ height: "auto" }}
                />
              </div>

              <button
                type="submit"
                disabled={!hasContent || loading}
                aria-label="Send message"
                style={hasContent && !loading
                  ? { backgroundColor: "#2563EB", color: "white", cursor: "pointer", opacity: 1 }
                  : { backgroundColor: "#F3F4F6", color: "#9CA3AF", cursor: "not-allowed" }
                }
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-all duration-200 ease-out mb-1.5"
              >
                <Send size={18} strokeWidth={2} />
              </button>
            </div>

            <div className="flex items-center gap-2 px-3 pb-3">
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
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-gray-500 dark:text-[#9AA0B8] hover:bg-gray-100 dark:hover:bg-[#1E2024] hover:text-gray-900 dark:hover:text-white transition-colors"
              >
                <Paperclip size={18} strokeWidth={1.8} />
              </button>

              {audioSupported && (
                <button
                  type="button"
                  onClick={toggleListening}
                  disabled={isTranscribing}
                  aria-label={
                    isTranscribing
                      ? "Transcribing voice input"
                      : isListening
                      ? "Stop voice input"
                      : "Start voice input"
                  }
                  aria-pressed={isListening}
                  title={
                    isTranscribing
                      ? "Transcribing…"
                      : isListening
                      ? "Stop recording"
                      : "Voice input"
                  }
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors disabled:cursor-wait ${
                    isListening
                      ? "bg-red-50 text-red-500 dark:bg-red-500/10 dark:text-red-400"
                      : isTranscribing
                      ? "bg-blue-50 text-[#2563EB] dark:bg-blue-500/10 dark:text-blue-400"
                      : "text-gray-500 dark:text-[#9AA0B8] hover:bg-gray-100 dark:hover:bg-[#1E2024] hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  <Mic
                    size={18}
                    strokeWidth={1.8}
                    className={isListening || isTranscribing ? "animate-pulse" : ""}
                  />
                </button>
              )}

              {isTranscribing ? (
                <span
                  role="status"
                  className="min-w-0 truncate text-[11px] text-gray-500 dark:text-[#9AA0B8]"
                >
                  Transcribing…
                </span>
              ) : (
                speechError && (
                  <span
                    role="status"
                    className="min-w-0 truncate text-[11px] text-red-500 dark:text-red-400"
                  >
                    {speechError}
                  </span>
                )
              )}

              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setAgentMenuOpen((v) => !v)}
                  className="flex h-9 shrink-0 items-center gap-1.5 rounded-xl border border-gray-200 dark:border-[#30343A] px-3 text-xs text-gray-600 dark:text-[#9AA0B8] hover:bg-gray-100 dark:hover:bg-[#1E2024] transition-colors"
                  title="Select agent (Auto picks the best one)"
                >
                  {(() => {
                    const agent = agents.find((a) => a.id === selectedAgent) || agents[0];
                    const Icon = agent.icon;
                    return (
                      <>
                        <Icon size={14} strokeWidth={2} />
                        <span className="capitalize">{agent.label}</span>
                      </>
                    );
                  })()}
                  <ChevronDown size={12} strokeWidth={2} />
                </button>

                {agentMenuOpen && (
                  <div className="absolute bottom-full left-0 mb-1 z-10 min-w-[140px] rounded-xl border border-gray-200 dark:border-[#30343A] bg-white dark:bg-[#12152A] py-1 shadow-[var(--shadow-float)] animate-fade-in-up">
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
                          className={`flex w-full items-center gap-2 px-3 py-2 text-xs transition-colors hover:bg-gray-100 dark:hover:bg-[#1E2024] ${
                            selectedAgent === agent.id
                              ? "text-[#2563EB] dark:text-[#3B82F6] font-medium"
                              : "text-gray-700 dark:text-[#D1D5DB]"
                          }`}
                        >
                          <Icon size={13} strokeWidth={2} />
                          <span className="capitalize">{agent.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <p className="mt-3 text-center text-[11px] text-gray-400 dark:text-[#686D75]">
          Astra can make mistakes. Verify important information.
        </p>
      </form>
    </div>
  );
}
export default InputMessage;