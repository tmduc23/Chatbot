"use client";

// Nút "Giao diện": chọn Sáng / Tối / Theo máy và màu nhấn. Lưu vào localStorage.
// Giá trị được ghi lên <html data-theme data-accent>, CSS trong globals.css lo phần đổi màu.

import { useEffect, useRef, useState } from "react";
import { accentStore, themeStore } from "@/lib/storage";
import { ACCENTS, THEME_PREFS, resolveTheme, type Accent, type ThemePref } from "@/lib/theme";
import { Icon } from "./Icon";
import { useI18n } from "./I18nProvider";

const DARK_QUERY = "(prefers-color-scheme: dark)";

function apply(pref: ThemePref, accent: Accent) {
  const root = document.documentElement;
  root.dataset.theme = resolveTheme(pref, window.matchMedia(DARK_QUERY).matches);
  root.dataset.accent = accent;
}

export function ThemeMenu() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [pref, setPref] = useState<ThemePref>("system");
  const [accent, setAccent] = useState<Accent>("yellow");
  const boxRef = useRef<HTMLDivElement>(null);
  const prefLabel: Record<ThemePref, string> = { light: t.themeLight, dark: t.themeDark, system: t.themeSystem };

  useEffect(() => {
    setPref(themeStore.get());
    setAccent(accentStore.get());
  }, []);

  // Đang "Theo máy" mà người dùng đổi chế độ của Windows/điện thoại -> đổi theo ngay
  useEffect(() => {
    if (pref !== "system") return;
    const media = window.matchMedia(DARK_QUERY);
    const onChange = () => apply("system", accent);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [pref, accent]);

  // Bấm ra ngoài hoặc Esc -> đóng menu
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!boxRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function choosePref(next: ThemePref) {
    setPref(next);
    themeStore.set(next);
    apply(next, accent);
  }

  function chooseAccent(next: Accent) {
    setAccent(next);
    accentStore.set(next);
    apply(pref, next);
  }

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={t.appearance}
        title={t.appearance}
        className="flex h-9 w-9 items-center justify-center rounded-sm border border-line-strong text-ink hover:border-brand"
      >
        <Icon name="contrast" />
      </button>

      {open && (
        <div
          role="dialog"
          aria-label={t.appearanceTitle}
          className="absolute right-0 top-11 z-50 w-68 rounded-md border border-line-strong bg-surface p-4 text-ink shadow-[0_16px_40px_-12px_rgb(15_30_25/0.35)]"
        >
          <p className="mb-2 text-xs font-medium text-muted">{t.mode}</p>
          <div className="grid grid-cols-3 gap-0.5 rounded-sm border border-line-strong p-0.5">
            {THEME_PREFS.map((p) => (
              <button
                key={p.value}
                type="button"
                onClick={() => choosePref(p.value)}
                aria-pressed={pref === p.value}
                className={`h-8 rounded-xs text-sm font-medium ${
                  pref === p.value ? "bg-brand text-brand-fg" : "text-muted hover:text-ink"
                }`}
              >
                {prefLabel[p.value]}
              </button>
            ))}
          </div>

          <p className="mb-2 mt-4 text-xs font-medium text-muted">{t.accent}</p>
          <div className="flex gap-2.5">
            {ACCENTS.map((a) => (
              <button
                key={a.value}
                type="button"
                onClick={() => chooseAccent(a.value)}
                aria-pressed={accent === a.value}
                aria-label={t.accentNames[a.value]}
                title={t.accentNames[a.value]}
                style={{ background: a.swatch }}
                className={`h-7 w-9 -skew-x-12 rounded-xs ring-offset-2 ring-offset-surface ${
                  accent === a.value ? "ring-2 ring-ink" : "hover:ring-1 hover:ring-line-strong"
                }`}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
