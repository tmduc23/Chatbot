"use client";
// Trang chat công khai: thanh bên (bộ tài liệu + lịch sử chat) | cột hội thoại kiểu trang paper, nguồn ở lề.

// Luồng của trang:
// 1. Mở trang: tải danh sách application, chọn lại application lần trước.
// 2. Đổi application: nạp lịch sử (thanh bên), mở lại phiên đang dở bằng `GET /chat/sessions/{id}`. 404 (phiên đã bị xoá) thì bỏ khỏi lịch sử.
// 3. Gửi câu hỏi: hiện câu hỏi ngay, gọi `POST /chat/stream`: chữ hiện dần (bản nháp), sự kiện "done" mang câu trả lời
//    chính thức (đã kiểm tra trích dẫn) thay hẳn bản nháp. Lỗi thì gỡ câu hỏi và giữ nó trong ô nhập để gửi lại.
// 4. Bấm một phiên ở thanh bên hoặc "Cuộc chat mới": gọi `openSession(app, id)` (id = null là chat mới).

// `loadToken`: mỗi lần mở phiên thì tăng 1. Kết quả API của lần mở CŨ về muộn sẽ bị bỏ qua.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnswerText } from "@/components/AnswerText";
import { ChatInput } from "@/components/ChatInput";
import { ChatSidebar } from "@/components/ChatSidebar";
import { CollectionTitle } from "@/components/CollectionTitle";
import { DocumentPicker } from "@/components/DocumentPicker";
import { Icon } from "@/components/Icon";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { LoginBox } from "@/components/LoginBox";
import { MessageBubble, QuestionHeading } from "@/components/MessageBubble";
import { ThemeMenu } from "@/components/ThemeMenu";
import { useI18n } from "@/components/I18nProvider";
import { ApiError, api, chatStream, friendlyError } from "@/lib/api";
import { cleanDraft } from "@/lib/citations";
import { isUnnamed } from "@/lib/collection";
import { makeTitle, removeSession, upsertSession, type SavedSession } from "@/lib/history";
import { suggestionsFor } from "@/lib/i18n";
import { credentialsStore, historyStore, lastAppStore, sessionStore } from "@/lib/storage";
import type { Application, ChatMessage, Credentials, DocumentChoice, FeedbackBody, MessageOut } from "@/lib/types";

const toChatMessage = (m: MessageOut): ChatMessage => ({
  id: m.id,
  role: m.role,
  content: m.content,
  sources: m.sources,
  abstained: m.abstain_reason !== null,
  rating: m.rating ?? null,
});

