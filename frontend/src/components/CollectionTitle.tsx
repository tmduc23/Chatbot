"use client";

// Tên bộ tài liệu ở đầu trang (Tài liệu và Chat). Bấm "Đổi tên" -> sửa ngay tại chỗ (Enter lưu, Esc huỷ).
// `unnamed`: tên vẫn là tên tạm theo email -> hiện nhãn "Chưa đặt tên" + nút "Đặt tên" nổi bật, ô sửa bắt đầu trống.

import { useState } from "react";
import { Icon } from "./Icon";
import { useI18n } from "./I18nProvider";

type Props = {
  name: string;
  canRename: boolean;
  onRename: (name: string) => Promise<boolean>;
  unnamed?: boolean;
  size?: "page" | "hero";   // hero: trang Chat trống, chữ to hơn
};

const TITLE = {
  page: "text-[2.25rem] sm:text-[2.75rem]",
  hero: "text-[2.25rem] text-balance sm:text-[3rem]",
};

export function CollectionTitle({ name, canRename, onRename, unnamed = false, size = "page" }: Props) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [saving, setSaving] = useState(false);
  const nudge = unnamed && canRename;

  if (!editing) {
    return (
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
          <h1 className={`min-w-0 break-words font-serif font-semibold leading-[1.1] tracking-[-0.015em] ${TITLE[size]} ${
            nudge ? "text-muted" : "text-ink"
          }`}>
            {name}
          </h1>
          {canRename && (
            <button
              type="button"
              onClick={() => {
                setDraft(nudge ? "" : name);
                setEditing(true);
              }}
              className={nudge
                ? "inline-flex h-9 items-center gap-1.5 self-center rounded-sm bg-brand px-3 text-sm font-semibold text-brand-fg hover:opacity-90"
                : "inline-flex items-center gap-1.5 rounded-xs px-1.5 py-1 text-sm font-medium text-muted hover:bg-surface-2 hover:text-ink"}
            >
              <Icon name="pen" size={15} />
              {nudge ? t.setName : t.rename}
            </button>
          )}
        </div>
        {nudge && (
          <p className="max-w-[36rem] text-sm leading-relaxed text-muted">
            <span className="mr-2 rounded-xs bg-warn-bg px-1.5 py-0.5 text-xs font-semibold text-warn">{t.unnamedBadge}</span>
            {t.unnamedHint}
          </p>
        )}
      </div>
    );
  }

  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!draft.trim()) return;
        setSaving(true);
        const ok = await onRename(draft);
        setSaving(false);
        if (ok) setEditing(false);
      }}
    >
      <label htmlFor="collection-name" className="sr-only">{t.collectionNameLabel}</label>
      <input
        id="collection-name"
        autoFocus
        value={draft}
        maxLength={200}
        required
        placeholder={t.namePlaceholder}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
        className="h-14 min-w-0 flex-1 basis-72 rounded-sm border border-brand bg-surface px-3 font-serif text-[1.75rem] font-semibold text-ink placeholder:font-normal placeholder:text-muted focus:outline-none"
      />
      <button type="submit" disabled={saving || !draft.trim()}
        className="h-10 rounded-sm bg-brand px-4 text-sm font-semibold text-brand-fg hover:opacity-90 disabled:opacity-40">
        {t.saveName}
      </button>
      <button type="button" onClick={() => setEditing(false)}
        className="h-10 rounded-sm px-3 text-sm font-medium text-muted hover:bg-surface-2 hover:text-ink">
        {t.cancel}
      </button>
    </form>
  );
}
