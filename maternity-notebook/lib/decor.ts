// 수첩 꾸미기 설정. 사진 자체가 아니라 사진첩에 있는 사진의 id 만 저장한다.
export type Sticker = { id: string; emoji: string; x: number; y: number; size: number };
export type Decor = {
  color: string; // COLORS 의 id 또는 #RRGGBB
  pattern: string; size: string; title: string; message: string; photoId: string | null; stickers: Sticker[];
};

export const COLORS = [
  { id: "blossom", label: "물결", hex: "#f2a3ae" },
  { id: "forest", label: "숲", hex: "#1f6f5c" },
  { id: "rose", label: "장미", hex: "#a33a5b" },
  { id: "apricot", label: "살구", hex: "#9c4a1a" },
  { id: "sky", label: "하늘", hex: "#23648f" },
  { id: "lavender", label: "라벤더", hex: "#6a4fa3" },
];
export const PATTERNS = [
  { id: "plain", label: "없음" },
  { id: "dots", label: "물방울" },
  { id: "grid", label: "모눈" },
  { id: "stripe", label: "줄무늬" },
];
export const EMOJIS = [
  ["👶", "아기"], ["🧸", "곰 인형"], ["🍼", "젖병"], ["👣", "발자국"], ["🐰", "토끼"], ["🐥", "병아리"],
  ["💛", "하트"], ["🌸", "꽃"], ["🍀", "네잎클로버"], ["⭐", "별"], ["🌙", "달"], ["🎀", "리본"],
  ["🐳", "고래"], ["🌈", "무지개"], ["🦋", "나비"], ["☁️", "구름"], ["🍓", "딸기"], ["🎄", "트리"],
] as const;
export const MAX_STICKERS = 12;

export const DEFAULT_DECOR: Decor = {
  color: "blossom", pattern: "plain", size: "normal", title: "", message: "", photoId: null, stickers: [],
};

export const isHex = (value: unknown): value is string => typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);

const WHITE = "#ffffff";
const TEXT = "#2a2630"; // globals.css 의 --text
export const MUTED = "#5c5563"; // globals.css 의 --muted
const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

function mix(a: string, b: string, ratio: number): string {
  const other = channels(b);
  return "#" + channels(a).map((v, i) => Math.round(v * ratio + other[i] * (1 - ratio)).toString(16).padStart(2, "0")).join("");
}

// WCAG 명도 대비. 4.5 이상이면 본문 글씨를 읽기에 충분하다
export function contrast(a: string, b: string): number {
  const [x, y] = [a, b].map((hex) => {
    const [r, g, bl] = channels(hex).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  });
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

// 어떤 색을 골라도 글씨가 읽히도록 주요 색은 어둡게, 배경은 연하게 맞춘다
export function palette(hex: string) {
  let tint = 0.16;
  while (tint > 0.02 && contrast(MUTED, mix(hex, WHITE, tint * 1.6)) < 4.5) tint -= 0.01;
  const bg = mix(hex, WHITE, tint * 0.6);
  let main = hex;
  while (contrast(main, bg) < 5) main = mix(main, "#000000", 0.94);
  // 표지: 밝은 색은 그대로 쓰고 글씨를 어둡게, 나머지는 흰 글씨
  const bright = contrast(TEXT, hex) >= 5;
  return { main, bg, cover: bright ? hex : main, onCover: bright ? TEXT : WHITE, soft: mix(hex, WHITE, tint * 1.4), line: mix(hex, WHITE, tint * 1.6) };
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// 위치는 표지 크기에 대한 % 라서 화면 크기가 달라져도 자리가 유지된다
export function placeSticker(sticker: Sticker, change: Partial<Omit<Sticker, "id" | "emoji">>): Sticker {
  const next = { ...sticker, ...change };
  return { ...next, x: clamp(next.x, 4, 96), y: clamp(next.y, 8, 92), size: clamp(next.size, 1, 4) };
}

export function addSticker(decor: Decor, id: string, emoji: string): Decor {
  if (decor.stickers.length >= MAX_STICKERS) return decor;
  // 글씨가 없는 오른쪽 아래부터, 다른 스티커와 겹치지 않는 자리에 놓는다
  const slots = Array.from({ length: MAX_STICKERS }, (_, i) => ({ x: 92 - (i % 6) * 16, y: i < 6 ? 88 : 12 }));
  const free = slots.find(({ x, y }) => !decor.stickers.some((s) => Math.abs(s.x - x) < 12 && Math.abs(s.y - y) < 16));
  const { x, y } = free ?? slots[decor.stickers.length];
  return { ...decor, stickers: [...decor.stickers, { id, emoji, x, y, size: 2 }] };
}
