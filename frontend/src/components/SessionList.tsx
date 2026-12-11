"use client";

import { formatDate } from "@/lib/upload";
import type { SessionSummary } from "@/lib/types";
import { useI18n } from "./I18nProvider";

type Props = {
  sessions: SessionSummary[];
  selectedId: string | null;
  onSelect: (sessionId: string) => void;
};

export function SessionList({ sessions, selectedId, onSelect }: Props) {
  const { t, lang } = useI18n();
  if (sessions.length === 0) return <p className="text-sm text-muted">{t.noSessions}</p>;
  return (
    <ul className="border-t border-line">
      {sessions.map((s) => {
        const selected = selectedId === s.id;
        return (
          <li key={s.id} className="border-b border-line">
            <button
              type="button"
              onClick={() => onSelect(s.id)}
              aria-pressed={selected}
              className={`flex w-full flex-col gap-1 px-2 py-2.5 text-left transition-colors ${
                selected ? "bg-brand-soft" : "hover:bg-surface-2"
              }`}
            >
              <span className={`line-clamp-2 text-sm ${selected ? "font-semibold text-ink" : "text-ink"}`}>
                {s.first_question ?? t.emptySession}
              </span>
              <span className="tabular text-xs text-muted">
                {t.messages(s.message_count)} · {formatDate(s.updated_at, lang)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
