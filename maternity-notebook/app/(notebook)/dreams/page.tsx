"use client";

import { ActionForm } from "@/components/action-form";
import { DeleteButton } from "@/components/delete-button";
import { Loading } from "@/components/loading";
import { DREAM_SYMBOLS, dreamEmoji, latestDreams, readDream } from "@/lib/dreams";
import { formatDate, todayInKorea } from "@/lib/pregnancy";
import { update, useData } from "@/lib/store";

const add = (formData: FormData) =>
  update((data) => {
    const dream = { id: crypto.randomUUID(), ...readDream(formData, todayInKorea()) };
    return { ...data, dreams: [...data.dreams, dream] };
  }, "태몽을 저장했습니다.");

const remove = (id: string) =>
  update((data) => ({ ...data, dreams: data.dreams.filter((d) => d.id !== id) }), "삭제했습니다.");

export default function DreamsPage() {
  const data = useData();
  if (!data) return <Loading />;

  return (
    <>
      <h1>태몽</h1>
      <section className="card">
        <h2>태몽 남기기</h2>
        <ActionForm action={add} submitLabel="태몽 저장">
          <label>어떤 꿈이었나요?
            <textarea name="story" rows={5} maxLength={2000} required placeholder="예: 맑은 강가에서 커다란 잉어를 품에 안았어요" />
          </label>
          <div className="row">
            <label>꿈에 나온 것
              <select name="symbol" defaultValue="etc">
                {DREAM_SYMBOLS.map(({ id, emoji, label }) => <option key={id} value={id}>{emoji} {label}</option>)}
              </select>
            </label>
            <label>꿈꾼 사람 (선택)<input name="dreamer" maxLength={20} placeholder="예: 엄마, 할머니" /></label>
            <label>꿈꾼 날 (선택)<input type="date" name="date" max={todayInKorea()} /></label>
          </div>
        </ActionForm>
        <p className="muted result">태몽은 이 브라우저에만 저장되고 AI에 보내지 않습니다.</p>
      </section>
      <section className="card">
        <h2>간직한 태몽</h2>
        {data.dreams.length === 0 && <p className="muted">아직 남긴 태몽이 없습니다. 가족이 대신 꾼 꿈도 적어 보세요.</p>}
        <ul className="list">
          {latestDreams(data.dreams).map((d) => (
            <li key={d.id}>
              <div className="dream">
                <span className="dream-emoji" aria-hidden="true">{dreamEmoji(d.symbol)}</span>
                <div>
                  <p className="memo">{d.story}</p>
                  <p className="muted">{[d.dreamer && `${d.dreamer}의 꿈`, d.date && formatDate(d.date)].filter(Boolean).join(" · ")}</p>
                </div>
              </div>
              <DeleteButton id={d.id} label="태몽 기록" action={remove} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
