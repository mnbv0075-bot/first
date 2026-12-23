import assert from "node:assert/strict";
import { test } from "node:test";
import { isDate, isDateTime, readAppointment, readCheckup, readProfile } from "./form.ts";
import { createLimiter } from "./rate-limit.ts";

const today = "2026-12-23";
const form = (values: Record<string, string>) => {
  const data = new FormData();
  Object.entries(values).forEach(([key, value]) => data.set(key, value));
  return data;
};

test("검진 기록: 빈 칸은 null, 숫자는 숫자로 저장한다", () => {
  assert.deepEqual(readCheckup(form({ date: today, weightKg: "61.5", memo: " 좋음 " }), today), {
    date: today, weightKg: 61.5, systolic: null, diastolic: null, memo: "좋음",
  });
});

test("검진 기록: 미래 날짜, 범위 밖 수치, 혈압 한 칸만 입력은 거부한다", () => {
  assert.throws(() => readCheckup(form({ date: "2026-12-24" }), today), /일정에 등록/);
  assert.throws(() => readCheckup(form({ date: today, weightKg: "6150" }), today), /체중/);
  assert.throws(() => readCheckup(form({ date: today, systolic: "120" }), today), /두 값/);
});

test("예정일과 일정: 잘못된 날짜는 거부한다", () => {
  assert.throws(() => readProfile(form({ dueDate: "2028-01-01" }), today));
  assert.throws(() => readProfile(form({}), today));
  assert.throws(() => readAppointment(form({ title: "검진", dateTime: "2027-02-30T10:00" })));
  assert.throws(() => readAppointment(form({ title: " ", dateTime: "2027-01-08T10:00" })));
});

test("일정: 예약 상태와 전화번호를 검사한다", () => {
  const base = { title: "진료", dateTime: "2027-01-08T10:00", hospital: "예시병원" };
  assert.deepEqual(readAppointment(form(base)), base);
  assert.deepEqual(readAppointment(form({ ...base, phone: "02-000-0000", booking: "pending" })), {
    ...base, phone: "02-000-0000", booking: "pending",
  });
  assert.deepEqual(readAppointment(form({ ...base, booking: "이상한 값" })), base);
  assert.throws(() => readAppointment(form({ ...base, phone: "전화번호" })), /전화번호/);
});

test("날짜 형식", () => {
  assert.ok(isDate("2028-02-29"));
  assert.ok(!isDate("2027-02-29"));
  assert.ok(isDateTime("2027-01-08T23:59"));
  assert.ok(!isDateTime("2027-01-08T24:00"));
});

test("호출 제한: 10초 간격, 하루 20번, 사람마다 따로", () => {
  const allow = createLimiter();
  assert.ok(allow("a", 0));
  assert.ok(!allow("a", 9_999));
  assert.ok(allow("b", 9_999));
  for (let i = 1; i < 20; i++) assert.ok(allow("a", i * 10_000));
  assert.ok(!allow("a", 20 * 10_000));
  assert.ok(allow("a", 24 * 60 * 60 * 1000 + 10_000));
});
