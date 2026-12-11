"use client";

import { LANGS } from "@/lib/i18n";
import { useI18n } from "./I18nProvider";

// Nút chuyển VI | EN (2 nút, nút đang chọn tô đậm)
export function LanguageSwitch() {
  const { lang, setLang, t } = useI18n();
  return (
    <div role="group" aria-label={t.language} className="flex h-9 shrink-0 rounded-sm border border-line-strong p-0.5 text-xs font-bold">
      {LANGS.map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          onClick={() => setLang(l)}
          aria-pressed={lang === l}
          className={`w-9 rounded-[1px] uppercase tracking-wide transition-colors ${
            lang === l ? "bg-ink text-bg" : "text-muted hover:text-ink"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
