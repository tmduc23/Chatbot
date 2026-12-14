// =====================================================================
// api.ts: CẦU NỐI DUY NHẤT giữa frontend (Next.js) và backend (FastAPI)
// =====================================================================
// Mục đích:
//   - Mọi lần giao diện cần dữ liệu đều đi qua file này. Component KHÔNG tự gọi fetch.
//   - Component chỉ cần viết:  await api.chat(appId, text, sessionId)
//     File này lo hết phần còn lại: ghép URL, thêm header, đóng gói dữ liệu, báo lỗi.
//
// Cấu trúc file (3 lớp):
//   1. Cấu hình    API_URL: địa chỉ backend (NEXT_PUBLIC_API_URL, mặc định localhost:8000)
//   2. Xử lý lỗi   ApiError: một kiểu lỗi chung (status + detail)
//                  parseDetail: lấy câu lỗi từ {"detail": ...} của FastAPI (chuỗi hoặc mảng 422)
//                  friendlyError: đổi mã lỗi thành câu tiếng Việt để hiện lên màn hình
//   3. Gửi request request<T>: hàm chung (đóng gói JSON/FormData, X-API-Key, 204, lỗi)
//                  api: 8 hàm, mỗi hàm ứng với 1 endpoint backend
//                    công khai: listApplications, chat, getSession          (page.tsx)
//                    cần key  : createApplication, listDocuments,
//                               uploadDocument, deleteDocument, listSessions (admin/page.tsx)
//
// Lưu ý:
//   - Trình duyệt gọi THẲNG backend, nên CORS_ORIGINS trong .env phải có địa chỉ frontend.
//   - Admin key chỉ được truyền vào lúc gọi hàm (người dùng nhập ở trang admin),
//     KHÔNG bao giờ ghi cứng trong code hay trong biến NEXT_PUBLIC_*.
//   - Object trong JS/TS giống dict trong Python:
//       const obj = { query: "Dice bao nhiêu?" };
//       JSON.stringify(obj)  ->  '{"query":"Dice bao nhiêu?"}'   (chuỗi để gửi đi)
// =====================================================================

import type {
  Application, AuthOptions, ChatResponse, Credentials, DocumentChoice, DocumentItem, FeedbackBody, Me, RegisterResponse, SessionDetail,
  SessionSummary, TokenResponse,
} from "./types.ts";
import type { Lang } from "./i18n.ts";

// Mục đích: lấy địa chỉ backend, mặc định localhost:8000, và bỏ dấu / thừa ở cuối
// để khi ghép không ra "//api/v1".

export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;  // 0 = không có phản hồi (backend tắt, sai URL, bị CORS chặn)
  detail: string;  // thông báo gốc của backend

  requestId: string | null;  // Phase 12d: header X-Request-ID -> tìm đúng dòng log của request lỗi

  constructor(status: number, detail: string, requestId: string | null = null) {
    super(detail);
    this.name = "ApiError";
    this.status = status;
    this.detail = detail;
    this.requestId = requestId;
  }
}

// FastAPI trả {"detail": "..."} cho lỗi nghiệp vụ, nhưng lỗi validate (422) thì detail là 1 MẢNG:
// [{"loc": ["body", "query"], "msg": "String should have at least 1 character", ...}]
export function parseDetail(body: unknown, fallback: string): string {
  if (body && typeof body === "object" && "detail" in body) {
    const detail = (body as { detail: unknown }).detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const msgs = detail
        .map((d) => (d && typeof d === "object" && "msg" in d ? String((d as { msg: unknown }).msg) : ""))
        .filter(Boolean);
      if (msgs.length) return msgs.join("; ");
    }
  }
  return fallback;
}

// Câu cho người dùng (tiếng Việt mặc định, hoặc tiếng Anh). Chi tiết kỹ thuật (detail) vẫn giữ trong ApiError để xem ở Console.
export function friendlyError(err: unknown, lang: Lang = "vi"): string {
  if (err instanceof ApiError) {
    // Phase 12d: lỗi phía server -> kèm mã để tra log: docker compose logs backend | grep <mã>
    const code = err.status >= 500 && err.requestId
      ? (lang === "vi" ? ` (mã lỗi: ${err.requestId})` : ` (error id: ${err.requestId})`)
      : "";
    return (lang === "vi" ? describeVi(err) : describeEn(err)) + code;
  }
  return lang === "vi"
    ? "Có lỗi không mong muốn. Xem Console (F12) để biết chi tiết."
    : "Something unexpected went wrong. Open the console (F12) for details.";
}

