"use client";

// Ngôn ngữ đang dùng cho cả app. Lưu ở localStorage ("rag.lang"), ghi lên <html lang>.
// Script trong <head> (theme.ts) đã đặt <html lang> trước khi React chạy -> đọc lại từ đó để khỏi nháy chữ.

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { DICTS, LANG_KEY, defaultLang, parseLang, type Dict, type Lang } from "@/lib/i18n";

type I18n = { lang: Lang; t: Dict; setLang: (lang: Lang) => void };

const I18nContext = createContext<I18n>({ lang: "vi", t: DICTS.vi, setLang: () => {} });

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("vi");

  useEffect(() => {
    let saved: Lang | null = null;
    try {
      saved = parseLang(window.localStorage.getItem(LANG_KEY));
    } catch {
      /* localStorage bị chặn */
    }
    setLangState(saved ?? defaultLang(navigator.languages ?? [navigator.language]));
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(LANG_KEY, next);
    } catch {
      /* bỏ qua */
    }
  }, []);

  return <I18nContext.Provider value={{ lang, t: DICTS[lang], setLang }}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
