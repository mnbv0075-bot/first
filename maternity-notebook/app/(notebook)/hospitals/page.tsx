"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ActionForm } from "@/components/action-form";
import { Loading } from "@/components/loading";
import {
  DAYS, directionsUrl, FILTERS, formatDistance, formatHours, isOpenAt, NEAR_KM, nearest, searchHospitals, weekday,
  type Found, type Hospital, type Position,
} from "@/lib/hospitals";
import { formatDate, nowInKorea, todayInKorea } from "@/lib/pregnancy";
import { addAppointment, useData } from "@/lib/store";

const PAGE = 10;
type Source = { asOf: string; hospitals: Hospital[] };

const unique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b, "ko"));

function HospitalItem({ hospital: h, today, onChoose }: { hospital: Found; today: number; onChoose: () => void }) {
  return (
    <li>
      <div className="hospital">
        <b>{h.name}</b>{h.distance !== null && <span className="distance"> {formatDistance(h.distance)}</span>}
        <p className="tags">
          <span className="badge">산부인과 전문의 {h.doctors}명</span>
          {h.delivery && <span className="badge">분만실 {h.delivery}병상</span>}
          {h.fertility && <span className="badge">난임시술</span>}
          {h.night && <span className="badge">야간 응급실</span>}
        </p>
        <p>{h.address}{h.place && <span className="muted"> ({h.place})</span>}</p>
        <p className="muted">{h.type} · {h.hours ? `오늘(${DAYS[today]}) ${formatHours(h.hours[today])}` : "진료 시간은 전화로 확인"}</p>
        {(h.hours || h.parking || h.lunch) && (
          <details>
            <summary aria-label={`${h.name} 진료 시간과 주차`}>진료 시간과 주차</summary>
            {h.hours && (
              <ul className="week-hours">
                {[1, 2, 3, 4, 5, 6, 0].map((day) => (
                  <li key={day} className={day === today ? "today" : undefined}><span>{DAYS[day]}</span>{formatHours(h.hours![day])}</li>
                ))}
              </ul>
            )}
            {h.lunch && <p>평일 점심시간 {h.lunch}</p>}
            {h.parking && <p>주차 {h.parking}대</p>}
          </details>
        )}
        <div className="choices">
          {h.phone && <a className="choice" href={`tel:${h.phone}`} aria-label={`${h.name} 전화 ${h.phone}`}>전화 {h.phone}</a>}
          <a className="choice" href={directionsUrl(h)} target="_blank" rel="noreferrer" aria-label={`${h.name} 길찾기`}>길찾기</a>
          {h.url && <a className="choice" href={h.url} target="_blank" rel="noreferrer" aria-label={`${h.name} 홈페이지`}>홈페이지</a>}
          <button type="button" aria-label={`${h.name} 예약 준비`} onClick={onChoose}>예약 준비</button>
        </div>
      </div>
    </li>
  );
}

