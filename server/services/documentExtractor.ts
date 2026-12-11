import { extractText } from "unpdf";
import { logger } from "../logger";
import { ocrImage } from "./ocr";

export type SupportedUploadKind = "image" | "pdf";

/** Verify common raster image magic bytes so spoofed MIME headers cannot reach OCR. */
export function hasImageMagicBytes(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
  // GIF: GIF87a / GIF89a
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return true;
  // WEBP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return true;
  }
  return false;
}

/** Verify PDF file signature (%PDF-). */
export function hasPdfMagicBytes(buf: Buffer): boolean {
  if (buf.length < 5) return false;
  return buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46 && buf[4] === 0x2d;
}

export function detectSupportedUpload(
  mimetype: string,
  buffer: Buffer,
  originalName?: string,
): SupportedUploadKind | null {
  if (mimetype.startsWith("image/") && hasImageMagicBytes(buffer)) {
    return "image";
  }
  const looksLikePdfMime =
    mimetype === "application/pdf" ||
    (mimetype === "application/octet-stream" && Boolean(originalName?.toLowerCase().endsWith(".pdf")));
  if (looksLikePdfMime && hasPdfMagicBytes(buffer)) {
    return "pdf";
  }
  return null;
}

export async function extractPdfText(buffer: Buffer): Promise<{ text: string; ok: boolean }> {
  try {
    const res = await extractText(new Uint8Array(buffer), { mergePages: true });
    const clean = (res.text ?? "").replace(/\s+/g, " ").trim();
    return { text: clean, ok: clean.length > 0 };
  } catch (err) {
    logger.warn({ err: (err as Error).message }, "PDF text extraction failed");
    return { text: "", ok: false };
  }
}

export async function extractDocumentText(
  kind: SupportedUploadKind,
  buffer: Buffer,
): Promise<{ text: string; ok: boolean }> {
  if (kind === "pdf") return extractPdfText(buffer);
  return ocrImage(buffer);
}
