import { MessageCircle, Sun, Moon } from "lucide-react";
import { useSelector } from "react-redux";
import { useTheme } from "../features/useTheme.js";

function Navbar() {
  const { selectedConversation } = useSelector((state) => state.conversations);
  const { theme, toggle } = useTheme();

  const title = selectedConversation?.title?.trim() || "";

  return (
    <nav className="flex h-[45px] w-full shrink-0 items-center pl-14 pr-5 md:px-5">
      {/* Conversation Icon */}
      <div className="flex h-8 w-8 shrink-0 items-center justify-center">
        <MessageCircle size={16} strokeWidth={1.7} className="text-gray-400 dark:text-[#B7BBC1]" />
      </div>

      {/* Conversation Title */}
      <div className="ml-3 flex min-w-0 flex-1 items-center gap-2">
        {title ? (
          <p className="max-w-[500px] truncate text-[14px] font-medium text-[#2563EB] dark:text-[#3B82F6]">
            {title}
          </p>
        ) : (
          <span className="text-[14px] font-medium text-[#2563EB] dark:text-[#3B82F6]">
            New chat
          </span>
        )}
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-label="Toggle theme"
        className="ml-2 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-gray-200 dark:border-[#30343A] bg-white dark:bg-[#12152A] text-gray-600 dark:text-[#9AA0B8] transition-colors hover:bg-gray-100 dark:hover:bg-[#1E2024]"
      >
        {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
      </button>
    </nav>
  );
}

export default Navbar;