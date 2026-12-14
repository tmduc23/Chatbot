"""
MỤC ĐÍCH: Biến đánh giá Đúng / Sai của người dùng thành bộ câu hỏi đánh giá (giai đoạn 1 của spec).

    python scripts/export_feedback.py --app qasper
        -> eval/feedback_qasper.json         câu hỏi hợp lệ, chạy được ngay:
                                               python scripts/evaluate_retrieval.py --app qasper --dataset eval/feedback_qasper.json
        -> eval/feedback_qasper.review.json  các câu bị chấm "Sai": cần người xem lại rồi mới đưa vào bộ đánh giá

Quy tắc:
  - "Đúng" + có trích dẫn  -> answerable=true, expected_texts = đầu đoạn chunk đã được trích,
                              expected_documents = tên các file đó
  - "Đúng" + từ chối        -> answerable=false (hệ thống từ chối là đúng)
  - "Sai" (mọi lý do)        -> không tự đoán đáp án đúng: ghi vào file .review.json kèm lý do và ghi chú
  - Câu hỏi trùng nhau chỉ giữ 1 lần (lần đánh giá mới nhất thắng).
"""
import argparse
import json
import re
from pathlib import Path

EXCERPT_CHARS = 160     # đủ dài để chỉ khớp đúng chunk đó, đủ ngắn để không vắt qua 2 chunk khi nạp lại


def _excerpt(text: str | None) -> str | None:
    if not text:
        return None
    clean = re.sub(r"\s+", " ", text).strip()
    return clean[:EXCERPT_CHARS].rsplit(" ", 1)[0] if len(clean) > EXCERPT_CHARS else clean


def to_dataset(rows, app_id: str) -> tuple[list[dict], list[dict]]:
    """rows: chat_repository.FeedbackRow (cũ -> mới). Trả (câu hỏi đánh giá, danh sách cần xem lại)."""
    cases: dict[str, dict] = {}
    review: list[dict] = []
    for row in rows:
        if not row.question:
            continue
        key = row.question.strip().casefold()
        if row.rating == "down":
            cases.pop(key, None)
            review.append({"question": row.question, "answer": row.answer, "reason": row.reason,
                           "comment": row.comment, "abstained": row.abstained,
                           "sources": [s.get("filename") for s in row.sources],
                           "rated_at": row.created_at.isoformat()})
            continue
        if row.abstained:
            case = {"question": row.question, "answerable": False}
        else:
            texts = [t for t in (_excerpt(s.get("text")) for s in row.sources) if t]
            if not texts:
                continue   # tin nhắn cũ chưa lưu đoạn trích: không biết chunk nào đúng
            case = {"question": row.question, "answerable": True, "expected_texts": texts,
                    "expected_documents": sorted({s["filename"] for s in row.sources if s.get("filename")})}
        cases[key] = {**case, "tags": ["feedback", app_id]}
    out = [{"id": f"fb{i:03d}", **c} for i, c in enumerate(cases.values(), start=1)]
    return out, review


def main() -> None:
    from app.db.session import SessionLocal
    from app.repositories import chat_repository as chat_repo

    parser = argparse.ArgumentParser(description="Export user feedback as an evaluation dataset")
    parser.add_argument("--app", required=True)
    parser.add_argument("--out", type=Path, help="Mặc định eval/feedback_<app>.json")
    args = parser.parse_args()
    out = args.out or Path(f"eval/feedback_{args.app}.json")

    with SessionLocal() as db:
        cases, review = to_dataset(chat_repo.list_feedback(db, args.app), args.app)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(cases, ensure_ascii=False, indent=2), encoding="utf-8")
    review_path = out.with_suffix(".review.json")
    review_path.write_text(json.dumps(review, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"{len(cases)} câu hỏi đánh giá -> {out}")
    print(f"{len(review)} câu bị chấm Sai, cần xem lại -> {review_path}")


if __name__ == "__main__":
    main()
