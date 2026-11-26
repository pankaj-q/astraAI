import PDFDocument from "pdfkit";

const COLORS = {
  accent: "#5B8CFF",
  ink: "#111827",
  body: "#374151",
  muted: "#6B7280",
  line: "#E5E7EB",
  white: "#FFFFFF",
};

const PAGE_MARGIN = 56;
const BOTTOM_MARGIN = 64;
const A4_WIDTH = 595.28;
const CONTENT_WIDTH = A4_WIDTH - PAGE_MARGIN * 2;
const CELL_PADDING = 8;

// PDFKit's built-in fonts use WinAnsi encoding, so emoji and other
// outside-Latin glyphs would render as garbage. Drop them before drawing.
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2190}-\u{21FF}\u{2300}-\u{23FF}\u{2460}-\u{24FF}\u{2500}-\u{27BF}\u{2900}-\u{297F}\u{2B00}-\u{2BFF}\u{FE00}-\u{FE0F}\u{200D}]/gu;

const asText = (value) =>
  value == null
    ? ""
    : String(value)
        .replace(EMOJI, "")
        .replace(/[ \t]{2,}/g, " ")
        .trim();

export { asText as cleanText };

const normalize = (definition = {}) => ({
  title: asText(definition.title) || "Untitled Document",
  subtitle: asText(definition.subtitle || ""),
  author: asText(definition.author || ""),
  date: asText(definition.date || new Date().toLocaleDateString("en-GB")),
  sections: (Array.isArray(definition.sections) ? definition.sections : [])
    .map((section) => {
      const table = section?.table;
      const hasTable =
        table &&
        Array.isArray(table.headers) &&
        table.headers.length > 0 &&
        Array.isArray(table.rows);

      return {
        heading: asText(section?.heading || ""),
        paragraphs: (Array.isArray(section?.paragraphs) ? section.paragraphs : [])
          .map(asText)
          .filter(Boolean),
        bullets: (Array.isArray(section?.bullets) ? section.bullets : [])
          .map(asText)
          .filter(Boolean),
        table: hasTable
          ? {
              headers: table.headers.map(asText),
              rows: table.rows
                .filter(Array.isArray)
                .map((row) => row.map(asText)),
            }
          : null,
      };
    })
    .filter((section) => section.heading || section.paragraphs.length || section.bullets.length || section.table),
});

