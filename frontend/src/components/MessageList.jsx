import { useSelector } from "react-redux";
import { Code2, FileText, List, Brain, ChevronRight } from "lucide-react";
import MessageBubble from "./messageBubble.jsx";

const STARTER_PROMPTS = [
  {
    title: "Code a web scraper",
    subtitle: "Python script with BeautifulSoup",
    icon: Code2,
    prompt: "Write a Python script to scrape a website",
  },
  {
    title: "Summarize a paper",
    subtitle: "Extract key insights from research",
    icon: FileText,
    prompt: "Summarize the key points of a research paper",
  },
  {
    title: "Plan meals for the week",
    subtitle: "Recipes + grocery list included",
    icon: List,
    prompt: "Create a meal plan for a week with recipes",
  },
  {
    title: "Explain quantum computing",
    subtitle: "Simple terms, no PhD required",
    icon: Brain,
    prompt: "Explain quantum computing in simple terms",
  },
];

function MessageList({ loading = false, onSendStarter }) {
  const { messages = [] } = useSelector((state) => state.message);
  const { userData } = useSelector((state) => state.user);

  const showWelcome = messages.length === 0;

  // Time-aware greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    const name = userData?.name?.split(" ")[0] || "there";
    if (hour < 12) return `Good morning, ${name}.`;
    if (hour < 17) return `Good afternoon, ${name}.`;
    return `Good evening, ${name}.`;
  };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col bg-transparent">
      {showWelcome ? (
        <div className="relative flex flex-1 flex-col items-center justify-center px-6 text-center">
          {/* Greeting - Instrument Serif */}
          <h1 className="font-serif text-balance text-[48px] sm:text-[56px] lg:text-[64px] font-normal tracking-tight text-gray-900 dark:text-white max-w-2xl animate-fade-in-up delay-1">
            {getGreeting()}
          </h1>

          {/* Quiet tagline */}
          <p className="mt-3 max-w-md text-base leading-7 text-gray-500 dark:text-[#9AA0B8] animate-fade-in-up delay-2">
            What can I help you with today?
          </p>

          {/* 2x2 Grid of starter cards */}
          <div className="mt-10 w-full max-w-3xl animate-fade-in-up delay-3">
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              {STARTER_PROMPTS.map((item, i) => (
                <button
                  key={i}
                  onClick={() => onSendStarter?.(item.prompt)}
                  className="group relative flex flex-col h-full p-5 rounded-[var(--r-card)] border border-gray-200 dark:border-[#24272C] bg-white dark:bg-[#12152A] text-left transition-all duration-200 ease-out hover:border-[#2563EB] hover:bg-[#F8F9FC] dark:hover:bg-[#1A1D23] hover:shadow-[var(--shadow-float)] focus:outline-none focus:ring-2 focus:ring-[#2563EB] dark:focus:ring-[#3B82F6]"
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gray-100 dark:bg-[#1E2024] text-gray-600 dark:text-[#9AA0B8] group-hover:bg-[#2563EB] dark:group-hover:bg-[#3B82F6] group-hover:text-white transition-colors duration-200">
                      <item.icon size={20} strokeWidth={2} />
                    </div>
                    <ChevronRight
                      size={16}
                      strokeWidth={2}
                      className="text-gray-300 dark:text-[#4A4E55] group-hover:text-[#2563EB] dark:group-hover:text-[#3B82F6] transition-colors duration-200 group-hover:translate-x-1"
                    />
                  </div>
                  <div className="flex-1 min-h-[60px] flex flex-col justify-between">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white leading-snug">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-xs text-gray-500 dark:text-[#686D75] leading-snug">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              ))}
            </div>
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
            <div className="px-4 py-2 text-sm font-medium text-[#2563EB] dark:text-[#3B82F6] animate-pulse">
              Searching..
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default MessageList;