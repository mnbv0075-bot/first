import assert from "node:assert/strict";
import { test } from "node:test";
import { formatDday, pregnancyAge, todayInKorea } from "./pregnancy.ts";

test("예정일 당일은 40주 0일", () => {
  assert.deepEqual(pregnancyAge("2027-04-15", "2027-04-15"), { weeks: 40, days: 0, daysLeft: 0 });
});

test("예정일 전과 후의 주차", () => {
  assert.deepEqual(pregnancyAge("2027-04-15", "2027-04-14"), { weeks: 39, days: 6, daysLeft: 1 });
  assert.deepEqual(pregnancyAge("2027-04-15", "2027-04-16"), { weeks: 40, days: 1, daysLeft: -1 });
  assert.deepEqual(pregnancyAge("2027-04-15", "2026-07-09"), { weeks: 0, days: 0, daysLeft: 280 });
});

test("D-day 표시", () => {
  assert.equal(formatDday(10), "D-10");
  assert.equal(formatDday(0), "D-Day");
  assert.equal(formatDday(-3), "D+3");
});

test("한국 시간 기준 오늘", () => {
  assert.equal(todayInKorea(new Date("2026-12-23T14:59:00Z")), "2026-12-23");
  assert.equal(todayInKorea(new Date("2026-12-23T15:00:00Z")), "2026-12-24");
});
