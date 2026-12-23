// 심평원 "전국 병의원 및 약국 현황" zip 에서 산부인과 전문의가 있는 곳만 골라 public/hospitals.json 을 만든다.
// 사용법: node scripts/build-hospitals.mjs <zip 경로> <기준일 YYYY-MM-DD>
import { readFileSync, writeFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";

const [zipPath, asOf] = process.argv.slice(2);
if (!zipPath || !/^\d{4}-\d{2}-\d{2}$/.test(asOf ?? "")) {
  throw new Error("사용법: node scripts/build-hospitals.mjs <zip 경로> <기준일 YYYY-MM-DD>");
}
const zip = readFileSync(zipPath);
const euckr = new TextDecoder("euc-kr");

function readEntries() {
  let end = zip.length - 22;
  while (zip.readUInt32LE(end) !== 0x06054b50) end--;
  let at = zip.readUInt32LE(end + 16);
  return Array.from({ length: zip.readUInt16LE(end + 10) }, () => {
    const nameLength = zip.readUInt16LE(at + 28);
    const entry = {
      order: parseInt(zip.subarray(at + 46, at + 46 + nameLength).toString("latin1"), 10), // 파일 이름 앞의 번호
      method: zip.readUInt16LE(at + 10), size: zip.readUInt32LE(at + 20), local: zip.readUInt32LE(at + 42),
    };
    at += 46 + nameLength + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
    return entry;
  });
}
const entries = readEntries();

// 따옴표 안의 쉼표와 줄바꿈을 지키며 CSV 를 읽는다
function* parseCsv(text) {
  const cell = /("(?:[^"]|"")*"|[^,\r\n]*)(,|\r?\n|$)/g;
  let row = [];
  for (const [whole, raw, end] of text.matchAll(cell)) {
    if (!whole) break;
    row.push((raw.startsWith('"') ? raw.slice(1, -1).replaceAll('""', '"') : raw).trim());
    if (end !== ",") { yield row; row = []; }
  }
}
function* rows(order, columns) {
  const e = entries.find((entry) => entry.order === order);
  const start = e.local + 30 + zip.readUInt16LE(e.local + 26) + zip.readUInt16LE(e.local + 28);
  const body = zip.subarray(start, start + e.size);
  let index;
  for (const row of parseCsv(euckr.decode(e.method ? inflateRawSync(body) : body))) {
    if (!index) {
      index = columns.map((name) => row.indexOf(name));
      if (index.includes(-1)) throw new Error(`${order}번 파일에 없는 항목: ${columns[index.indexOf(-1)]}`);
    } else yield index.map((i) => row[i] ?? "");
  }
}

const KEY = "암호화요양기호";
const doctors = new Map();
for (const [key, subject, count] of rows(5, [KEY, "진료과목코드명", "과목별 전문의수"])) {
  if (subject === "산부인과" && Number(count) > 0) doctors.set(key, Number(count));
}
const delivery = new Map();
for (const [key, beds] of rows(3, [KEY, "분만실병상수"])) {
  if (doctors.has(key) && Number(beds) > 0) delivery.set(key, Number(beds));
}
const fertility = new Set();
for (const [key, name] of rows(10, [KEY, "검색코드명"])) if (name.startsWith("난임시술")) fertility.add(key);

const DAYS = ["일", "월", "화", "수", "목", "금", "토"];
const time = (value) => {
  const n = Number(value);
  return Number.isInteger(n) && n >= 0 && n <= 2400 && n % 100 < 60 ? n : 0;
};
const details = new Map();
for (const [key, place, exit, parking, lunch, night, ...hours] of rows(4, [
  KEY, "위치_공공건물(장소)명", "위치_방향", "주차_가능대수", "점심시간_평일", "응급실_야간_운영여부",
  ...DAYS.flatMap((d) => [`진료시작시간_${d}요일`, `진료종료시간_${d}요일`]),
])) {
  if (!doctors.has(key)) continue;
  const week = DAYS.map((_, i) => {
    const [open, close] = [time(hours[i * 2]), time(hours[i * 2 + 1])];
    return close > open ? [open, close] : null;
  });
  details.set(key, {
    place: [place, exit].filter(Boolean).join(" "), parking: Number(parking) || 0, lunch, night: night === "Y",
    hours: week.some(Boolean) ? week : null,
  });
}

const AREA = {
  서울: "02", 부산: "051", 대구: "053", 인천: "032", 대전: "042", 울산: "052", 세종: "044", 경기: "031",
  강원: "033", 충북: "043", 충남: "041", 전북: "063", 전남광주: "061", 경북: "054", 경남: "055", 제주: "064",
};
// 2026년 통합된 전남광주와 세종시의 이름을 하나로 맞춘다
const SIDO = { 광주: "전남광주", 전남: "전남광주", 세종시: "세종" };
function toSigungu(sido, name) {
  if (name === "부산진구" || !name.startsWith(sido) || name.length < sido.length + 2) return name;
  return name.slice(sido.length);
}
const list = [];
for (const [key, name, type, rawSido, rawSigungu, address, phone, homepage, x, y] of rows(1, [
  KEY, "요양기관명", "종별코드명", "시도코드명", "시군구코드명", "주소", "전화번호", "병원홈페이지", "좌표(X)", "좌표(Y)",
])) {
  // 산부인과 전문의가 있어도 산전 진료를 받는 곳이 아닌 종류는 뺀다
  if (!doctors.has(key) || ["요양병원", "정신병원", "한방병원"].includes(type)) continue;
  const sido = SIDO[rawSido] ?? rawSido;
  if (!AREA[sido]) throw new Error(`모르는 시도: ${sido}`);
  const sigungu = toSigungu(sido, rawSigungu);
  const area = /^광주.*구$/.test(sigungu) ? "062" : AREA[sido];
  const d = details.get(key);
  const digits = phone.replace(/[^\d-]/g, "");
  const local = /^[2-9]\d{2,3}-\d{4}$/.test(digits); // 지역번호가 빠진 번호
  const full = local ? `${area}-${digits}` : digits;
  const url = /^https?:\/\//i.test(homepage) ? homepage : homepage && `http://${homepage}`;
  list.push({
    name, type, sido, sigungu,
    address, phone: /^0\d{1,3}-\d{3,4}-\d{4}$|^1\d{3}-\d{4}$/.test(full) ? full : "",
    ...(URL.canParse(url) && { url }),
    ...(Number(x) > 124 && Number(y) > 32 && { x: Number(Number(x).toFixed(5)), y: Number(Number(y).toFixed(5)) }),
    doctors: doctors.get(key),
    ...(delivery.has(key) && { delivery: delivery.get(key) }),
    ...(fertility.has(key) && { fertility: true }),
    ...(d?.place && { place: d.place }), ...(d?.parking && { parking: d.parking }), ...(d?.lunch && { lunch: d.lunch }),
    ...(d?.night && { night: true }), ...(d?.hours && { hours: d.hours }),
  });
}
if (list.length < 1000) throw new Error(`병원이 ${list.length}곳뿐입니다. 원본 형식을 확인하세요.`);
writeFileSync(new URL("../public/hospitals.json", import.meta.url), JSON.stringify({ asOf, hospitals: list }));

const count = (test) => list.filter(test).length;
console.log({
  전체: list.length, 분만실: count((h) => h.delivery), 난임: count((h) => h.fertility), 진료시간: count((h) => h.hours),
  토요일: count((h) => h.hours?.[6]), 일요일: count((h) => h.hours?.[0]), 좌표없음: count((h) => !h.x), 전화없음: count((h) => !h.phone),
});
