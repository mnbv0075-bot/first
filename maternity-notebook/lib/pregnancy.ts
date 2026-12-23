const DAY = 24 * 60 * 60 * 1000;
const PREGNANCY_DAYS = 280; // 40주

// 날짜는 모두 "YYYY-MM-DD" 문자열로 다룬다.
export function todayInKorea(now = new Date()): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Seoul" }).format(now);
}

export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(to) - Date.parse(from)) / DAY);
}

// 출산 예정일을 40주 0일로 보고, 해당 날짜의 임신 주차를 계산한다.
export function pregnancyAge(dueDate: string, date: string) {
  const daysLeft = daysBetween(date, dueDate);
  const elapsed = PREGNANCY_DAYS - daysLeft;
  return {
    weeks: Math.floor(elapsed / 7),
    days: ((elapsed % 7) + 7) % 7,
    daysLeft,
  };
}

export function formatDday(daysLeft: number): string {
  if (daysLeft === 0) return "D-Day";
  return daysLeft > 0 ? `D-${daysLeft}` : `D+${-daysLeft}`;
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("ko-KR", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));
}

// "YYYY-MM-DDTHH:mm" 형식의 한국 시간을 그대로 보여준다
export function formatDateTime(dateTime: string): string {
  return new Intl.DateTimeFormat("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(new Date(`${dateTime}Z`));
}

export function nowInKorea(now = new Date()): string {
  return now.toLocaleString("sv-SE", { timeZone: "Asia/Seoul" }).slice(0, 16).replace(" ", "T");
}

export function addDays(date: string, days: number): string {
  return new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
}
