// Thanh bên của trang chat ("kệ sách" xanh sẫm): chọn bộ tài liệu, tạo chat mới, danh sách các cuộc chat trước.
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
        className={`fixed inset-0 z-30 bg-black/45 transition-opacity lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        aria-label={t.conversations}
        className={`on-shelf fixed inset-y-0 left-0 z-40 flex w-[85vw] max-w-80 flex-col bg-shelf text-shelf-ink transition-transform duration-200 lg:static lg:z-auto lg:w-68 lg:max-w-none lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-start gap-3 px-5 pb-6 pt-6">
          <Link href="/" className="mr-auto">
            <span className="block font-serif text-[1.375rem] font-semibold leading-none tracking-[-0.01em]">
              {t.appName}
            </span>
            <span className="mt-1.5 block text-xs text-shelf-muted">{t.appTagline}</span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeSidebar}
            className="-mr-2 flex h-9 w-9 items-center justify-center rounded-sm text-shelf-muted hover:bg-shelf-2 hover:text-shelf-ink lg:hidden"
          >
            <Icon name="close" />
          </button>
        </div>

        <div className="flex flex-col gap-3 px-5">
          <ApplicationSelect applications={applications} value={appId} onChange={onAppChange} onShelf />
          <button
            type="button"
            onClick={onNewChat}
            disabled={busy || !appId}
            className="flex h-10 items-center justify-center gap-1.5 rounded-sm bg-mark text-sm font-semibold text-mark-ink transition-opacity hover:opacity-90 disabled:opacity-40"
          >
            <Icon name="plus" size={16} />
            {t.newChat}
          </button>
        </div>

        <h2 className="mx-5 mt-7 pb-2 text-xs font-medium text-shelf-muted">{t.history}</h2>
        <nav className="flex-1 overflow-y-auto px-3 pb-2">
          {sessions.length === 0 ? (
            <p className="px-2 py-1 text-sm leading-relaxed text-shelf-muted">{t.noHistory}</p>
          ) : (
            <ul className="flex flex-col gap-0.5">
              {sessions.map((s) => {
                const active = s.id === activeId;
                return (
                  <li key={s.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => onSelect(s.id)}
                      disabled={busy}
                      aria-current={active ? "true" : undefined}
                      className={`flex w-full flex-col gap-0.5 rounded-sm border-l-[3px] px-2.5 py-2 pr-9 text-left transition-colors disabled:opacity-60 ${
                        active ? "border-mark bg-shelf-2" : "border-transparent hover:bg-shelf-2"
                      }`}
                    >
                      <span className={`line-clamp-2 text-sm leading-snug ${active ? "font-semibold" : ""}`}>{s.title}</span>
                      <span className="tabular text-xs text-shelf-muted">{relativeTime(s.updatedAt, new Date(), lang)}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemove(s.id)}
                      aria-label={t.hideChat(s.title)}
                      title={t.hideChatHint}
                      className="absolute right-1 top-2 flex h-7 w-7 items-center justify-center rounded-xs text-shelf-muted opacity-100 hover:bg-shelf hover:text-shelf-ink lg:opacity-0 lg:focus:opacity-100 lg:group-hover:opacity-100"
                    >
                      <Icon name="close" size={14} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>

        <div className="border-t border-shelf-line p-3">
          <Link
            href="/admin"
            className="flex items-center gap-2 rounded-sm px-2 py-2 text-sm text-shelf-muted hover:bg-shelf-2 hover:text-shelf-ink"
          >
            <Icon name="file" size={16} />
            {t.manageDocuments}
          </Link>
        </div>
      </aside>
    </>
  );
}
