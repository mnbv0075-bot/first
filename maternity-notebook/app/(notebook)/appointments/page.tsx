"use client";

import Link from "next/link";
import { ActionForm } from "@/components/action-form";
import { DeleteButton } from "@/components/delete-button";
import { Loading } from "@/components/loading";
import type { Appointment } from "@/lib/form";
import { formatDateTime, nowInKorea } from "@/lib/pregnancy";
import { addAppointment, confirmBooking, update, useData } from "@/lib/store";

const remove = (id: string) =>
  update((data) => ({ ...data, appointments: data.appointments.filter((a) => a.id !== id) }), "삭제했습니다.");

function AppointmentList({ items, empty, upcoming = false }: { items: Appointment[]; empty: string; upcoming?: boolean }) {
  if (items.length === 0) return <p className="muted">{empty}</p>;
  return (
    <ul className="list">
      {items.map((a) => (
        <li key={a.id}>
          <div>
            <b>{formatDateTime(a.dateTime)}</b>
            {a.booking && <> <span className={`badge ${a.booking}`}>{a.booking === "pending" ? "예약 전" : "예약 확정"}</span></>}
            <p>{a.title}{a.hospital && ` · ${a.hospital}`}</p>
            {upcoming && a.phone && <p><a href={`tel:${a.phone}`}>전화 {a.phone}</a></p>}
            {upcoming && a.booking === "pending" && (
              <details>
                <summary>예약이 확정됐어요</summary>
                <ActionForm action={(formData) => confirmBooking(a.id, formData)} submitLabel="예약 확정으로 바꾸기" resetOnSuccess={false}>
                  <label>확정된 날짜와 시간<input type="datetime-local" name="dateTime" defaultValue={a.dateTime} required /></label>
                </ActionForm>
              </details>
            )}
          </div>
          <DeleteButton id={a.id} label={`${a.title} 일정`} action={remove} />
        </li>
      ))}
    </ul>
  );
}

export default function AppointmentsPage() {
  const data = useData();
  if (!data) return <Loading />;
  const now = nowInKorea();
  const sorted = data.appointments.toSorted((a, b) => a.dateTime.localeCompare(b.dateTime));

  return (
    <>
      <h1>일정</h1>
      <p><Link href="/hospitals" className="choice">병원 찾고 예약 준비하기</Link></p>
      <section className="card">
        <h2>새 일정</h2>
        <ActionForm action={addAppointment} submitLabel="일정 등록">
          <label>일정 이름<input name="title" placeholder="예: 정기 검진" maxLength={100} required /></label>
          <label>날짜와 시간<input type="datetime-local" name="dateTime" required /></label>
          <label>병원 (선택)<input name="hospital" maxLength={100} /></label>
        </ActionForm>
      </section>
      <section className="card">
        <h2>다가오는 일정</h2>
        <AppointmentList items={sorted.filter((a) => a.dateTime >= now)} empty="예정된 일정이 없습니다." upcoming />
      </section>
      <section className="card">
        <h2>지난 일정</h2>
        <AppointmentList items={sorted.filter((a) => a.dateTime < now).reverse()} empty="지난 일정이 없습니다." />
      </section>
    </>
  );
}
