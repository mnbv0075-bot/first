"use client";

import { useState, useTransition } from "react";
import { Cover, Stickers } from "./cover";
import { themeProps } from "./theme";
import type { Decor } from "@/lib/decor";
import { applyDesign, hasChange, type Design } from "@/lib/design";
import type { Data } from "@/lib/store";

const EXAMPLES = ["벚꽃 느낌으로 꾸며줘", "밤하늘처럼 바꿔줘", "글씨를 크게 해줘"];

export function AiDesign({ data, photoUrl, onApply }: {
  data: Data;
  photoUrl?: string;
  onApply: (decor: Decor) => boolean;
}) {
  const [request, setRequest] = useState("");
  const [reply, setReply] = useState("");
  const [urgent, setUrgent] = useState(false);
  const [proposal, setProposal] = useState<Decor | null>(null);
  const [previous, setPrevious] = useState<Decor | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const { decor } = data;

  function clear() {
    setReply("");
    setUrgent(false);
    setProposal(null);
    setPrevious(null);
    setError("");
  }

  function ask(consent: boolean) {
    startTransition(async () => {
      clear();
      try {
        const response = await fetch("/api/design", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          // 수첩 이름, 한마디, 태명, 기록, 사진은 보내지 않는다
          body: JSON.stringify({
            request,
            consent,
            current: {
              color: decor.color, pattern: decor.pattern, size: decor.size, stickers: decor.stickers.map((s) => s.emoji),
            },
          }),
        });
        const result = await response.json();
        if (!response.ok) return setError(result.message);
        if (result.urgent) return setUrgent(true);
        const design = result.design as Design;
        setReply(design.reply);
        if (hasChange(design)) setProposal(applyDesign(decor, design, () => crypto.randomUUID()));
      } catch {
        setError("연결에 실패했습니다. 다시 시도해 주세요.");
      }
    });
  }

  function apply() {
    if (!proposal || !onApply(proposal)) return;
    setPrevious(decor);
    setProposal(null);
    setReply("적용했습니다.");
  }
  function undo() {
    if (!previous || !onApply(previous)) return;
    setPrevious(null);
    setReply("원래대로 되돌렸습니다.");
  }

  return (
    <section className="card">
      <h2>AI에게 말해서 꾸미기</h2>
      <form onSubmit={(event) => {
        event.preventDefault();
        ask(new FormData(event.currentTarget).get("consent") === "on");
      }}>
        <label>
          어떻게 바꿔 드릴까요?
          <textarea rows={2} maxLength={200} required value={request} placeholder="예: 바다 느낌으로 꾸며줘"
            onChange={(event) => setRequest(event.target.value)} />
        </label>
        <div className="choices">
          {EXAMPLES.map((example) => (
            <button key={example} type="button" className="choice" onClick={() => setRequest(example)}>{example}</button>
          ))}
        </div>
        <label className="check">
          <input type="checkbox" name="consent" required />
          <span>
            만 18세 이상이며, 쓴 내용과 지금 색, 무늬, 글자 크기, 스티커를 AI 서비스(Google Gemini)에 보내는 데 동의합니다.
          </span>
        </label>
        <p className="muted">
          무료 Gemini에 보낸 내용은 Google의 서비스 개선에 쓰이고 사람이 읽을 수도 있습니다. 실제 이름, 연락처, 건강 정보를
          쓰지 마세요. 수첩 이름, 한마디, 태명, 기록, 사진은 보내지 않습니다.
        </p>
        <button disabled={pending}>{pending ? "디자인을 고르는 중…" : "AI에게 부탁하기"}</button>
      </form>

      <div aria-live="polite">
        {error && <p className="error result">{error}</p>}
        {urgent && (
          <p className="error result">
            급한 확인이 필요할 수 있는 증상입니다. 지금 다니는 병원에 전화하세요. 위급하면 <a href="tel:119">119</a>에 전화하세요.
          </p>
        )}
        {reply && <p className="result">{reply}</p>}
        {proposal && (
          <>
            <p className="muted">AI가 만든 미리보기입니다. 아직 적용되지 않았습니다.</p>
            <div {...themeProps(proposal)} className="theme preview">
              <Cover data={{ ...data, decor: proposal }} photoUrl={photoUrl} heading="p"><Stickers list={proposal.stickers} /></Cover>
            </div>
            <div className="choices">
              <button type="button" onClick={apply}>이대로 적용</button>
              <button type="button" className="choice" onClick={clear}>취소</button>
            </div>
          </>
        )}
        {previous && <button type="button" className="choice" onClick={undo}>되돌리기</button>}
      </div>
    </section>
  );
}
