import Navbar from "./Navbar.jsx";
import MessageList from "./MessageList.jsx";
import InputMessage from "./InputMessage.jsx";
import sendMessage from "../features/sendMessage.js";
import { createConversation } from "../features/createConversation.js";
import { updateConversation } from "../features/updateConversation.js";
import getMessage from "../features/getMessage.js";
import { deductCredit } from "../features/deductCredit.js";

import { useDispatch, useSelector } from "react-redux";
import { addMessage, setMessage, setArtifacts } from "../pages/redux/messageSlice.js";
import { setUserData } from "../pages/redux/userSlice.js";
import {
  setSelectedConversation,
  addConversation,
  setConversation,
} from "../pages/redux/conversationSlice.js";
import { useState, useEffect, useRef } from "react";

const ARTIFACT_MESSAGE =
  "Code generated successfully. The generated code is available in the artifact panel on the right.";

function ChatArea({ onArtifact }) {
  const { selectedConversation, conversations } = useSelector(
    (state) => state.conversations,
  );
  const { userData } = useSelector((state) => state.user);
  const { messages = [] } = useSelector((state) => state.message);

  const dispatch = useDispatch();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const isNewConversationRef = useRef(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      const timer = setTimeout(() => {
        el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [messages.length, loading]);

  // Load messages whenever the selected conversation changes.
  useEffect(() => {
    // Skip the fetch for a conversation we just created in handleSendMessage,
    // since its messages are already managed optimistically.
    if (isNewConversationRef.current) {
      isNewConversationRef.current = false;
      return;
    }

    const id = selectedConversation?._id || selectedConversation?.id;
    if (!id) {
      dispatch(setMessage([]));
      onArtifact?.(null);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const data = await getMessage(id);
        if (cancelled) return;
        const msgs = Array.isArray(data?.message)
          ? data.message
          : data?.messages || [];
        // Restore the most recent non-image artifact for this conversation.
        const latestArtifact =
          msgs
            .flatMap((m) => m.artifacts || [])
            .find((a) => a.type !== "image") || null;
        onArtifact?.(latestArtifact);
        // Keep the chat readable: code-bearing replies only point at the panel.
        const normalized = msgs.map((m) =>
          m.role === "assistant" &&
          m.artifacts?.some((a) => a.type === "code")
            ? { ...m, content: ARTIFACT_MESSAGE }
            : m,
        );
        dispatch(setMessage(normalized.slice().reverse()));
      } catch (err) {
        console.error("Failed to load messages:", err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedConversation?._id, selectedConversation?.id, onArtifact]);

  const handleSendMessage = async (text, agent = "auto", file = null) => {
    if (!text.trim() || loading) return;

    setLoading(true);
    setError(null);

    // Show user message immediately on the right
    const userMessage = {
      role: "user",
      content: file
        ? `${text || "Analyze this file"}\n📎 ${file.name}`
        : text,
    };
    dispatch(addMessage(userMessage));

    try {
      let conversation = selectedConversation;
      const title = text.trim().slice(0, 40);

      // Auto-create conversation if none selected
      if (!conversation?._id && !conversation?.id) {
        const conv = await createConversation();
        if (!conv?._id && !conv?.id) throw new Error("Failed to create conversation");
        conv.title = title || conv.title || "New chat";
        isNewConversationRef.current = true;
        dispatch(addConversation(conv));
        dispatch(setSelectedConversation(conv));
        conversation = conv;

        // Persist the generated title (best effort).
        (conv._id || conv.id) &&
          updateConversation(conv._id || conv.id, conv.title).catch(() => {});
      } else {
        // If the selected conversation still has a default title, name it
        // from the first prompt.
        const currentTitle = (conversation.title || "").trim().toLowerCase();
        if (!currentTitle || currentTitle === "new chat" || currentTitle === "newchat") {
          const updated = { ...conversation, title };
          dispatch(setSelectedConversation(updated));
          const updatedList = (conversations || []).map((c) =>
            (c._id || c.id) === (conversation._id || conversation.id)
              ? { ...c, title }
              : c,
          );
          dispatch(setConversation(updatedList));
          updateConversation(conversation._id || conversation.id, title).catch(
            () => {},
          );
        }
      }

      const conversationId = conversation._id || conversation.id;
      const backendAgent = agent === "coding" ? "code" : agent;
      const data = await sendMessage({
        conversationId,
        prompt: text || "Analyze this file",
        agent: backendAgent,
        file,
      });

      // The artifact panel is for code / pdf / ppt style outputs, not images.
      const artifacts = (data.artifacts || []).filter(
        (a) => a?.type !== "image",
      );
      const singleArtifact =
        data.artifact && data.artifact.type !== "image" ? data.artifact : null;
      const artifact = artifacts[0] || singleArtifact || null;

      const aiMessage = {
        role: "assistant",
        content:
          artifact?.type === "code" ? ARTIFACT_MESSAGE : data.response,
        images: data.images || [],
      };

      if (artifacts.length) {
        dispatch(setArtifacts(artifacts));
        onArtifact?.(artifacts[0]);
      } else if (singleArtifact) {
        onArtifact?.(singleArtifact);
      } else if (backendAgent === "code" && data.response) {
        onArtifact?.({ type: "code", title: text, content: data.response });
      }
      dispatch(addMessage(aiMessage));

      // Deduct credits for this agent usage and refresh the user's balance.
      const userId = userData?.userId || userData?._id;
      if (userId) {
        const creditAgent =
          backendAgent === "code" ? "coding" : backendAgent;
        try {
          const result = await deductCredit({ userId, agent: creditAgent });
          if (result?.credits != null) {
            dispatch(
              setUserData({
                ...userData,
                credits: result.credits,
                totalCredits: result.totalCredits ?? userData.totalCredits,
              }),
            );
          }
        } catch (err) {
          const msg = err?.response?.data?.message;
          if (msg) setError(msg);
        }
      }
    } catch (err) {
      console.error("Message error:", err);
      const data = err?.response?.data;
      if (err?.response?.status === 429) {
        // Rate limit: show it as the assistant reply, right under the user prompt.
        dispatch(
          addMessage({
            role: "assistant",
            content: data?.message || "Rate limit reached. Please try again shortly.",
          }),
        );
      } else {
        setError(data?.message || err?.message || "Failed to send message. Try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="flex h-screen min-w-0 flex-1 flex-col overflow-hidden bg-gray-100 dark:bg-[#15171A] text-gray-900 dark:text-[#E8E9EB]">
      <Navbar />

      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto relative">
        {error && (
          <div className="mx-auto w-full max-w-4xl px-4 py-4 text-center">
            <p className="text-sm text-[#F87171]">{error}</p>
          </div>
        )}
        <MessageList loading={loading} onSendStarter={handleSendMessage} />
      </div>

      <div className="shrink-0 bg-gray-100 dark:bg-[#15171A]">
        <InputMessage onSend={handleSendMessage} loading={loading} />
      </div>
    </main>
  );
}

export default ChatArea;
