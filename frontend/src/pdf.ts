/** Makes a PDF inside the browser, so no detail leaves the phone. Each page is drawn as a picture by the browser itself,
 * because it already joins the letters of every Indian script correctly. */

const DOTS = 200 / 72; // 200 dots per inch
const PAGE = { width: 595, height: 842 }; // A4, in points
const EDGE = 54;
const SIZE = 11.5;
const STEP = 18.5; // from one line to the next
const TIGHTEST = 0.84;
const ENDING = 7; // lines: the request, "Yours faithfully", the signature and the name
const INK = "#15284b";

export interface PdfPart {
  text: string;
  /** "title" is large, "label" is small and bold. Everything else is plain text. */
  as?: "title" | "label";
  /** Space above, in points. */
  gap?: number;
}

interface Line {
  text: string;
  font: string;
  step: number;
  gap: number;
}

export async function makePdf(parts: PdfPart[]): Promise<Blob> {
  const family = getComputedStyle(document.body).fontFamily;
  const fonts = {
    text: `400 ${SIZE}px ${family}`,
    label: `700 ${SIZE - 1}px ${family}`,
    title: `700 18px ${family}`,
  };
  const all = parts.map((part) => part.text).join(" ");
  await Promise.all(Object.values(fonts).map((font) => document.fonts.load(font, all))).catch(() => {});

  const canvas = document.createElement("canvas");
  canvas.width = Math.round(PAGE.width * DOTS);
  canvas.height = Math.round(PAGE.height * DOTS);
  const pen = canvas.getContext("2d");
  if (!pen) throw new Error("no canvas");

  const lines: Line[] = parts.flatMap(({ text, as, gap = 0 }) => {
    const font = fonts[as ?? "text"];
    pen.font = font;
    const step = as === "title" ? 26 : STEP;
    return wrap(text, PAGE.width - 2 * EDGE, (x) => pen.measureText(x).width).map((x, i) => ({ text: x, font, step, gap: i ? 0 : gap }));
  });

  while (lines.length > 1 && !lines[lines.length - 1]!.text) lines.pop();

  // A letter that is only a little too long is set tighter, so that it stays on one page
  const room = PAGE.height - 2 * EDGE;
  const fit = room / lines.reduce((sum, line) => sum + line.gap + line.step, 0);
  if (fit < 1 && fit >= TIGHTEST) for (const line of lines) (line.step *= fit * 0.999), (line.gap *= fit * 0.999);

  const pages: Line[][] = [[]];
  let used = 0;
  lines.forEach((line, i) => {
    let page = pages[pages.length - 1]!;
    // The end of a letter stays together, so the signature never stands alone. A label stays with its answer.
    const together = i === lines.length - ENDING ? lines.slice(i) : lines.slice(i, line.font === fonts.label ? i + 2 : i + 1);
    if (page.length && used + together.reduce((sum, x) => sum + x.gap + x.step, 0) > room) {
      pages.push((page = []));
      used = 0;
    }
    if (!page.length && !line.text) return; // a page never begins with an empty line
    used += (page.length ? line.gap : 0) + line.step;
    page.push(line);
  });

  const pictures: Uint8Array[] = [];
  for (const [i, page] of pages.entries()) {
    pen.setTransform(DOTS, 0, 0, DOTS, 0, 0);
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, PAGE.width, PAGE.height);
    pen.fillStyle = INK;
    pen.textBaseline = "alphabetic";
    let y = EDGE;
    page.forEach((line, k) => {
      y += (k ? line.gap : 0) + line.step;
      pen.font = line.font;
      pen.fillText(line.text, EDGE, y - line.step * 0.28);
    });
    if (pages.length > 1) {
      pen.font = `400 9px ${family}`;
      pen.fillText(`${i + 1} / ${pages.length}`, PAGE.width - EDGE - 20, PAGE.height - 28);
    }
    const jpeg = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", 0.92));
    if (!jpeg) throw new Error("no picture");
    pictures.push(new Uint8Array(await jpeg.arrayBuffer()));
  }
  return write(pictures, canvas.width, canvas.height);
}

/** Breaks at spaces. A word wider than the page is broken between letters. */
function wrap(text: string, most: number, width: (x: string) => number): string[] {
  const lines: string[] = [];
  for (const row of text.split(/\r?\n/)) {
    let line = "";
    for (const word of row.split(/(?<=\s)/)) {
      if (width((line + word).trimEnd()) <= most) {
        line += word;
        continue;
      }
      if (line.trim()) lines.push(line.trimEnd());
      line = "";
      for (const letter of lettersOf(word)) {
        if (line && width((line + letter).trimEnd()) > most) {
          lines.push(line);
          line = "";
        }
        line += letter;
      }
    }
    lines.push(line.trimEnd());
  }
  return lines;
}

/** Whole letters: in Indian scripts one letter can be several characters. */
function lettersOf(word: string): string[] {
  if (typeof Intl.Segmenter === "undefined") return [...word];
  return Array.from(new Intl.Segmenter().segment(word), (x) => x.segment);
}

/** The smallest PDF that shows one JPEG on each page. */
function write(pictures: Uint8Array[], width: number, height: number): Blob {
  const parts: BlobPart[] = [];
  const starts: number[] = [];
  let size = 0;
  const add = (part: string | Uint8Array) => {
    const bytes = typeof part === "string" ? new TextEncoder().encode(part) : part;
    parts.push(bytes as Uint8Array<ArrayBuffer>);
    size += bytes.length;
  };
  const object = (body: string, stream?: Uint8Array) => {
    starts.push(size);
    add(`${starts.length} 0 obj\n${body}\n`);
    if (stream) {
      add("stream\n");
      add(stream);
      add("\nendstream\n");
    }
    add("endobj\n");
  };
  add("%PDF-1.4\n%\u00e2\u00e3\n");
  object("<< /Type /Catalog /Pages 2 0 R >>");
  object(`<< /Type /Pages /Count ${pictures.length} /Kids [${pictures.map((_, i) => `${3 + i * 3} 0 R`).join(" ")}] >>`);
  pictures.forEach((picture, i) => {
    const id = 3 + i * 3;
    const draw = `q ${PAGE.width} 0 0 ${PAGE.height} 0 0 cm /P Do Q`;
    object(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] /Resources << /XObject << /P ${id + 1} 0 R >> >> /Contents ${id + 2} 0 R >>`,
    );
    object(
      `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${picture.length} >>`,
      picture,
    );
    object(`<< /Length ${draw.length} >>`, new TextEncoder().encode(draw));
  });
  const table = size;
  add(`xref\n0 ${starts.length + 1}\n0000000000 65535 f \n${starts.map((x) => `${String(x).padStart(10, "0")} 00000 n \n`).join("")}`);
  add(`trailer\n<< /Size ${starts.length + 1} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
}

export function saveFile(file: Blob, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000); // phones may read the file a little later
}
