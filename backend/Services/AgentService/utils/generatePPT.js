import PptxGenJS from "pptxgenjs";

const ACCENT = "5B8CFF";
const INK = "111827";
const BODY = "374151";
const MUTED = "6B7280";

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

export const normalizePpt = (definition = {}, prompt = "") => {
  const title =
    String(definition.title || titleFromPrompt(prompt)).trim() ||
    titleFromPrompt(prompt);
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

export const renderPptx = async (definition) => {
  const pres = new PptxGenJS();
  pres.title = definition.title;
  pres.subject = definition.subtitle || definition.title;
  pres.author = definition.author || "AstraAI";
  pres.company = "AstraAI";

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
    slideData.bullets.forEach((b) =>
      bodyLines.push({ text: b, options: { bullet: { indent: 18 } } }),
    );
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
