"""
MỤC ĐÍCH: giai đoạn 1 của spec — đánh giá Đúng / Sai và danh sách file để chọn khi hỏi.

Kiểm tra:
  - ai đọc được phiên chat thì đánh giá được; bấm lại = ghi đè (1 câu trả lời = 1 đánh giá)
  - người không đọc được phiên (user khác, app khác, id lạ, tin nhắn của user) -> 404
  - "Đúng" thì bỏ lý do; lý do lạ -> 422
  - export: đánh giá "Đúng" thành câu hỏi hợp lệ của bộ đánh giá, "Sai" vào danh sách cần xem lại
  - GET /applications/{id}/documents: chỉ người chat được mới thấy, chỉ file READY, chỉ id + tên
"""
import json
import sys
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import func, select

from app.db.session import SessionLocal
from app.evaluation.dataset import load_dataset
from app.models import MessageFeedback
from app.repositories import chat_repository as chat_repo
from tests.test_auth_api import API, World, _chat, client, settings, world  # noqa: F401  (fixture)

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))   # để import scripts/ khi chạy trong container
from scripts.export_feedback import to_dataset  # noqa: E402


def _feedback(client: TestClient, headers: dict, app_id: str, message_id: str, **body):
    return client.put(f"{API}/chat/messages/{message_id}/feedback", headers=headers,
                      params={"application_id": app_id}, json=body)


def _count(message_id: str) -> int:
    with SessionLocal() as db:
        return db.scalar(select(func.count()).select_from(MessageFeedback)
                         .where(MessageFeedback.message_id == message_id))


def test_owner_rates_answer_and_second_click_overwrites(client: TestClient, world: World) -> None:
    viewer = world.headers(client, "viewer")
    turn = _chat(client, viewer, world.priv).json()
    r = _feedback(client, viewer, world.priv, turn["message_id"], rating="down", reason="wrong_source",
                  comment="  nguồn 1 không nói vậy  ")
    assert r.status_code == 200, r.text
    assert r.json() == {"message_id": turn["message_id"], "rating": "down", "reason": "wrong_source",
                        "comment": "nguồn 1 không nói vậy"}
    r = _feedback(client, viewer, world.priv, turn["message_id"], rating="up", reason="wrong_source")
    assert r.status_code == 200
    assert r.json()["rating"] == "up" and r.json()["reason"] is None   # "Đúng" thì không có lý do
    assert _count(turn["message_id"]) == 1


def test_guest_rates_answer_on_public_app(client: TestClient, world: World) -> None:
    turn = _chat(client, {}, world.pub).json()
    assert _feedback(client, {}, world.pub, turn["message_id"], rating="up").status_code == 200


def test_people_who_cannot_read_the_session_get_404(client: TestClient, world: World) -> None:
    viewer = world.headers(client, "viewer")
    turn = _chat(client, viewer, world.priv).json()
    msg = turn["message_id"]
    # editor (của priv) đọc được mọi phiên của priv -> được đánh giá; outsider: không thấy cả app
    assert _feedback(client, world.headers(client, "editor"), world.priv, msg, rating="up").status_code == 200
    assert _feedback(client, world.headers(client, "outsider"), world.priv, msg, rating="up").status_code == 404
    # đổi application_id sang app công khai: tin nhắn không thuộc app đó
    assert _feedback(client, viewer, world.pub, msg, rating="up").status_code == 404
    assert _feedback(client, viewer, world.priv, "00000000-0000-0000-0000-000000000000",
                     rating="up").status_code == 404


def test_reopened_session_shows_rating(client: TestClient, world: World) -> None:
    viewer = world.headers(client, "viewer")
    turn = _chat(client, viewer, world.priv).json()
    _feedback(client, viewer, world.priv, turn["message_id"], rating="down", reason="wrong_source")
    session = client.get(f"{API}/chat/sessions/{turn['session_id']}", headers=viewer,
                         params={"application_id": world.priv}).json()
    assert [m["rating"] for m in session["messages"]] == [None, "down"]


def test_user_messages_cannot_be_rated(client: TestClient, world: World) -> None:
    viewer = world.headers(client, "viewer")
    turn = _chat(client, viewer, world.priv).json()
    session = client.get(f"{API}/chat/sessions/{turn['session_id']}", headers=viewer,
                         params={"application_id": world.priv}).json()
    question = next(m for m in session["messages"] if m["role"] == "user")
    assert _feedback(client, viewer, world.priv, question["id"], rating="up").status_code == 404


def test_invalid_rating_or_reason_is_422(client: TestClient, world: World) -> None:
    turn = _chat(client, {}, world.pub).json()
    assert _feedback(client, {}, world.pub, turn["message_id"], rating="meh").status_code == 422
    assert _feedback(client, {}, world.pub, turn["message_id"], rating="down", reason="boring").status_code == 422
    assert _feedback(client, {}, world.pub, turn["message_id"], rating="down",
                     comment="x" * 1001).status_code == 422


def test_export_turns_ratings_into_eval_cases(client: TestClient, world: World, tmp_path: Path) -> None:
    viewer = world.headers(client, "viewer")
    good = _chat(client, viewer, world.priv).json()
    bad = client.post(f"{API}/chat", headers=viewer, json={"application_id": world.priv,
                                                            "query": "Where does Duc live?"}).json()
    _feedback(client, viewer, world.priv, good["message_id"], rating="up")
    _feedback(client, viewer, world.priv, bad["message_id"], rating="down", reason="should_answer")
    with SessionLocal() as db:
        cases, review = to_dataset(chat_repo.list_feedback(db, world.priv), world.priv)
    assert len(cases) == 1 and len(review) == 1
    case = cases[0]
    assert case["question"] == "What did Duc build?" and case["answerable"] is True
    assert case["expected_documents"] == ["cv.txt"] and case["expected_texts"]
    assert review[0]["reason"] == "should_answer" and review[0]["question"] == "Where does Duc live?"
    path = tmp_path / "feedback.json"
    path.write_text(json.dumps(cases), encoding="utf-8")
    assert len(load_dataset(path)) == 1          # đúng định dạng bộ đánh giá hiện có
    # cùng câu hỏi bị chấm Sai sau đó: lần mới nhất thắng, câu "Đúng" cũ bị bỏ khỏi bộ đánh giá
    again = _chat(client, viewer, world.priv).json()
    _feedback(client, viewer, world.priv, again["message_id"], rating="down", reason="wrong_answer")
    with SessionLocal() as db:
        cases, review = to_dataset(chat_repo.list_feedback(db, world.priv), world.priv)
    assert cases == [] and len(review) == 2


def test_document_choices_follow_chat_permissions(client: TestClient, world: World) -> None:
    r = client.get(f"{API}/applications/{world.pub}/documents")
    assert r.status_code == 200
    assert [set(d) for d in r.json()] == [{"id", "filename"}] and r.json()[0]["filename"] == "cv.txt"
    assert client.get(f"{API}/applications/{world.priv}/documents").status_code in (401, 404)
    assert client.get(f"{API}/applications/{world.priv}/documents",
                      headers=world.headers(client, "outsider")).status_code == 404
    r = client.get(f"{API}/applications/{world.priv}/documents", headers=world.headers(client, "viewer"))
    assert r.status_code == 200 and r.json()[0]["id"] == world.doc_id
