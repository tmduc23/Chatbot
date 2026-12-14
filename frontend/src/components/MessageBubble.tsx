"use client";

// Một lượt trong cuộc chat:
//   - câu hỏi của người dùng: tiêu đề chữ không chân, đậm;
//   - câu trả lời: chữ có chân (Literata), cột tối đa 680px; nguồn là các "phiếu" ở LỀ PHẢI (màn hình >= xl),
//     hoặc xếp dưới câu trả lời (màn hình nhỏ, hoặc compact = true ở trang tài liệu).
// Rê chuột / bấm số mũ ¹ hoặc phiếu nguồn 1 -> số sáng lên, câu được trích được tô bút dạ quang.

import { useState } from "react";
import { cleanExcerpt, plainAnswer, sourceLabel } from "@/lib/citations";
import type { ChatMessage, FeedbackBody, FeedbackRating, FeedbackReason, Source } from "@/lib/types";
import { AnswerText } from "./AnswerText";
import { Icon } from "./Icon";
import { useI18n } from "./I18nProvider";

// onRate (giai đoạn 1): có -> hiện nút Đúng / Sai dưới câu trả lời. Ném lỗi = chưa lưu được.
type RateFn = (messageId: string, body: FeedbackBody) => Promise<void>;
type Props = { message: ChatMessage; compact?: boolean; onRate?: RateFn };

export function MessageBubble({ message, compact = false, onRate }: Props) {
  if (message.role === "user") return <QuestionHeading text={message.content} compact={compact} />;
  return <Answer message={message} compact={compact} onRate={onRate} />;
}

export function QuestionHeading({ text, compact = false }: { text: string; compact?: boolean }) {
  return (
    <h2 className={`max-w-[42.5rem] whitespace-pre-wrap font-sans font-semibold leading-snug text-ink ${
      compact ? "text-sm" : "pt-2 text-lg sm:text-xl"
    }`}>
      {text}
    </h2>
  );
}

