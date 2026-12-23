import { InputError, isDate, text } from "./form.ts";

export type Dream = { id: string; story: string; symbol: string; dreamer: string; date: string }; // date 는 모르면 ""

export const DREAM_SYMBOLS = [
  { id: "etc", emoji: "🌙", label: "그 밖의 꿈" },
  { id: "dragon", emoji: "🐉", label: "용" },
  { id: "tiger", emoji: "🐯", label: "호랑이" },
  { id: "fish", emoji: "🐟", label: "물고기" },
  { id: "snake", emoji: "🐍", label: "뱀, 구렁이" },
  { id: "pig", emoji: "🐷", label: "돼지" },
  { id: "bird", emoji: "🐦", label: "새" },
  { id: "fruit", emoji: "🍑", label: "과일" },
  { id: "flower", emoji: "🌸", label: "꽃" },
  { id: "jewel", emoji: "💎", label: "보석" },
  { id: "sky", emoji: "🌞", label: "해, 달, 별" },
  { id: "water", emoji: "🌊", label: "바다, 강" },
];

export const dreamEmoji = (symbol: string) => (DREAM_SYMBOLS.find((s) => s.id === symbol) ?? DREAM_SYMBOLS[0]).emoji;

// 나중에 저장한 태몽부터
export const latestDreams = (dreams: Dream[]) => dreams.toReversed();

export function readDream(formData: FormData, today: string): Omit<Dream, "id"> {
  const story = text(formData, "story").slice(0, 2000);
  if (!story) throw new InputError("꿈 내용을 적어 주세요.");
  const date = text(formData, "date");
  if (date && (!isDate(date) || date > today)) throw new InputError("꿈꾼 날을 다시 확인해 주세요.");
  const symbol = text(formData, "symbol");
  return {
    story,
    symbol: DREAM_SYMBOLS.some((s) => s.id === symbol) ? symbol : "etc",
    dreamer: text(formData, "dreamer").slice(0, 20),
    date,
  };
}
