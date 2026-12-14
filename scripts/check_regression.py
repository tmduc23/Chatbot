"""
MỤC ĐÍCH: Cổng chặn tụt chất lượng retrieval cho CI (giai đoạn 1 của spec).

So 1 file kết quả của evaluate_retrieval.py với mốc đã commit (eval/baselines/). Chỉ số nào tụt quá
--tolerance (mặc định 0.02 = 2 điểm phần trăm) ở bất kỳ chế độ nào -> thoát mã 1, CI đỏ.

    python scripts/check_regression.py eval/results/<lần chạy>.json --baseline eval/baselines/retrieval_squad_fake.json
    python scripts/check_regression.py eval/results/<lần chạy>.json --baseline ... --write-baseline   # cập nhật mốc

Cập nhật mốc khi CỐ Ý thay đổi retrieval (chunking, trọng số RRF...): chạy lại với --write-baseline, commit file
mốc cùng thay đổi đó, ghi lý do trong PR. Tăng điểm cũng nên cập nhật, để lần tụt sau bị bắt từ mốc mới.

Script không import app/: chạy được ở bất kỳ đâu chỉ cần Python.
"""
import argparse
import json
import sys
from pathlib import Path

METRICS = ("recall@5", "mrr@10", "ndcg@5")   # đúng 3 chỉ số spec yêu cầu theo dõi


def summarize(report: dict) -> dict[str, dict[str, float]]:
    """File kết quả đầy đủ -> {chế độ: {chỉ số: giá trị}} (chỉ các chỉ số theo dõi)."""
    out: dict[str, dict[str, float]] = {}
    for mode, data in report["modes"].items():
        metrics = data["metrics"]
        missing = [m for m in METRICS if metrics.get(m) is None]
        if missing:
            sys.exit(f"Chế độ {mode} thiếu {', '.join(missing)}: chạy evaluate_retrieval.py với -k 5 10")
        out[mode] = {m: round(float(metrics[m]), 4) for m in METRICS}
    return out


def compare(current: dict, baseline: dict, tolerance: float) -> tuple[list[str], list[str]]:
    """Trả (các dòng báo cáo, các dòng tụt quá ngưỡng)."""
    lines, drops = [], []
    for mode, base_metrics in baseline["modes"].items():
        cur_metrics = current.get(mode)
        if cur_metrics is None:
            drops.append(f"{mode}: không có trong lần chạy này")
            continue
        for name, base in base_metrics.items():
            cur = cur_metrics[name]
            delta = cur - base
            flag = "TỤT" if delta < -tolerance else ("tăng" if delta > tolerance else "ổn")
            line = f"{mode:<10} {name:<10} {base:6.3f} -> {cur:6.3f}  ({delta:+.3f})  {flag}"
            lines.append(line)
            if flag == "TỤT":
                drops.append(line)
    return lines, drops


def main() -> None:
    parser = argparse.ArgumentParser(description="Fail if retrieval metrics drop versus the committed baseline")
    parser.add_argument("result", type=Path, help="File .json do evaluate_retrieval.py ghi ra")
    parser.add_argument("--baseline", type=Path, required=True)
    parser.add_argument("--tolerance", type=float, default=0.02)
    parser.add_argument("--write-baseline", action="store_true", help="Ghi lần chạy này làm mốc mới")
    args = parser.parse_args()

    report = json.loads(args.result.read_text(encoding="utf-8"))
    current = summarize(report)

    if args.write_baseline:
        args.baseline.parent.mkdir(parents=True, exist_ok=True)
        args.baseline.write_text(json.dumps({
            "dataset": report.get("dataset"),
            "embedding": report.get("config", {}).get("embedding"),
            "created_at": report.get("created_at"),
            "modes": current,
        }, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        print(f"Đã ghi mốc mới -> {args.baseline}")
        return

    baseline = json.loads(args.baseline.read_text(encoding="utf-8"))
    base_sha = (baseline.get("dataset") or {}).get("sha256_12")
    cur_sha = (report.get("dataset") or {}).get("sha256_12")
    if base_sha and cur_sha and base_sha != cur_sha:
        sys.exit(f"Bộ câu hỏi đã đổi ({base_sha} -> {cur_sha}): so sánh không còn công bằng, hãy cập nhật mốc "
                 f"bằng --write-baseline")

    lines, drops = compare(current, baseline, args.tolerance)
    print(f"Ngưỡng: tụt quá {args.tolerance:.3f} là lỗi\n")
    print("\n".join(lines))
    if drops:
        print(f"\n✗ {len(drops)} chỉ số tụt quá ngưỡng:")
        print("\n".join(f"  {d}" for d in drops))
        sys.exit(1)
    print("\n✓ Không chỉ số nào tụt quá ngưỡng")


if __name__ == "__main__":
    main()
