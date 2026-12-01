import { useSelector } from "react-redux";
import { Sparkles } from "lucide-react";
import MessageBubble from "./messageBubble.jsx";

const STARTER_PROMPTS = [
  "Write a Python script to scrape a website",
  "Summarize the key points of a research paper",
  "Create a meal plan for a week with recipes",
  "Explain quantum computing in simple terms",
];

function MessageList({ loading = false, onSendStarter }) {
  const { messages = [] } = useSelector((state) => state.message);

  const showWelcome = messages.length === 0;

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-gray-100 dark:bg-[#15171A]">
      {showWelcome ? (
        <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
          <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-gray-300 dark:border-[#30343A] bg-white dark:bg-[#111316]">
            <Sparkles size={28} strokeWidth={1.5} className="text-[#A78BFA]" />
          </div>

          <h1 className="text-2xl font-semibold tracking-tight text-gray-900 dark:text-[#E8E9EB] sm:text-3xl">
            Astra — Ask whatever you want.
          </h1>

          <p className="mt-3 max-w-md text-sm leading-6 text-[#858A93]">
            Explore ideas, ask questions, or build something amazing. Your next
            idea starts here.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-2 max-w-md">
            {STARTER_PROMPTS.map((prompt, i) => (
              <button
                key={i}
                onClick={() => onSendStarter?.(prompt)}
                className="flex-1 min-w-[140px] rounded-xl border border-gray-300 dark:border-[#30343A] bg-white dark:bg-[#111316] px-4 py-2.5 text-sm text-gray-700 dark:text-[#D1D5DB] text-left transition-colors hover:bg-gray-50 dark:hover:bg-[#1E2024] focus:outline-none focus:ring-2 focus:ring-[#5B8CFF]"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-8 sm:px-6">
          {messages.map((msg, index) => (
            <div key={msg._id || index}>
              <MessageBubble message={msg} />
            </div>
          ))}

          {loading && (
            <div className="px-4 py-2 text-sm font-medium text-[#5B8CFF] animate-pulse">
              Searching..
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default MessageList;
