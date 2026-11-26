import axios from "axios";
import { getModel } from "../config/llmModels.js";
import { uploadToS3 } from "../utils/uplaodToS3.js";
import { getFromS3 } from "../utils/getFromS3.js";

const SIGNED_URL_TTL = 60 * 60 * 24 * 7; // 7 days (max for SigV4)

const extensionFor = (contentType = "") => {
  if (contentType.includes("png")) return "png";
  if (contentType.includes("webp")) return "webp";
  if (contentType.includes("gif")) return "gif";
  return "jpg";
};

export const imageAgent = async (state) => {
  const llm = getModel("image");

  const res = await llm.invoke(`
You are an expert AI Image Prompt Engineer.

Your task is to transform the user's image request into a clear, detailed, and optimized prompt for high-quality image generation.

Instructions:
- Understand and preserve the user's original intent.
- Enhance the prompt with relevant details about subject, environment, composition, lighting, colors, textures, perspective, and artistic style.
- Choose appropriate visual techniques based on the requested style (photorealistic, cinematic, 3D, illustration, anime, etc.).
- Maintain visual consistency and avoid unnecessary elements.
- Preserve exact text, spelling, and design requirements when requested.
- Respect specified aspect ratios, colors, and reference images.
- Do not overcomplicate simple requests.

Output ONLY the final optimized image-generation prompt. No explanations, headings, or conversational text.

User Request:
${state.prompt}
`);

  const prompt = String(res.content || state.prompt).trim() || state.prompt;
  const imageURL = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    prompt,
  )}?width=1024&height=1024&nologo=true&enhance=true`;

  try {
    const imageRes = await axios.get(imageURL, {
      responseType: "arraybuffer",
      timeout: 120000,
    });

    const contentType = imageRes.headers["content-type"] || "image/jpeg";
    const key = `images/${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 8)}.${extensionFor(contentType)}`;

    await uploadToS3(key, Buffer.from(imageRes.data), contentType);
    const url = await getFromS3(key, SIGNED_URL_TTL);

    return {
      ...state,
      message: "image generated successfully",
      aiResponse: "Here is your generated image.",
      images: [url],
      artifacts: [],
    };
  } catch (error) {
    console.error("Image generation failed:", error.message);
    return {
      ...state,
      message: "image generation failed",
      aiResponse:
        "Sorry, I couldn't generate that image right now. Please try again in a moment.",
      images: [],
      artifacts: [],
    };
  }
};
