// Thanh bên của trang chat: chọn bộ tài liệu, tạo chat mới, danh sách các cuộc chat trước.
// - Điện thoại: `fixed` + `-translate-x-full`, nằm ngoài màn hình bên trái. `open=true` thì trượt vào, kèm lớp nền mờ.
// - Laptop (>= 1024px, "lg:"): luôn hiện bên trái như một cột bình thường.
// - Nút ẩn trên từng cuộc chat chỉ **ẩn khỏi danh sách** trên trình duyệt này. Dữ liệu trong DB vẫn còn.

"use client";

import Link from "next/link";
import type { SavedSession } from "@/lib/history";
import { relativeTime } from "@/lib/history";
import type { Application } from "@/lib/types";
import { ApplicationSelect } from "./ApplicationSelect";
import { Icon } from "./Icon";
import { useI18n } from "./I18nProvider";

type Props = {
  open: boolean;                 // chỉ có tác dụng trên điện thoại
  onClose: () => void;
  applications: Application[];
  appId: string;
  onAppChange: (applicationId: string) => void;
  sessions: SavedSession[];
  activeId: string | null;
  onSelect: (sessionId: string) => void;
  onRemove: (sessionId: string) => void;
  onNewChat: () => void;
  busy: boolean;                 // đang gửi câu hỏi -> khoá đổi phiên
};

export function ChatSidebar(props: Props) {
  const { open, onClose, applications, appId, onAppChange, sessions, activeId, onSelect, onRemove, onNewChat, busy } = props;
  const { t, lang } = useI18n();

  return (
    <>
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-30 bg-black/40 transition-opacity lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        aria-label={t.conversations}
        className={`fixed inset-y-0 left-0 z-40 flex w-[85vw] max-w-80 flex-col border-r border-line bg-sidebar transition-transform duration-200 lg:static lg:z-auto lg:w-64 lg:max-w-none lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-start gap-3 px-5 pb-5 pt-5">
          <div className="mr-auto">
            <p className="font-serif text-xl font-semibold leading-tight text-ink">{t.appName}</p>
            <p className="text-xs text-muted">{t.appTagline}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeSidebar}
            className="-mr-2 flex h-9 w-9 items-center justify-center rounded-sm text-muted hover:bg-surface-2 hover:text-ink lg:hidden"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="flex flex-col gap-3 px-5">
          <ApplicationSelect applications={applications} value={appId} onChange={onAppChange} />
          <button
            type="button"
            onClick={onNewChat}
            disabled={busy || !appId}
            className="flex h-10 items-center justify-center gap-1.5 rounded-sm border border-brand text-sm font-semibold text-brand transition-colors hover:bg-brand hover:text-brand-fg disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-brand"
          >
            <Icon name="plus" size={16} />
            {t.newChat}
          </button>
        </div>

        <p className="mx-5 mt-6 border-b border-line pb-2 text-xs font-semibold text-muted">{t.history}</p>
        <nav className="flex-1 overflow-y-auto px-3 py-2">
          {sessions.length === 0 ? (
            <p className="px-2 py-1 text-sm text-muted">{t.noHistory}</p>
          ) : (
            <ul className="flex flex-col">
              {sessions.map((s) => {
                const active = s.id === activeId;
                return (
                  <li key={s.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => onSelect(s.id)}
                      disabled={busy}
                      aria-current={active ? "true" : undefined}
                      className={`flex w-full flex-col gap-0.5 rounded-sm px-2 py-2 pr-9 text-left transition-colors disabled:opacity-60 ${
                        active ? "bg-surface text-ink shadow-[inset_0_0_0_1px_var(--line)]" : "text-ink hover:bg-surface-2"
                      }`}
                    >
                      <span className={`line-clamp-2 text-sm leading-snug ${active ? "font-semibold" : ""}`}>{s.title}</span>
                      <span className="tabular text-xs text-muted">{relativeTime(s.updatedAt, new Date(), lang)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(s.id)}
                      aria-label={t.hideChat(s.title)}
                      title={t.hideChatHint}
                      className="absolute right-1 top-2 flex h-7 w-7 items-center justify-center rounded-sm text-muted opacity-100 hover:bg-surface-2 hover:text-danger lg:opacity-0 lg:focus:opacity-100 lg:group-hover:opacity-100"
                    >
                      <Icon name="close" size={14} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>

        <div className="border-t border-line p-3">
          <Link
            href="/admin"
            className="flex items-center gap-2 rounded-sm px-2 py-2 text-sm text-muted hover:bg-surface-2 hover:text-ink"
          >
            <Icon name="settings" size={16} />
            {t.manageDocuments}
          </Link>
        </div>
      </aside>
    </>
  );
}
