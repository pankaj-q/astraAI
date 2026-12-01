import { AIMessage, HumanMessage, SystemMessage } from "@langchain/core/messages";
import { getModel } from "../config/llmModels.js"
import {getMemory} from '../config/memory.js'

export const chatAgent = async(state) => {
   const llm = getModel("Chat");

   const history = await getMemory(state.conversationId);
   const raw = state.searchResults;
   const trimmed = raw && Array.isArray(raw.results)
     ? { ...raw, results: raw.results.map(r => ({ title: r.title, url: r.url, content: String(r.content || "").slice(0, 500) })) }
     : raw;
   const searchContext = trimmed ? `Web search results: ${JSON.stringify(trimmed)}. Answer the user using these search results and include relevant image URLs and source links when available.` : ""

   const systemPrompt = `You are AstraAI. Help the user with clear, readable answers. Use paragraphs and bullet lists. Do not use tables unless the user explicitly asks or the data is genuinely tabular. Avoid unnecessary formatting or markdown overload. Include relevant image URLs as markdown images only when they genuinely help the answer. Use emojis when the user's tone is light or funny.
   ${searchContext}
   if contextSearch exist:
   - use search result to answer.
   - do not mention internal tool.`

 

   const messages = [
     new SystemMessage(systemPrompt)
   ]
   history.forEach(msg => {
      if(msg.role === "user"){
        messages.push(new HumanMessage(msg.content))
      } else {
        messages.push(new AIMessage(msg.content))
      }
   })
   messages.push(new HumanMessage(state.prompt))
   console.log(messages);
   const response = await llm.invoke(messages);
  return {
    ...state,
    aiResponse: response.content
  }
}