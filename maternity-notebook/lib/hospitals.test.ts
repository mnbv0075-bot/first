import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { distanceKm, formatDistance, formatHours, isOpenAt, nearest, searchHospitals, type Hospital } from "./hospitals.ts";

const base = { type: "의원", phone: "", doctors: 1 };
const week: Hospital["hours"] = [null, [900, 1830], [900, 1830], [900, 1830], [900, 1830], [900, 1830], [900, 1300]];
const list: Hospital[] = [
  { ...base, name: "가나산부인과", sido: "대구", sigungu: "수성구", address: "대구광역시 수성구 예시로 1", x: 128.63, y: 35.86, hours: week },
  { ...base, name: "다라여성병원", sido: "대구", sigungu: "동구", address: "대구광역시 동구 예시로 2", x: 128.7, y: 35.87, doctors: 5, delivery: 3 },
  { ...base, name: "마바의원", sido: "서울", sigungu: "강남구", address: "서울특별시 강남구 예시로 3", x: 127.03, y: 37.5, place: "강남역 1번 출구" },
];
const names = (options: Parameters<typeof searchHospitals>[1]) => searchHospitals(list, options).map((h) => h.name);

test("병원 검색: 지역, 병원 이름, 가까운 역으로 찾는다", () => {
  assert.deepEqual(names({ query: "대구시 수성구 산부인과" }), ["가나산부인과"]);
  assert.deepEqual(names({ query: "다라" }), ["다라여성병원"]);
  assert.deepEqual(names({ query: "강남역 근처" }), ["마바의원"]);
  assert.deepEqual(names({ sido: "대구", sigungu: "동구" }), ["다라여성병원"]);
  assert.deepEqual(names({ query: "없는동네" }), []);
});

test("병원 검색: 위치가 있으면 가까운 순, 없으면 전문의가 많은 순", () => {
  assert.deepEqual(names({ position: { x: 128.62, y: 35.86 } }), ["가나산부인과", "다라여성병원", "마바의원"]);
  assert.equal(names({ sido: "대구" })[0], "다라여성병원");
});

test("내 주변: 10km 안만 보이고, 없으면 가장 가까운 곳을 보여 준다", () => {
  const near = (x: number, y: number) => nearest(searchHospitals(list, { position: { x, y } })).map((h) => h.name);
  assert.deepEqual(near(128.62, 35.86), ["가나산부인과", "다라여성병원"]);
  assert.equal(near(126.5, 33.4).length, 3);
});

test("병원 검색: 조건을 모두 만족하는 곳만 남긴다", () => {
  assert.deepEqual(names({ filters: ["delivery"] }), ["다라여성병원"]);
  assert.deepEqual(names({ filters: ["saturday"] }), ["가나산부인과"]);
  assert.deepEqual(names({ filters: ["delivery", "saturday"] }), []);
});

test("진료 시간: 신고된 시간과 비교하고, 모르면 null", () => {
  assert.equal(isOpenAt(list[0], "2027-01-08T10:00"), true); // 금요일
  assert.equal(isOpenAt(list[0], "2027-01-09T14:00"), false); // 토요일 오후
  assert.equal(isOpenAt(list[0], "2027-01-10T10:00"), false); // 일요일
  assert.equal(isOpenAt(list[1], "2027-01-08T10:00"), null);
  assert.equal(formatHours([900, 1830]), "9:00~18:30");
});

test("거리", () => {
  const seoulToBusan = distanceKm({ x: 126.978, y: 37.5665 }, { x: 129.0756, y: 35.1796 });
  assert.ok(seoulToBusan > 320 && seoulToBusan < 330);
  assert.equal(formatDistance(0.846), "850m");
  assert.equal(formatDistance(1.54), "1.5km");
});

test("병원 자료: 모든 시도가 있고 좌표와 전화번호 형식이 맞다", () => {
  const { hospitals } = JSON.parse(readFileSync(new URL("../public/hospitals.json", import.meta.url), "utf8")) as { hospitals: Hospital[] };
  assert.ok(hospitals.length > 2000);
  assert.equal(new Set(hospitals.map((h) => h.sido)).size, 16);
  for (const h of hospitals) {
    assert.ok(h.name && h.address && h.doctors > 0, h.name);
    assert.ok(h.x! > 124 && h.x! < 132 && h.y! > 33 && h.y! < 39, `${h.name} 좌표`);
    assert.match(h.phone, /^$|^0\d{1,3}-\d{3,4}-\d{4}$|^1\d{3}-\d{4}$/, `${h.name} 전화`);
  }
});
