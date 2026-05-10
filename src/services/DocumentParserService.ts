import path from "path";

const SUPPORTED_TYPES = ["application/pdf", "text/plain", "text/csv"];

export class DocumentParserService {
  static isSupportedType(mimeType: string): boolean {
    return SUPPORTED_TYPES.includes(mimeType);
  }

  static async parseFile(buffer: Buffer, mimeType: string): Promise<string> {
    if (mimeType === "application/pdf") {
      return DocumentParserService.parsePdf(buffer);
    }
    if (mimeType === "text/plain") {
      return buffer.toString("utf-8");
    }
    if (mimeType === "text/csv") {
      return DocumentParserService.parseCsv(buffer);
    }
    throw new Error(`Unsupported file type: ${mimeType}`);
  }

  private static async parsePdf(buffer: Buffer): Promise<string> {
    let parser: any;
    try {
      const { PDFParse } = require("pdf-parse");
      const uint8Array = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
      const standardFontDataUrl = path.join(process.cwd(), "node_modules", "pdfjs-dist", "standard_fonts") + path.sep;
      parser = new PDFParse(uint8Array, { standardFontDataUrl });
      const data = await parser.getText();
      return data.text;
    } catch (error) {
      console.error("Error parsing PDF:", error);
      throw new Error("Failed to parse PDF document.");
    } finally {
      if (parser?.destroy) {
        await parser.destroy();
      }
    }
  }

  private static parseCsv(buffer: Buffer): string {
    const raw = buffer.toString("utf-8");
    const lines = raw.split("\n").filter((l) => l.trim());
    if (lines.length === 0) return "";

    const headers = lines[0].split(",").map((h) => h.trim().replace(/^"|"$/g, ""));
    const rows = lines.slice(1).map((line) => {
      const values = line.split(",").map((v) => v.trim().replace(/^"|"$/g, ""));
      return headers.map((h, i) => `${h}: ${values[i] ?? ""}`).join(", ");
    });

    return `[CSV Data — Columns: ${headers.join(", ")}]\n\n` + rows.join("\n");
  }
}
