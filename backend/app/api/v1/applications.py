"""
Route /api/v1/applications (Phase 9). Route MỎNG: nhậ request -> gọi service -> trả schema.
"""

from fastapi import APIRouter, Depends, status

from app.api.deps import get_access, get_application_service, get_document_service
from app.models import DocumentStatus
from app.schemas.application import ApplicationCreate, ApplicationOut, ApplicationUpdate
from app.schemas.document import DocumentChoiceOut
from app.services.access import AccessControl

from app.services.application_service import ApplicationService
from app.services.document_service import DocumentService


router = APIRouter(prefix="/applications", tags=["applications"])


# Phase 12b: mỗi route gọi access.require_...() TRƯỚC khi làm gì khác
@router.post("", response_model=ApplicationOut, status_code=status.HTTP_201_CREATED)
def create_application(
    body: ApplicationCreate,
    service: ApplicationService = Depends(get_application_service),
    access: AccessControl = Depends(get_access),
):
    access.require_superadmin()
    return service.create(body.id, body.name, body.description, is_public=body.is_public)


@router.get("", response_model=list[ApplicationOut])
def list_application(
    service: ApplicationService = Depends(get_application_service),
    access: AccessControl = Depends(get_access),
):
    # khách: chỉ thấy app công khai; user: + app mình là thành viên; admin: tất cả
    return access.filter_visible(service.list())

@router.get("/{application_id}", response_model=ApplicationOut)
def get_application(
    application_id: str,
    service: ApplicationService = Depends(get_application_service),
    access: AccessControl = Depends(get_access),
):
    access.require_chat(application_id)
    return service.get(application_id)


@router.patch("/{application_id}", response_model=ApplicationOut)
def update_application(
    application_id: str,
    body: ApplicationUpdate,
    service: ApplicationService = Depends(get_application_service),
    access: AccessControl = Depends(get_access),
):
    # editor của bộ này (vd. người tự đăng ký với bộ riêng của mình) hoặc admin
    access.require_editor(application_id)
    return service.update(application_id, body.name, body.description)


# Giai đoạn 1: danh sách file để chọn "chỉ hỏi trong các file này" ở trang chat.
# Ai chat được với bộ này thì xem được tên file (khác GET /documents: cần editor, trả cả trạng thái, lỗi...).
# Chỉ file READY: file đang xử lý / lỗi chưa có chunk nên chọn vào cũng không tìm được gì.
@router.get("/{application_id}/documents", response_model=list[DocumentChoiceOut])
def list_application_documents(
    application_id: str,
    documents: DocumentService = Depends(get_document_service),
    access: AccessControl = Depends(get_access),
):
    access.require_chat(application_id)
    ready = [d for d in documents.list_documents(application_id) if d.status == DocumentStatus.READY]
    return sorted(ready, key=lambda d: d.filename.lower())
