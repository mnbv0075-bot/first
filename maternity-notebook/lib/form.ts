import { daysBetween } from "./pregnancy.ts";

export type ActionResult = { ok: boolean; message: string };
export type Profile = { dueDate: string; babyName: string };
export type Checkup = {
  id: string; date: string; weightKg: number | null; systolic: number | null; diastolic: number | null; memo: string;
};
// booking: 병원 예약 상태. 직접 등록한 일정처럼 상태를 정하지 않았으면 없다
export type Appointment = {
  id: string; title: string; dateTime: string; hospital: string; phone?: string; booking?: "pending" | "confirmed";
};

// 입력이 잘못되면 사용자에게 보여 줄 문구를 담아 던진다
export class InputError extends Error {}

export function text(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function numberIn(formData: FormData, name: string, min: number, max: number, message: string): number | null {
  const value = text(formData, name);
  if (!value) return null;
  const number = Number(value);
  if (!(number >= min && number <= max)) throw new InputError(message);
  return number;
}

export function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = Date.parse(value);
  return !Number.isNaN(time) && new Date(time).toISOString().startsWith(value);
}

export function isDateTime(value: unknown): value is string {
  return typeof value === "string" && isDate(value.slice(0, 10)) && /^T([01]\d|2[0-3]):[0-5]\d$/.test(value.slice(10));
}

export function readProfile(formData: FormData, today: string): Profile {
  const dueDate = text(formData, "dueDate");
  if (!isDate(dueDate)) throw new InputError("출산 예정일을 입력해 주세요.");
  const daysLeft = daysBetween(today, dueDate);
  if (daysLeft > 280 || daysLeft < -30) throw new InputError("출산 예정일을 다시 확인해 주세요.");
  return { dueDate, babyName: text(formData, "babyName").slice(0, 30) };
}

export function readCheckup(formData: FormData, today: string): Omit<Checkup, "id"> {
  const date = text(formData, "date");
  if (!isDate(date)) throw new InputError("검진 날짜를 입력해 주세요.");
  if (date > today) throw new InputError("앞으로의 검진은 일정에 등록해 주세요.");
  const weightKg = numberIn(formData, "weightKg", 20, 300, "체중을 다시 확인해 주세요.");
  const systolic = numberIn(formData, "systolic", 50, 260, "혈압을 다시 확인해 주세요.");
  const diastolic = numberIn(formData, "diastolic", 30, 180, "혈압을 다시 확인해 주세요.");
  if ((systolic === null) !== (diastolic === null)) throw new InputError("혈압은 두 값을 모두 입력해 주세요.");
  return { date, weightKg, systolic, diastolic, memo: text(formData, "memo").slice(0, 1000) };
}

export function readAppointment(formData: FormData): Omit<Appointment, "id"> {
  const title = text(formData, "title").slice(0, 100);
  const dateTime = text(formData, "dateTime");
  if (!title) throw new InputError("일정 이름을 입력해 주세요.");
  if (!isDateTime(dateTime)) throw new InputError("날짜와 시간을 입력해 주세요.");
  const phone = text(formData, "phone");
  if (phone && !/^[\d-]{3,20}$/.test(phone)) throw new InputError("전화번호는 숫자와 -만 입력해 주세요.");
  const booking = text(formData, "booking");
  return {
    title,
    dateTime,
    hospital: text(formData, "hospital").slice(0, 100),
    ...(phone && { phone }),
    ...((booking === "pending" || booking === "confirmed") && { booking }),
  };
}
