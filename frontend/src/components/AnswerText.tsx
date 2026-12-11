import { splitAnswer } from "@/lib/citations";
import { splitBold } from "@/lib/format";
import { useI18n } from "./I18nProvider";

type Props = {
  answer: string;
  validNumbers: Set<number>;             // số nguồn có trong danh sách sources
  activeNumber?: number | null;          // nguồn đang được chọn hoặc rê chuột -> số mũ sáng lên
  onCite?: (sourceNumber: number) => void;
  onHover?: (sourceNumber: number | null) => void;
  live?: boolean;                        // bản nháp đang stream: số mũ chỉ để nhìn, chưa bấm được
};

// Cùng 1 kiểu cho số mũ ở bản nháp và bản cuối -> hết stream không bị "nhảy" cỡ chữ
const SUP = "tabular font-sans text-[0.75em] font-bold leading-none";

// "activity [Source 2]" -> bỏ khoảng trắng trước số mũ để ² dính vào chữ như chú thích in
function tightParts(answer: string) {
  const parts = splitAnswer(answer);
  return parts.map((p, i) =>
    p.kind === "text" && parts[i + 1]?.kind === "cite" ? { ...p, text: p.text.replace(/\s+$/, "") } : p,
  );
}

// "Bạn ấy dùng **Docker** [Source 1]." -> "Bạn ấy dùng Docker¹" (Docker in đậm, ¹ bấm được, nối với ghi chú lề)
export function AnswerText({ answer, validNumbers, activeNumber = null, onCite, onHover, live = false }: Props) {
  const { t } = useI18n();
  return (
    <p className="whitespace-pre-wrap font-serif text-[1.0625rem] leading-[1.75] text-ink">
      {tightParts(answer).map((part, i) => {
        if (part.kind === "text") {
          return splitBold(part.text).map((run, j) =>
            run.bold ? <strong key={`${i}-${j}`} className="font-semibold">{run.text}</strong> : <span key={`${i}-${j}`}>{run.text}</span>,
          );
        }
        if (live) {
          return <sup key={i} className={`${SUP} px-[2px] text-brand`}>{part.number}</sup>;
        }
        if (!validNumbers.has(part.number)) return null; // backend đã lọc, đây chỉ là phòng hờ
        const active = activeNumber === part.number;
        return (
          <sup key={i} className={SUP}>
            <button
              type="button"
              onClick={() => onCite?.(part.number)}
              onMouseEnter={() => onHover?.(part.number)}
              onMouseLeave={() => onHover?.(null)}
              onFocus={() => onHover?.(part.number)}
              onBlur={() => onHover?.(null)}
              aria-label={t.viewSource(part.number)}
              className={`rounded-sm px-[2px] font-[inherit] transition-colors ${
                active ? "mr-[2px] bg-brand text-brand-fg" : "text-brand hover:bg-brand-soft"
              }`}
            >
              {part.number}
            </button>
          </sup>
        );
      })}
      {live && <span className="stream-caret" aria-hidden="true" />}
    </p>
  );
}
