import type { CSSProperties, ReactNode } from "react";
import { Wave } from "./wave";
import type { Sticker } from "@/lib/decor";
import { formatDate, formatDday, pregnancyAge, todayInKorea } from "@/lib/pregnancy";
import type { Data } from "@/lib/store";

export const stickerStyle = ({ x, y, size }: Sticker): CSSProperties => ({
  left: `${x}%`, top: `${y}%`, fontSize: `${0.75 + size * 0.6}rem`,
});

// 움직이지 않는 장식용 스티커
export function Stickers({ list }: { list: Sticker[] }) {
  return list.map((s) => (
    <span key={s.id} className="sticker" style={stickerStyle(s)} aria-hidden="true">{s.emoji}</span>
  ));
}

// 홈과 꾸미기 화면이 함께 쓰는 표지. children 에는 스티커가 들어온다.
export function Cover({ data, photoUrl, heading: Heading = "h1", action, children }: {
  data: Data; photoUrl?: string; heading?: "h1" | "p"; action?: ReactNode; children?: ReactNode;
}) {
  const { profile, decor } = data;
  const age = profile && pregnancyAge(profile.dueDate, todayInKorea());
  return (
    <section className="cover">
      <div className="cover-grid">
      <div className="cover-text">
        <Heading className="cover-title">{decor.title || (profile?.babyName ? `${profile.babyName}의 수첩` : "나의 수첩")}</Heading>
        {profile && age && (
          <>
            <p className="cover-week">임신 {age.weeks}주 {age.days}일</p>
            <p className="muted">예정일 {formatDate(profile.dueDate)}</p>
          </>
        )}
        {!profile && <p className="cover-week">열 달의 기록</p>}
        {decor.message && <p className="cover-message">{decor.message}</p>}
        {action}
      </div>
      <div className="showcase">
        <div className="showcase-bar"><b>나의 40주</b>{age && <span>{formatDday(age.daysLeft)}</span>}</div>
        <Wave weeks={age?.weeks} days={age?.days} />
        <div className="showcase-weeks"><span>초기<small>~13주</small></span><span>중기<small>14~27주</small></span><span>후기<small>28주~</small></span></div>
      {/* 브라우저 안의 사진이라 next/image 로 최적화할 수 없다 */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {photoUrl && <img className="cover-photo" src={photoUrl} alt="표지 사진" />}
      </div>
      </div>
      {children}
    </section>
  );
}
