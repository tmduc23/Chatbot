// Ô nhập câu hỏi: khung bo tròn nổi trên giấy, ghim dưới cột hội thoại. Enter = gửi, Shift+Enter = xuống dòng.

"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { useI18n } from "./I18nProvider";

const MAX_CHARS = 1000; // = MAX_QUESTION_CHARS ở backend (rag_service.py)

type Props = {
  disabled: boolean;
  placeholder: string;
  shortPlaceholder?: string;                  // màn hình hẹp: câu ngắn để không xuống dòng
  onSend: (text: string) => Promise<boolean>; // true = gửi được -> xoá ô nhập
};

export function ChatInput({ disabled, placeholder, shortPlaceholder, onSend }: Props) {
  const { t } = useI18n();
  const [text, setText] = useState("");
  const ref = useRef<HTMLTextAreaElement>(null);
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 639px)");
    const update = () => setNarrow(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const trimmed = text.trim();
  const tooLong = text.length > MAX_CHARS;
  const canSend = !disabled && trimmed.length > 0 && !tooLong;

  // Ô nhập tự cao lên theo nội dung (tối đa ~8 dòng)
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 220)}px`;
  }, [text]);

  async function submit() {
    if (!canSend) return;
    if (await onSend(trimmed)) setText(""); // lỗi -> giữ nguyên câu hỏi để gửi lại
  }

  return (
    <form
      className="w-full"
      onSubmit={(e) => {
        e.preventDefault();
        void submit();
      }}
    >
      <div className="flex items-end gap-2 rounded-lg border border-line-strong bg-surface p-2 shadow-[0_1px_0_var(--line)] transition-colors focus-within:border-brand">
        <label htmlFor="question" className="sr-only">{t.question}</label>
        <textarea
          id="question"
          ref={ref}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            // isComposing: đang gõ dấu tiếng Việt (IME) thì Enter không gửi
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              void submit();
            }
          }}
          placeholder={narrow && shortPlaceholder ? shortPlaceholder : placeholder}
          className="min-h-10 flex-1 resize-none bg-transparent px-2 py-2 text-base leading-6 text-ink placeholder:text-muted focus:outline-none"
        />
        <button
          type="submit"
          disabled={!canSend}
          className="flex h-10 shrink-0 items-center gap-1.5 rounded-md bg-brand px-4 text-sm font-semibold text-brand-fg transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-35"
        >
          {t.send}
          <Icon name="arrowUp" size={16} />
        </button>
      </div>
      <div className="mt-1.5 flex justify-between gap-4 px-1 text-xs text-muted">
        <span className="hidden sm:inline">{t.sendHint}</span>
        {text.length > MAX_CHARS * 0.8 && (
          <span className={`tabular ml-auto ${tooLong ? "font-semibold text-danger" : ""}`}>
            {t.tooLong(text.length, MAX_CHARS)}
          </span>
        )}
      </div>
    </form>
  );
}