const retrySeconds = (detail: string) => /(\d+) seconds?/.exec(detail)?.[1];

function describeVi(err: ApiError): string {
  switch (err.status) {
    case 0: return "Không kết nối được backend. Kiểm tra `docker compose ps` xem backend có đang chạy không.";
    // Phase 12b: 401 = "bạn là ai?" (chưa đăng nhập / token hết hạn / sai key), 403 = "không đủ quyền"
    case 401:
      if (/invalid email or password/i.test(err.detail)) {
        return "Sai email hoặc mật khẩu. Chưa có tài khoản? Bấm “Chưa có tài khoản? Tạo mới”.";
      }
      return "Cần đăng nhập (hoặc phiên đăng nhập đã hết hạn, hoặc sai Admin API key).";
    case 403:
      if (/registration limit/i.test(err.detail)) return "Hôm nay đã đủ số tài khoản mới. Bạn quay lại vào ngày mai nhé.";
      if (/registration/i.test(err.detail)) return "Hiện chưa mở đăng ký tài khoản mới.";
      return "Tài khoản này không đủ quyền làm việc này.";
    case 404: return "Không tìm thấy (application, tài liệu hoặc phiên chat đã bị xoá?).";
    case 409: return `Bị trùng: ${err.detail}`;
    case 413: {
      const files = /max (\d+)\)/.exec(err.detail);
      if (/already has/i.test(err.detail)) return `Bộ tài liệu đã đủ ${files?.[1] ?? ""} file. Xoá bớt file cũ để tải thêm.`;
      if (/storage limit/i.test(err.detail)) return "Bộ tài liệu đã hết dung lượng. Xoá bớt file cũ để tải thêm.";
      return "File quá lớn.";
    }
    case 415: return "Loại file không hỗ trợ. Chỉ nhận PDF, DOCX, TXT, MD.";
    case 422: return `Dữ liệu không hợp lệ: ${err.detail}`;
    // Phase 12c: backend gửi "Too many requests. Try again in 42 seconds." -> lấy số giây ra
    case 429: {
      const seconds = retrySeconds(err.detail);
      return `Bạn gửi hơi nhanh. Đợi ${seconds ? `${seconds} giây` : "một lát"} rồi thử lại nhé.`;
    }
    case 503: return "Dịch vụ AI đang bận hoặc hết quota. Thử lại sau ít phút.";
    default: return `Lỗi ${err.status}: ${err.detail}`;
  }
}

function describeEn(err: ApiError): string {
  switch (err.status) {
    case 0: return "Can't reach the backend. Check that it is running (`docker compose ps`).";
    case 401:
      if (/invalid email or password/i.test(err.detail)) {
        return "Wrong email or password. No account yet? Choose “No account yet? Create one”.";
      }
      return "Please log in (your session may have expired, or the admin API key is wrong).";
    case 403:
      if (/registration limit/i.test(err.detail)) return "Today's sign-up limit has been reached. Please come back tomorrow.";
      if (/registration/i.test(err.detail)) return "Sign-up is not open right now.";
      return "This account doesn't have permission for that.";
    case 404: return "Not found (was the collection, document or chat deleted?).";
    case 409: return `Duplicate: ${err.detail}`;
    case 413: {
      const files = /max (\d+)\)/.exec(err.detail);
      if (/already has/i.test(err.detail)) return `This collection already holds ${files?.[1] ?? "the maximum number of"} files. Delete one to upload more.`;
      if (/storage limit/i.test(err.detail)) return "This collection is out of storage. Delete a file to upload more.";
      return "The file is too large.";
    }
    case 415: return "Unsupported file type. Only PDF, DOCX, TXT and MD are accepted.";
    case 422: return `Invalid input: ${err.detail}`;
    case 429: {
      const seconds = retrySeconds(err.detail);
      return `You're sending questions a bit fast. Try again in ${seconds ? `${seconds} seconds` : "a moment"}.`;
    }
    case 503: return "The AI service is busy or out of quota. Try again in a few minutes.";
    default: return `Error ${err.status}: ${err.detail}`;
  }
}

