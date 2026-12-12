"use client";

import type { Application } from "@/lib/types";
import { Icon } from "./Icon";
import { useI18n } from "./I18nProvider";

type Props = {
  applications: Application[];
  value: string;
  onChange: (applicationId: string) => void;
  onShelf?: boolean;   // nằm trên thanh bên xanh sẫm -> đảo màu
};

export function ApplicationSelect({ applications, value, onChange, onShelf = false }: Props) {
  const { t } = useI18n();
  return (
    <label className={`flex min-w-0 flex-col gap-1.5 text-xs font-medium ${onShelf ? "text-shelf-muted" : "text-muted"}`}>
      {t.application}
      <span className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          disabled={applications.length === 0}
          className={`h-10 w-full min-w-0 appearance-none rounded-sm border pl-3 pr-9 text-sm font-medium focus:outline-none ${
            onShelf
              ? "border-shelf-line bg-shelf-2 text-shelf-ink hover:border-shelf-muted focus:border-mark"
              : "border-line-strong bg-surface text-ink hover:border-brand focus:border-brand"
          }`}
        >
          {applications.length === 0 && <option value="">{t.noApplications}</option>}
          {applications.map((a) => (
            <option key={a.id} value={a.id} title={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <Icon name="chevron" size={16}
          className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${onShelf ? "text-shelf-muted" : "text-muted"}`} />
      </span>
    </label>
  );
}
