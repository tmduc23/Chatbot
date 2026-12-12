"use client";

import { useState } from "react";
import { Icon } from "./Icon";
import { useI18n } from "./I18nProvider";

type Props = {
  onCreate: (body: { id: string; name: string; description: string | null }) => Promise<boolean>;
};

// Cùng quy tắc với APPLICATION_ID_PATTERN ở backend (schemas/application.py)
const ID_PATTERN = "[a-z0-9][a-z0-9_\\-]{1,49}";
const field =
  "rounded-sm border border-line-strong bg-surface px-3 text-ink focus:border-brand focus:outline-none";

export function CreateApplicationForm({ onCreate }: Props) {
  const { t } = useI18n();
  const [id, setId] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  return (
    <details className="group rounded-md border border-line bg-surface p-4">
      <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-semibold text-ink hover:text-brand">
        <Icon name="plus" size={16} className="transition-transform group-open:rotate-45" />
        {t.newApplication}
      </summary>
      <form
        className="mt-4 grid max-w-xl gap-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setSaving(true);
          const ok = await onCreate({ id, name, description: description.trim() || null });
          setSaving(false);
          if (ok) {
            setId("");
            setName("");
            setDescription("");
          }
        }}
      >
        <label className="flex flex-col gap-1 text-sm text-muted">
          {t.appIdLabel}
          <input required pattern={ID_PATTERN} value={id} onChange={(e) => setId(e.target.value)}
            className={`${field} h-10 font-mono`} />
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          {t.appNameLabel}
          <input required maxLength={200} value={name} onChange={(e) => setName(e.target.value)}
            className={`${field} h-10`} />
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">
          {t.appDescLabel}
          <textarea rows={3} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)}
            className={`${field} py-2`} />
        </label>
        <button type="submit" disabled={saving}
          className="h-10 justify-self-start rounded-sm bg-brand px-5 text-sm font-semibold text-brand-fg hover:opacity-90 disabled:opacity-40">
          {saving ? t.creating : t.create}
        </button>
      </form>
    </details>
  );
}
