import { MessageCircle } from "lucide-react";
import { useSelector } from "react-redux";

function Navbar() {
  const { selectedConversation } = useSelector((state) => state.conversations);
  const { messages = [] } = useSelector((state) => state.message);

  const title = selectedConversation?.title?.trim() || "New chat";

  return (
    <nav className="flex h-[45px] w-full shrink-0 items-center pl-14 pr-5 md:px-5">
      {/* Conversation Icon */}
      <div className="flex h-8 w-8 shrink-0 items-center justify-center">
        <MessageCircle size={16} strokeWidth={1.7} className="text-[#B7BBC1]" />
      </div>

      {/* Conversation Title */}
      <div className="ml-3 flex min-w-0 items-center gap-2 border-b border-[#3A3D42] pb-0.5">
        <p className="max-w-[500px] truncate text-[14px] font-medium text-[#5B8CFF]">
          {title}
        </p>
        <span className="shrink-0 text-[11px] text-[#858990]">
          {messages.length}
        </span>
      </div>
    </nav>
  );
}

export default Navbar;
