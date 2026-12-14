"""
Route /api/v1/chat
"""

import json
import logging
import queue
import threading
import uuid
from collections.abc import Iterator

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse

from app.api.deps import (
    RateLimit, build_chat_service, get_access, get_chat_service, get_embedder, get_llm_provider,
    get_reranker_provider,
)
from app.api.errors import UPSTREAM_ERRORS, UPSTREAM_MESSAGE, status_for
from app.core.config import Settings, get_settings
from app.core.exceptions import AppError
from app.db.session import SessionLocal
from app.rag.embeddings import EmbeddingProvider
from app.rag.llm import LLMProvider
from app.rag.reranking import Reranker
from app.schemas.chat import (
    ChatMetadata, ChatRequest, ChatResponse, FeedbackOut, FeedbackRequest, SessionDetailOut, SessionSummaryOut,
)
from app.services.access import AccessControl
from app.services.chat_service import ChatService, ChatTurn

logger = logging.getLogger(__name__)


router = APIRouter(prefix="/chat", tags=["chat"])


# Phase 12c: mỗi người tối đa RATE_LIMIT_CHAT_PER_MINUTE / _PER_DAY câu hỏi -> quá thì 429
@router.post("", response_model=ChatResponse, dependencies=[Depends(RateLimit("chat"))])
def chat(
    body: ChatRequest,
    service: ChatService = Depends(get_chat_service),
    access: AccessControl = Depends(get_access),
):
    access.require_chat(body.application_id)
    # Phase 12b: phiên chat mới gắn với user đang đăng nhập (khách: None).
    # Tiếp tục phiên của NGƯỜI KHÁC -> 404 như phiên không tồn tại.
    turn = service.chat(body.application_id, body.query, body.session_id, body.document_ids,
                        user_id=access.principal.user_id)
    return _to_response(turn)


def _to_response(turn: ChatTurn) -> ChatResponse:
    a = turn.answer   # Phase 12c: AnswerSnapshot (có thể lấy từ cache)
    return ChatResponse(
        session_id=turn.session_id,
        message_id=turn.message_id,
        answer=a.answer,
        sources=a.sources,
        abstained=a.abstained,
        metadata=ChatMetadata(
            retrieval_count=a.retrieval_count,
            reranked_count=a.reranked_count,
            relevant_count=a.relevant_count,
            abstain_reason=a.abstain_reason,
            standalone_question=turn.standalone_question,
            latency_ms=round(turn.total_ms, 1),
            cached=a.cached,
        ),
    )


# Streaming (Server-Sent Events): cùng nghiệp vụ với POST /chat, nhưng gửi dần từng đoạn chữ.
#   event: delta  data: {"text": "..."}         bản nháp LLM đang viết (chưa kiểm tra trích dẫn)
#   event: done   data: <ChatResponse>           kết quả chính thức, thay hẳn bản nháp
#   event: error  data: {"status": 503, "detail": "..."}
# Quyền và rate limit kiểm tra TRƯỚC khi mở stream -> lỗi đó vẫn là HTTP 401/403/429 bình thường.
# Việc RAG chạy trong 1 thread với DB session RIÊNG: session của request có thể đã đóng khi stream còn chạy.
@router.post("/stream", dependencies=[Depends(RateLimit("chat"))])
def chat_stream(
    body: ChatRequest,
    access: AccessControl = Depends(get_access),
    settings: Settings = Depends(get_settings),
    embedder: EmbeddingProvider = Depends(get_embedder),
    reranker: Reranker = Depends(get_reranker_provider),
    llm: LLMProvider = Depends(get_llm_provider),
):
    access.require_chat(body.application_id)
    user_id = access.principal.user_id
    events: queue.Queue = queue.Queue()

    def work() -> None:
        db = SessionLocal()
        try:
            service = build_chat_service(db, settings, embedder, reranker, llm)
            turn = service.chat(body.application_id, body.query, body.session_id, body.document_ids,
                                user_id=user_id, on_delta=lambda text: events.put(("delta", {"text": text})))
            events.put(("done", _to_response(turn).model_dump(mode="json")))
        except UPSTREAM_ERRORS as exc:
            logger.warning("upstream error on chat stream: %s", exc)
            events.put(("error", {"status": 503, "detail": UPSTREAM_MESSAGE}))
        except AppError as exc:
            events.put(("error", {"status": status_for(exc), "detail": str(exc)}))
        except Exception:
            logger.exception("unhandled error on chat stream")
            events.put(("error", {"status": 500, "detail": "Internal server error"}))
        finally:
            db.close()
            events.put(None)

    def sse() -> Iterator[str]:
        threading.Thread(target=work, daemon=True).start()
        yield ": open\n\n"   # comment SSE: proxy/trình duyệt nhận header ngay, không chờ chữ đầu tiên
        while (item := events.get()) is not None:
            kind, data = item
            yield f"event: {kind}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"

    return StreamingResponse(sse(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"})


# Liệt kê MỌI phiên chat = đọc được hội thoại của người khác -> chỉ editor của application / admin
@router.get("/sessions", response_model=list[SessionSummaryOut])
def list_sessions(
    application_id: str = Query(...),
    limit: int = Query(50, ge=1, le=200),
    service: ChatService = Depends(get_chat_service),
    access: AccessControl = Depends(get_access),
):
    access.require_editor(application_id)
    return service.list_sessions(application_id, limit)


# Xem 1 phiên chat. Phiên của khách: ai có session_id (UUID ngẫu nhiên, không đoán được) thì xem được,
# giống "link chia sẻ". Phiên của user đã đăng nhập (Phase 12b): chỉ chủ phiên, editor, admin.
@router.get("/sessions/{session_id}", response_model=SessionDetailOut)
def get_session(
    session_id: uuid.UUID,
    application_id: str = Query(...),
    service: ChatService = Depends(get_chat_service),
    access: AccessControl = Depends(get_access),
):
    access.require_chat(application_id)
    session, messages = service.get_session(application_id, session_id, can_read=access.can_read_session)
    return SessionDetailOut(id=session.id, application_id=session.application_id,
                            created_at=session.created_at, messages=messages)


# Giai đoạn 1: đánh giá Đúng / Sai cho 1 câu trả lời. Ai đọc được phiên chat thì đánh giá được
# (khách: phiên khách; user: phiên của mình; editor: mọi phiên). Bấm lại = ghi đè, nên không cần rate limit riêng.
@router.put("/messages/{message_id}/feedback", response_model=FeedbackOut)
def set_feedback(
    message_id: uuid.UUID,
    body: FeedbackRequest,
    application_id: str = Query(...),
    service: ChatService = Depends(get_chat_service),
    access: AccessControl = Depends(get_access),
):
    access.require_chat(application_id)
    return service.set_feedback(application_id, message_id, body.rating, body.reason, body.comment,
                                user_id=access.principal.user_id, can_read=access.can_read_session)
