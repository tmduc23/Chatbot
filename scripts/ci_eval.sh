#!/bin/sh
# MỤC ĐÍCH: Đánh giá retrieval không cần API key, dùng cho CI hằng đêm (giai đoạn 1 của spec).
#
# Nạp 6 bài SQuAD 2.0 (eval/squad/docs, đã commit) bằng embedding giả (băm từ, luôn ra cùng kết quả),
# chạy 70 câu có đáp án ở 3 chế độ vector / keyword / hybrid, rồi so với mốc eval/baselines/.
# Không đo chất lượng embedding thật: đo phần CODE (chunking, BM25, RRF, lọc theo app). Code đổi làm tụt
# Recall@5 / MRR@10 / nDCG@5 quá 2 điểm phần trăm -> CI đỏ.
#
# Chạy trong thư mục chứa app/ và scripts/ (container backend: /app), với DATABASE_URL trỏ tới database TRỐNG:
#   sh scripts/ci_eval.sh                  # so với mốc
#   sh scripts/ci_eval.sh --write-baseline # ghi mốc mới (sau khi cố ý thay đổi retrieval)
# Mọi cấu hình khác để mặc định (không có .env) -> kết quả khớp giữa máy dev và CI.
set -eu

export EMBEDDING_PROVIDER=fake
APP=ci-squad
OUT=${EVAL_OUT:-eval/results/ci}
BASELINE=eval/baselines/retrieval_squad_fake.json

alembic upgrade head
python scripts/ingest.py --app "$APP" --app-name "CI SQuAD" --show 0 eval/squad/docs/*.txt
python scripts/evaluate_retrieval.py --app "$APP" --dataset eval/dataset_squad.json --no-rerank \
    -k 1 3 5 10 --label ci --out "$OUT"
RESULT=$(ls -t "$OUT"/*-retrieval-ci.json | head -n 1)
python scripts/check_regression.py "$RESULT" --baseline "$BASELINE" "$@"