// gom các request vào 1 tham số
type RequestOptions = {
  method?: string;          // ? = NotRequired
  body?: unknown;          // object -> gửi JSON; FormData -> gửi multipart (upload file)
  auth?: Credentials;      // Phase 12b: token đăng nhập (Bearer) hoặc X-API-Key
};

// Đăng nhập bằng email -> "Authorization: Bearer <token>"; dùng key -> "X-API-Key: <key>"
export function authHeaders(auth: Credentials | undefined): Record<string, string> {
  if (!auth) return {};
  if (auth.kind === "token") return { Authorization: `Bearer ${auth.token}` };
  return { "X-API-Key": auth.key };
}


export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = authHeaders(options.auth);
  let body: BodyInit | undefined;
  // Đóng gói dữ liệu trước khi gửi
  if (options.body instanceof FormData) {          
    body = options.body; // KHÔNG tự đặt Content-Type: trình duyệt tự thêm boundary cho multipart
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";   // ghi nhãn nội dung là JSON
    body = JSON.stringify(options.body);            // đổi object thành chuỗi có chữ
  }

  // Gửi thư đi
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/v1${path}`, { method: options.method ?? "GET", headers, body });
  } catch {
    // fetch chỉ ném lỗi khi KHÔNG có phản hồi: backend tắt, sai URL, bị CORS chặn
    throw new ApiError(0, "Network error");
  }

  // Kiểm tra thư
  if (response.status === 204) return undefined as T; // DELETE thành công: không có body

  // Đọc nội dung thư
  // Nội dung là JSON -> object
  // Không phải JSON -> data thành null
  const data: unknown = await response.json().catch(() => null);

  // Mã (200-299) ->  trả dữ liệu (câu trả lời chat)
  // Mã lỗi (404, 422, 503) -> ApiError(mã, câu lỗi)
  if (!response.ok) {
    throw new ApiError(response.status, parseDetail(data, response.statusText), response.headers.get("X-Request-ID"));
  }
  return data as T;
}

const q = encodeURIComponent;         // gán hàm vào biến

// Thân request của /chat và /chat/stream. Không chọn file -> không gửi document_ids (backend: min 1 phần tử)
export function chatBody(applicationId: string, query: string, sessionId: string | null, documentIds?: string[] | null) {
  return {
    application_id: applicationId,
    query,
    session_id: sessionId,
    ...(documentIds && documentIds.length > 0 ? { document_ids: documentIds } : {}),
  };
}

export const api = {
  // ---- đăng nhập (Phase 12b) ----
  login: (email: string, password: string) =>
    request<TokenResponse>("/auth/login", { method: "POST", body: { email, password } }),
  // Không hỏi tên bộ tài liệu lúc đăng ký: người dùng đặt tên khi tải file đầu tiên (updateApplication)
  register: (email: string, password: string) =>
    request<RegisterResponse>("/auth/register", { method: "POST", body: { email, password } }),
  authOptions: () => request<AuthOptions>("/auth/options"),
  me: (auth: Credentials) => request<Me>("/auth/me", { auth }),

  // ---- app công khai: ai cũng gọi được; app riêng tư: cần đăng nhập (auth) ----
  listApplications: (auth?: Credentials) => request<Application[]>("/applications", { auth }),  // lấy danh sách application

  // Gửi câu hỏi, kết quả là ChatResponse
  // documentIds: null/[] = hỏi cả bộ; [id...] = chỉ tìm trong các file này (tối đa 10)
  chat: (applicationId: string, query: string, sessionId: string | null, auth?: Credentials, documentIds?: string[] | null) =>
    request<ChatResponse>("/chat", {
      method: "POST",
      body: chatBody(applicationId, query, sessionId, documentIds),
      auth,
    }),

  // Giai đoạn 1: danh sách file để chọn khi hỏi (ai chat được bộ này thì xem được)
  listDocumentChoices: (applicationId: string, auth?: Credentials) =>
    request<DocumentChoice[]>(`/applications/${q(applicationId)}/documents`, { auth }),

  // Giai đoạn 1: chấm Đúng / Sai cho 1 câu trả lời; chấm lại = ghi đè
  setFeedback: (applicationId: string, messageId: string, body: FeedbackBody, auth?: Credentials) =>
    request<FeedbackBody & { message_id: string }>(
      `/chat/messages/${q(messageId)}/feedback?application_id=${q(applicationId)}`,
      { method: "PUT", body, auth },
    ),

  // mở lại phiên chat
  getSession: (applicationId: string, sessionId: string, auth?: Credentials) =>
    request<SessionDetail>(`/chat/sessions/${q(sessionId)}?application_id=${q(applicationId)}`, { auth }),

  // ---- quản trị: editor của application, superadmin, hoặc X-API-Key ----
  createApplication: (auth: Credentials, body: { id: string; name: string; description: string | null }) =>
    request<Application>("/applications", { method: "POST", body, auth }),

  updateApplication: (auth: Credentials, applicationId: string, body: { name?: string; description?: string }) =>
    request<Application>(`/applications/${q(applicationId)}`, { method: "PATCH", body, auth }),

  listDocuments: (auth: Credentials, applicationId: string) =>
    request<DocumentItem[]>(`/documents?application_id=${q(applicationId)}`, { auth }),

  uploadDocument: (auth: Credentials, applicationId: string, file: File) => {
    const form = new FormData();
    form.append("application_id", applicationId); // tên ô phải khớp Form(...) / File(...) ở backend
    form.append("file", file);
    return request<DocumentItem>("/documents/upload", { method: "POST", body: form, auth });
  },

  deleteDocument: (auth: Credentials, applicationId: string, documentId: string) =>
    request<void>(`/documents/${q(documentId)}?application_id=${q(applicationId)}`, { method: "DELETE", auth }),

  listSessions: (auth: Credentials, applicationId: string, limit = 20) =>
    request<SessionSummary[]>(`/chat/sessions?application_id=${q(applicationId)}&limit=${limit}`, { auth }),
};

// ---- Streaming (POST /chat/stream, Server-Sent Events) ----
// onDelta nhận từng đoạn chữ LLM đang viết (bản nháp). Promise trả về ChatResponse chính thức (sự kiện "done").
// Backend cũ chưa có /chat/stream (404/405) -> tự quay về POST /chat thường.
export async function chatStream(
  applicationId: string, query: string, sessionId: string | null, auth: Credentials | undefined,
  onDelta: (text: string) => void,
  documentIds?: string[] | null,
): Promise<ChatResponse> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api/v1/chat/stream`, {
      method: "POST",
      headers: { ...authHeaders(auth), "Content-Type": "application/json", Accept: "text/event-stream" },
      body: JSON.stringify(chatBody(applicationId, query, sessionId, documentIds)),
    });
  } catch {
    throw new ApiError(0, "Network error");
  }
  if (response.status === 404 || response.status === 405) return api.chat(applicationId, query, sessionId, auth, documentIds);
  if (!response.ok || !response.body) {
    const data: unknown = await response.json().catch(() => null);
    throw new ApiError(response.status, parseDetail(data, response.statusText), response.headers.get("X-Request-ID"));
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let end: number;
    while ((end = buffer.indexOf("\n\n")) !== -1) {
      const event = parseSseEvent(buffer.slice(0, end));
      buffer = buffer.slice(end + 2);
      if (!event) continue;
      if (event.kind === "delta") onDelta(String((event.data as { text?: unknown }).text ?? ""));
      else if (event.kind === "done") return event.data as ChatResponse;
      else if (event.kind === "error") {
        const e = event.data as { status?: number; detail?: string };
        throw new ApiError(e.status ?? 500, e.detail ?? "Stream error");
      }
    }
  }
  throw new ApiError(0, "Stream ended without a result");
}

// "event: delta\ndata: {...}" -> { kind: "delta", data: {...} }. Dòng bắt đầu bằng ":" là comment -> bỏ.
export function parseSseEvent(block: string): { kind: string; data: unknown } | null {
  let kind = "message";
  const data: string[] = [];
  for (const line of block.replace(/\r/g, "").split("\n")) {
    if (line.startsWith(":") || !line) continue;
    if (line.startsWith("event:")) kind = line.slice(6).trim();
    else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
  }
  if (data.length === 0) return null;
  try {
    return { kind, data: JSON.parse(data.join("\n")) };
  } catch {
    return null;
  }
}
