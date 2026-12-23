import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "산모수첩",
  description: "임신 주차, 검진 기록, 일정과 사진을 한곳에 모아 두는 수첩",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko">
      <body>{children}</body>
    </html>
  );
}