export default function HospitalsPage() {
  const data = useData();
  const [source, setSource] = useState<Source | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [sido, setSido] = useState("");
  const [sigungu, setSigungu] = useState("");
  const [filters, setFilters] = useState<string[]>([]);
  const [position, setPosition] = useState<Position | null>(null);
  const [locating, setLocating] = useState(false);
  const [message, setMessage] = useState("");
  const [shown, setShown] = useState(PAGE);
  const [chosen, setChosen] = useState<Found | null>(null);
  const [dateTime, setDateTime] = useState("");
  const booking = useRef<HTMLElement>(null);

  useEffect(() => {
    fetch("/hospitals.json")
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then(setSource, () => setFailed(true));
  }, []);
  useEffect(() => {
    if (chosen) booking.current?.scrollIntoView({ block: "start" });
  }, [chosen]);

  if (!data) return <Loading />;

  function nearby() {
    setMessage("");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosition({ x: coords.longitude, y: coords.latitude });
        setQuery(""); setSido(""); setSigungu(""); setShown(PAGE); setLocating(false);
      },
      () => {
        setMessage("현재 위치를 알 수 없습니다. 브라우저의 위치 권한을 허용하거나 지역을 골라 주세요.");
        setLocating(false);
      },
      { timeout: 10_000, maximumAge: 300_000 },
    );
  }

  const today = weekday(todayInKorea());
  const hospitals = source?.hospitals ?? [];
  const ready = !!(query.trim() || sido || position);
  const all = ready ? searchHospitals(hospitals, { query, sido, sigungu, position, filters }) : [];
  const onlyNear = !!position && !sido && !query.trim();
  const found = onlyNear ? nearest(all) : all;
  const isFar = onlyNear && found.length > 0 && (found[0].distance ?? 0) > NEAR_KM;
  const usesHours = filters.includes("saturday") || filters.includes("sunday");

  return (
    <>
      <h1>병원 찾기</h1>
      <section className="card">
        <div className="finder">
          <button type="button" className="near" disabled={locating || !source} onClick={nearby}>
            {locating ? "위치 확인 중…" : "내 주변 산부인과 찾기"}
          </button>
          <div className="row">
            <label>시·도
              <select value={sido} onChange={(e) => { setSido(e.target.value); setSigungu(""); setShown(PAGE); }}>
                <option value="">전체</option>
                {unique(hospitals.map((h) => h.sido)).map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
            <label>시·군·구
              <select value={sigungu} disabled={!sido} onChange={(e) => { setSigungu(e.target.value); setShown(PAGE); }}>
                <option value="">전체</option>
                {unique(hospitals.filter((h) => h.sido === sido).map((h) => h.sigungu)).map((name) => <option key={name}>{name}</option>)}
              </select>
            </label>
          </div>
          <label>병원 이름이나 동네
            <input type="search" value={query} maxLength={50} placeholder="예: 수성구, 역삼동, 병원 이름"
              onChange={(e) => { setQuery(e.target.value); setShown(PAGE); }} />
          </label>
          <div className="choices" role="group" aria-label="조건">
            {FILTERS.map(({ id, label }) => (
              <button key={id} type="button" className="choice" aria-pressed={filters.includes(id)}
                onClick={() => { setFilters((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id])); setShown(PAGE); }}>
                {label}
              </button>
            ))}
          </div>
        </div>
        {message && <p className="error" role="alert">{message}</p>}
        {failed && <p className="error" role="alert">병원 자료를 불러오지 못했습니다. 새로고침해 주세요.</p>}
        <p className="muted">검색은 이 브라우저 안에서 이루어지고, 이 앱은 위치와 검색어를 어디에도 보내지 않습니다.</p>
      </section>

      <section className="card">
        <h2 role="status">
          {!source && !failed ? "병원 자료를 불러오는 중…" : ready ? `산부인과 ${found.length.toLocaleString("ko-KR")}곳` : "찾은 병원"}
        </h2>
        {source && !ready && <p>내 주변에서 찾거나 지역을 고르면 전국 {hospitals.length.toLocaleString("ko-KR")}곳 가운데 찾아 드립니다.</p>}
        {ready && found.length > 0 && <p className="muted">{isFar ? `${NEAR_KM}km 안에는 없어서 가장 가까운 곳을 보여 드려요` : onlyNear ? `${NEAR_KM}km 안, 가까운 순` : position ? "가까운 순" : "산부인과 전문의가 많은 순"}</p>}
        {usesHours && <p className="muted">진료 시간을 신고한 병원만 나옵니다. 신고하지 않은 병원도 주말에 진료할 수 있습니다.</p>}
        {source && ready && found.length === 0 && <p>조건에 맞는 병원이 없습니다. 조건을 줄이거나 다른 지역으로 찾아 보세요.</p>}
        <ul className="list">
          {found.slice(0, shown).map((h) => (
            <HospitalItem key={h.name + h.address} hospital={h} today={today} onChoose={() => { setChosen(h); setDateTime(""); }} />
          ))}
        </ul>
        {found.length > shown && <button type="button" className="choice more" onClick={() => setShown(shown + PAGE)}>더 보기</button>}
        {source && (
          <p className="muted">
            자료: <a href="https://www.data.go.kr/data/15051059/fileData.do" target="_blank" rel="noreferrer">건강보험심사평가원, 전국 병의원 및 약국 현황</a>
            ({formatDate(source.asOf)} 기준, 산부인과 전문의가 있는 곳). 그 뒤에 바뀌었을 수 있으니 방문하기 전에 전화로 확인하세요.
          </p>
        )}
      </section>

      <section className="card" ref={booking}>
        <h2>예약 준비</h2>
        <p>
          <b>이 앱이 병원에 예약을 넣지는 않습니다.</b> 희망 일시를 저장하고 병원에 전화해 예약한 뒤, 확정되면 일정에서 상태를 바꿔 주세요.
        </p>
        <ActionForm key={chosen ? chosen.name + chosen.address : ""} action={addAppointment} submitLabel="수첩에 저장" resetOnSuccess={false}>
          <label>병원<input name="hospital" defaultValue={chosen?.name} maxLength={100} required /></label>
          <label>전화번호 (선택)<input type="tel" name="phone" defaultValue={chosen?.phone} maxLength={20} /></label>
          <label>일정 이름<input name="title" defaultValue="산부인과 진료" maxLength={100} required /></label>
          <label>희망 날짜와 시간
            <input type="datetime-local" name="dateTime" min={nowInKorea()} onChange={(e) => setDateTime(e.target.value)} required />
          </label>
          {chosen && dateTime && isOpenAt(chosen, dateTime) === false && (
            <p className="error" role="status">
              신고된 진료 시간이 아닙니다. {DAYS[weekday(dateTime)]}요일: {formatHours(chosen.hours![weekday(dateTime)])}
            </p>
          )}
          <label>
            예약 상태
            <select name="booking" defaultValue="pending">
              <option value="pending">예약 전 (아직 병원에 연락하지 않음)</option>
              <option value="confirmed">예약 확정 (병원에서 확인받음)</option>
            </select>
          </label>
        </ActionForm>
        {chosen?.phone && <p className="result"><a className="primary" href={`tel:${chosen.phone}`}>{chosen.name}에 전화하기</a></p>}
        <p className="result"><Link href="/appointments">저장한 일정 보기</Link></p>
        <p className="muted">분만 가능 여부와 초진 예약 방법은 병원마다 다르니 전화로 확인하세요. 위급하면 <a href="tel:119">119</a>에 전화하세요.</p>
      </section>
    </>
  );
}