export default function ChatPage() {
  const { t, lang } = useI18n();
  const [applications, setApplications] = useState<Application[]>([]);
  const [appId, setAppId] = useState("");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [history, setHistory] = useState<SavedSession[]>([]);
  const [sending, setSending] = useState(false);
  const [draft, setDraft] = useState<string | null>(null);   // bản nháp đang stream (null = chưa có chữ nào)
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState<unknown>(null);          // giữ lỗi gốc -> đổi ngôn ngữ thì câu báo lỗi đổi theo
  const [sidebarOpen, setSidebarOpen] = useState(false);     // chỉ dùng trên điện thoại
  // Phase 12b: đăng nhập để thấy application riêng tư. undefined = chưa đọc sessionStorage xong
  const [credentials, setCredentials] = useState<Credentials | null | undefined>(undefined);
  const auth = credentials ?? undefined;
  // Bộ riêng tư mình quản lý mà chưa có file nào -> mời tải tài liệu lên thay vì gợi ý câu hỏi. null = không biết
  const [docCount, setDocCount] = useState<number | null>(null);
  // Giai đoạn 1: file có thể chọn để hỏi, và các file đang chọn (rỗng = hỏi cả bộ)
  const [choices, setChoices] = useState<DocumentChoice[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const scrollRef = useRef<HTMLElement>(null);
  const stickToBottom = useRef(true);   // người dùng cuộn lên đọc -> không kéo xuống khi chữ stream tới
  const loadToken = useRef(0);

  function saveHistory(list: SavedSession[]) {
    setHistory(list);
    historyStore.set(appId, list);
  }

  // Mở 1 phiên chat (null = cuộc chat mới, trống)
  function openSession(targetApp: string, id: string | null) {
    const token = ++loadToken.current;
    sessionStore.set(targetApp, id);
    setSessionId(id);
    setMessages([]);
    setError(null);
    stickToBottom.current = true;
    if (!id) {
      setLoadingHistory(false);
      return;
    }
    setLoadingHistory(true);
    api.getSession(targetApp, id, auth)
      .then((detail) => {
        if (token === loadToken.current) setMessages(detail.messages.map(toChatMessage));
      })
      .catch((err) => {
        if (token !== loadToken.current) return;
        if (err instanceof ApiError && err.status === 404) {
          const list = removeSession(historyStore.get(targetApp), id);
          setHistory(list);
          historyStore.set(targetApp, list);
          sessionStore.set(targetApp, null);
          setSessionId(null);
        } else {
          setError(err);
        }
      })
      .finally(() => token === loadToken.current && setLoadingHistory(false));
  }

  useEffect(() => {
    setCredentials(credentialsStore.get());
  }, []);

  function changeCredentials(c: Credentials | null) {
    credentialsStore.set(c);
    setCredentials(c);
  }

  // 1. Tải danh sách application (lại mỗi lần đăng nhập/đăng xuất)
  useEffect(() => {
    if (credentials === undefined) return;
    api.listApplications(credentials ?? undefined)
      .then((apps) => {
        setApplications(apps);
        const last = lastAppStore.get();
        setAppId(apps.find((a) => a.id === last)?.id ?? apps[0]?.id ?? "");
      })
      .catch((err) => setError(err));
  }, [credentials]);

  // 2. Đổi application: nạp lịch sử và mở lại phiên đang dở
  useEffect(() => {
    if (!appId) return;
    lastAppStore.set(appId);
    setHistory(historyStore.get(appId));
    openSession(appId, sessionStore.get(appId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appId]);

  // 2b. Bộ riêng tư: hỏi số tài liệu (chỉ editor mới được xem, người khác -> lỗi -> bỏ qua)
  useEffect(() => {
    setDocCount(null);
    const target = applications.find((a) => a.id === appId);
    if (!credentials || !target || target.is_public) return;
    let alive = true;
    api.listDocuments(credentials, appId)
      .then((docs) => alive && setDocCount(docs.length))
      .catch(() => alive && setDocCount(null));
    return () => {
      alive = false;
    };
  }, [credentials, appId, applications]);

  // 2c. Danh sách file để chọn. Đổi bộ tài liệu -> bỏ lựa chọn cũ (id file của bộ khác)
  useEffect(() => {
    setChoices([]);
    setPicked([]);
    if (!appId || credentials === undefined) return;
    let alive = true;
    api.listDocumentChoices(appId, credentials ?? undefined)
      .then((docs) => alive && setChoices(docs))
      .catch(() => alive && setChoices([]));   // backend cũ chưa có API này: không hiện bộ chọn
    return () => {
      alive = false;
    };
  }, [credentials, appId]);

  // 3. Có tin mới / chữ mới -> cuộn xuống cuối (nếu người dùng đang ở cuối)
  useEffect(() => {
    const el = scrollRef.current;
    if (messages.length === 0 && draft === null && !sending) return; // trang trống: giữ đầu trang (tên bộ tài liệu)
    if (el && stickToBottom.current) el.scrollTo({ top: el.scrollHeight, behavior: draft === null ? "smooth" : "auto" });
  }, [messages, sending, draft]);

  async function send(text: string): Promise<boolean> {
    if (!appId || sending) return false;
    setError(null);
    setSending(true);
    setDraft(null);
    stickToBottom.current = true;
    const userMessage: ChatMessage = { id: `local-${Date.now()}`, role: "user", content: text, sources: [], abstained: false };
    setMessages((prev) => [...prev, userMessage]);

    try {
      const res = await chatStream(appId, text, sessionId, auth, (delta) => setDraft((d) => (d ?? "") + delta), picked);
      setSessionId(res.session_id);
      sessionStore.set(appId, res.session_id);
      saveHistory(upsertSession(history, {
        id: res.session_id,
        title: makeTitle(text),
        updatedAt: new Date().toISOString(),
      }));
      setMessages((prev) => [...prev, {
        id: res.message_id,
        role: "assistant",
        content: res.answer,
        sources: res.sources,
        abstained: res.abstained,
        standaloneQuestion: res.metadata.standalone_question,
        cached: res.metadata.cached,
        metadata: res.metadata,
      }]);
      return true;
    } catch (err) {
      console.error(err);
      setMessages((prev) => prev.filter((m) => m.id !== userMessage.id));
      setError(err);
      return false; // ChatInput giữ lại câu hỏi để bấm gửi lại
    } finally {
      setSending(false);
      setDraft(null);
    }
  }

  // Giai đoạn 1: lưu Đúng / Sai. Lỗi -> ném tiếp để nút hiện "chưa lưu được"
  async function rate(messageId: string, body: FeedbackBody) {
    await api.setFeedback(appId, messageId, body, auth);
    setMessages((prev) => prev.map((m) => (m.id === messageId ? { ...m, rating: body.rating } : m)));
  }

  // Chủ bộ riêng tư (docCount !== null = xem được danh sách file) đặt / đổi tên ngay trên trang chat
  async function rename(name: string): Promise<boolean> {
    const clean = name.trim();
    if (!credentials || !clean) return false;
    try {
      const updated = await api.updateApplication(credentials, appId, { name: clean });
      setApplications((list) => list.map((a) => (a.id === updated.id ? updated : a)));
      return true;
    } catch (err) {
      setError(err);
      return false;
    }
  }

  function selectSession(id: string) {
    setSidebarOpen(false);
    if (id !== sessionId) openSession(appId, id);
  }

  function hideSession(id: string) {
    saveHistory(removeSession(history, id));
    if (id === sessionId) openSession(appId, null);
  }

  function newChat() {
    setSidebarOpen(false);
    openSession(appId, null);
  }

  const app = applications.find((a) => a.id === appId);
  const suggestions = suggestionsFor(appId, lang);
  const pendingQuestion = sending ? messages[messages.length - 1] : null;
  const shownMessages = pendingQuestion ? messages.slice(0, -1) : messages;
  const liveDraft = draft === null ? "" : cleanDraft(draft);

  return (
    <div className="flex h-dvh overflow-hidden">
      <ChatSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        applications={applications}
        appId={appId}
        onAppChange={(id) => {
          setAppId(id);
          setSidebarOpen(false);
        }}
        sessions={history}
        activeId={sessionId}
        onSelect={selectSession}
        onRemove={hideSession}
        onNewChat={newChat}
        busy={sending}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-2 border-b border-line bg-bg px-3 py-3 sm:gap-3 sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label={t.openSidebar}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-line-strong text-ink lg:hidden"
          >
            <Icon name="menu" />
          </button>
          <div className="mr-auto min-w-0">
            <p className="truncate text-[0.9375rem] font-semibold leading-tight text-ink">
              {history.find((s) => s.id === sessionId)?.title ?? t.freshChat}
            </p>
            <p className="truncate text-xs text-muted">{app?.name ?? t.appName}</p>
          </div>
          <LanguageSwitch />
          <ThemeMenu />
          {credentials !== undefined && <LoginBox credentials={credentials} onChange={changeCredentials} />}
        </header>

        <main
          ref={scrollRef}
          onScroll={(e) => {
            const el = e.currentTarget;
            stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
          }}
          className="flex-1 overflow-y-auto"
        >
          <div className="mx-auto flex w-full max-w-[62.5rem] flex-col gap-9 px-4 pb-12 pt-8 sm:px-8">
            {applications.length === 0 && !error && <p className="text-muted">{t.loading}</p>}

            {app && messages.length === 0 && !loadingHistory && (
              <section className="max-w-[42.5rem] pt-4 sm:pt-12">
                <CollectionTitle key={app.id} name={app.name} size="hero"
                  canRename={Boolean(credentials) && docCount !== null} onRename={rename}
                  unnamed={isUnnamed(app.name, credentials)} />
                {app.description && <p className="mt-4 max-w-[36rem] text-base leading-relaxed text-muted">{app.description}</p>}

                {docCount === 0 ? (
                  <div className="mt-10 rounded-md border border-dashed border-line-strong bg-surface px-5 py-6">
                    <p className="font-semibold text-ink">{t.emptyCollection}</p>
                    <p className="mt-1 text-sm leading-relaxed text-muted">{t.emptyCollectionBody}</p>
                    <Link
                      href="/admin"
                      className="mt-4 inline-flex h-10 items-center gap-2 rounded-sm bg-brand px-4 text-sm font-semibold text-brand-fg hover:opacity-90"
                    >
                      <Icon name="upload" size={16} />
                      {t.goUpload}
                    </Link>
                  </div>
                ) : (
                  <>
                    <p className="mt-8 max-w-[36rem] text-sm leading-relaxed text-muted">
                      <span className="claim" data-on="true">{t.howToRead}</span>
                    </p>
                    <h2 className="mt-10 pb-3 text-sm font-semibold text-ink">{t.tryAsking}</h2>
                    <ul className="flex flex-col gap-2">
                      {suggestions.map((s) => (
                        <li key={s.text}>
                          <button
                            type="button"
                            onClick={() => void send(s.text)}
                            disabled={sending}
                            className="group flex w-full items-start gap-3 rounded-sm border border-line bg-surface px-4 py-3.5 text-left transition-colors hover:border-brand disabled:opacity-50"
                          >
                            <span className="flex-1 font-serif text-[1rem] leading-snug text-ink">{s.text}</span>
                            {s.refuse && (
                              <span className="mt-0.5 shrink-0 rounded-xs bg-warn-bg px-1.5 py-0.5 text-xs font-semibold text-warn">
                                {t.shouldRefuse}
                              </span>
                            )}
                            <Icon name="arrowRight" size={18} className="mt-0.5 shrink-0 text-muted group-hover:text-brand" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </section>
            )}
            {loadingHistory && <p className="text-muted">{t.reopening}</p>}

            {shownMessages.map((m) => <MessageBubble key={m.id} message={m} onRate={rate} />)}

            {pendingQuestion && (
              <>
                <QuestionHeading text={pendingQuestion.content} />
                <div className="max-w-[42.5rem]" aria-live="polite" aria-busy="true">
                  {draft === null || liveDraft.trim() === "" ? (
                    <div className="flex flex-col gap-3 pt-1">
                      <p className="text-sm text-muted">{t.searching}</p>
                      <div className="skim max-w-56" />
                    </div>
                  ) : (
                    <div>
                      <span className="sr-only">{t.writing}</span>
                      <AnswerText answer={liveDraft} validNumbers={new Set()} live />
                    </div>
                  )}
                </div>
              </>
            )}

            {error !== null && (
              <div role="alert" className="max-w-[42.5rem] rounded-sm border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger">
                {friendlyError(error, lang)}
              </div>
            )}
          </div>
        </main>

        <div className="bg-bg">
          <div className="mx-auto w-full max-w-[62.5rem] px-4 pb-3 pt-3 sm:px-8 sm:pb-4">
            <div className="max-w-[42.5rem] xl:max-w-none">
              <DocumentPicker choices={choices} picked={picked} onChange={setPicked} disabled={sending} />
              <ChatInput
                disabled={!appId || sending || docCount === 0}
                placeholder={app ? t.askAbout(app.name) : t.askPlaceholder}
                shortPlaceholder={t.askPlaceholder}
                onSend={send}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
