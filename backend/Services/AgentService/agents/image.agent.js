import {getModel} from '../config/llmModels.js'
import axios from 'axios'
export const imageAgent = async (state) => {
    const llm = await getModel("image")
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

    `)
const prompt = res.content.trim()
const imageURL = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}`

const imageRes = await axios.get(imageURL,{responseType:"arraybuffer"})
}
