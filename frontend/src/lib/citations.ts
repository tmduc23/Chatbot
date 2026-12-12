import { DICTS, type Lang } from "./i18n.ts";

// Tách câu trả lời thành các đoạn chữ và các trích dẫn [Source n] để hiển thị số nguồn bấm được
// Backend (Phase 7, clean_citations) đã chuẩn hóa mọi kiểu về đúng 1 dạng "[Source n]"
// nên ở daya chỉ cần hiểu định dạng đó


export type AnswerPart = 
  | {kind: "text"; text: string }
  | {kind: "cite"; number: number };


const CITATION = /\[Source (\d+)\]/g;

export function splitAnswer(answer: string): AnswerPart[] {
    const parts: AnswerPart[] = [];
    let last = 0;
    for (const match of answer.matchAll(CITATION)) {
        const start = match.index ?? 0;                 // vị trí nhãn bắt đầu, match.index = match.start
        if (start > last) parts.push({kind: "text", text: answer.slice(last, start)  });        // cắt đoạn chữ từ last->start
        parts.push({ kind: "cite", number: Number(match[1]) });                                 // cắt nhãn, lấy số
        last = start + match[0].length;             //  match[0].length khác nhau	10 cho [Source 1], 11 cho [Source 12]
    }
    if (last < answer.length) parts.push({ kind: "text", text: answer.slice(last) });           // sau nhãn còn chữ thì cắt nốt phần còn lại
    return parts;
}

// "CV.pdf · trang 2" hoặc "notes.md" (file không có số trang: txt, md, docx)
export function sourceLabel(filename: string, page: number | null, lang: Lang = "vi"): string {
  return page === null ? filename : `${filename} · ${DICTS[lang].page(page)}`;
}

// Bản nháp đang stream: LLM có thể viết "INSUFFICIENT_CONTEXT" (dấu hiệu từ chối) -> không hiện cho người đọc
export function cleanDraft(text: string): string {
  return text.replace(/INSUFFICIENT_CONTEXT/gi, "").replace(/[ \t]+$/g, "");
}

// Chép câu trả lời: "[Source 2]" -> "[2]"
export function plainAnswer(answer: string): string {
  return answer.replace(/\[Source (\d+)\]/g, "[$1]").replace(/\*\*(.+?)\*\*/g, "$1");
}



// Phase 10b: làm gọn đoạn trích trước khi hiện. Chữ tách từ PDF hay có khoảng trắng thừa
// và nhiều dòng trống liền nhau. Giữ xuống dòng (danh sách, mục) nhưng tối đa 1 dòng trống.
// null / undefined (tin nhắn cũ chưa có đoạn trích) -> "".
export function cleanExcerpt(text: string | null | undefined): string {
  if (!text) return "";
  return text
    .replace(/\r\n?/g, "\n")              // Windows \r\n -> \n
    .split("\n")
    .map((line) => line.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")            // nhiều dòng trống -> 1 dòng trống
    .trim();
}
// Câu được trích ("claim"): đoạn chữ ngay TRƯỚC một cụm [Source n], tính từ dấu hết câu gần nhất.
// Rê chuột vào ghi chú n -> câu này được tô như bút dạ quang, để thấy nguồn nào chống lưng cho câu nào.
// "A là X. B dùng Docker [Source 1][Source 2]." ->
//   text "A là X. " | claim "B dùng Docker" (1, 2) | cite 1 | cite 2 | text "."
export type ClaimPart =
  | { kind: "text"; text: string }
  | { kind: "claim"; text: string; numbers: number[] }
  | { kind: "cite"; number: number };

const SENTENCE_END = /[.!?…;:]["”’')\]]?\s+|\n+/g;

export function claimParts(answer: string): ClaimPart[] {
  const parts = splitAnswer(answer);
  const out: ClaimPart[] = [];
  parts.forEach((p, i) => {
    if (p.kind === "cite") {
      out.push(p);
      return;
    }
    if (parts[i + 1]?.kind !== "cite") {
      out.push(p);
      return;
    }
    const numbers: number[] = [];
    for (let j = i + 1; j < parts.length; j++) {
      const next = parts[j];
      if (next.kind !== "cite") break;
      numbers.push(next.number);
    }
    const text = p.text.replace(/\s+$/, ""); // số mũ dính vào chữ như chú thích in
    let cut = 0;
    for (const m of text.matchAll(SENTENCE_END)) cut = (m.index ?? 0) + m[0].length;
    if (cut > 0) out.push({ kind: "text", text: text.slice(0, cut) });
    if (cut < text.length) out.push({ kind: "claim", text: text.slice(cut), numbers });
  });
  return out;
}
