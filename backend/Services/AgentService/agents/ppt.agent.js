import { getModel } from "../config/llmModels.js";
import { uploadToS3 } from "../utils/uplaodToS3.js";
import { getFromS3 } from "../utils/getFromS3.js";
import { normalizePpt, renderPptx } from "../utils/generatePPT.js";

const SIGNED_URL_TTL = 60 * 60 * 24 * 7; // 7 days (max for SigV4)

const slugify = (text) =>
  String(text || "presentation")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "presentation";

const parseDocument = (raw) => {
  if (!raw) return null;

  let text = String(raw).trim();
  text = text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/i, "").trim();

  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;

  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    return null;
  }
};

export const pptAgent = async (state) => {
  try {
    const llm = getModel("ppt");

    const prompt = `
You are AstraAI's presentation designer and writer.

The user wants a PowerPoint presentation. Produce the complete content and
structure for a polished, professional deck. Never fabricate facts or data that
the user did not provide.

Return ONLY valid JSON — no markdown, no code fences, no commentary — matching this schema:

{
  "title": "Presentation title",
  "subtitle": "Short subtitle (optional, may be empty)",
  "author": "Author or organisation (optional, may be empty)",
  "slides": [
    {
      "title": "Slide title",
      "bullets": ["Bullet point", "Another bullet"],
      "paragraphs": ["Optional short paragraph"],
      "notes": "Optional speaker notes"
    }
  ]
}

Rules:
- Use 5 to 10 well-structured slides with clear, specific titles.
- The first slide is the title slide (already created separately) — do NOT
  include a title slide in "slides"; start with the first content slide.
- Keep every bullet under ~14 words and every slide to 3 to 6 bullets.
- Use paragraphs only for short explanatory text (1-2 sentences).
- Never pad: every bullet must add information the audience needs.
- Do not invent statistics, sources, names or dates that the user did not supply.
- Omit "bullets", "paragraphs" or "notes" keys when not needed.
- Every string must be plain text (no markdown symbols, no HTML, no emoji).
- Escape double quotes inside strings properly so the JSON stays valid.

Topic / requirements:
${state.prompt}
`;

    const res = await llm.invoke(prompt);
    let definition = parseDocument(res.content);

    if (Array.isArray(definition)) definition = { slides: definition };
    if (definition && Array.isArray(definition.content)) {
      definition.slides = definition.content;
    }

    if (!definition || !Array.isArray(definition.slides) || !definition.slides.length) {
      throw new Error("the model did not return a valid presentation");
    }

    const normalized = normalizePpt(definition, state.prompt);
    if (!normalized.slides.length) {
      throw new Error("the model did not return any slides");
    }

    const buffer = await renderPptx(normalized);
    const key = `ppts/${Date.now()}-${slugify(normalized.title)}.pptx`;

    await uploadToS3(key, buffer, "application/vnd.openxmlformats-officedocument.presentationml.presentation");
    const url = await getFromS3(key, SIGNED_URL_TTL);

    return {
      ...state,
      message: "ppt generated successfully",
      aiResponse: `Your presentation **${normalized.title}** is ready. Open the artifact panel on the right to preview or download it.`,
      images: [],
      artifacts: [
        {
          id: Date.now(),
          type: "pptx",
          title: normalized.title,
          content: url,
          slides: normalized.slides,
        },
      ],
    };
  } catch (error) {
    console.error("PPT generation failed:", error);
    return {
      ...state,
      message: "ppt generation failed",
      aiResponse:
        "Sorry, I couldn't generate that presentation right now. Please try again in a moment.",
      images: [],
      artifacts: [],
    };
  }
};
