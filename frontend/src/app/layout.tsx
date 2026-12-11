import type { Metadata, Viewport } from "next";
import { Source_Sans_3, Source_Serif_4 } from "next/font/google";
import { I18nProvider } from "@/components/I18nProvider";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

// next/font tải font LÚC BUILD và tự host -> trình duyệt không phải gọi Google Fonts.
// Serif cho câu trả lời (đọc như trang paper), sans cho giao diện. Cả hai có bộ ký tự tiếng Việt.
const serif = Source_Serif_4({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "600"],
  style: ["normal", "italic"],
  variable: "--font-text",
});
const sans = Source_Sans_3({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-ui",
});

export const metadata: Metadata = {
  title: "RAG Chat · Chat với tài liệu",
  description: "RAG chatbot answering from your documents, with citations / Trả lời từ tài liệu, có trích nguồn",
};

// Màu thanh địa chỉ trên điện thoại theo chế độ sáng/tối của máy
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7f8" },
    { media: "(prefers-color-scheme: dark)", color: "#111418" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: script bên dưới sửa data-theme / lang TRƯỚC khi React chạy -> React đừng báo lệch
    <html lang="vi" className={`${serif.variable} ${sans.variable}`} data-theme="light" data-accent="blue" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-dvh font-sans antialiased">
        <I18nProvider>{children}</I18nProvider>
      </body>
    </html>
  );
}
