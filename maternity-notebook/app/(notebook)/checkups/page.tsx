"use client";

import { ActionForm } from "@/components/action-form";
import { DeleteButton } from "@/components/delete-button";
import { Loading } from "@/components/loading";
import { readCheckup } from "@/lib/form";
import { formatDate, pregnancyAge, todayInKorea } from "@/lib/pregnancy";
import { update, useData } from "@/lib/store";

const add = (formData: FormData) =>
  update((data) => {
    const checkup = { id: crypto.randomUUID(), ...readCheckup(formData, todayInKorea()) };
    return { ...data, checkups: [...data.checkups, checkup] };
  }, "검진 기록을 저장했습니다.");

const remove = (id: string) =>
  update((data) => ({ ...data, checkups: data.checkups.filter((c) => c.id !== id) }), "삭제했습니다.");

export default function CheckupsPage() {
  const data = useData();
  if (!data) return <Loading />;
  const today = todayInKorea();
  const checkups = data.checkups.toSorted((a, b) => b.date.localeCompare(a.date));

  return (
    <>
      <h1>검진 기록</h1>
      <section className="card">
        <h2>새 기록</h2>
        <ActionForm action={add} submitLabel="기록 저장">
          <div className="row">
            <label>검진 날짜<input type="date" name="date" defaultValue={today} max={today} required /></label>
            <label>체중 (kg)<input type="number" name="weightKg" min="20" max="300" step="0.01" inputMode="decimal" /></label>
          </div>
          <div className="row">
            <label>수축기 혈압 (높은 값)<input type="number" name="systolic" min="50" max="260" /></label>
            <label>이완기 혈압 (낮은 값)<input type="number" name="diastolic" min="30" max="180" /></label>
          </div>
          <label>메모<textarea name="memo" rows={3} maxLength={1000} /></label>
        </ActionForm>
      </section>
      <section className="card">
        <h2>지난 기록</h2>
        {checkups.length === 0 && <p className="muted">첫 검진 기록을 남겨 보세요.</p>}
        <ul className="list">
          {checkups.map((c) => (
            <li key={c.id}>
              <div>
                <b>{formatDate(c.date)}</b>
                {data.profile && <span className="muted"> · {pregnancyAge(data.profile.dueDate, c.date).weeks}주차</span>}
                <p>체중 {c.weightKg ?? "-"}kg · 혈압 {c.systolic ?? "-"}/{c.diastolic ?? "-"}</p>
                {c.memo && <p className="memo">{c.memo}</p>}
              </div>
              <DeleteButton id={c.id} label={`${formatDate(c.date)} 검진 기록`} action={remove} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
