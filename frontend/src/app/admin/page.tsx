"use client";

// Trang tài liệu: đăng nhập (hoặc dán Admin API key) -> tạo application, upload/xoá tài liệu, xem các phiên chat.
// Bộ còn trống (vd. vừa tự đăng ký): hiện bước "đặt tên + tải file đầu tiên". Đặt tên không bắt buộc:
// lưu riêng (Enter / "Lưu tên") hoặc cùng lúc tải file. Bỏ qua thì tiêu đề nhắc "Chưa đặt tên" cho tới khi đặt.
// Phase 12b: backend kiểm quyền theo application (editor / superadmin / X-API-Key).
// Thông tin đăng nhập chỉ nằm trong sessionStorage.

import { useCallback, useEffect, useState } from "react";
import { AppHeader } from "@/components/AppHeader";
import { CollectionTitle } from "@/components/CollectionTitle";
import { ApplicationSelect } from "@/components/ApplicationSelect";
import { CreateApplicationForm } from "@/components/CreateApplicationForm";
import { DocumentTable } from "@/components/DocumentTable";
import { Icon } from "@/components/Icon";
import { LoginBox } from "@/components/LoginBox";
import { MessageBubble } from "@/components/MessageBubble";
import { SessionList } from "@/components/SessionList";
import { UploadBox } from "@/components/UploadBox";
import { useI18n } from "@/components/I18nProvider";
import { api, friendlyError } from "@/lib/api";
import { defaultCollectionName, isUnnamed } from "@/lib/collection";
import { credentialsStore, lastAppStore } from "@/lib/storage";
import { isProcessing, uploadNotice } from "@/lib/upload";
import type { Application, AuthOptions, Credentials, DocumentItem, SessionDetail, SessionSummary } from "@/lib/types";

type Notice = { kind: "ok"; text: string } | { kind: "error"; error: unknown } | { kind: "upload"; doc: DocumentItem };

