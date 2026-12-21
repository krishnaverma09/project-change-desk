import { HttpError } from "../http";

export const maxFileBytes = 2 * 1024 * 1024;
export const maxTextLength = 20_000;
const maxPdfPages = 30;

async function extractPdf(bytes: Uint8Array) {
  if (new TextDecoder().decode(bytes.subarray(0, 5)) !== "%PDF-") {
    throw new HttpError(400, "This file does not have a valid PDF header.");
  }

  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const task = getDocument({
    data: bytes.slice(),
    stopAtErrors: true,
    useSystemFonts: true,
  });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > maxPdfPages) throw new HttpError(413, "PDFs may have up to 30 pages.");
    let text = "";
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      text += content.items.map(item => "str" in item ? item.str + (item.hasEOL ? "\n" : " ") : "").join("") + "\n";
      if (text.length > maxTextLength) throw new HttpError(413, "The extracted text is too long.");
    }
    return text;
  } catch (error) {
    if (error instanceof HttpError) throw error;
    throw new HttpError(400, "The PDF could not be read. Use an unencrypted, text-based PDF.");
  } finally {
    await task.destroy();
  }
}

export async function extractDocument(file: File) {
  if (!file.size) throw new HttpError(400, "The selected file is empty.");
  if (file.size > maxFileBytes) throw new HttpError(413, "Files may be up to 2 MiB.");
  if (file.name.length > 200) throw new HttpError(400, "The file name is too long.");

  const name = file.name.toLowerCase();
  const isTxt = name.endsWith(".txt");
  const isPdf = name.endsWith(".pdf");
  const mediaType = isPdf ? "application/pdf" : "text/plain";
  if ((!isTxt && !isPdf) || (file.type && file.type !== "application/octet-stream" && file.type !== mediaType)) {
    throw new HttpError(415, "Choose a TXT or text-based PDF file.");
  }

  const originalBytes = new Uint8Array(await file.arrayBuffer());
  let extractedText: string;
  if (isPdf) {
    extractedText = await extractPdf(originalBytes);
  } else {
    try {
      extractedText = new TextDecoder("utf-8", { fatal: true }).decode(originalBytes);
    } catch {
      throw new HttpError(400, "Save the TXT file as UTF-8 and try again.");
    }
    if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/u.test(extractedText)) {
      throw new HttpError(400, "The TXT file contains binary data or unsupported control characters.");
    }
  }

  extractedText = extractedText.replace(/\r\n?/g, "\n").trim();
  if (!extractedText) {
    throw new HttpError(400, isPdf ? "No selectable text found. Scanned PDFs are unsupported." : "The TXT file contains no text.");
  }
  if (extractedText.length > maxTextLength) {
    throw new HttpError(413, "Documents may contain up to 20,000 characters of text.");
  }
  return { fileName: file.name, mediaType, originalBytes, extractedText };
}
