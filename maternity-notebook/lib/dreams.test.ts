import assert from "node:assert/strict";
import { test } from "node:test";
import { dreamEmoji, readDream } from "./dreams.ts";

const today = "2026-12-23";
const form = (values: Record<string, string>) => {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
};

test("태몽: 내용만 있어도 저장하고, 모르는 상징은 기본값으로 바꾼다", () => {
  assert.deepEqual(readDream(form({ story: " 잉어 꿈 ", symbol: "없는 값" }), today), {
    story: "잉어 꿈", symbol: "etc", dreamer: "", date: "",
  });
  assert.equal(dreamEmoji("fish"), "🐟");
  assert.equal(dreamEmoji("없는 값"), "🌙");
});

test("태몽: 빈 내용과 미래 날짜는 거부한다", () => {
  assert.throws(() => readDream(form({ story: " " }), today), /내용/);
  assert.throws(() => readDream(form({ story: "꿈", date: "2026-12-24" }), today), /꿈꾼 날/);
});
