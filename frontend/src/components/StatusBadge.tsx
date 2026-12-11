"use client";

import type { DocumentStatus } from "@/lib/types";
import { useI18n } from "./I18nProvider";

const STYLES: Record<DocumentStatus, { text: string; dot: string }> = {
  PENDING: { text: "text-muted", dot: "bg-line-strong" },
  PROCESSING: { text: "text-brand", dot: "bg-brand animate-pulse" },
  READY: { text: "text-ok", dot: "bg-ok" },
  FAILED: { text: "text-danger", dot: "bg-danger" },
};

export function StatusBadge({ status }: { status: DocumentStatus }) {
  const { t } = useI18n();
  const s = STYLES[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-semibold ${s.text}`}>
      <span className={`h-2 w-2 rounded-full ${s.dot}`} aria-hidden="true" />
      {t.status[status]}
    </span>
  );
}
