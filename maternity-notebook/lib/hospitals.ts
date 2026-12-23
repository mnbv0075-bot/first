// 병원 찾기. 심평원 공개 자료(public/hospitals.json)를 브라우저 안에서 찾으므로 검색어와 위치가 밖으로 나가지 않는다.
export type Hours = [number, number] | null; // [900, 1830] 은 9:00~18:30
export type Hospital = {
  name: string; type: string; sido: string; sigungu: string; address: string; phone: string; url?: string;
  x?: number; y?: number; // x 경도, y 위도
  doctors: number; // 산부인과 전문의 수
  delivery?: number; // 분만실 병상 수
  fertility?: boolean; place?: string; parking?: number; lunch?: string; night?: boolean;
  hours?: Hours[]; // 일요일부터. 병원이 신고하지 않았으면 없다
};
export type Position = { x: number; y: number };
export type Found = Hospital & { distance: number | null }; // km
export const DAYS = ["일", "월", "화", "수", "목", "금", "토"];

export const FILTERS = [
  { id: "delivery", label: "분만실 있음", test: (h: Hospital) => !!h.delivery },
  { id: "saturday", label: "토요일 진료", test: (h: Hospital) => !!h.hours?.[6] },
  { id: "sunday", label: "일요일 진료", test: (h: Hospital) => !!h.hours?.[0] },
  { id: "fertility", label: "난임시술", test: (h: Hospital) => !!h.fertility },
];

export function distanceKm(a: Position, b: Position): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.y - a.y) * rad) / 2) ** 2
    + Math.cos(a.y * rad) * Math.cos(b.y * rad) * Math.sin(((b.x - a.x) * rad) / 2) ** 2;
  return 12_742 * Math.asin(Math.sqrt(h));
}

// "대구 수성구 산부인과"처럼 써도 찾도록, 모든 병원에 해당하는 말은 뺀다
function toWords(query: string): string[] {
  return query.trim().split(/\s+/)
    .map((word) => word.replace(/^(서울|부산|대구|인천|대전|울산|세종|광주)시$/, "$1"))
    .filter((word) => word && !/^(산부인과|병원|근처|주변)$/.test(word));
}

export function searchHospitals(list: Hospital[], { query = "", sido = "", sigungu = "", position = null, filters = [] }: {
  query?: string; sido?: string; sigungu?: string; position?: Position | null; filters?: string[];
}): Found[] {
  const words = toWords(query);
  const tests = FILTERS.filter((f) => filters.includes(f.id)).map((f) => f.test);
  const inName = (h: Hospital) => (words.length > 0 && words.every((w) => h.name.includes(w)) ? 1 : 0);
  return list
    .filter((h) => (!sido || h.sido === sido) && (!sigungu || h.sigungu === sigungu) && tests.every((test) => test(h)))
    .filter((h) => {
      const all = `${h.name} ${h.sido} ${h.sigungu} ${h.address} ${h.place ?? ""}`;
      return words.every((word) => all.includes(word));
    })
    .map((h) => ({
      ...h, distance: position && h.x !== undefined && h.y !== undefined ? distanceKm(position, { x: h.x, y: h.y }) : null,
    }))
    // 위치를 알면 가까운 순, 모르면 이름이 맞는 곳, 산부인과 전문의가 많은 곳 순
    .sort((a, b) => (position
      ? (a.distance ?? Infinity) - (b.distance ?? Infinity)
      : inName(b) - inName(a) || b.doctors - a.doctors || a.name.localeCompare(b.name, "ko")));
}

// 반경 안의 병원. 하나도 없으면 멀더라도 가장 가까운 5곳
export const NEAR_KM = 10;
export function nearest(found: Found[]): Found[] {
  const near = found.filter((h) => h.distance !== null && h.distance <= NEAR_KM);
  return near.length > 0 ? near : found.slice(0, 5);
}

export const formatDistance = (km: number) => (km < 1 ? `${Math.round(km * 100) * 10}m` : `${km.toFixed(1)}km`);

const clock = (time: number) => `${Math.floor(time / 100)}:${String(time % 100).padStart(2, "0")}`;
export const formatHours = (hours: Hours) => (hours ? `${clock(hours[0])}~${clock(hours[1])}` : "진료 없음");

export const weekday = (date: string) => new Date(date.slice(0, 10)).getUTCDay();

// 신고된 진료 시간 안인지. 진료 시간을 모르면 null
export function isOpenAt(h: Hospital, dateTime: string): boolean | null {
  if (!h.hours) return null;
  const hours = h.hours[weekday(dateTime)];
  const time = Number(dateTime.slice(11, 16).replace(":", ""));
  return !!hours && time >= hours[0] && time < hours[1];
}

export const directionsUrl = (h: Hospital) =>
  `https://map.kakao.com/link/to/${encodeURIComponent(h.name.replaceAll(",", " "))},${h.y},${h.x}`;
