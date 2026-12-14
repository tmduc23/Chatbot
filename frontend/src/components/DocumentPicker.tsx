"use client";

// Giai đoạn 1: chọn 1–10 file để chỉ hỏi trong đó (gửi document_ids). Nằm ngay trên ô nhập câu hỏi.
//   - Không chọn gì = hỏi cả bộ (mặc định).
//   - File đã chọn hiện thành thẻ nhỏ, bấm × để bỏ.
//   - Bảng chọn mở lên phía trên; Esc hoặc bấm ra ngoài thì đóng. Đủ 10 file thì các ô còn lại bị khoá.
// Bộ chỉ có 0–1 file thì không cần chọn -> ẩn hẳn.

import { useEffect, useId, useRef, useState } from "react";
import { MAX_PICKED_FILES, type DocumentChoice } from "@/lib/types";
import { Icon } from "./Icon";
import { useI18n } from "./I18nProvider";

type Props = {
  choices: DocumentChoice[];
  picked: string[];
  onChange: (ids: string[]) => void;
  disabled?: boolean;
};

export function DocumentPicker({ choices, picked, onChange, disabled = false }: Props) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  if (choices.length < 2) return null;

  const chosen = new Set(picked);
  const full = picked.length >= MAX_PICKED_FILES;
  const needle = filter.trim().toLocaleLowerCase();
  const shown = needle ? choices.filter((c) => c.filename.toLocaleLowerCase().includes(needle)) : choices;
  const pickedChoices = choices.filter((c) => chosen.has(c.id));

  const toggle = (id: string) =>
    onChange(chosen.has(id) ? picked.filter((p) => p !== id) : full ? picked : [...picked, id]);

  return (
    <div ref={boxRef} className="relative mb-2 flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        disabled={disabled}
        aria-expanded={open}
        aria-controls={panelId}
        className={`inline-flex h-8 items-center gap-1.5 rounded-sm border px-2.5 text-[0.8125rem] font-medium transition-colors disabled:opacity-50 ${
          picked.length > 0 ? "border-brand bg-brand-soft text-ink" : "border-line bg-surface text-muted hover:text-ink"
        }`}
      >
        <Icon name="file" size={14} />
        {picked.length > 0 ? t.scopeSome(picked.length) : t.scopeAll}
        <Icon name="chevron" size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {pickedChoices.map((c) => (
        <span key={c.id} className="hidden h-8 max-w-[14rem] sm:inline-flex items-center gap-1 rounded-sm border border-line bg-surface pl-2.5 pr-1 text-[0.8125rem] text-ink">
          <span className="truncate">{c.filename}</span>
          <button
            type="button"
            onClick={() => toggle(c.id)}
            disabled={disabled}
            aria-label={t.removeFile(c.filename)}
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-xs text-muted hover:bg-surface-2 hover:text-ink"
          >
            <Icon name="close" size={12} />
          </button>
        </span>
      ))}

      {open && (
        <div
          id={panelId}
          role="dialog"
          aria-label={t.pickFiles}
          className="absolute bottom-full left-0 z-20 mb-2 flex max-h-[min(26rem,60dvh)] w-[min(24rem,calc(100vw-2rem))] flex-col rounded-md border border-line-strong bg-surface shadow-[0_8px_24px_-12px_rgb(0_0_0/0.35)]"
        >
          <div className="border-b border-line px-3 pb-2.5 pt-3">
            <p className="text-sm font-semibold text-ink">{t.pickFiles}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">{t.pickLimit(MAX_PICKED_FILES)}</p>
            {choices.length > 6 && (
              <input
                type="search"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                placeholder={t.filterFiles}
                aria-label={t.filterFiles}
                className="mt-2.5 h-9 w-full rounded-sm border border-line bg-bg px-2.5 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none"
              />
            )}
          </div>

          <ul className="min-h-0 flex-1 overflow-y-auto py-1">
            {shown.length === 0 && <li className="px-3 py-3 text-sm text-muted">{t.noMatch}</li>}
            {shown.map((c) => {
              const on = chosen.has(c.id);
              const locked = !on && full;
              return (
                <li key={c.id}>
                  <label className={`flex items-center gap-2.5 px-3 py-2 text-sm ${
                    locked ? "cursor-not-allowed text-muted" : "cursor-pointer text-ink hover:bg-surface-2"
                  }`}>
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={locked}
                      onChange={() => toggle(c.id)}
                      className="h-4 w-4 shrink-0 accent-[var(--brand)]"
                    />
                    <span className={`min-w-0 truncate ${on ? "font-semibold" : ""}`}>
                      {c.filename}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>

          <div className="flex items-center justify-between gap-3 border-t border-line px-3 py-2">
            <span className="tabular text-xs text-muted">{picked.length}/{MAX_PICKED_FILES}</span>
            <div className="flex gap-1.5">
              {picked.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="h-8 rounded-sm px-2.5 text-[0.8125rem] font-medium text-muted hover:bg-surface-2 hover:text-ink"
                >
                  {t.clearPick}
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="h-8 rounded-sm bg-brand px-3 text-[0.8125rem] font-semibold text-brand-fg hover:opacity-90"
              >
                {t.done}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
