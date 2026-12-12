"""
MỤC ĐÍCH: tự đăng ký (REGISTRATION_ENABLED=true) — mỗi người 1 bộ tài liệu RIÊNG TƯ + giới hạn.

Kiểm tra:
  - đăng ký -> có token ngay, là editor của đúng 1 bộ mới, bộ đó riêng tư
  - người khác (khách, user khác) không thấy / không chat / không upload vào bộ đó
  - tắt đăng ký, trùng email, mật khẩu yếu, email sai, đủ số tài khoản/ngày
  - giới hạn số file + dung lượng mỗi bộ (superadmin không bị giới hạn)
"""
import uuid
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from app.core.config import Settings
from app.db.session import SessionLocal
from app.models import Application, ApplicationMember, User
from app.repositories import user_repository as user_repo
from tests.test_auth_api import API, ADMIN_KEY, PASSWORD, client, settings  # noqa: F401  (fixture)


@pytest.fixture
def reg(settings: Settings) -> Iterator[dict]:   # noqa: F811
    """Bật đăng ký; ghi lại email đã tạo để dọn sạch user + bộ tài liệu của họ sau test."""
    settings.registration_enabled = True
    settings.registration_max_per_day = 100_000
    settings.user_max_documents = 2
    settings.user_max_storage_mb = 1
    state = {"tag": uuid.uuid4().hex[:6], "emails": []}
    yield state
    with SessionLocal() as db:
        users = list(db.scalars(select(User).where(User.email.in_(state["emails"]))))
        ids = [u.id for u in users]
        if ids:
            app_ids = list(db.scalars(select(ApplicationMember.application_id).where(ApplicationMember.user_id.in_(ids))))
            db.execute(delete(Application).where(Application.id.in_(app_ids)))
            db.execute(delete(User).where(User.id.in_(ids)))
        db.commit()


def _register(client: TestClient, reg: dict, who: str, **extra):   # noqa: F811
    email = f"{who}-{reg['tag']}@test.local"
    reg["emails"].append(email)
    return client.post(f"{API}/auth/register", json={"email": email, "password": PASSWORD, **extra})


def _auth(r) -> dict[str, str]:
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


def _upload(client: TestClient, headers: dict, app_id: str, name: str, body: bytes):   # noqa: F811
    return client.post(f"{API}/documents/upload", headers=headers, data={"application_id": app_id},
                       files={"file": (name, body, "text/plain")})


def test_options_reports_registration(client: TestClient, reg: dict) -> None:   # noqa: F811
    body = client.get(f"{API}/auth/options").json()
    assert body["registration_enabled"] is True
    assert body["max_documents"] == 2 and body["max_storage_mb"] == 1


def test_register_creates_private_collection_owned_by_user(client: TestClient, reg: dict) -> None:   # noqa: F811
    r = _register(client, reg, "alice", name="Alice papers")
    assert r.status_code == 201, r.text
    app_id = r.json()["application_id"]
    assert app_id.startswith("u-")

    me = client.get(f"{API}/auth/me", headers=_auth(r)).json()
    assert me["is_superadmin"] is False
    assert me["memberships"] == [{"application_id": app_id, "role": "editor"}]

    apps = client.get(f"{API}/applications", headers=_auth(r)).json()
    mine = [a for a in apps if a["id"] == app_id]
    assert mine and mine[0]["is_public"] is False and mine[0]["name"] == "Alice papers"
    assert _upload(client, _auth(r), app_id, "a.txt", b"Alice studies graph neural networks.").status_code == 201


def test_other_people_cannot_see_or_use_the_collection(client: TestClient, reg: dict) -> None:   # noqa: F811
    alice = _register(client, reg, "alice")
    bob = _register(client, reg, "bob")
    app_id = alice.json()["application_id"]

    assert app_id not in {a["id"] for a in client.get(f"{API}/applications").json()}
    assert app_id not in {a["id"] for a in client.get(f"{API}/applications", headers=_auth(bob)).json()}
    chat = {"application_id": app_id, "query": "What does Alice study?"}
    assert client.post(f"{API}/chat", json=chat).status_code == 401
    assert client.post(f"{API}/chat", headers=_auth(bob), json=chat).status_code == 404
    assert _upload(client, _auth(bob), app_id, "x.txt", b"sneaky").status_code == 404
    r = client.get(f"{API}/documents", headers=_auth(bob), params={"application_id": app_id})
    assert r.status_code == 404


