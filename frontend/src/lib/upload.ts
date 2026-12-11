// Kiểm tra file NGAY trên trình duyệt trước khi upload -> báo lỗi tức thì, không tốn băng thông.
// Backend vẫn kiểm tra lại (không bao giờ tin client), đây chỉ để trải nghiệm tốt hơn.

import { DICTS, type Lang } from "./i18n.ts";
import type { DocumentItem } from "./types";

export const ALLOWED_EXTENSIONS = ["pdf", "docx", "txt", "md"]; // = SUPPORTED_FILE_TYPES ở backend
export  const MAX_UPLOAD_MB = 10;


export function checkUpload(name: string, sizeBytes: number, lang: Lang = "vi"): string | null {
  const t = DICTS[lang];
  const ext = name.includes(".") ? name.split(".").pop()!.toLowerCase() : "";
  if (!ALLOWED_EXTENSIONS.includes(ext)) {
    return t.onlyTypes(name, ALLOWED_EXTENSIONS.map((e) => e.toUpperCase()).join(", "));
  }
  if (sizeBytes === 0) return t.emptyFile(name);
  if (sizeBytes > MAX_UPLOAD_MB * 1024 * 1024) return t.fileTooBig(name, MAX_UPLOAD_MB);
  return null; // hợp lệ
}


export function formatDate(iso: string, lang: Lang = "vi"): string {
  return new Date(iso).toLocaleString(DICTS[lang].locale, { dateStyle: "short", timeStyle: "short" });
}

// Phase 12a: BACKGROUND_INGESTION=true -> upload trả 202 + PENDING, worker xử lý sau vài giây
export function isProcessing(doc: Pick<DocumentItem, "status">): boolean {
  return doc.status === "PENDING" || doc.status === "PROCESSING";
}

export function uploadNotice(doc: Pick<DocumentItem, "status" | "filename" | "error_message">, lang: Lang = "vi"):
  { kind: "ok" | "error"; text: string } {
  const t = DICTS[lang];
  if (doc.status === "READY") return { kind: "ok", text: t.uploaded(doc.filename) };
  if (isProcessing(doc)) return { kind: "ok", text: t.processing(doc.filename) };
  return { kind: "error", text: `“${doc.filename}”: ${doc.status} ${doc.error_message ?? ""}`.trim() };
}