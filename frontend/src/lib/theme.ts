export type ThemePref = "light" | "dark" | "system";
export type Accent = "yellow" | "green" | "pink" | "blue" | "orange";

export const THEME_PREFS: { value: ThemePref; label: string }[] = [
  { value: "light", label: "Sáng" },
  { value: "dark", label: "Tối" },
  { value: "system", label: "Theo máy" },
];

// Màu bút dạ quang: tô số trích dẫn và câu được trích. swatch = --mark ở chế độ sáng (globals.css)
export const ACCENTS: { value: Accent; swatch: string }[] = [
  { value: "yellow", swatch: "#efe95f" },
  { value: "green", swatch: "#b7ec86" },
  { value: "pink", swatch: "#f6b5d4" },
  { value: "blue", swatch: "#a6d8f4" },
  { value: "orange", swatch: "#ffc786" },
];

export const THEME_KEY = "rag.theme";
export const ACCENT_KEY = "rag.accent";

export function parseThemePref(value: string | null): ThemePref {
  return value === "light" || value === "dark" ? value : "system"; // giá trị lạ / chưa chọn -> theo máy
}

export function parseAccent(value: string | null): Accent {
  return ACCENTS.some((a) => a.value === value) ? (value as Accent) : "yellow";
}

// "system" -> hỏi hệ điều hành đang sáng hay tối
export function resolveTheme(pref: ThemePref, systemDark: boolean): "light" | "dark" {
  return pref === "system" ? (systemDark ? "dark" : "light") : pref;
}

// Script chạy TRƯỚC khi trang hiện ra (đặt trong <head>), để không bị "nháy trắng" khi đang dùng chế độ tối.
// Phải là chuỗi JS thuần, tự chứa: nó chạy trước khi React và các module được tải.
export const THEME_INIT_SCRIPT = `(function(){try{
var t=localStorage.getItem("${THEME_KEY}"),a=localStorage.getItem("${ACCENT_KEY}");
var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);
var r=document.documentElement;r.dataset.theme=d?"dark":"light";
if(a)r.dataset.accent=a;
var l=localStorage.getItem("rag.lang");if(l==="vi"||l==="en")r.lang=l;}catch(e){}})();`;