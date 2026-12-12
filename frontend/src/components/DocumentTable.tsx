"use client";

import { formatDate } from "@/lib/upload";
import type { DocumentItem } from "@/lib/types";
import { Icon } from "./Icon";
import { StatusBadge } from "./StatusBadge";
import { useI18n } from "./I18nProvider";

type Props = {
  documents: DocumentItem[];
  onDelete: (doc: DocumentItem) => void;
};

export function DocumentTable({ documents, onDelete }: Props) {
  const { t, lang } = useI18n();
  if (documents.length === 0) {
    return <p className="rounded-md border border-line bg-surface py-6 text-center text-sm text-muted">{t.noDocuments}</p>;
  }
  return (
    <div className="overflow-x-auto rounded-md border border-line bg-surface">
      <table className="w-full min-w-140 text-left text-sm">
        <thead>
          <tr className="border-b border-line text-xs text-muted">
            <th className="py-2.5 pl-4 pr-4 font-medium">{t.colFile}</th>
            <th className="py-2.5 pr-4 font-medium">{t.colStatus}</th>
            <th className="py-2.5 pr-4 font-medium">{t.colDate}</th>
            <th className="py-2.5 pr-2"><span className="sr-only">{t.colActions}</span></th>
          </tr>
        </thead>
        <tbody>
          {documents.map((d) => (
            <tr key={d.id} className="border-b border-line align-top last:border-b-0">
              <td className="py-3 pl-4 pr-4">
                <span className="flex items-start gap-2 font-medium text-ink">
                  <Icon name="file" size={16} className="mt-0.5 shrink-0 text-muted" />
                  <span className="break-all">{d.filename}</span>
                </span>
                {d.error_message && <div className="ml-6 mt-1 text-xs text-danger">{d.error_message}</div>}
              </td>
              <td className="py-3 pr-4"><StatusBadge status={d.status} /></td>
              <td className="tabular py-3 pr-4 text-muted">{formatDate(d.created_at, lang)}</td>
              <td className="py-2 pr-2 text-right">
                <button
                  type="button"
                  onClick={() => onDelete(d)}
                  aria-label={t.deleteFile(d.filename)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-xs px-2 text-muted hover:bg-danger-bg hover:text-danger"
                >
                  <Icon name="trash" size={15} />
                  {t.delete}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
