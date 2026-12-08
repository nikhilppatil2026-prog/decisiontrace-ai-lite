import mammoth from "mammoth";
import * as XLSX from "xlsx";
import { validatePdfHeader } from "./decisionUtils";

export const MAX_UPLOAD_SIZE_BYTES = 12 * 1024 * 1024; // 12 MB

export interface ParsedUploadPayload {
  fileName: string;
  fileFormat: "PDF" | "DOCX" | "TXT" | "XLSX";
  mimeType: string;
  textContent?: string;
  base64Data?: string;
  previewText: string;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export async function parseBusinessFile(file: File): Promise<ParsedUploadPayload> {
  if (file.size === 0) {
    throw new Error("The selected file is empty.");
  }
  if (file.size > MAX_UPLOAD_SIZE_BYTES) {
    throw new Error(
      `File exceeds the ${(MAX_UPLOAD_SIZE_BYTES / (1024 * 1024)).toFixed(0)} MB upload limit.`
    );
  }

  const name = file.name;
  const lower = name.toLowerCase();

  if (lower.endsWith(".pdf")) {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    if (!validatePdfHeader(bytes)) {
      throw new Error(
        "The uploaded file does not appear to be a valid PDF document."
      );
    }
    const base64Data = arrayBufferToBase64(buffer);
    return {
      fileName: name,
      fileFormat: "PDF",
      mimeType: "application/pdf",
      base64Data,
      previewText: `PDF Document (${(file.size / 1024).toFixed(1)} KB) — Sent directly to Gemini multimodal analyzer for structured decision extraction.`,
    };
  }

  if (lower.endsWith(".docx")) {
    const buffer = await file.arrayBuffer();
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    const textContent = (result.value || "").trim();
    if (!textContent) {
      throw new Error("No readable text found inside the DOCX file.");
    }
    return {
      fileName: name,
      fileFormat: "DOCX",
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      textContent,
      previewText: textContent.slice(0, 420),
    };
  }

  if (lower.endsWith(".xlsx") || lower.endsWith(".xls") || lower.endsWith(".csv")) {
    const buffer = await file.arrayBuffer();
    const workbook = XLSX.read(buffer, { type: "array" });
    const sheetsText: string[] = [];
    for (const sheetName of workbook.SheetNames) {
      const sheet = workbook.Sheets[sheetName];
      const csv = XLSX.utils.sheet_to_csv(sheet);
      if (csv.trim()) {
        sheetsText.push(`--- Sheet: ${sheetName} ---\n${csv.trim()}`);
      }
    }
    const textContent = sheetsText.join("\n\n");
    if (!textContent) {
      throw new Error("No readable rows found inside the spreadsheet.");
    }
    return {
      fileName: name,
      fileFormat: "XLSX",
      mimeType: "text/csv",
      textContent,
      previewText: textContent.slice(0, 420),
    };
  }

  if (
    lower.endsWith(".txt") ||
    lower.endsWith(".md") ||
    lower.endsWith(".eml") ||
    file.type.startsWith("text/")
  ) {
    const textContent = (await file.text()).trim();
    if (!textContent) {
      throw new Error("The uploaded text file is empty.");
    }
    return {
      fileName: name,
      fileFormat: "TXT",
      mimeType: "text/plain",
      textContent,
      previewText: textContent.slice(0, 420),
    };
  }

  throw new Error(
    "Unsupported file format. Please upload PDF, DOCX, TXT, CSV, or XLSX files."
  );
}
