"use client";

// Header của trang quản trị (trang chat có thanh bên riêng): tên app, điều hướng Chat / Quản trị, ngôn ngữ, giao diện.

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
      className={`flex h-9 items-center border-b-2 px-1 text-sm font-semibold ${
        isActive ? "border-brand text-ink" : "border-transparent text-muted hover:text-ink"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <header className="sticky top-0 z-20 border-b border-line bg-sidebar">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/" className="font-serif text-xl font-semibold leading-tight text-ink">
          {t.appName}
        </Link>
        <nav className="mr-auto flex gap-5">
          {link("/", t.navChat, active === "chat")}
          {link("/admin", t.navAdmin, active === "admin")}
        </nav>
        <div className="flex items-center gap-2">
          <LanguageSwitch />
          <ThemeMenu />
          {children}
        </div>
      </div>
    </header>
  );
}
