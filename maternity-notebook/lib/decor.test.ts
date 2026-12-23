import assert from "node:assert/strict";
import { test } from "node:test";
import { addSticker, DEFAULT_DECOR, MAX_STICKERS, placeSticker } from "./decor.ts";

test("스티커: 최대 개수를 넘으면 더 붙지 않고, 처음 자리는 서로 겹치지 않는다", () => {
  let decor = DEFAULT_DECOR;
  for (let i = 0; i < MAX_STICKERS + 3; i++) decor = addSticker(decor, String(i), "⭐");
  assert.equal(decor.stickers.length, MAX_STICKERS);
  assert.equal(new Set(decor.stickers.map((s) => `${s.x},${s.y}`)).size, MAX_STICKERS);
  assert.equal(DEFAULT_DECOR.stickers.length, 0);
  // 앞의 것을 떼고 다시 붙여도 남은 스티커와 겹치지 않는다
  const again = addSticker({ ...decor, stickers: decor.stickers.slice(1, 4) }, "new", "🌸");
  assert.equal(new Set(again.stickers.map((s) => `${s.x},${s.y}`)).size, 4);
});

test("스티커: 표지 밖으로 나가거나 정해진 크기를 벗어나지 않는다", () => {
  const sticker = { id: "a", emoji: "⭐", x: 50, y: 50, size: 2 };
  assert.deepEqual(placeSticker(sticker, { x: 500, y: -20, size: 9 }), { ...sticker, x: 96, y: 8, size: 4 });
  assert.deepEqual(placeSticker(sticker, { x: 30 }), { ...sticker, x: 30 });
});
