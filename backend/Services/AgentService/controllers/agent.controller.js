import axios from "axios";
import { graph } from "../graph/graph.js";
import { addMessage } from "../config/memory.js";
import { checkAgentLimit } from "../config/agenRateLimit.js";



const getAgent = async (req, res, next) => {
  try {
    const { prompt, conversationId , agent} = req.body;
    const file = req.file

    const userId = req.headers["x-user-id"];
    if (userId) await checkAgentLimit(userId, agent);

     await addMessage(conversationId, "user", prompt);
   
    console.log("Conversation ID:", conversationId);
    await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
      conversationId,
      role: "user",
      content: prompt,
    });

    const result = await graph.invoke({
      prompt,
      conversationId,
      agent,
      file
    });

    const response = result.aiResponse;
   
    await addMessage(conversationId, "assistant",response);
    await axios.post(`${process.env.CHAT_SERVICE}/save-message`, {
      conversationId,
      role: "assistant",
      content:result?.aiResponse,
      images: result?.images,
      artifacts:result?.artifacts,  

    });
    return res.status(200).json({
      answer:result.aiResponse,
      images:result.images,
      success: true,
      message: "chat generate sucessfully",
      response: response,
      artifacts:result.artifacts
    });
  } catch (error) {
    next(error)
  }
}
export default getAgent
