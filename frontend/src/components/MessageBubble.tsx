"use client";

// Một lượt trong cuộc chat, trình bày như trang bài báo:
//   - câu hỏi của người dùng: tiêu đề chữ không chân, có đường kẻ phía trên;
//   - câu trả lời: chữ có chân, cột 680px; nguồn nằm ở LỀ PHẢI như ghi chú (màn hình >= xl),
//     hoặc xếp dưới câu trả lời như chú thích cuối trang (màn hình nhỏ, hoặc compact = true ở trang quản trị).
// Rê chuột / bấm số mũ ¹ -> ghi chú tương ứng sáng lên; bấm -> mở toàn bộ đoạn trích. Và ngược lại.

import { useState } from "react";
import { cleanExcerpt, plainAnswer, sourceLabel } from "@/lib/citations";
import type { ChatMessage, Source } from "@/lib/types";
import { AnswerText } from "./AnswerText";
import { Icon } from "./Icon";
import { useI18n } from "./I18nProvider";

type Props = { message: ChatMessage; compact?: boolean };

export function MessageBubble({ message, compact = false }: Props) {
  if (message.role === "user") return <QuestionHeading text={message.content} />;
  return <Answer message={message} compact={compact} />;
}

export function QuestionHeading({ text }: { text: string }) {
  return (
    <h2 className="max-w-[42.5rem] whitespace-pre-wrap border-t border-line-strong pt-4 text-lg font-semibold leading-snug text-ink">
      {text}
    </h2>
  );
}

function Answer({ message, compact }: { message: ChatMessage; compact: boolean }) {
  const { t, lang } = useI18n();
  const [openNumber, setOpenNumber] = useState<number | null>(null);   // ghi chú đang mở toàn văn
  const [hoverNumber, setHoverNumber] = useState<number | null>(null); // ghi chú đang được rê chuột
  const [flash, setFlash] = useState(0);                                // tăng -> chạy lại hiệu ứng lóe
  const [copied, setCopied] = useState(false);
  const numbers = new Set(message.sources.map((s) => s.number));
  const active = hoverNumber ?? openNumber;

  // Bấm số mũ: mở ghi chú đó (không đóng nếu đang mở) và cuộn tới nó
  const cite = (n: number) => {
    setOpenNumber(n);
    setFlash((f) => f + 1);
    document.getElementById(`note-${message.id}-${n}`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  };

  async function copy() {
    try {
      await navigator.clipboard.writeText(plainAnswer(message.content));
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* trình duyệt chặn clipboard */
    }
  }

  const m = message.metadata;
  const twoColumn = !compact;

  return (
    <article className={`grid gap-x-10 gap-y-5 ${twoColumn ? "xl:grid-cols-[minmax(0,42.5rem)_17.5rem]" : ""}`}>
      <div className="flex min-w-0 flex-col gap-3">
        {message.abstained ? (
          <div className="border border-warn-line bg-warn-bg px-4 py-3">
            <p className="mb-1 flex items-center gap-2 text-sm font-semibold text-warn">
              <Icon name="noEntry" size={16} />
              {t.notFound}
            </p>
            <p className="font-serif text-[1.0625rem] leading-relaxed text-ink">{message.content}</p>
          </div>
        ) : (
          <AnswerText
            answer={message.content}
            validNumbers={numbers}
            activeNumber={active}
            onCite={cite}
            onHover={setHoverNumber}
          />
        )}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[0.8125rem] text-muted">
          {m && !m.cached && (
            <span className="tabular">
              {t.pipeline(m.retrieval_count, m.reranked_count, m.relevant_count, message.sources.length)}
              {" · "}
              {t.seconds(m.latency_ms)}
            </span>
          )}
          {!m && message.sources.length > 0 && (
            <span className="tabular">{t.citedCount(message.sources.length)}</span>
          )}
          {message.cached && (
            <span className="inline-flex items-center gap-1 text-ok">
              <Icon name="bolt" size={14} />
              {t.fromCache}
            </span>
          )}
          {!message.abstained && (
            <button
              type="button"
              onClick={() => void copy()}
              className="ml-auto inline-flex items-center gap-1 rounded-sm px-1 py-0.5 hover:text-ink"
            >
              <Icon name={copied ? "check" : "copy"} size={14} />
              {copied ? t.copied : t.copy}
            </button>
          )}
        </div>

        {message.standaloneQuestion && (
          <p className="text-[0.8125rem] text-muted">
            {t.rewritten}: <span className="font-serif italic text-ink">“{message.standaloneQuestion}”</span>
          </p>
        )}
      </div>

      {message.sources.length > 0 && (
        <aside aria-label={t.sources} className="min-w-0">
          <ol className="flex flex-col gap-4">
            {message.sources.map((s) => (
              <Note
                key={s.number}
                id={`note-${message.id}-${s.number}`}
                source={s}
                open={openNumber === s.number}
                highlighted={active === s.number}
                flashKey={openNumber === s.number ? flash : 0}
                label={sourceLabel(s.filename, s.page, lang)}
                onToggle={() => setOpenNumber((cur) => (cur === s.number ? null : s.number))}
                onHover={(on) => setHoverNumber(on ? s.number : null)}
              />
            ))}
          </ol>
        </aside>
      )}
    </article>
  );
}

type NoteProps = {
  id: string;
  source: Source;
  open: boolean;
  highlighted: boolean;
  flashKey: number;
  label: string;
  onToggle: () => void;
  onHover: (on: boolean) => void;
};

// 1 ghi chú lề: số + vài dòng đầu đoạn trích + tên file · trang. Mở ra: toàn bộ đoạn LLM đã đọc.
function Note({ id, source, open, highlighted, flashKey, label, onToggle, onHover }: NoteProps) {
  const { t } = useI18n();
  const excerpt = cleanExcerpt(source.text);
  return (
    <li
      id={id}
      key={flashKey}
      className={`border-t pt-2 transition-colors ${highlighted ? "border-brand" : "border-line"} ${flashKey ? "note-flash" : ""}`}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-label={`${t.sourceN(source.number)}: ${label}`}
        className="group flex w-full gap-2.5 text-left"
      >
        <span className={`tabular w-4 shrink-0 text-sm font-bold ${highlighted ? "text-brand" : "text-muted"}`}>
          {source.number}
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={`font-serif text-[0.9375rem] leading-normal text-ink ${
              open ? "block max-h-80 overflow-y-auto whitespace-pre-wrap pr-1" : "line-clamp-3"
            }`}
          >
            {excerpt || <span className="italic text-muted">{t.noExcerpt}</span>}
          </span>
          <span className="mt-1.5 flex items-center gap-1.5 text-xs text-muted">
            <Icon name="file" size={13} />
            <span className="truncate">{label}</span>
            <Icon name="chevron" size={13} className={`ml-auto shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
          </span>
        </span>
      </button>
    </li>
  );
}
