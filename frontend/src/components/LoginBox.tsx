"use client";

// Phase 12b: nút đăng nhập trên thanh tiêu đề (dùng chung cho trang Chat và Quản trị).
//   - Đăng nhập bằng email + mật khẩu -> backend trả token -> lưu sessionStorage (credentialsStore).
//   - Hoặc tự tạo tài khoản (khi backend bật REGISTRATION_ENABLED): có ngay 1 bộ tài liệu riêng tư.
//     Không hỏi tên bộ lúc đăng ký: tạo xong chuyển sang trang Tài liệu; đặt tên ở đó hoặc để sau (trang Chat cũng đổi được).
//   - Hoặc dán Admin API key (X-API-Key).
// Mật khẩu chỉ nằm trong state lúc gõ, gửi đi 1 lần rồi xoá, KHÔNG bao giờ lưu lại.

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api, friendlyError } from "@/lib/api";
import { lastAppStore } from "@/lib/storage";
import type { AuthOptions, Credentials } from "@/lib/types";
import { Icon } from "./Icon";
import { useI18n } from "./I18nProvider";

type Props = {
  credentials: Credentials | null;
  onChange: (c: Credentials | null) => void;
};

type Mode = "email" | "register" | "key";

const input =
  "h-10 w-full rounded-sm border border-line-strong bg-bg px-3 text-sm text-ink placeholder:text-muted focus:border-brand focus:outline-none";
const ghost =
  "flex h-9 items-center gap-1.5 rounded-sm border border-line-strong px-3 text-sm font-medium text-ink hover:border-brand disabled:opacity-40";

export function LoginBox({ credentials, onChange }: Props) {
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<Mode>("email");
  const [options, setOptions] = useState<AuthOptions | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const pathname = usePathname();

  // Hỏi backend 1 lần khi mở form: có cho tự đăng ký không (backend cũ không có route này -> coi như không)
  useEffect(() => {
    if (!open || options) return;
    api.authOptions().then(setOptions).catch(() => setOptions(null));
  }, [open, options]);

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

  if (credentials) {
    return (
      <div className="flex min-w-0 items-center gap-2 text-sm text-muted">
        <span className="hidden max-w-40 truncate md:inline">
          {credentials.kind === "token" ? credentials.email : t.adminKey}
        </span>
        <button type="button" className={ghost} onClick={() => onChange(null)} title={t.logout}>
          <Icon name="logout" size={16} />
          <span className="hidden sm:inline">{t.logout}</span>
        </button>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (mode === "key") {
      if (key) {
        onChange({ kind: "key", key });
        setKey("");
        setOpen(false);
      }
      return;
    }
    setBusy(true);
    try {
      if (mode === "register") {
        const res = await api.register(email, password);
        lastAppStore.set(res.application_id); // mở thẳng bộ tài liệu riêng vừa tạo
        onChange({ kind: "token", token: res.access_token, email: email.trim().toLowerCase() });
        if (pathname !== "/admin") router.push("/admin"); // bộ còn trống: việc đầu tiên là tải tài liệu lên
      } else {
        const res = await api.login(email, password);
        onChange({ kind: "token", token: res.access_token, email: email.trim().toLowerCase() });
      }
      setOpen(false);
    } catch (err) {
      setError(friendlyError(err, lang));
    } finally {
      setPassword(""); // sai hay đúng cũng xoá mật khẩu khỏi bộ nhớ
      setBusy(false);
    }
  }

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
  }

  return (
    <div ref={boxRef} className="relative">
      <button type="button" className={ghost} aria-expanded={open} onClick={() => setOpen(!open)} title={t.login}>
        <Icon name="login" size={16} />
        <span className="hidden sm:inline">{t.login}</span>
      </button>
      {open && (
        <form
          className="absolute right-0 top-11 z-30 flex w-76 flex-col gap-2.5 rounded-md border border-line-strong bg-surface p-4 shadow-[0_16px_40px_-12px_rgb(15_30_25/0.35)]"
          onSubmit={(e) => void submit(e)}
        >
          {mode === "key" ? (
            <input type="password" required value={key} onChange={(e) => setKey(e.target.value)}
              placeholder="ADMIN_API_KEY" autoComplete="off" aria-label="X-API-Key" className={input} />
          ) : (
            <>
              {mode === "register" && (
                <p className="font-serif text-lg font-semibold text-ink">{t.register}</p>
              )}
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                placeholder={t.email} autoComplete={mode === "register" ? "email" : "username"} aria-label={t.email}
                className={input} />
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
                placeholder={t.password} aria-label={t.password} className={input}
                autoComplete={mode === "register" ? "new-password" : "current-password"}
                minLength={mode === "register" ? options?.min_password_chars : undefined} />
              {mode === "register" && options && (
                <>
                  <span className="-mt-1 text-xs text-muted">{t.passwordHint(options.min_password_chars)}</span>
                  <span className="text-xs leading-relaxed text-muted">
                    {t.registerNote(options.max_documents, options.max_storage_mb)}
                  </span>
                </>
              )}
            </>
          )}
          <button type="submit" disabled={busy}
            className="h-10 rounded-sm bg-brand px-3 text-sm font-semibold text-brand-fg hover:opacity-90 disabled:opacity-40">
            {mode === "key" ? t.useKey : mode === "register" ? t.register : t.login}
          </button>
          {options?.registration_enabled && mode !== "key" && (
            <button type="button" className="self-start text-xs font-medium text-brand underline underline-offset-2"
              onClick={() => switchMode(mode === "register" ? "email" : "register")}>
              {mode === "register" ? t.toLogin : t.toRegister}
            </button>
          )}
          {mode !== "register" && (
            <button type="button" className="self-start text-xs text-muted underline underline-offset-2 hover:text-ink"
              onClick={() => switchMode(mode === "key" ? "email" : "key")}>
              {mode === "key" ? t.switchToEmail : t.switchToKey}
            </button>
          )}
          {error && <span role="alert" className="text-xs text-danger">{error}</span>}
        </form>
      )}
    </div>
  );
}