export default function AdminPage() {
  const { t, lang } = useI18n();
  const [credentials, setCredentials] = useState<Credentials | null>(null);   // Phase 12b: token hoặc API key
  const [applications, setApplications] = useState<Application[]>([]);
  const [appId, setAppId] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);   // superadmin / API key: thấy mọi bộ, được tạo bộ mới
  const [options, setOptions] = useState<AuthOptions | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [openSession, setOpenSession] = useState<SessionDetail | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);   // giữ dữ liệu gốc -> đổi ngôn ngữ thì câu đổi theo
  const [loadedFor, setLoadedFor] = useState("");              // đã tải danh sách tài liệu của bộ nào -> tránh nháy bước "tải file đầu tiên"
  const [firstName, setFirstName] = useState("");              // tên đặt ở bước tải file đầu tiên

  const showError = (err: unknown) => {
    console.error(err);
    setNotice({ kind: "error", error: err });
  };

  const loadApplications = useCallback(async (selectId?: string) => {
    try {
      let apps = await api.listApplications(credentials ?? undefined);
      let admin = credentials?.kind === "key";
      if (credentials?.kind === "token") {
        // Người dùng thường chỉ quản lý bộ mình là editor (vd. bộ riêng lúc tự đăng ký), không thấy bộ công khai
        const me = await api.me(credentials);
        admin = me.is_superadmin;
        if (!admin) {
          const editable = new Set(me.memberships.filter((m) => m.role === "editor").map((m) => m.application_id));
          apps = apps.filter((a) => editable.has(a.id));
        }
      }
      setIsAdmin(admin);
      setApplications(apps);
      const last = lastAppStore.get();
      setAppId((current) => selectId
        ?? (apps.some((a) => a.id === current) ? current : apps.find((a) => a.id === last)?.id ?? apps[0]?.id ?? ""));
    } catch (err) {
      showError(err);
    }
  }, [credentials]);

  // Tải lại tài liệu + phiên chat của application đang chọn
  const refresh = useCallback(async () => {
    if (!appId || !credentials) return;   // chưa đăng nhập: không gọi API quản trị
    try {
      const [docs, sess] = await Promise.all([
        api.listDocuments(credentials, appId),
        api.listSessions(credentials, appId),
      ]);
      setDocuments(docs);
      setSessions(sess);
      setLoadedFor(appId);
    } catch (err) {
      setDocuments([]);
      setSessions([]);
      showError(err);
    }
  }, [credentials, appId]);

  useEffect(() => {
    setCredentials(credentialsStore.get());
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  useEffect(() => {
    api.authOptions().then(setOptions).catch(() => setOptions(null));   // backend cũ: không có -> bỏ dòng hạn mức
  }, []);

  function changeCredentials(c: Credentials | null) {
    credentialsStore.set(c);
    setCredentials(c);
    if (!c) {
      setDocuments([]);
      setSessions([]);
    }
  }

  useEffect(() => {
    setOpenSession(null);
    setNotice(null);
    void refresh();
  }, [refresh]);

  // Phase 12a: còn document PENDING/PROCESSING -> 3 giây hỏi lại 1 lần, tới khi worker xử lý xong
  const waiting = documents.some(isProcessing);
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => void refresh(), 3000);
    return () => clearTimeout(timer);
  }, [waiting, documents, refresh]);

  // Đổi tên bộ tài liệu (editor của bộ, hoặc admin). Trả về true nếu thành công.
  async function rename(name: string): Promise<boolean> {
    const clean = name.trim();
    if (!credentials || !clean) return false;
    try {
      const updated = await api.updateApplication(credentials, appId, { name: clean });
      setApplications((list) => list.map((a) => (a.id === updated.id ? updated : a)));
      setNotice({ kind: "ok", text: t.renamed(updated.name) });
      return true;
    } catch (err) {
      showError(err);
      return false;
    }
  }

  async function saveFirstName(e: React.FormEvent) {
    e.preventDefault();
    if (await rename(firstName)) setFirstName("");
  }

  async function upload(file: File) {
    try {
      if (!credentials) return;
      // Bước đầu tiên: có gõ tên mới thì lưu tên trước, rồi mới tải file
      if (documents.length === 0 && firstName.trim() && firstName.trim() !== app?.name) {
        if (!(await rename(firstName))) return;
        setFirstName("");
      }
      const doc = await api.uploadDocument(credentials, appId, file);
      setNotice({ kind: "upload", doc });
    } catch (err) {
      showError(err);
    }
    await refresh(); // lỗi cũng tải lại: backend có thể đã lưu bản ghi FAILED
  }

  async function remove(doc: DocumentItem) {
    if (!window.confirm(t.confirmDelete(doc.filename))) return;
    try {
      if (!credentials) return;
      await api.deleteDocument(credentials, appId, doc.id);
      setNotice({ kind: "ok", text: t.deleted(doc.filename) });
    } catch (err) {
      showError(err);
    }
    await refresh();
  }

  async function create(body: { id: string; name: string; description: string | null }) {
    try {
      if (!credentials) return false;
      const created = await api.createApplication(credentials, body);
      setNotice({ kind: "ok", text: t.created(created.id) });
      await loadApplications(created.id);
      return true;
    } catch (err) {
      showError(err);
      return false;
    }
  }

  async function selectSession(sessionId: string) {
    try {
      setOpenSession(await api.getSession(appId, sessionId, credentials ?? undefined));
    } catch (err) {
      showError(err);
    }
  }

  const app = applications.find((a) => a.id === appId);
  const firstUpload = Boolean(credentials && app && loadedFor === appId && documents.length === 0);
  const unnamed = Boolean(app && isUnnamed(app.name, credentials));
  const quota = credentials && !isAdmin && appId && options?.auth_enabled ? (
    <p className="tabular text-xs text-muted">
      {t.quotaLine(documents.filter((d) => d.status !== "FAILED").length, options.max_documents, options.max_storage_mb)}
    </p>
  ) : null;

  const shown = notice === null ? null
    : notice.kind === "error" ? { kind: "error" as const, text: friendlyError(notice.error, lang) }
    : notice.kind === "upload" ? uploadNotice(notice.doc, lang)
    : notice;

  return (
    <div className="min-h-screen">
      <AppHeader active="admin">
        <LoginBox credentials={credentials} onChange={changeCredentials} />
      </AppHeader>

      <div className="mx-auto grid max-w-6xl gap-x-14 gap-y-10 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <main className="flex min-w-0 flex-col gap-6">
          <div className="flex flex-col gap-4">
            {applications.length > 1 && (
              <div className="w-full sm:w-64"><ApplicationSelect applications={applications} value={appId} onChange={setAppId} /></div>
            )}
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-0 flex-1">
                {app ? (
                  <CollectionTitle key={app.id} name={app.name} canRename={Boolean(credentials)} onRename={rename}
                    unnamed={unnamed && !firstUpload} />
                ) : (
                  <h1 className="font-serif text-[2.25rem] font-semibold leading-tight text-ink">{t.documents}</h1>
                )}
              </div>
              {credentials && appId && (
                <button type="button" onClick={() => void refresh()}
                  className="flex h-10 items-center gap-1.5 rounded-sm border border-line-strong px-3 text-sm font-medium text-ink hover:border-brand">
                  <Icon name="refresh" size={16} />
                  {t.reload}
                </button>
              )}
            </div>
          </div>

          {!credentials && (
            <p className="rounded-sm border border-line bg-surface px-4 py-3 text-sm leading-relaxed text-muted">{t.adminNeedsLogin}</p>
          )}

          {shown && (
            <div role={shown.kind === "error" ? "alert" : "status"}
              className={`rounded-sm border px-4 py-3 text-sm ${
                shown.kind === "ok" ? "border-ok-line bg-ok-bg text-ok" : "border-danger-line bg-danger-bg text-danger"
              }`}>
              {shown.text}
            </div>
          )}

          {credentials && !appId && applications.length === 0 && (
            <p className="rounded-sm border border-line bg-surface px-4 py-3 text-sm text-muted">{t.noEditableApps}</p>
          )}

          {firstUpload && app ? (
            <section className="flex flex-col gap-5 rounded-md border border-line bg-surface p-5 sm:p-6">
              <div>
                <h2 className="font-serif text-xl font-semibold text-ink">{t.firstUploadTitle}</h2>
                <p className="mt-1.5 max-w-[34rem] text-sm leading-relaxed text-muted">{t.firstUploadIntro}</p>
              </div>
              <form onSubmit={(e) => void saveFirstName(e)} className="flex max-w-lg flex-col gap-1.5">
                <label htmlFor="first-name" className="text-sm font-medium text-ink">{t.collectionNameLabel}</label>
                <div className="flex gap-2">
                  <input
                    id="first-name"
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    maxLength={200}
                    placeholder={t.namePlaceholder}
                    className="h-11 min-w-0 flex-1 rounded-sm border border-line-strong bg-bg px-3 font-serif text-base text-ink placeholder:text-muted focus:border-brand focus:outline-none"
                  />
                  <button type="submit" disabled={!firstName.trim() || firstName.trim() === app.name}
                    className="h-11 shrink-0 rounded-sm border border-line-strong px-4 text-sm font-semibold text-ink hover:border-brand disabled:opacity-40">
                    {t.saveName}
                  </button>
                </div>
                {unnamed && credentials?.kind === "token" && (
                  <p className="text-xs leading-relaxed text-muted">{t.nameLater(defaultCollectionName(credentials.email))}</p>
                )}
              </form>
              <div className="flex flex-col gap-2">
                <UploadBox disabled={!appId || !credentials} onUpload={upload} />
                {quota}
              </div>
            </section>
          ) : (
            <>
              <div className="flex flex-col gap-2">
                <UploadBox disabled={!appId || !credentials} onUpload={upload} />
                {quota}
              </div>
              {credentials && <DocumentTable documents={documents} onDelete={(d) => void remove(d)} />}
            </>
          )}
          {isAdmin && <CreateApplicationForm onCreate={create} />}
        </main>

        <aside className="flex min-w-0 flex-col gap-4">
          <h2 className="font-serif text-xl font-semibold text-ink">{t.recentSessions}</h2>
          <SessionList sessions={sessions} selectedId={openSession?.id ?? null} onSelect={(id) => void selectSession(id)} />
          {openSession && (
            <div className="mt-2 flex flex-col gap-5 rounded-md border border-line bg-surface p-4">
              {openSession.messages.map((m) => (
                <MessageBubble key={m.id} compact message={{
                  id: m.id, role: m.role, content: m.content, sources: m.sources, abstained: m.abstain_reason !== null,
                }} />
              ))}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
