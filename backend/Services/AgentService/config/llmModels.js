import "dotenv/config"
import { ChatGroq } from "@langchain/groq";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { ChatOpenRouter } from "@langchain/openrouter";

const groqModel = new ChatGroq({
  model: "openai/gpt-oss-120b",
  temperature: 0,
  maxTokens: undefined,
  maxRetries: 2,
});

// Coding answers (especially full HTML pages) need a higher output budget.
const codingModel = new ChatGroq({
  model: "openai/gpt-oss-120b",
  temperature: 0,
  maxTokens: 8192,
  maxRetries: 2,
});

const geminiModel = new ChatGoogleGenerativeAI({
  model: "gemini-2.5-pro",
  temperature: 0,
  maxRetries: 2,
});

const openRouterModel = new ChatOpenRouter({
  model: "anthropic/claude-sonnet-5.5",
  maxTokens: 1024,
});

export const getModel = (agent) => {
  switch (agent) {
    case "coding":
      return openRouterModel;

    case "pdf":
    case "ppt":
      return codingModel;

    case "image":
    case "chat":
    case "search":
      return groqModel
    
    case "imageRag":
      return geminiModel;

    case "pdfRag":
      return openRouterModel;
    
      default:
      return groqModel;
  }
};
