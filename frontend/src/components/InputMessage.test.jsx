import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { configureStore } from "@reduxjs/toolkit";
import InputMessage from "./InputMessage.jsx";
import messageReducer from "../pages/redux/messageSlice.js";
import api from "../utils/axios.js";

vi.mock("../utils/typingSound.js", () => ({
  playTypingSound: vi.fn(),
  stopTypingSound: vi.fn(),
}));

vi.mock("../utils/axios.js", () => ({
  default: { post: vi.fn() },
}));

const getUserMedia = vi.fn();

function createAudioBlob(type = "audio/webm") {
  return new Blob([new Uint8Array(2048)], { type });
}

class MockMediaRecorder {
  static isTypeSupported() {
    return true;
  }

  constructor(stream, options) {
    this.stream = stream;
    this.mimeType = options?.mimeType || "audio/webm";
    this.state = "inactive";
  }

  start() {
    this.state = "recording";
  }

  stop() {
    if (this.state === "inactive") return;
    this.state = "inactive";
    this.ondataavailable?.({ data: createAudioBlob(this.mimeType) });
    this.onstop?.();
  }
}

function renderComposer(props = {}) {
  const store = configureStore({
    reducer: { message: messageReducer },
  });

  return render(
    <Provider store={store}>
      <InputMessage onSend={vi.fn()} {...props} />
    </Provider>
  );
}

describe("InputMessage voice input", () => {
  beforeEach(() => {
    getUserMedia.mockReset();
    getUserMedia.mockResolvedValue({
      getTracks: () => [{ stop: vi.fn() }],
    });
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });
    vi.stubGlobal("MediaRecorder", MockMediaRecorder);

    api.post.mockReset();
    api.post.mockResolvedValue({ data: { text: "hello world" } });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    delete navigator.mediaDevices;
  });

  it("records audio, uploads it and appends the transcript", async () => {
    renderComposer();
    const textarea = screen.getByPlaceholderText("Message Astra…");
    fireEvent.change(textarea, { target: { value: "Say:" } });

    fireEvent.click(screen.getByRole("button", { name: "Start voice input" }));
    const stopButton = await screen.findByRole("button", { name: "Stop voice input" });
    expect(getUserMedia).toHaveBeenCalledTimes(1);

    fireEvent.click(stopButton);

    await waitFor(() => {
      expect(api.post).toHaveBeenCalledWith(
        "/api/agent/transcribe",
        expect.any(FormData),
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      );
    });

    const form = api.post.mock.calls[0][1];
    expect(form.get("audio")).toBeInstanceOf(Blob);
    expect(form.get("audio").size).toBeGreaterThan(1000);

    await waitFor(() => {
      expect(textarea).toHaveValue("Say: hello world");
    });
  });

  it("shows a message when microphone access is denied", async () => {
    getUserMedia.mockRejectedValueOnce(
      Object.assign(new Error("denied"), { name: "NotAllowedError" })
    );

    renderComposer();
    fireEvent.click(screen.getByRole("button", { name: "Start voice input" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Microphone access denied"
    );
    expect(api.post).not.toHaveBeenCalled();
  });

  it("cancels an in-progress recording when the message is sent", async () => {
    const onSend = vi.fn();
    renderComposer({ onSend });

    const textarea = screen.getByPlaceholderText("Message Astra…");
    fireEvent.change(textarea, { target: { value: "hello" } });

    fireEvent.click(screen.getByRole("button", { name: "Start voice input" }));
    await screen.findByRole("button", { name: "Stop voice input" });

    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(onSend).toHaveBeenCalledWith("hello", "auto", null);
    expect(api.post).not.toHaveBeenCalled();
  });

  it("hides the mic when recording is not supported", () => {
    vi.stubGlobal("MediaRecorder", undefined);
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: undefined,
    });

    renderComposer();

    expect(
      screen.queryByRole("button", { name: "Start voice input" })
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Attach file" })).toBeInTheDocument();
  });
});
