import { addSticker, COLORS, DEFAULT_DECOR, EMOJIS, isHex, MAX_STICKERS, PATTERNS, type Decor } from "./decor.ts";

// AI가 제안한 디자인을 검사하고 적용한다. 브라우저와 서버가 함께 쓴다.

// null 은 "바꾸지 않음"
export type Design = {
  reply: string;
  color: string | null;
  pattern: string | null;
  size: string | null;
  title: string | null;
  message: string | null;
  stickers: string[] | null;
};
// 수첩 이름과 한마디에는 태명이 있을 수 있어 AI에 보내지 않는다
export type CurrentDesign = Pick<Decor, "color" | "pattern" | "size"> & { stickers: string[] };

const plain = (emoji: string) => emoji.replaceAll("\uFE0F", "");

// 앱에 있는 값인지 검사한다. 목록에 없는 스티커는 빼고, 나머지가 틀리면 오류를 던진다.
export function parseDesign(raw: string): Design {
  const data = JSON.parse(raw) as Record<string, unknown> | null;
  if (!data || typeof data.reply !== "string" || !data.reply.trim() || data.reply.length > 300) {
    throw new Error("reply는 1~300자여야 합니다.");
  }
  const pick = (name: string, isValid: (value: string) => boolean): string | null => {
    const value = data[name] ?? null;
    if (value === null) return null;
    if (typeof value !== "string" || !isValid(value)) throw new Error(`${name} 값을 쓸 수 없습니다.`);
    return value;
  };
  let stickers: string[] | null = null;
  if (Array.isArray(data.stickers)) {
    stickers = data.stickers.flatMap((item) => {
      const known = EMOJIS.find(([emoji]) => typeof item === "string" && plain(emoji) === plain(item));
      return known ? [known[0] as string] : [];
    }).slice(0, MAX_STICKERS);
    // 떼 달라는 뜻의 빈 목록과, 모르는 스티커만 고른 경우를 구분한다
    if (stickers.length === 0 && data.stickers.length > 0) throw new Error("stickers는 목록에 있는 것만 쓸 수 있습니다.");
  }
  return {
    reply: data.reply.trim(),
    color: pick("color", (v) => isHex(v) || COLORS.some((c) => c.id === v)),
    pattern: pick("pattern", (v) => PATTERNS.some((p) => p.id === v)),
    size: pick("size", (v) => v === "normal" || v === "large"),
    title: pick("title", (v) => v.length <= 20),
    message: pick("message", (v) => v.length <= 60),
    stickers,
  };
}

export const hasChange = (design: Design) =>
  Object.entries(design).some(([name, value]) => name !== "reply" && value !== null);

// 이미 붙어 있던 스티커는 자리와 크기를 그대로 둔다. 표지 사진은 건드리지 않는다.
export function applyDesign(decor: Decor, design: Design, newId: () => string): Decor {
  let next: Decor = {
    ...decor,
    color: design.color ?? decor.color,
    pattern: design.pattern ?? decor.pattern,
    size: design.size ?? decor.size,
    title: design.title ?? decor.title,
    message: design.message ?? decor.message,
  };
  if (design.stickers) {
    const left = [...decor.stickers];
    const added: string[] = [];
    const kept = design.stickers.flatMap((emoji) => {
      const index = left.findIndex((s) => s.emoji === emoji);
      if (index >= 0) return left.splice(index, 1);
      added.push(emoji);
      return [];
    });
    next = { ...next, stickers: kept };
    for (const emoji of added) next = addSticker(next, newId(), emoji);
  }
  return next;
}

// 브라우저가 보낸 지금 설정에서 앱이 아는 값만 남긴다
export function toCurrent(input: unknown): CurrentDesign {
  const { color, pattern, size, stickers } = (input ?? {}) as Record<string, unknown>;
  return {
    color: COLORS.some((c) => c.id === color) || isHex(color) ? (color as string) : DEFAULT_DECOR.color,
    pattern: PATTERNS.some((p) => p.id === pattern) ? (pattern as string) : "plain",
    size: size === "large" ? "large" : "normal",
    stickers: Array.isArray(stickers)
      ? stickers.filter((s) => EMOJIS.some(([emoji]) => emoji === s)).slice(0, MAX_STICKERS)
      : [],
  };
}
