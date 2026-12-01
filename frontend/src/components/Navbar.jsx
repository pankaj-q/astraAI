import { MessageCircle, Sun, Moon } from "lucide-react";
import { useSelector } from "react-redux";
import { useTheme } from "../features/useTheme.js";

function Navbar() {
  const { selectedConversation } = useSelector((state) => state.conversations);
  const { messages = [] } = useSelector((state) => state.message);
  const { theme, toggle } = useTheme();

  const title = selectedConversation?.title?.trim() || "New chat";

  return (
    <nav className="flex h-[45px] w-full shrink-0 items-center pl-14 pr-5 md:px-5">
      {/* Conversation Icon */}
      <div className="flex h-8 w-8 shrink-0 items-center justify-center">
        <MessageCircle size={16} strokeWidth={1.7} className="text-gray-400 dark:text-[#B7BBC1]" />
      </div>

      {/* Conversation Title */}
      <div className="ml-3 flex min-w-0 flex-1 items-center gap-2">
        <p className="max-w-[500px] truncate text-[14px] font-medium text-[#5B8CFF]">
          {title}
        </p>
        <span className="shrink-0 border-b border-gray-300 pb-0.5 text-[11px] text-gray-500 dark:border-[#3A3D42] dark:text-[#858990]">
          {messages.length}
        </span>
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-label="Toggle theme"
        className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-300 text-gray-600 transition-colors hover:bg-gray-100 dark:border-[#30343A] dark:text-[#A7ABB1] dark:hover:bg-gray-100 dark:bg-[#191D24]"
      >
        {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
      </button>
    </nav>
  );
}

export default Navbar;