function Answer({ message, compact, onRate }: { message: ChatMessage; compact: boolean; onRate?: RateFn }) {
  const { t, lang } = useI18n();
  const [openNumber, setOpenNumber] = useState<number | null>(null);   // phiếu đang mở toàn văn
  const [hoverNumber, setHoverNumber] = useState<number | null>(null); // phiếu / số đang được rê chuột
  const [copied, setCopied] = useState(false);
  const numbers = new Set(message.sources.map((s) => s.number));
  const active = hoverNumber ?? openNumber;

  // Bấm số mũ: mở phiếu đó (không đóng nếu đang mở) và cuộn tới nó
  const cite = (n: number) => {
    setOpenNumber(n);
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

  return (
    <article className={`grid gap-x-10 gap-y-5 ${compact ? "" : "xl:grid-cols-[minmax(0,42.5rem)_17.5rem]"}`}>
      <div className="flex min-w-0 flex-col gap-3">
        {message.abstained ? (
          <div className="rounded-sm border-l-4 border-warn bg-warn-bg px-4 py-3">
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
            <>
              <span className="tabular">{t.pipeline(m.retrieval_count, m.reranked_count, m.relevant_count, message.sources.length)}</span>
              <span className="tabular">{t.seconds(m.latency_ms)}</span>
            </>
          )}
          {!m && message.sources.length > 0 && (
            <span className="tabular">{t.citedCount(message.sources.length)}</span>
          )}
          {message.cached && (
            <span className="inline-flex items-center gap-1 font-medium text-ok">
              <Icon name="bolt" size={14} />
              {t.fromCache}
            </span>
          )}
          <div className="ml-auto flex items-center gap-1">
            {!message.abstained && (
              <button
                type="button"
                onClick={() => void copy()}
                className="inline-flex items-center gap-1 rounded-xs px-1.5 py-0.5 hover:bg-surface-2 hover:text-ink"
              >
                <Icon name={copied ? "check" : "copy"} size={14} />
                {copied ? t.copied : t.copy}
              </button>
            )}
          </div>
        </div>

        {onRate && <Rating message={message} onRate={onRate} />}

        {message.standaloneQuestion && (
          <p className="text-[0.8125rem] text-muted">
            {t.rewritten}: <span className="font-serif italic text-ink">“{message.standaloneQuestion}”</span>
          </p>
        )}
      </div>

      {message.sources.length > 0 && (
        <aside aria-label={t.sources} className="min-w-0">
          <ol className="flex flex-col gap-2.5">
            {message.sources.map((s) => (
              <Slip
                key={s.number}
                id={`note-${message.id}-${s.number}`}
                source={s}
                open={openNumber === s.number}
                highlighted={active === s.number}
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

type SlipProps = {
  id: string;
  source: Source;
  open: boolean;
  highlighted: boolean;
  label: string;
  onToggle: () => void;
  onHover: (on: boolean) => void;
};

// 1 phiếu nguồn: số (tô bút khi đang chọn) + vài dòng đầu đoạn trích + tên file, trang.
// Mở ra: toàn bộ đoạn LLM đã đọc.
function Slip({ id, source, open, highlighted, label, onToggle, onHover }: SlipProps) {
  const { t } = useI18n();
  const excerpt = cleanExcerpt(source.text);
  return (
    <li
      id={id}
      className={`rounded-sm border bg-surface transition-colors ${highlighted ? "border-line-strong" : "border-line"}`}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
    >
      <button
        type="button"
        onClick={onToggle}
        onFocus={() => onHover(true)}
        onBlur={() => onHover(false)}
        aria-expanded={open}
        aria-label={`${t.sourceN(source.number)}: ${label}`}
        className="flex w-full gap-2.5 rounded-sm p-2.5 text-left"
      >
        <span className={`tabular flex h-5 min-w-5 shrink-0 items-center justify-center rounded-xs px-1 text-xs font-bold transition-colors ${
          highlighted ? "bg-mark text-mark-ink" : "bg-surface-2 text-muted"
        }`}>
          {source.number}
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={`font-serif text-[0.875rem] leading-[1.55] text-ink ${
              open ? "block max-h-80 overflow-y-auto whitespace-pre-wrap pr-1" : "line-clamp-3"
            }`}
          >
            {excerpt || <span className="italic text-muted">{t.noExcerpt}</span>}
          </span>
          <span className="mt-2 flex items-center gap-1.5 text-xs text-muted">
            <Icon name="file" size={13} className="shrink-0" />
            <span className="truncate">{label}</span>
            <Icon name="chevron" size={13} className={`ml-auto shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
          </span>
        </span>
      </button>
    </li>
  );
}

const REASONS: FeedbackReason[] = ["wrong_source", "should_answer", "wrong_answer", "other"];

// Giai đoạn 1: "Câu trả lời này đúng chưa?  [Đúng] [Sai]". Đúng -> lưu ngay. Sai -> hỏi sai ở đâu (+ ghi chú) rồi mới lưu.
// Chấm lại lúc nào cũng được (ghi đè). Các đánh giá này được xuất thành bộ câu hỏi đánh giá (scripts/export_feedback.py).
function Rating({ message, onRate }: { message: ChatMessage; onRate: RateFn }) {
  const { t } = useI18n();
  const [rating, setRating] = useState<FeedbackRating | null>(message.rating ?? null);
  const [asking, setAsking] = useState(false);             // đang mở ô "Sai ở chỗ nào?"
  const [reason, setReason] = useState<FeedbackReason>(message.abstained ? "should_answer" : "wrong_answer");
  const [comment, setComment] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const reasonLabel: Record<FeedbackReason, string> = {
    wrong_source: t.reasonWrongSource,
    should_answer: t.reasonShouldAnswer,
    wrong_answer: t.reasonWrongAnswer,
    other: t.reasonOther,
  };

  async function save(body: FeedbackBody) {
    setStatus("saving");
    try {
      await onRate(message.id, body);
      setRating(body.rating);
      setAsking(false);
      setStatus("saved");
    } catch {
      setStatus("failed");
    }
  }

  const choice = (value: FeedbackRating, label: string, icon: "check" | "close") => {
    const on = value === "down" ? rating === "down" || asking : rating === "up" && !asking;
    return (
      <button
        type="button"
        aria-pressed={on}
        disabled={status === "saving"}
        onClick={() => {
          if (value === "up") void save({ rating: "up" });
          else setAsking((a) => !a);
        }}
        className={`inline-flex h-7 items-center gap-1 rounded-sm border px-2 font-medium transition-colors disabled:opacity-50 ${
          on ? "border-brand bg-brand-soft text-ink" : "border-line text-muted hover:border-line-strong hover:text-ink"
        }`}
      >
        <Icon name={icon} size={13} />
        {label}
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-2 text-[0.8125rem]">
      <div role="group" aria-label={t.rateAsk} className="flex flex-wrap items-center gap-1.5 text-muted">
        <span className="mr-1">{t.rateAsk}</span>
        {choice("up", t.rateUp, "check")}
        {choice("down", t.rateDown, "close")}
        <span aria-live="polite" className={`ml-1 ${status === "failed" ? "text-danger" : "text-ok"}`}>
          {status === "saved" && !asking && t.rateSaved}
          {status === "failed" && t.rateFailed}
        </span>
      </div>

      {asking && (
        <form
          className="max-w-[32rem] rounded-sm border border-line bg-surface p-3"
          onSubmit={(e) => {
            e.preventDefault();
            void save({ rating: "down", reason, comment: comment.trim() || null });
          }}
        >
          <fieldset>
            <legend className="mb-1.5 font-semibold text-ink">{t.whyWrong}</legend>
            <div className="flex flex-col gap-1">
              {REASONS.map((r) => (
                <label key={r} className="flex cursor-pointer items-center gap-2 text-ink">
                  <input
                    type="radio"
                    name={`reason-${message.id}`}
                    value={r}
                    checked={reason === r}
                    onChange={() => setReason(r)}
                    className="h-3.5 w-3.5 accent-[var(--brand)]"
                  />
                  {reasonLabel[r]}
                </label>
              ))}
            </div>
          </fieldset>
          <label htmlFor={`comment-${message.id}`} className="sr-only">{t.rateComment}</label>
          <textarea
            id={`comment-${message.id}`}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            maxLength={1000}
            rows={2}
            placeholder={t.rateComment}
            className="mt-2.5 w-full resize-y rounded-sm border border-line bg-bg px-2.5 py-1.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
          />
          <div className="mt-2 flex justify-end gap-1.5">
            <button
              type="button"
              onClick={() => setAsking(false)}
              className="h-8 rounded-sm px-2.5 font-medium text-muted hover:bg-surface-2 hover:text-ink"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              disabled={status === "saving"}
              className="h-8 rounded-sm bg-brand px-3 font-semibold text-brand-fg hover:opacity-90 disabled:opacity-50"
            >
              {t.rateSend}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
