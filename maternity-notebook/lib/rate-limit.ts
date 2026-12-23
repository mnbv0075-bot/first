const DAY = 24 * 60 * 60 * 1000;
const GAP = 10 * 1000;
const PER_USER = 20;
const TOTAL = 200;

// 서버 메모리에 세는 간단한 제한이다. 서버가 다시 시작되거나 여러 대로 늘면 따로 센다.
// 최종 제한은 Google AI Studio 의 무료 사용량이다.
export function createLimiter() {
  let calls: { key: string; time: number }[] = [];
  return function allow(key: string, now = Date.now()): boolean {
    calls = calls.filter((c) => now - c.time < DAY);
    const mine = calls.filter((c) => c.key === key);
    if (calls.length >= TOTAL || mine.length >= PER_USER || mine.some((c) => now - c.time < GAP)) return false;
    calls.push({ key, time: now });
    return true;
  };
}
