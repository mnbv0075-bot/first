"use client";

import type { CSSProperties, ReactNode } from "react";
import { isHex, palette, type Decor } from "@/lib/decor";
import { useData } from "@/lib/store";

export function themeProps(decor: Decor) {
  let style: CSSProperties | undefined;
  if (isHex(decor.color)) {
    const { main, soft, bg, line, cover, onCover } = palette(decor.color);
    style = {
      "--main": main, "--main-soft": soft, "--bg": bg, "--line": line, "--cover": cover, "--on-cover": onCover,
    } as CSSProperties;
  }
  return { "data-color": decor.color, "data-pattern": decor.pattern, "data-size": decor.size, style };
}

// 고른 색, 배경 무늬, 글자 크기를 모든 화면에 적용한다
export function Theme({ children }: { children: ReactNode }) {
  const data = useData();
  return <div {...(data && themeProps(data.decor))} className="theme root">{children}</div>;
}
