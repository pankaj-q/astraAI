import {
  Search,
  SquarePen,
  MessageCircle,
  ChevronsLeft,
  Sparkles,
  LogOut,
  Trash2,
  Star,
  MoreHorizontal,
} from "lucide-react";

import { useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import api from "../utils/axios.js";
import { getConversations } from "../features/getCoversations.js";
import { deleteConversation } from "../features/deleteConversation.js";
import {
  setConversation,
  setSelectedConversation,
  removeConversation,
} from "../pages/redux/conversationSlice.js";
import { groupConversationsByDate } from "../utils/formatDate.js";


function SideArea({ onOpenBilling }) {
  const dispatch = useDispatch();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const accountMenuRef = useRef(null);
  const touchStartX = useRef(null);
  const drawerTouchStartX = useRef(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const { conversations, selectedConversation } = useSelector(
    (state) => state.conversations,
  );

  const filteredConversations = (conversations || []).filter((conversation) =>
    (conversation.title || "")
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase())
  );
  const { userData } = useSelector((state) => state.user);

  useEffect(() => {
    if (mobileOpen) return;
    const onStart = (e) => {
      const t = e.touches?.[0];
      if (t && t.clientX < 24) touchStartX.current = t.clientX;
      else touchStartX.current = null;
    };
    const onEnd = (e) => {
      if (touchStartX.current === null) return;
      const t = e.changedTouches?.[0];
      if (t && t.clientX - touchStartX.current > 60) setMobileOpen(true);
      touchStartX.current = null;
    };
    window.addEventListener("touchstart", onStart, { passive: true });
    window.addEventListener("touchend", onEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onStart);
      window.removeEventListener("touchend", onEnd);
    };
  }, [mobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen]);

  useEffect(() => {
    const getConv = async () => {
      try {
        const data = await getConversations();
        dispatch(setConversation(data.conversations || []));
      } catch (error) {
        console.error("Failed to load conversations:", error);
      }
    };
    getConv();
  }, [userData?._id, dispatch]);

  // Close account menu on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (accountMenuRef.current && !accountMenuRef.current.contains(e.target)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleConversation = () => {
    dispatch(setSelectedConversation(null));
    setMobileOpen(false);
  };

  const handleDeleteConversation = async (e, conversation) => {
    e.preventDefault();
    e.stopPropagation();

    const id = conversation?._id || conversation?.id;
    if (!id) return;

    try {
      await deleteConversation(id);
      dispatch(removeConversation(id));
    } catch (error) {
      console.error("failed to delete conversation", error);
    }
  };

  const groupedConversations = groupConversationsByDate(filteredConversations);
  const groupOrder = ["Today", "Yesterday"];
  const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
  const otherKeys = Object.keys(groupedConversations).filter(
    k => !groupOrder.includes(k) && !weekDays.includes(k)
  );
  const sortedKeys = [
    ...groupOrder.filter(k => groupedConversations[k]),
    ...weekDays.filter(k => groupedConversations[k]),
    ...otherKeys.sort((a, b) => new Date(b) - new Date(a))
  ];

  return (
    <>
      {/* Mobile hamburger */}
      <button
        onClick={() => setMobileOpen(true)}
        aria-label="Open sidebar"
        className="fixed left-3 top-3 z-40 flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 dark:border-[#25282D] bg-white dark:bg-[#111316] text-gray-500 dark:text-[#8B8F96] transition-colors hover:text-gray-900 dark:hover:text-white md:hidden"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      {/* Backdrop */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <aside
        onTouchStart={(e) => {
          const t = e.touches?.[0];
          drawerTouchStartX.current = t ? t.clientX : null;
        }}
        onTouchEnd={(e) => {
          if (drawerTouchStartX.current === null) return;
          const t = e.changedTouches?.[0];
          if (t && drawerTouchStartX.current - t.clientX > 60) setMobileOpen(false);
          drawerTouchStartX.current = null;
        }}
        className={`group/sidebar flex h-screen shrink-0 flex-col overflow-hidden border-r border-gray-200 dark:border-[#24272C] bg-white dark:bg-[#0B0D17] text-gray-900 dark:text-[#ECEEF8] transition-all duration-300 ease-in-out fixed md:relative z-40 md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "w-[72px]" : "w-[280px]"}`}
      >
      {/* =====================================================
          COLLAPSE BUTTON (expanded only — collapsed rail uses the logo)
      ====================================================== */}
      {!collapsed && (
        <button
          onClick={() => setCollapsed(true)}
          className="absolute right-3 top-5 z-20 flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 dark:border-[#25282D] bg-white dark:bg-[#12152A] text-gray-500 dark:text-[#8B8F96] transition-all duration-200 hover:border-gray-300 dark:border-[#3A3D42] hover:bg-gray-100 dark:bg-[#1A1D23] hover:text-gray-900 dark:hover:text-white"
          title="Collapse sidebar"
          aria-label="Collapse sidebar"
        >
          <ChevronsLeft size={18} className="transition-transform duration-300" />
        </button>
      )}

      {/* =====================================================
          LOGO
      ====================================================== */}
      {collapsed ? (
        <button
          onClick={() => setCollapsed(false)}
          title="Expand sidebar"
          aria-label="Expand sidebar"
          className="flex h-[72px] w-full shrink-0 items-center justify-center transition-colors hover:bg-gray-100 dark:hover:bg-[#141826]"
        >
          {/* Astra Mark */}
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#3B82F6]">
            <Star size={20} strokeWidth={2.5} className="text-white" fill="currentColor" />
          </span>
        </button>
      ) : (
        <div className="flex h-[72px] shrink-0 items-center px-4">
          <div className="flex items-center gap-3">
            {/* Astra Mark */}
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#2563EB] to-[#3B82F6]">
              <Star size={20} strokeWidth={2.5} className="text-white" fill="currentColor" />
            </div>

            <div className="overflow-hidden">
              <h1 className="text-[18px] font-semibold tracking-[-0.02em] text-gray-900 dark:text-white">
                Astra
              </h1>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================
          NEW CHAT + SEARCH
      ====================================================== */}
      <div className={`${collapsed ? "px-2" : "px-3"}`}>
        {/* New Chat */}
        <button
          onClick={handleConversation}
          className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left rounded-xl transition-colors hover:bg-gray-100 dark:hover:bg-[#1E2024] ${
            collapsed ? "justify-center px-0 py-2" : ""
          }`}
          title="New chat"
        >
          <SquarePen size={17} strokeWidth={2} className="shrink-0 text-gray-600 dark:text-[#9AA0B8]" />

          {!collapsed && (
            <>
              <span className="text-[13px] font-medium text-gray-900 dark:text-white">New chat</span>

              <span className="ml-auto text-[11px] text-gray-400 dark:text-[#686D75]">⌘ N</span>
            </>
          )}
        </button>

        {/* Search */}
        {!searchOpen ? (
          <button
            onClick={() => setSearchOpen(true)}
            className={`flex w-full items-center gap-3 px-3.5 py-2.5 text-left rounded-xl transition-colors hover:bg-gray-100 dark:hover:bg-[#1E2024] ${
              collapsed ? "justify-center px-0 py-2" : ""
            }`}
            title="Search chats"
          >
            <Search size={17} strokeWidth={2} className="shrink-0 text-gray-500 dark:text-[#858990]" />

            {!collapsed && (
              <>
                <span className="text-[13px] text-gray-700 dark:text-[#D1D5DB]">Search chats</span>

                <span className="ml-auto text-[11px] text-gray-400 dark:text-[#686D75]">⌘ K</span>
              </>
            )}
          </button>
        ) : (
          <div className="relative px-1 pb-1">
            <Search
              size={15}
              strokeWidth={2}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-[#686D75]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setSearchQuery("");
                  setSearchOpen(false);
                }
              }}
              onBlur={() => {
                if (!searchQuery.trim()) setSearchOpen(false);
              }}
              placeholder="Search chats..."
              autoFocus
              className="w-full rounded-xl border border-gray-300 dark:border-[#30343A] bg-white dark:bg-[#111316] py-2 pl-9 pr-8 text-[13px] text-gray-900 dark:text-[#E8E9EB] outline-none focus:border-[#2563EB] dark:focus:border-[#3B82F6] placeholder:text-gray-400 dark:placeholder:text-[#686D75]"
            />
            <button
              type="button"
              aria-label="Close search"
              onClick={() => {
                setSearchQuery("");
                setSearchOpen(false);
              }}
              className="absolute right-2.5 top-1/2 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-gray-400 hover:text-gray-700 dark:hover:text-white"
            >
              ×
            </button>
          </div>
        )}
      </div>

      {/* =====================================================
    CONVERSATIONS
===================================================== */}
      <div
        className={`mt-6 flex-1 overflow-y-auto ${collapsed ? "px-2" : "px-3"}`}
      >
        {/* CONVERSATION LIST - grouped by date */}
        <div className="space-y-4">
          {sortedKeys.length === 0 ? (
            /* No conversations */
            <p className={`px-2 py-8 text-center text-[12px] text-gray-400 dark:text-[#686D75] ${collapsed ? "hidden" : ""}`}>
              {searchQuery.trim() ? "No chats found" : ""}
            </p>
          ) : (
            sortedKeys.map((groupKey) => (
              <div key={groupKey} className="space-y-1">
                <div className="px-2 py-1">
                  <span className="text-[10px] font-semibold tracking-[0.1em] text-gray-400 dark:text-[#656A72] uppercase">
                    {groupKey}
                  </span>
                </div>
                <div className="space-y-0.5">
                  {groupedConversations[groupKey].map((conversation) => {
                    const conversationId = conversation._id || conversation.id;
                    const isSelected =
                      (selectedConversation?._id || selectedConversation?.id) ===
                      conversationId;

                    const title = conversation.title?.trim() || "New chat";

                    return (
                      <div
                        key={conversationId}
                        onClick={() => {
                          dispatch(setSelectedConversation(conversation));
                          setMobileOpen(false);
                        }}
                        title={title}
                        role="button"
                        tabIndex={0}
                        className={`group relative flex w-full cursor-pointer items-center rounded-[var(--r-row)] transition-all duration-150 ease-out ${
                          isSelected
                            ? "bg-[#2563EB] text-white"
                            : "hover:bg-gray-100 dark:hover:bg-[#1E2024] text-gray-700 dark:text-[#D1D5DB]"
                        } ${collapsed ? "h-10 justify-center px-0" : "h-10 gap-3 px-3"}`}
                      >
                        {/* Selected indicator */}
                        {isSelected && !collapsed && (
                          <span className="absolute left-0 top-1/2 -translate-y-1/2 h-6 w-[2px] rounded-r-full bg-white" />
                        )}

                        {/* Icon */}
                        <MessageCircle
                          size={17}
                          strokeWidth={1.6}
                          className={`shrink-0 transition-colors ${
                            isSelected
                              ? "text-white"
                              : "text-gray-400 dark:text-[#676C73] group-hover:text-gray-900 dark:group-hover:text-white"
                          }`}
                        />

                        {/* Title */}
                        {!collapsed && (
                          <>
                            <div className="min-w-0 flex-1 text-left">
                              <p
                                className={`truncate text-[13px] transition-colors ${
                                  isSelected
                                    ? "font-medium text-white"
                                    : "font-medium text-gray-900 dark:text-white group-hover:text-gray-900 dark:group-hover:text-white"
                                }`}
                              >
                                {title}
                              </p>
                            </div>

                            {/* Delete button */}
                            <button
                              onClick={(e) => handleDeleteConversation(e, conversation)}
                              title="Delete conversation"
                              className="shrink-0 opacity-0 transition group-hover:opacity-100 hover:text-red-400"
                            >
                              <Trash2 size={15} />
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* =====================================================
          ACCOUNT FOOTER (merged: upgrade + credits + user)
      ====================================================== */}
      <div
        ref={accountMenuRef}
        className={`border-t border-gray-200 dark:border-[#22252A] ${collapsed ? "p-2" : "p-3"} relative`}
      >
        <div
          className={`group flex w-full items-center rounded-[var(--r-row)] transition-colors duration-150 ${
            collapsed ? "justify-center p-2" : "gap-3 px-2.5 py-2"
          }`}
          title="Account settings"
        >
          {/* Avatar */}
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-300 dark:border-[#34383E] bg-gradient-to-br from-[#2563EB] to-[#3B82F6] text-[13px] font-medium text-white">
          {userData?.avatar ? (
              <img
                src={userData.avatar}
                alt={userData?.name || "User"}
                className="h-full w-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";
                  const fallback = e.currentTarget.nextElementSibling;
                  if (fallback) fallback.style.display = "flex";
                }}
              />
            ) : (
              <span className="flex items-center justify-center">
                {(userData?.name || userData?.username || "User")
                  .charAt(0)
                  .toUpperCase()}
              </span>
            )}

            {/* Fallback when image URL exists but image fails */}
            {userData?.avatar && (
              <span className="hidden items-center justify-center">
                {(userData?.name || userData?.username || "User")
                  .charAt(0)
                  .toUpperCase()}
              </span>
            )}

            {/* Online indicator - small green dot */}
            <span className="absolute bottom-0 right-0 h-2 w-2 rounded-full border-2 border-white bg-[#22C55E]" />
          </div>

          {!collapsed && (
            <>
              {/* User Details */}
              <div className="min-w-0 flex-1 text-left">
                <p className="truncate text-[13px] font-medium text-gray-900 dark:text-white">
                  {userData?.name || userData?.username || "User"}
                </p>

                <div className="mt-1.5 flex items-center gap-2">
                  {/* Plan chip */}
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-gray-100 dark:bg-[#1E2024] text-gray-600 dark:text-[#9AA0B8]">
                    {userData?.plan ? userData.plan : "Free"}
                  </span>

                  {/* Credits bar */}
                  <div className="flex-1 min-w-0 h-1.5 rounded-full bg-gray-200 dark:bg-[#1E2024] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#2563EB] dark:bg-[#3B82F6] transition-all duration-300 ease-out"
                      style={{
                        width: `${Math.min(100, (userData?.credits || 0) / (userData?.totalCredits || 100) * 100)}%`
                      }}
                    />
                  </div>

                  <span className="tabular-nums text-[10px] font-medium text-gray-500 dark:text-[#686D75] w-[3.5rem] text-right">
                    {userData?.credits ?? 0}
                  </span>
                </div>
              </div>

              {/* More menu button */}
              <button
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setAccountMenuOpen(!accountMenuOpen);
                }}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 dark:text-[#666B73] transition-colors hover:bg-gray-100 dark:bg-[#1A1C20] hover:text-gray-900 dark:hover:text-white"
                aria-label="Account options"
              >
                <MoreHorizontal size={17} />
              </button>
            </>
          )}
        </div>

        {/* Account popover menu */}
        {accountMenuOpen && (!collapsed || mobileOpen) && (
          <div
            className="relative top-0 left-3 right-3 mb-2 z-20 max-h-[calc(100vh_-_48px)] overflow-y-auto rounded-[var(--r-card)] border border-gray-200 dark:border-[#24272C] bg-white dark:bg-[#12152A] shadow-[var(--shadow-float)] overflow-hidden animate-fade-in-up"
            role="menu"
          >
            <button
              onClick={() => {
                onOpenBilling?.();
                setAccountMenuOpen(false);
              }}
              className="flex items-center gap-3 px-3 py-2.5 text-left text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-[#1E2024]"
              role="menuitem"
            >
              <Sparkles size={16} strokeWidth={2} className="text-[#2563EB] dark:text-[#3B82F6]" />
              <span className="text-[13px] font-medium">Upgrade to Pro</span>
              <span className="ml-auto text-[11px] text-gray-400">More models & limits</span>
            </button>

            <div className="h-px w-full bg-gray-200 dark:bg-[#24272C] mx-2" />

            <button
              onClick={async (e) => {
                e.preventDefault();
                e.stopPropagation();
                try {
                  await api.get("/api/auth/logout");
                } catch (error) {
                  console.error("Logout failed:", error);
                } finally {
                  window.location.replace("/");
                }
              }}
              className="flex items-center gap-3 px-3 py-2.5 text-left text-red-500 hover:bg-gray-100 dark:hover:bg-[#1E2024]"
              role="menuitem"
            >
              <LogOut size={16} />
              <span className="text-[13px] font-medium">Log out</span>
            </button>
          </div>
        )}
      </div>
    </aside>
    </>
  );
}


export default SideArea;