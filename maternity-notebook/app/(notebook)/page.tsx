"use client";

import Link from "next/link";
import { Cover, Stickers } from "@/components/cover";
import { Shortcuts } from "@/components/shortcuts";
import { Loading } from "@/components/loading";
import { dreamEmoji, latestDreams } from "@/lib/dreams";
import { GUIDES, guidesForWeek } from "@/lib/guides";
import {
  addDays, formatDate, formatDateTime, nowInKorea, pregnancyAge, todayInKorea,
} from "@/lib/pregnancy";
import { update, useData } from "@/lib/store";
import { usePhotos } from "@/lib/use-photos";

const visitGuide = GUIDES.find((g) => g.id === "visit-interval")!;

// 발표할 때 쓰는 가짜 정보: 24주차, 4주 전 검진, 예정된 일정 없음
function fillDemo() {
  const today = todayInKorea();
  update((data) => ({
    ...data,
    profile: { dueDate: addDays(today, 112), babyName: "튼튼이" },
    checkups: [{
      id: crypto.randomUUID(), date: addDays(today, -28), weightKg: 60.2, systolic: 116, diastolic: 74, memo: "예시 기록",
    }],
    appointments: [],
    dreams: [{
      id: crypto.randomUUID(), story: "맑은 강가에서 커다란 잉어를 품에 안았어요.", symbol: "fish", dreamer: "할머니", date: "",
    }],
  }), "");
}

export default function HomePage() {
  const data = useData();
  const { photos } = usePhotos();
  if (!data) return <Loading />;

  const { profile } = data;
  const age = profile && pregnancyAge(profile.dueDate, todayInKorea());
  const now = nowInKorea();
  const next = data.appointments
    .filter((a) => a.dateTime >= now)
    .toSorted((a, b) => a.dateTime.localeCompare(b.dateTime))[0];
  const last = data.checkups.toSorted((a, b) => b.date.localeCompare(a.date))[0];
  const isEmpty = !profile && data.checkups.length === 0 && data.appointments.length === 0 && data.dreams.length === 0;
  const dream = latestDreams(data.dreams)[0];

  return (
    <div className="home">
      <Cover
        data={data}
        photoUrl={photos.find((p) => p.id === data.decor.photoId)?.url}
        action={profile
          ? <Link href="/agent" className="primary">다음 검진 준비하기</Link>
          : <Link href="/profile" className="primary">예정일 입력하기</Link>}
      >
        <Stickers list={data.decor.stickers} />
      </Cover>

      <Shortcuts />

      <div className="pair">
      <section className="card">
        <h2>다음 일정</h2>
        {next ? (
          <p>
            <b>{formatDateTime(next.dateTime)}</b><br />
            {next.title}{next.hospital && ` · ${next.hospital}`}
            {next.booking === "pending" && <><br /><Link href="/appointments">아직 예약 전입니다. 예약 확인하기</Link></>}
          </p>
        ) : (
          <p>예정된 일정이 없습니다. <Link href="/appointments">일정 등록하기</Link></p>
        )}
      </section>

      <section className="card">
        <h2>최근 검진</h2>
        {last ? (
          <p>
            <b>{formatDate(last.date)}</b><br />
            체중 {last.weightKg ?? "-"}kg · 혈압 {last.systolic ?? "-"}/{last.diastolic ?? "-"}
          </p>
        ) : (
          <p>아직 기록이 없습니다. <Link href="/checkups">검진 기록하기</Link></p>
        )}
      </section>
      </div>

      <section className="card dream-card">
        <h2>태몽</h2>
        {dream ? (
          <div className="dream">
            <span className="dream-emoji" aria-hidden="true">{dreamEmoji(dream.symbol)}</span>
            <div>
              <p className="memo dream-short">{dream.story}</p>
              {dream.dreamer && <p className="muted">{dream.dreamer}의 꿈</p>}
              <Link href="/dreams">태몽 모두 보기</Link>
            </div>
          </div>
        ) : (
          <p>아기를 기다리며 꾼 꿈이 있나요? <Link href="/dreams">태몽 남기기</Link></p>
        )}
      </section>

      <details className="card notice">
        <summary>바로 병원에 연락해야 하는 증상</summary>
        <p>출혈, 심한 복통, 물처럼 흐르는 분비물, 심한 두통이나 시야 이상, 태동 감소</p>
        <p>위급하면 <a href="tel:119">119</a>에 전화하세요.</p>
      </details>

      {profile && age ? (
        <section className="card">
          <h2>이 시기 안내</h2>
          {[...guidesForWeek(age.weeks), visitGuide].map((g) => (
            <p key={g.id}>
              <b>{g.title}</b><br />
              {g.text} <a href={g.url} target="_blank" rel="noreferrer">출처: {g.source}</a>
            </p>
          ))}
          <p className="muted">일반적인 안내입니다. 필요한 검사와 시기는 담당 의료진과 확인하세요.</p>
        </section>
      ) : (
        <section className="card">
          <h2>출산 예정일을 알려주세요</h2>
          <p>예정일을 입력하면 임신 주차와 D-day를 보여드립니다.</p>
          {isEmpty && <button type="button" className="text" onClick={fillDemo}>예시 데이터로 둘러보기</button>}
        </section>
      )}
    </div>
  );
}
