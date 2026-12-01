import {
  Search,
  SquarePen,
  Coins,
  MessageCircle,
  ChevronsLeft,
  Plus,
  Sparkles,
  ChevronRight,
  LogOut,
  Trash2,
} from "lucide-react";

import { useEffect, useState, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { getConversations } from "../features/getCoversations.js";
import { deleteConversation } from "../features/deleteConversation.js";
import {
  setConversation,
  setSelectedConversation,
  removeConversation,
} from "../pages/redux/conversationSlice.js";


function SideArea({ onOpenBilling }) {
  const dispatch = useDispatch();
//   const [imageError, setImageError] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const touchStartX = useRef(null);
  const drawerTouchStartX = useRef(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
   const { conversations, selectedConversation } = useSelector(
     (state) => state.conversations,
   );

  const filteredConversations = (conversations || []).filter((conversation) =>
    (conversation.title || "")
      .toLowerCase()
      .includes(searchQuery.trim().toLowerCase()),
  );
  const {userData} = useSelector((state) => state.user);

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
  }, [userData?._id]);

  const handleConversatoin = () => {
    dispatch(setSelectedConversation(null));
    setMobileOpen(false);
  }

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

  return (
    <>
      {/* Mobile hamburger */}
      <button
        onClick={() => setMobileOpen(true)}
        aria-label="Open sidebar"
        className="fixed left-3 top-3 z-40 flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 dark:border-[#25282D] bg-white dark:bg-[#111316] text-gray-500 dark:text-[#8B8F96] transition-colors hover:text-white md:hidden"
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
        className={`group/sidebar flex h-screen shrink-0 flex-col overflow-hidden border-r border-gray-200 dark:border-[#24272C] bg-white dark:bg-[#090A0C] text-gray-900 dark:text-[#F5F5F5] transition-all duration-300 ease-in-out fixed md:relative z-40 md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "w-[72px]" : "w-[280px]"}`}
      >
      {/* =====================================================
          COLLAPSE BUTTON
      ====================================================== */}
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="absolute right-3 top-5 z-20 flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 dark:border-[#25282D] bg-white dark:bg-[#111316] text-gray-500 dark:text-[#8B8F96] transition-all duration-200 hover:border-gray-300 dark:border-[#3A3D42] hover:bg-gray-100 dark:bg-[#191B1F] hover:text-white"
        title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        <ChevronsLeft
          size={18}
          className={`transition-transform duration-300 ${
            collapsed ? "rotate-180" : ""
          }`}
        />
      </button>

      {/* =====================================================
          LOGO
      ====================================================== */}
      <div
        className={`flex h-[76px] shrink-0 items-center ${
          collapsed ? "justify-center px-0" : "px-5"
        }`}
      >
        <div className="flex items-center gap-3">
          {/* Astra Mark */}
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-gray-300 dark:border-[#30343A] bg-white dark:bg-[#111316]">
            <span className="text-[19px] font-medium text-white">✦</span>
          </div>

          {!collapsed && (
            <div className="overflow-hidden">
              <h1 className="text-[18px] font-semibold tracking-[-0.02em]">
                Astra
              </h1>
              {/* <p className="mt-0.5 text-[10px] tracking-[0.14em] text-gray-400 dark:text-[#666B73]">
                INTELLIGENT WORKSPACE
              </p> */}
            </div>
          )}
        </div>
      </div>

      {/* =====================================================
          NEW CHAT + SEARCH
      ====================================================== */}
      <div className={`${collapsed ? "px-2" : "px-3"}`}>
        {/* New Chat */}
        <button
          className={`flex h-11 w-full items-center rounded-xl border border-gray-300 dark:border-[#30343A] bg-[#F4F4F4] text-[#090A0C] transition-all duration-200 hover:bg-[#E2E2E2] cursor-pointer ${
            collapsed ? "justify-center px-0" : "gap-3 px-3.5"
          }`}
          title="New chat"
          onClick={handleConversatoin}
        >
          <SquarePen size={17} strokeWidth={2} />

          {!collapsed && (
            <>
              <span className="text-[13px] font-semibold">New chat</span>

              <span className="ml-auto text-[11px] text-[#777]">⌘ N</span>
            </>
          )}
        </button>

        {/* Search */}
        {!searchOpen && (
        <button
          className={`mt-2.5 flex h-10 w-full items-center rounded-xl border border-transparent text-gray-500 dark:text-[#858990] transition-all duration-200 hover:border-gray-200 dark:border-[#25282D] hover:bg-gray-100 dark:bg-[#131518] hover:text-white ${
            collapsed ? "justify-center px-0" : "gap-3 px-3"
          }`}
          title="Search chats"
          onClick={() => setSearchOpen(true)}
        >
          <Search size={17} />

          {!collapsed && (
            <>
              <span className="text-[13px]">Search chats</span>

              <span className="ml-auto rounded-md border border-gray-200 dark:border-[#292C31] bg-gray-100 dark:bg-[#15171A] px-1.5 py-0.5 text-[10px] text-gray-400 dark:text-[#676C73]">
                ⌘ K
              </span>
            </>
          )}
        </button>
        )}

        {searchOpen && (
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onBlur={() => {
              if (!searchQuery.trim()) setSearchOpen(false);
            }}
            placeholder="Search chats..."
            className="mt-2.5 w-full rounded-xl border border-gray-300 dark:border-[#30343A] bg-white dark:bg-[#111316] px-3 py-2 text-[13px] text-gray-900 dark:text-[#E8E9EB] outline-none placeholder:text-gray-400 dark:text-[#686D75]"
            autoFocus
          />
        )}
      </div>

      {/* =====================================================
    CONVERSATIONS
===================================================== */}
      <div
        className={`mt-7 flex-1 overflow-y-auto ${collapsed ? "px-2" : "px-3"}`}
      >
        {/* RECENT HEADER */}
        {!collapsed && (
          <div className="mb-2 flex items-center justify-between px-2">
            <span className="text-[10px] font-semibold tracking-[0.16em] text-gray-400 dark:text-[#656A72]">
              RECENT
            </span>

            <button
              className="flex h-6 w-6 items-center justify-center rounded-md text-gray-400 dark:text-[#666B73] transition hover:bg-gray-100 dark:bg-[#17191C] hover:text-white"
              title="New conversation"
              onClick={handleConversatoin}
            >
              <Plus size={14} />
            </button>
          </div>
        )}

        {/* CONVERSATION LIST */}
        <div className="space-y-1">
          {Array.isArray(filteredConversations) && filteredConversations.length > 0 ? (
            filteredConversations.map((conversation) => {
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
                  className={`group relative flex w-[96%] mx-auto cursor-pointer items-center rounded-xl border transition-all duration-200 ${
                    isSelected
                      ? "border-gray-300 dark:border-[#3A3D42] bg-gray-200 dark:bg-[#25282D] text-gray-900 dark:text-white"
                      : "border-transparent hover:border-gray-200 dark:border-[#292C31] hover:bg-gray-100 dark:bg-[#15171A]"
                  } ${
                    collapsed
                      ? "h-11 justify-center px-0"
                      : "min-h-[58px] gap-3 px-3"
                  }`}
                >
                  {/* Selected indicator */}
                  {isSelected && !collapsed && (
                    <span className="absolute left-0 top-3 h-8 w-[2px] rounded-r-full bg-white" />
                  )}

                  {/* Icon */}
                  <MessageCircle
                    size={18}
                    strokeWidth={1.6}
                    className={`shrink-0 transition-colors ${
                      isSelected
                        ? "text-gray-900 dark:text-white"
                        : "text-gray-400 dark:text-[#676C73] group-hover:text-gray-900 dark:group-hover:text-white"
                    }`}
                  />

                  {/* Title */}
                  {!collapsed && (
                    <>
                      <div className="min-w-0 flex-1 text-left">
                        <p
                          className={`break-words text-[13px] transition-colors ${
                            isSelected
                              ? "font-medium text-gray-900 dark:text-white"
                              : "text-gray-600 dark:text-[#A7ABB1] group-hover:text-gray-900 dark:group-hover:text-white"
                          }`}
                        >
                          {title}
                        </p>
                      </div>

                      {/* Delete button */}
                      <button
                        onClick={(e) => handleDeleteConversation(e, conversation)}
                        title="Delete conversation"
                        className="shrink-0 text-gray-400 dark:text-[#62676E] opacity-0 transition group-hover:opacity-100 hover:text-red-400"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              );
            })
          ) : (
            /* No conversations */
            <div className="px-2 py-6 text-center">
              <MessageCircle
                size={18}
                className="mx-auto mb-2 text-gray-400 dark:text-[#555A61]"
              />

              <p className="text-[12px] text-gray-400 dark:text-[#686D75]">New chat</p>
            </div>
          )}
        </div>
      </div>

      {/* =====================================================
          UPGRADE CARD
      ====================================================== */}
      {!collapsed && (
        <div className="px-3 pb-3">
          <button className="group flex w-full items-center gap-3 rounded-xl border border-gray-200 dark:border-[#292C31] bg-gray-50 dark:bg-[#101215] p-3.5 text-left transition-all duration-200 hover:border-gray-300 dark:border-[#3A3D42] hover:bg-gray-100 dark:bg-[#17191C]" onClick={() => onOpenBilling?.()}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gray-300 dark:border-[#34373C] bg-gray-100 dark:bg-[#181A1D]">
              <Sparkles
                size={16}
                strokeWidth={1.7}
                className="text-gray-800 dark:text-[#D7D9DC]"
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-medium text-[#E7E8EA]">
                Upgrade to Pro
              </p>

              <p className="mt-0.5 text-[10px] leading-4 text-gray-400 dark:text-[#686D75]">
                More models and higher limits
              </p>
            </div>

            <ChevronRight
              size={16}
              className="text-gray-400 dark:text-[#666B72] transition-transform group-hover:translate-x-0.5 group-hover:text-white"
            />
          </button>
        </div>
      )}

      {/* =====================================================
          ACCOUNT
      ====================================================== */}
      {/* Account Section */}
      <div className={`border-t border-gray-200 dark:border-[#22252A] ${collapsed ? "p-2" : "p-3"}`}>
        <div
          className={`group flex w-full items-center rounded-xl transition-all duration-200 hover:bg-gray-100 dark:bg-[#15171A] ${
            collapsed ? "justify-center p-2" : "gap-3 px-2.5 py-2.5"
          }`}
          title="Account settings"
        >
          {/* Avatar */}
          <div className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-gray-300 dark:border-[#34383E] bg-gray-200 dark:bg-[#202329] text-[13px] font-medium text-white">
          {userData?.avatar ? (
              <img
                src={userData.avatar}
                alt={userData?.name || "User"}
                className="h-full w-full object-cover"
                onError={(e) => {
                  e.currentTarget.style.display = "none";

                  const fallback = e.currentTarget.nextElementSibling;
                  if (fallback) {
                    fallback.style.display = "flex";
                  }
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

            {/* Online */}
            <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-[#090A0C] bg-[#A8ADB5]" />
          </div>

          {!collapsed && (
            <>
              {/* User Details */}
              <div className="min-w-0 flex-1 text-left">
                <p className="truncate text-[13px] font-medium text-gray-900 dark:text-[#E8E9EB]">
                  {userData?.name || userData?.username || "User"}
                </p>

                <p className="mt-0.5 text-[10px] text-gray-400 dark:text-[#686D75]">
                  {userData?.plan ? userData.plan : "Free"} plan
                  {userData?.credits != null
                    ? ` · ${userData.credits}/${userData.totalCredits ?? userData.credits} credits`
                    : ""}
                </p>
              </div>

              {/* Coins */}
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onOpenBilling?.();
                }}
                title="Billing & plans"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-gray-400 dark:text-[#666B73] transition-all duration-200 hover:bg-gray-100 dark:bg-[#1A1C20] hover:text-white"
              >
                <Coins size={15} />
              </button>

              {/* Logout */}
              <LogOut
                size={17}
                className="cursor-pointer text-gray-400 dark:text-[#666B73] transition-all duration-200 group-hover:rotate-45 group-hover:text-white"
                onClick={async (e) => {
                  e.preventDefault();
                  e.stopPropagation();

                  try {
                    await fetch("http://localhost:8000/api/auth/logout", {
                      method: "GET",
                      credentials: "include",
                    });

                    window.location.replace("/login");
                  } catch (error) {
                    console.error("Logout failed:", error);
                  }
                }}
              />
            </>
          )}
        </div>
      </div>
    </aside>
    </>
  );
}


export default SideArea;
