"use client";

import { useRef, useState } from "react";
import { ALLOWED_EXTENSIONS, MAX_UPLOAD_MB, checkUpload } from "@/lib/upload";
import { Icon } from "./Icon";
import { useI18n } from "./I18nProvider";

type Props = {
  disabled: boolean;
  onUpload: (file: File) => Promise<void>;
};

export function UploadBox({ disabled, onUpload }: Props) {
  const { t, lang } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState<string | null>(null); // tên file đang nạp
  const [problem, setProblem] = useState<string | null>(null);

  async function handle(files: FileList | null) {
    const file = files?.[0];
    if (!file || disabled || busy) return;
    const invalid = checkUpload(file.name, file.size, lang);
    setProblem(invalid);
    if (invalid) return;
    setBusy(file.name);
    try {
      await onUpload(file);
    } finally {
      setBusy(null);
      if (inputRef.current) inputRef.current.value = ""; // cho phép chọn lại đúng file đó
    }
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault(); // bắt buộc, nếu không trình duyệt sẽ mở file thay vì thả vào đây
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void handle(e.dataTransfer.files);
      }}
      className={`flex flex-wrap items-center gap-4 rounded-md border-2 border-dashed px-5 py-5 transition-colors ${
        dragging ? "border-brand bg-brand-soft" : "border-line-strong bg-bg"
      } ${disabled ? "opacity-60" : ""}`}
    >
      <Icon name="upload" size={22} className={busy ? "animate-pulse text-brand" : "text-muted"} />
      <div className="mr-auto min-w-0">
        {busy ? (
          <p className="font-semibold text-ink">{t.uploading(busy)}</p>
        ) : (
          <>
            <p className="font-semibold text-ink">{t.dropHere}</p>
            <p className="text-sm text-muted">
              {t.uploadLimits(ALLOWED_EXTENSIONS.map((e) => e.toUpperCase()).join(", "), MAX_UPLOAD_MB)}
            </p>
          </>
        )}
      </div>
      {!busy && (
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="h-10 rounded-sm bg-brand px-4 text-sm font-semibold text-brand-fg hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {t.chooseFile}
        </button>
      )}
      <input
        ref={inputRef}
        type="file"
        hidden
        accept={ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(",")}
        onChange={(e) => void handle(e.target.files)}
      />
      {problem && <p role="alert" className="w-full text-sm text-danger">{problem}</p>}
    </div>
  );
}
