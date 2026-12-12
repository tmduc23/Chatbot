"use client";

// Header của trang tài liệu (trang chat có thanh bên riêng): dải xanh sẫm như kệ sách, tên app, điều hướng, ngôn ngữ, giao diện.

import Link from "next/link";
import { LanguageSwitch } from "./LanguageSwitch";
import { ThemeMenu } from "./ThemeMenu";
import { useI18n } from "./I18nProvider";

type Props = {
  active: "chat" | "admin";
  children?: React.ReactNode; // phần bên phải: nút đăng nhập...
};

export function AppHeader({ active, children }: Props) {
  const { t } = useI18n();
  const link = (href: string, label: string, isActive: boolean) => (
    <Link
      href={href}
      aria-current={isActive ? "page" : undefined}
      className={`flex h-9 items-center rounded-sm px-3 text-sm font-semibold ${
        isActive ? "bg-mark text-mark-ink" : "text-shelf-muted hover:bg-shelf-2 hover:text-shelf-ink"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <header className="on-shelf sticky top-0 z-20 bg-shelf text-shelf-ink">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="font-serif text-[1.375rem] font-semibold leading-tight">
          {t.appName}
        </Link>
        <nav className="mr-auto flex gap-1">
          {link("/", t.navChat, active === "chat")}
          {link("/admin", t.navAdmin, active === "admin")}
        </nav>
        <div className="flex items-center gap-2 rounded-md bg-bg p-1 text-ink">
          <LanguageSwitch />
          <ThemeMenu />
          {children}
        </div>
      </div>
    </header>
  );
}
