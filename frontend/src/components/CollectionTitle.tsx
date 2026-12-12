"use client";

// Tên bộ tài liệu ở đầu trang Tài liệu. Bấm "Đổi tên" -> sửa ngay tại chỗ (Enter lưu, Esc huỷ).

import { useState } from "react";
import { Icon } from "./Icon";
import { useI18n } from "./I18nProvider";

type Props = {
  name: string;
  canRename: boolean;
  onRename: (name: string) => Promise<boolean>;
};

export function CollectionTitle({ name, canRename, onRename }: Props) {
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);
  const [saving, setSaving] = useState(false);

  if (!editing) {
    return (
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-2">
        <h1 className="min-w-0 break-words font-serif text-[2.25rem] font-semibold leading-[1.1] tracking-[-0.015em] text-ink sm:text-[2.75rem]">
          {name}
        </h1>
        {canRename && (
          <button
            type="button"
            onClick={() => {
              setDraft(name);
              setEditing(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-xs px-1.5 py-1 text-sm font-medium text-muted hover:bg-surface-2 hover:text-ink"
          >
            <Icon name="pen" size={15} />
            {t.rename}
          </button>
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
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && setEditing(false)}
        className="h-14 min-w-0 flex-1 basis-72 rounded-sm border border-brand bg-surface px-3 font-serif text-[1.75rem] font-semibold text-ink focus:outline-none"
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
