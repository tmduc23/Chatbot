import { claimParts } from "@/lib/citations";
import { splitBold } from "@/lib/format";
import { useI18n } from "./I18nProvider";

type Props = {
  answer: string;
  validNumbers: Set<number>;             // số nguồn có trong danh sách sources
  activeNumber?: number | null;          // nguồn đang được chọn hoặc rê chuột -> số mũ + câu được trích sáng lên
  onCite?: (sourceNumber: number) => void;
  onHover?: (sourceNumber: number | null) => void;
  live?: boolean;                        // bản nháp đang stream: số mũ chỉ để nhìn, chưa bấm được
};

// Cùng 1 kiểu cho số mũ ở bản nháp và bản cuối -> hết stream không bị "nhảy" cỡ chữ
const SUP = "tabular ml-px font-sans text-[0.7em] font-semibold leading-none";

function Runs({ text, prefix }: { text: string; prefix: string }) {
  return splitBold(text).map((run, j) =>
    run.bold
      ? <strong key={`${prefix}-${j}`} className="font-semibold">{run.text}</strong>
      : <span key={`${prefix}-${j}`}>{run.text}</span>,
  );
}

// "Bạn ấy dùng **Docker** [Source 1]." -> "Bạn ấy dùng Docker¹"
// Câu đứng trước số ¹ là "câu được trích": khi nguồn 1 được chọn, câu đó được tô như bút dạ quang.
export function AnswerText({ answer, validNumbers, activeNumber = null, onCite, onHover, live = false }: Props) {
  const { t } = useI18n();
  return (
    <p className="whitespace-pre-wrap font-serif text-[1.0625rem] leading-[1.8] text-ink">
      {claimParts(answer).map((part, i) => {
        if (part.kind === "text") return <Runs key={i} text={part.text} prefix={`${i}`} />;
        if (part.kind === "claim") {
          const on = !live && activeNumber !== null && part.numbers.includes(activeNumber);
          return (
            <span key={i} className="claim" data-on={on}>
              <Runs text={part.text} prefix={`${i}`} />
            </span>
          );
        }
        if (live) {
          return <sup key={i} className={`${SUP} rounded-xs bg-mark-soft px-[3px] py-px text-ink`}>{part.number}</sup>;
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
              className={`rounded-xs px-[3px] py-px font-[inherit] transition-colors ${
                active ? "bg-mark text-mark-ink" : "bg-mark-soft text-ink hover:bg-mark hover:text-mark-ink"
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
