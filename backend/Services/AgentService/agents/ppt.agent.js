import PptxGenJS from "pptxgenjs";
import { getModel } from "../config/llmModels.js";
import { uploadToS3 } from "../utils/uplaodToS3.js";
import { getFromS3 } from "../utils/getFromS3.js";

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

const titleFromPrompt = (prompt) => {
  const cleaned = String(prompt || "")
    .replace(
      /^(?:please\s+)?(?:create|generate|make|write|draft|build)\s+(?:me\s+)?(?:a|an|the)?\s*/i,
      "",
    )
    .replace(/\b(?:as\s+)?(?:a\s+)?(?:ppt|pptx|presentation|deck|slides?)\b.*$/i, "")
    .replace(/[.?!\s]+$/, "")
    .trim()
    .slice(0, 80);

  const title = cleaned || "Presentation";
  return title.charAt(0).toUpperCase() + title.slice(1);
};

const normalize = (definition = {}, prompt = "") => {
  const title = String(definition.title || titleFromPrompt(prompt)).trim() || titleFromPrompt(prompt);
  const subtitle = String(definition.subtitle || "").trim();
  const author = String(definition.author || "").trim();

  const slides = (Array.isArray(definition.slides) ? definition.slides : [])
    .map((slide) => {
      const bullets = (Array.isArray(slide?.bullets) ? slide.bullets : [])
        .map((b) => String(b || "").trim())
        .filter(Boolean);

      const paragraphs = (Array.isArray(slide?.paragraphs) ? slide.paragraphs : [])
        .map((p) => String(p || "").trim())
        .filter(Boolean);

      return {
        title: String(slide?.title || "").trim(),
        bullets,
        paragraphs,
        notes: String(slide?.notes || "").trim(),
      };
    })
    .filter((slide) => slide.title || slide.bullets.length || slide.paragraphs.length);

  return { title, subtitle, author, slides };
};

const renderPptx = async (definition) => {
  const pres = new PptxGenJS();
  pres.title = definition.title;
  pres.subject = definition.subtitle || definition.title;
  pres.author = definition.author || "AstraAI";
  pres.company = "AstraAI";

  const ACCENT = "5B8CFF";
  const INK = "111827";
  const BODY = "374151";
  const MUTED = "6B7280";

  // Title slide
  const titleSlide = pres.addSlide();
  titleSlide.background = { color: "F8FAFC" };
  titleSlide.addShape(pres.ShapeType.rect, {
    x: 0.6,
    y: 1.6,
    w: 1.1,
    h: 0.12,
    fill: { color: ACCENT },
    line: { color: ACCENT },
  });
  titleSlide.addText(definition.title, {
    x: 0.6,
    y: 1.9,
    w: 8.8,
    h: 1.6,
    fontSize: 34,
    bold: true,
    color: INK,
    fontFace: "Calibri",
    valign: "middle",
  });
  if (definition.subtitle) {
    titleSlide.addText(definition.subtitle, {
      x: 0.6,
      y: 3.5,
      w: 8.8,
      h: 0.8,
      fontSize: 16,
      color: MUTED,
      fontFace: "Calibri",
    });
  }
  if (definition.author) {
    titleSlide.addText(definition.author, {
      x: 0.6,
      y: 6.6,
      w: 8.8,
      h: 0.4,
      fontSize: 11,
      color: MUTED,
      fontFace: "Calibri",
    });
  }

  // Content slides
  definition.slides.forEach((slideData, index) => {
    const slide = pres.addSlide();
    slide.background = { color: "FFFFFF" };

    // Accent bar + slide number
    slide.addShape(pres.ShapeType.rect, {
      x: 0.5,
      y: 0.4,
      w: 0.08,
      h: 0.5,
      fill: { color: ACCENT },
      line: { color: ACCENT },
    });
    slide.addText(slideData.title || `Slide ${index + 2}`, {
      x: 0.7,
      y: 0.35,
      w: 8.6,
      h: 0.6,
      fontSize: 22,
      bold: true,
      color: INK,
      fontFace: "Calibri",
    });

    slide.addShape(pres.ShapeType.line, {
      x: 0.5,
      y: 1.0,
      w: 9.0,
      h: 0,
      line: { color: "E5E7EB", width: 1 },
    });

    const bodyLines = [];
    slideData.bullets.forEach((b) => bodyLines.push({ text: b, options: { bullet: { indent: 18 } } }));
    slideData.paragraphs.forEach((p) => bodyLines.push({ text: p }));

    if (bodyLines.length) {
      slide.addText(bodyLines, {
        x: 0.7,
        y: 1.2,
        w: 8.6,
        h: 4.9,
        fontSize: 16,
        color: BODY,
        fontFace: "Calibri",
        valign: "top",
        lineSpacingMultiple: 1.15,
        paraSpaceAfter: 6,
      });
    }

    slide.addText(`${index + 2} / ${definition.slides.length + 1}`, {
      x: 8.6,
      y: 6.9,
      w: 1.0,
      h: 0.3,
      fontSize: 9,
      color: MUTED,
      align: "right",
      fontFace: "Calibri",
    });

    if (slideData.notes) slide.addNotes(slideData.notes);
  });

  const buffer = await pres.write({ outputType: "nodebuffer" });
  return buffer;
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

    const normalized = normalize(definition, state.prompt);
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
