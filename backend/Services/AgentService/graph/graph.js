import { StateGraph } from "@langchain/langgraph";
import { agentState } from "./state.js";
import { router } from "./router.js";
import { chatAgent } from "../agents/chat.agent.js";
import { searchAgent } from "../agents/search.agent.js";
import { codingAgent } from "../agents/coding.agent.js";
import { pdfAgent } from "../agents/pdf.agent.js";
import { pptAgent } from "../agents/ppt.agent.js";
import { imageAgent } from "../agents/image.agent.js";
import { pdfAnalyzer } from "../agents/pdfRag.agent.js";
import { imageAnalyzer } from "../agents/imageRag.agent.js";

const workflow = new StateGraph(agentState)

workflow.addNode("router", router)
workflow.addNode("chat", chatAgent)
workflow.addNode("search", searchAgent)
workflow.addNode("code", codingAgent)
workflow.addNode("pdf", pdfAgent);
workflow.addNode("ppt", pptAgent);
workflow.addNode("image",imageAgent);
workflow.addNode("pdfRag", pdfAnalyzer)
workflow.addNode("imageRag",imageAnalyzer)

workflow.addEdge("__start__", "router")
workflow.addConditionalEdges("router",(state) => {
    switch (state.agent) {
      case "chat":
        return "chat";

      case "search":
        return "search";

      case "code":
        return "code";

      case "pdf":
        return "pdf";

      case "ppt":
        return "ppt"; 

      case "image":
        return "image";

      case "pdfRag":
        return "pdfrag"

      case "imageRag":
        return "imagerag"

      default:
        return "chat"
    }
},{
    chat:"chat",
    search:"search",
    code:"code",
    pdf:"pdf",
    ppt:"ppt",
    image:"image",
    pdfrag:"pdfRag",
    imagerag:"imageRag"

})
workflow.addEdge("search", "chat")
workflow.addEdge("chat", "__end__")
workflow.addEdge("code","__end__")
workflow.addEdge("pdf", "__end__")
workflow.addEdge("ppt", "__end__")
workflow.addEdge("image", "__end__")
workflow.addEdge("imageRag","__end__")
workflow.addEdge("pdfRag", "__end__")

export const graph = workflow.compile();


