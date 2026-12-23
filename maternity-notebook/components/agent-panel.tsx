"use client";

import { useState, useTransition } from "react";
import { ActionForm } from "./action-form";
import { nowInKorea } from "@/lib/pregnancy";
import { addAppointment, type Data } from "@/lib/store";

// 태명, 병원, 일정 이름, 메모, 사진은 보내지 않는다
function dataForAI({ profile, appointments, checkups }: Data) {
  const now = nowInKorea();
  return {
    dueDate: profile?.dueDate,
    appointments: appointments.map((a) => a.dateTime).filter((time) => time >= now).sort().slice(0, 3),
    checkups: checkups
      .toSorted((a, b) => b.date.localeCompare(a.date))
      .slice(0, 3)
      .map(({ date, weightKg, systolic, diastolic }) => ({ date, weightKg, systolic, diastolic })),
  };
}

type Reply = {
  urgent?: boolean;
  summary: string;
  checks: { title: string; reason: string; source: string; url: string }[];
  questions: string[];
  proposal: { title: string; dateTime: string } | null;
  tools: string[];
};

const TOOL_LABEL: Record<string, string> = {
  get_notebook: "수첩 읽기",
  search_guide: "자료 찾기",
  propose_appointment: "일정 제안",
};

export function AgentPanel({ data: notebook }: { data: Data }) {
  const [reply, setReply] = useState<Reply | null>(null);
  const [replyId, setReplyId] = useState(0);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function ask(formData: FormData) {
    startTransition(async () => {
      setError("");
      setReply(null);
      try {
        const response = await fetch("/api/agent", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            question: formData.get("question"),
            consent: formData.get("consent") === "on",
            notebook: dataForAI(notebook),
          }),
        });
        const data = await response.json();
        if (!response.ok) return setError(data.message);
        setReply(data);
        setReplyId((id) => id + 1);
      } catch {
        setError("연결에 실패했습니다. 다시 시도해 주세요.");
      }
    });
  }

  return (
    <>
      <section className="card">
        <form onSubmit={(event) => { event.preventDefault(); ask(new FormData(event.currentTarget)); }}>
          <label>
            무엇을 도와드릴까요?
            <textarea name="question" rows={3} maxLength={300} required defaultValue="다음 검진을 준비해 줘" />
          </label>
          <label className="check">
            <input type="checkbox" name="consent" required />
            <span>
              만 18세 이상이며, <b>실제 내 정보가 아닌 예시 정보만</b> 입력했습니다. 질문, 임신 주차, 일정 날짜, 최근 체중과
              혈압을 AI 서비스(Google Gemini)에 보내는 데 동의합니다.
            </span>
          </label>
          <p className="muted">무료 Gemini에 보낸 내용은 Google의 서비스 개선에 쓰이고 사람이 읽을 수도 있습니다. 실제 건강 정보, 이름,
            연락처를 쓰지 마세요. 태명, 병원 이름, 메모, 사진은 보내지 않습니다.</p>
          <button disabled={pending}>{pending ? "수첩과 자료를 확인하는 중…" : "준비 목록 만들기"}</button>
        </form>
        {error && <p role="alert" className="error">{error}</p>}
      </section>

      <div aria-live="polite">
        {reply?.urgent && (
          <section className="card notice">
            <h2>지금 바로 병원에 연락하세요</h2>
            <p>급한 확인이 필요할 수 있는 증상입니다. AI의 답을 기다리지 말고 다니는 병원에 전화하세요.</p>
            <p>위급하면 <a href="tel:119">119</a>에 전화하세요.</p>
          </section>
        )}
        {reply && !reply.urgent && (
          <>
            <section className="card">
              <h2>검진 준비 목록</h2>
              <p>{reply.summary}</p>
              <ul className="list">
                {reply.checks.map((c) => (
                  <li key={c.title}>
                    <div>
                      <b>{c.title}</b>
                      <p>{c.reason}</p>
                      <a href={c.url} target="_blank" rel="noreferrer">출처: {c.source}</a>
                    </div>
                  </li>
                ))}
              </ul>
              {reply.questions.length > 0 && (
                <>
                  <h2>의료진에게 물어보세요</h2>
                  <ul>{reply.questions.map((q) => <li key={q}>{q}</li>)}</ul>
                </>
              )}
              <p className="muted">
                AI가 만든 내용이며 틀릴 수 있습니다. 진단이 아니니 중요한 결정은 의료진과 상의하세요.
              </p>
              <p className="muted">AI가 한 일: {reply.tools.map((t) => TOOL_LABEL[t] ?? t).join(" → ") || "없음"}</p>
            </section>
            {reply.proposal && (
              <section className="card">
                <h2>이 일정을 등록할까요?</h2>
                <p>아직 등록되지 않았습니다. 병원 예약 시간에 맞게 고친 뒤 승인해 주세요.</p>
                <ActionForm key={replyId} action={addAppointment} submitLabel="승인하고 등록" resetOnSuccess={false}>
                  <label>일정 이름<input name="title" defaultValue={reply.proposal.title} maxLength={100} required /></label>
                  <label>
                    날짜와 시간
                    <input type="datetime-local" name="dateTime" defaultValue={reply.proposal.dateTime} required />
                  </label>
                </ActionForm>
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
}