def test_registration_closed_when_disabled(client: TestClient, reg: dict, settings: Settings) -> None:   # noqa: F811
    settings.registration_enabled = False
    assert _register(client, reg, "carol").status_code == 403
    assert client.get(f"{API}/auth/options").json()["registration_enabled"] is False


def test_duplicate_weak_and_invalid_input(client: TestClient, reg: dict) -> None:   # noqa: F811
    assert _register(client, reg, "dave").status_code == 201
    assert _register(client, reg, "dave").status_code == 409
    email = f"eve-{reg['tag']}@test.local"
    reg["emails"].append(email)
    assert client.post(f"{API}/auth/register", json={"email": email, "password": "short"}).status_code == 422
    assert client.post(f"{API}/auth/register", json={"email": "not-an-email", "password": PASSWORD}).status_code == 422


def test_daily_registration_cap(client: TestClient, reg: dict, settings: Settings) -> None:   # noqa: F811
    from datetime import datetime, timedelta, timezone
    with SessionLocal() as db:
        recent = user_repo.count_registered_since(db, datetime.now(timezone.utc) - timedelta(days=1))
    settings.registration_max_per_day = recent + 1
    assert _register(client, reg, "frank").status_code == 201
    assert _register(client, reg, "grace").status_code == 403


def test_upload_quota_for_regular_users(client: TestClient, reg: dict) -> None:   # noqa: F811
    r = _register(client, reg, "heidi")
    h, app_id = _auth(r), r.json()["application_id"]
    assert _upload(client, h, app_id, "1.txt", b"Heidi wrote the first note about RAG.").status_code == 201
    assert _upload(client, h, app_id, "2.txt", b"Heidi wrote a second note about retrieval.").status_code == 201
    third = _upload(client, h, app_id, "3.txt", b"Heidi wrote a third note about rerankers.")
    assert third.status_code == 413
    # superadmin (X-API-Key) không bị giới hạn
    assert _upload(client, {"X-API-Key": ADMIN_KEY}, app_id, "4.txt", b"Admin adds one more note.").status_code == 201


def test_upload_storage_quota(client: TestClient, reg: dict) -> None:   # noqa: F811
    r = _register(client, reg, "ivan")
    big = b"word " * (220 * 1024)   # ~1.1 MB > 1 MB của bộ
    assert _upload(client, _auth(r), r.json()["application_id"], "big.txt", big).status_code == 413


def test_register_without_name_then_rename_on_first_upload(client: TestClient, reg: dict) -> None:   # noqa: F811
    r = _register(client, reg, "dora")
    assert r.status_code == 201, r.text
    app_id = r.json()["application_id"]
    renamed = client.patch(f"{API}/applications/{app_id}", headers=_auth(r), json={"name": "  Luận văn  "})
    assert renamed.status_code == 200, renamed.text
    assert renamed.json()["name"] == "Luận văn"
    assert client.patch(f"{API}/applications/{app_id}", headers=_auth(r), json={"name": ""}).status_code == 422


def test_only_editors_can_rename(client: TestClient, reg: dict) -> None:   # noqa: F811
    owner = _register(client, reg, "erin")
    other = _register(client, reg, "fred")
    app_id = owner.json()["application_id"]
    assert client.patch(f"{API}/applications/{app_id}", json={"name": "x"}).status_code == 401
    assert client.patch(f"{API}/applications/{app_id}", headers=_auth(other), json={"name": "x"}).status_code == 404
    assert client.patch(f"{API}/applications/{app_id}", headers={"X-API-Key": ADMIN_KEY},
                        json={"name": "Admin đổi"}).status_code == 200