export const renderPdf = async (definition) => {
  const data = normalize(definition);

  const doc = new PDFDocument({
    size: "A4",
    margins: {
      top: PAGE_MARGIN,
      bottom: BOTTOM_MARGIN,
      left: PAGE_MARGIN,
      right: PAGE_MARGIN,
    },
    bufferPages: true,
    info: {
      Title: data.title,
      Author: data.author || "AstraAI",
      Creator: "AstraAI",
    },
  });

  const chunks = [];
  doc.on("data", (chunk) => chunks.push(chunk));
  const finished = new Promise((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const left = PAGE_MARGIN;
  const bottomLimit = () => doc.page.height - BOTTOM_MARGIN;

  const ensureSpace = (height) => {
    if (doc.y + height > bottomLimit()) doc.addPage();
  };

  // ---------- Cover / title block ----------
  doc
    .fillColor(COLORS.accent)
    .rect(left, 96, 56, 5)
    .fill();

  doc
    .fillColor(COLORS.ink)
    .font("Helvetica-Bold")
    .fontSize(26)
    .text(data.title, left, 118, { width: CONTENT_WIDTH, lineGap: 4 });

  if (data.subtitle) {
    doc
      .moveDown(0.25)
      .fillColor(COLORS.muted)
      .font("Helvetica")
      .fontSize(12)
      .text(data.subtitle, { width: CONTENT_WIDTH, lineGap: 3 });
  }

  const metaBits = [data.author, data.date].filter(Boolean);
  if (metaBits.length) {
    doc
      .moveDown(0.7)
      .fillColor(COLORS.muted)
      .font("Helvetica")
      .fontSize(9.5)
      .text(metaBits.join("  ·  "), { width: CONTENT_WIDTH });
  }

  doc
    .moveDown(1)
    .moveTo(left, doc.y)
    .lineTo(left + CONTENT_WIDTH, doc.y)
    .lineWidth(1)
    .strokeColor(COLORS.line)
    .stroke()
    .moveDown(1.1);

  // ---------- Table ----------
  const measureRow = (cells, columnWidth) => {
    doc.font("Helvetica").fontSize(9.5);
    const heights = cells.map((cell) =>
      doc.heightOfString(asText(cell) || " ", {
        width: columnWidth - CELL_PADDING * 2,
        lineGap: 1,
      }),
    );
    return Math.max(...heights) + CELL_PADDING * 2;
  };

  const drawTable = (table) => {
    const columns = table.headers.length;
    const columnWidth = CONTENT_WIDTH / columns;

    const drawRow = (cells, height, isHeader = false) => {
      const x = left;
      const y = doc.y;

      doc
        .rect(x, y, CONTENT_WIDTH, height)
        .fill(isHeader ? COLORS.accent : COLORS.white);

      let cellX = x;
      cells.forEach((cell) => {
        doc
          .fillColor(isHeader ? COLORS.white : COLORS.body)
          .font(isHeader ? "Helvetica-Bold" : "Helvetica")
          .fontSize(9.5)
          .text(asText(cell), cellX + CELL_PADDING, y + CELL_PADDING, {
            width: columnWidth - CELL_PADDING * 2,
            lineGap: 1,
          });
        cellX += columnWidth;
      });

      if (!isHeader) {
        doc
          .moveTo(x, y + height)
          .lineTo(x + CONTENT_WIDTH, y + height)
          .lineWidth(0.5)
          .strokeColor(COLORS.line)
          .stroke();
      }

      doc.y = y + height;
      doc.x = x;
    };

    const headerHeight = measureRow(table.headers, columnWidth);
    const rows = table.rows.map((row) => {
      const cells = [...row];
      while (cells.length < columns) cells.push("");
      return cells;
    });
    const firstRowHeight = rows.length
      ? measureRow(rows[0], columnWidth)
      : 0;

    // Header plus the first row must stay together, otherwise the header is
    // left stranded at the bottom of a page.
    ensureSpace(headerHeight + firstRowHeight);
    drawRow(table.headers, headerHeight, true);

    rows.forEach((cells) => {
      const rowHeight = measureRow(cells, columnWidth);

      if (doc.y + rowHeight > bottomLimit()) {
        doc.addPage();
        drawRow(table.headers, headerHeight, true);
      }

      drawRow(cells, rowHeight, false);
    });

    doc.moveDown(0.8);
    doc.x = left;
  };

  // ---------- Sections ----------
  data.sections.forEach((section) => {
    doc.x = left;

    if (section.heading) {
      // Keep the heading attached to the start of what follows it so a
      // heading is never orphaned at the bottom of a page.
      let leadHeight = 0;
      if (section.paragraphs.length) {
        doc.font("Helvetica").fontSize(10.5);
        leadHeight =
          doc.heightOfString(section.paragraphs[0], {
            width: CONTENT_WIDTH,
            lineGap: 3,
          }) + 10;
      } else if (section.bullets.length) {
        doc.font("Helvetica").fontSize(10.5);
        leadHeight =
          doc.heightOfString(section.bullets[0], {
            width: CONTENT_WIDTH - 13,
            lineGap: 3,
          }) + 8;
      } else if (section.table) {
        const { headers, rows } = section.table;
        const columnWidth = CONTENT_WIDTH / headers.length;
        leadHeight = measureRow(headers, columnWidth);
        if (rows[0]) {
          const first = [...rows[0]];
          while (first.length < headers.length) first.push("");
          leadHeight += measureRow(first, columnWidth);
        }
      }

      ensureSpace(40 + Math.min(leadHeight, 150));
      doc
        .moveDown(0.7)
        .fillColor(COLORS.ink)
        .font("Helvetica-Bold")
        .fontSize(14)
        .text(section.heading, { width: CONTENT_WIDTH, lineGap: 2 });

      const ruleY = doc.y + 3;
      doc
        .moveTo(left, ruleY)
        .lineTo(left + 40, ruleY)
        .lineWidth(2)
        .strokeColor(COLORS.accent)
        .stroke();
      doc.moveDown(0.55);
    }

    section.paragraphs.forEach((paragraph) => {
      doc.font("Helvetica").fontSize(10.5);
      const paragraphHeight = doc.heightOfString(paragraph, {
        width: CONTENT_WIDTH,
        lineGap: 3,
      });
      // Avoid leaving one or two lines stranded on the next page.
      ensureSpace(Math.min(paragraphHeight, 120));
      doc
        .fillColor(COLORS.body)
        .font("Helvetica")
        .fontSize(10.5)
        .text(paragraph, { width: CONTENT_WIDTH, lineGap: 3, align: "left" });
      doc.moveDown(0.45);
    });

    section.bullets.forEach((bullet) => {
      doc.font("Helvetica").fontSize(10.5);
      const bulletHeight = doc.heightOfString(bullet, {
        width: CONTENT_WIDTH - 13,
        lineGap: 3,
      });
      // Keep each bullet whole so a single line never spills alone.
      ensureSpace(bulletHeight + 8);
      const y = doc.y;
      doc.circle(left + 3, y + 5.5, 1.8).fillColor(COLORS.accent).fill();
      doc
        .fillColor(COLORS.body)
        .font("Helvetica")
        .fontSize(10.5)
        .text(bullet, left + 13, y, {
          width: CONTENT_WIDTH - 13,
          lineGap: 3,
        });
      doc.moveDown(0.3);
    });

    if (section.table) drawTable(section.table);
  });

  // ---------- Footer on every page ----------
  const range = doc.bufferedPageRange();
  for (let i = range.start; i < range.start + range.count; i += 1) {
    doc.switchToPage(i);

    const originalBottom = doc.page.margins.bottom;
    doc.page.margins.bottom = 0;

    const footerY = doc.page.height - 46;
    doc
      .moveTo(left, footerY)
      .lineTo(left + CONTENT_WIDTH, footerY)
      .lineWidth(0.5)
      .strokeColor(COLORS.line)
      .stroke();

    doc
      .fillColor(COLORS.muted)
      .font("Helvetica")
      .fontSize(8.5)
      .text("Generated with AstraAI", left, footerY + 8, {
        width: CONTENT_WIDTH / 2,
        align: "left",
        lineBreak: false,
      })
      .text(`Page ${i + 1} of ${range.count}`, left + CONTENT_WIDTH / 2, footerY + 8, {
        width: CONTENT_WIDTH / 2,
        align: "right",
        lineBreak: false,
      });

    doc.page.margins.bottom = originalBottom;
  }

  doc.end();
  return finished;
};
