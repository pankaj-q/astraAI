import { getModel } from "../config/llmModels.js";
import { uploadToS3 } from "../utils/uplaodToS3.js";
import { getFromS3 } from "../utils/getFromS3.js";
import { renderPdf, cleanText } from "../utils/pdfRenderer.js";

const SIGNED_URL_TTL = 60 * 60 * 24 * 7; // 7 days (max for SigV4)

const slugify = (text) =>
  String(text || "document")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48) || "document";

const titleFromPrompt = (prompt) => {
  const cleaned = String(prompt || "")
    .replace(
      /^(?:please\s+)?(?:create|generate|make|write|draft|build)\s+(?:me\s+)?(?:a|an|the)?\s*/i,
      "",
    )
    .replace(/\b(?:as\s+)?(?:a\s+)?pdf\b.*$/i, "")
    .replace(/[.?!\s]+$/, "")
    .trim()
    .slice(0, 80);

  const title = cleaned || "Document";
  return title.charAt(0).toUpperCase() + title.slice(1);
};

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

export const pdfAgent = async (state) => {
  try {
    const llm = getModel("pdf");

    const pageHint = (() => {
      const text = String(state.prompt || "").toLowerCase();
      if (/\b(one|1|single)[-\s]?page\b/.test(text)) {
        return "- The user asked for a single page: use at most 3 short sections and keep the document under about 330 words.";
      }
      if (/\b(short|brief|concise|summary|overview)\b/.test(text)) {
        return "- The user asked for something short: use 3 to 4 sections and keep it under about 450 words.";
      }
      return "- Default length: 4 to 6 sections (roughly a 2 to 3 page document).";
    })();

    const prompt = `
You are AstraAI's professional document designer and writer.

The user wants a PDF. Produce the complete content and structure for a polished,
print-ready document. Never fabricate facts or data that the user did not provide.

Return ONLY valid JSON — no markdown, no code fences, no commentary — matching this schema:

{
  "title": "Document title",
  "subtitle": "Short subtitle (optional, may be empty)",
  "author": "Author or organisation (optional, may be empty)",
  "sections": [
    {
      "heading": "Section heading",
      "paragraphs": ["Paragraph text", "Another paragraph"],
      "bullets": ["Bullet point", "Another bullet"],
      "table": {
        "headers": ["Column 1", "Column 2"],
        "rows": [["Value", "Value"], ["Value", "Value"]]
      }
    }
  ]
}

Rules:
- Use well-structured sections with clear, specific headings.
${pageHint}
- Never pad: every line must add information the reader needs.
- Use paragraphs for explanation and bullets for lists of points.
- Include a "table" ONLY when the content is genuinely tabular (otherwise omit it).
- Omit "bullets", "paragraphs" or "table" keys when not needed.
- Every string must be plain text (no markdown symbols, no HTML).
- Escape double quotes inside strings properly so the JSON stays valid.
- Do not invent statistics, sources, names or dates that the user did not supply.

Topic / requirements:
${state.prompt}
`;

    const res = await llm.invoke(prompt);
    let definition = parseDocument(res.content);

    // Be forgiving about shape: the model occasionally returns a bare array
    // of sections or forgets the title.
    if (Array.isArray(definition)) definition = { sections: definition };
    if (definition && Array.isArray(definition.content)) {
      definition.sections = definition.content;
    }

    if (
      !definition ||
      !Array.isArray(definition.sections) ||
      !definition.sections.length
    ) {
      throw new Error("the model did not return a valid document");
    }

    if (!definition.title) definition.title = titleFromPrompt(state.prompt);
    definition.title = cleanText(definition.title) || titleFromPrompt(state.prompt);

    const buffer = await renderPdf(definition);
    const key = `pdfs/${Date.now()}-${slugify(definition.title)}.pdf`;

    await uploadToS3(key, buffer, "application/pdf");
    const url = await getFromS3(key, SIGNED_URL_TTL);

    return {
      ...state,
      message: "pdf generated successfully",
      aiResponse: `Your PDF **${definition.title}** is ready. Open the artifact panel on the right to preview or download it.`,
      images: [],
      artifacts: [
        {
          id: Date.now(),
          type: "pdf",
          title: definition.title,
          content: url,
        },
      ],
    };
  } catch (error) {
    console.error("PDF generation failed:", error);
    return {
      ...state,
      message: "pdf generation failed",
      aiResponse:
        "Sorry, I couldn't generate that PDF right now. Please try again in a moment.",
      images: [],
      artifacts: [],
    };
  }
};
