"use client";

import { useSyncExternalStore } from "react";
import { InputError, isDateTime, readAppointment, text, type ActionResult, type Appointment, type Checkup, type Profile } from "./form.ts";
import { DEFAULT_DECOR, type Decor } from "./decor.ts";
import type { Dream } from "./dreams.ts";
import { clearPhotos } from "./photos.ts";

// 수첩 내용은 서버가 아니라 이 브라우저(localStorage)에만 저장된다.
export type Data = { profile: Profile | null; checkups: Checkup[]; appointments: Appointment[]; dreams: Dream[]; decor: Decor };

const KEY = "maternity-notebook";
const EMPTY: Data = { profile: null, checkups: [], appointments: [], dreams: [], decor: DEFAULT_DECOR };
const listeners = new Set<() => void>();
let cache: { raw: string | null; data: Data } | null = null;

function read(): Data {
  const raw = localStorage.getItem(KEY);
  if (!cache || cache.raw !== raw) {
    let data = EMPTY;
    try {
      if (raw) {
        const saved = JSON.parse(raw);
        data = { ...EMPTY, ...saved, decor: { ...DEFAULT_DECOR, ...saved.decor } };
        // 예전 기본색 green 은 새 기본색으로 보여 준다. 숲 색은 이제 forest 다
        if (data.decor.color === "green") data.decor.color = DEFAULT_DECOR.color;
      }
    } catch {
      // 저장된 내용이 깨졌으면 빈 수첩으로 시작한다
    }
    cache = { raw, data };
  }
  return cache.data;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener); // 다른 탭에서 바꾼 내용도 반영
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

// 서버에서 미리 그릴 때는 저장된 내용이 없으므로 null
export function useData(): Data | null {
  return useSyncExternalStore(subscribe, read, () => null);
}

export function update(change: (data: Data) => Data, message: string): ActionResult {
  try {
    localStorage.setItem(KEY, JSON.stringify(change(read())));
    listeners.forEach((listener) => listener());
    return { ok: true, message };
  } catch (error) {
    if (error instanceof InputError) return { ok: false, message: error.message };
    return { ok: false, message: "저장하지 못했습니다. 브라우저의 저장 공간이나 시크릿 모드를 확인해 주세요." };
  }
}

export function addAppointment(formData: FormData): ActionResult {
  return update((data) => {
    const appointment = { id: crypto.randomUUID(), ...readAppointment(formData) };
    return { ...data, appointments: [...data.appointments, appointment] };
  }, "일정을 등록했습니다.");
}

// 병원에서 확인받은 시간으로 고치고 예약 확정으로 바꾼다
export function confirmBooking(id: string, formData: FormData): ActionResult {
  return update((data) => {
    const dateTime = text(formData, "dateTime");
    if (!isDateTime(dateTime)) throw new InputError("날짜와 시간을 입력해 주세요.");
    return {
      ...data,
      appointments: data.appointments.map((a) => (a.id === id ? { ...a, dateTime, booking: "confirmed" as const } : a)),
    };
  }, "예약 확정으로 바꿨습니다.");
}

export async function clearAll(): Promise<ActionResult> {
  await clearPhotos();
  return update(() => EMPTY, "모두 지웠습니다.");
}
