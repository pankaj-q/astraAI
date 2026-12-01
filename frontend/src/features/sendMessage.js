import api from '../utils/axios.js'

async function sendMessage(payload) {
  try {
    const { file, ...rest } = payload;

    if (file) {
      const formData = new FormData();
      Object.entries(rest).forEach(([key, value]) => {
        if (value != null) formData.append(key, value);
      });
      formData.append("file", file);

      const response = await api.post("/api/agent/chat", formData);
      return response.data;
    }

    const response = await api.post("/api/agent/chat", {
      prompt: payload.prompt,
      conversationId: payload.conversationId,
      agent: payload.agent,
    });
    return response.data;
  } catch (error) {
    console.error("Send message error:", error);
    throw error;
  }
}

export default sendMessage