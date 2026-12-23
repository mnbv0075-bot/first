"use client";

import Link from "next/link";
import { useState, type KeyboardEvent, type PointerEvent } from "react";
import { ActionForm } from "@/components/action-form";
import { AiDesign } from "@/components/ai-design";
import { Cover, stickerStyle } from "@/components/cover";
import { Loading } from "@/components/loading";
import { addSticker, COLORS, EMOJIS, isHex, MAX_STICKERS, PATTERNS, placeSticker, type Decor, type Sticker } from "@/lib/decor";
import { text } from "@/lib/form";
import { formatDate } from "@/lib/pregnancy";
import { update, useData } from "@/lib/store";
import { usePhotos } from "@/lib/use-photos";

const NAMES = new Map<string, string>(EMOJIS);
const ARROWS: Record<string, [number, number]> = {
  ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -4], ArrowDown: [0, 4],
};

const saveText = (formData: FormData) =>
  update((data) => ({
    ...data,
    decor: { ...data.decor, title: text(formData, "title").slice(0, 20), message: text(formData, "message").slice(0, 60) },
  }), "저장했습니다.");

export default function DecoratePage() {
  const data = useData();
  const { photos, failed } = usePhotos();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ sticker: Sticker; startX: number; startY: number; now: Sticker } | null>(null);
  const [error, setError] = useState("");

  if (!data) return <Loading />;
  const { decor } = data;
  const photoUrl = photos.find((p) => p.id === decor.photoId)?.url;
  const selected = decor.stickers.find((s) => s.id === selectedId);

  function change(edit: (decor: Decor) => Decor) {
    const result = update((d) => ({ ...d, decor: edit(d.decor) }), "");
    setError(result.ok ? "" : result.message);
    return result.ok;
  }
  const replace = (next: Sticker) =>
    change((d) => ({ ...d, stickers: d.stickers.map((s) => (s.id === next.id ? next : s)) }));
  function remove(id: string) {
    change((d) => ({ ...d, stickers: d.stickers.filter((s) => s.id !== id) }));
    setSelectedId(null);
  }
  function add(emoji: string) {
    const id = crypto.randomUUID();
    change((d) => addSticker(d, id, emoji));
    setSelectedId(id);
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, sticker: Sticker) {
    event.currentTarget.setPointerCapture(event.pointerId);
    setSelectedId(sticker.id);
    setDrag({ sticker, startX: event.clientX, startY: event.clientY, now: sticker });
  }
  function dragged(event: PointerEvent<HTMLButtonElement>) {
    if (!drag) return null;
    const cover = event.currentTarget.parentElement!.getBoundingClientRect();
    return placeSticker(drag.sticker, {
      x: drag.sticker.x + ((event.clientX - drag.startX) / cover.width) * 100,
      y: drag.sticker.y + ((event.clientY - drag.startY) / cover.height) * 100,
    });
  }
  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const now = dragged(event);
    if (drag && now) setDrag({ ...drag, now });
  }
  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    const now = dragged(event);
    if (now) replace(now);
    setDrag(null);
  }
  function pressKey(event: KeyboardEvent, sticker: Sticker) {
    const arrow = ARROWS[event.key];
    if (arrow) {
      event.preventDefault();
      setSelectedId(sticker.id);
      replace(placeSticker(sticker, { x: sticker.x + arrow[0], y: sticker.y + arrow[1] }));
    } else if (event.key === "Delete") {
      remove(sticker.id);
    }
  }

  return (
    <>
      <h1>수첩 꾸미기</h1>
      <Cover data={data} photoUrl={photoUrl} heading="p">
        {decor.stickers.map((s) => (
          <button
            key={s.id}
            type="button"
            className="sticker"
            style={stickerStyle(drag?.sticker.id === s.id ? drag.now : s)}
            aria-label={`${NAMES.get(s.emoji)} 스티커`}
            aria-pressed={s.id === selectedId}
            onFocus={() => setSelectedId(s.id)}
            onPointerDown={(event) => startDrag(event, s)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag}
            onPointerCancel={() => setDrag(null)}
            onKeyDown={(event) => pressKey(event, s)}
          >
            {s.emoji}
          </button>
        ))}
      </Cover>
      {error && <p className="error" role="alert">{error}</p>}

      <AiDesign data={data} photoUrl={photoUrl} onApply={(next) => change(() => next)} />

      <section className="card">
        <h2>스티커 <span className="muted">{decor.stickers.length}/{MAX_STICKERS}</span></h2>
        <p className="muted">스티커를 누르면 표지에 붙습니다. 표지에서 끌거나 화살표 키로 옮기세요.</p>
        <div className="choices">
          {EMOJIS.map(([emoji, name]) => (
            <button
              key={emoji}
              type="button"
              className="choice emoji"
              aria-label={`${name} 스티커 붙이기`}
              disabled={decor.stickers.length >= MAX_STICKERS}
              onClick={() => add(emoji)}
            >
              {emoji}
            </button>
          ))}
        </div>
        <div className="choices">
          <button type="button" className="choice" disabled={!selected || selected.size >= 4}
            onClick={() => selected && replace(placeSticker(selected, { size: selected.size + 1 }))}>크게</button>
          <button type="button" className="choice" disabled={!selected || selected.size <= 1}
            onClick={() => selected && replace(placeSticker(selected, { size: selected.size - 1 }))}>작게</button>
          <button type="button" className="choice" disabled={!selected}
            onClick={() => selected && remove(selected.id)}>떼기</button>
        </div>
      </section>

      <section className="card">
        <h2>색</h2>
        <div className="choices">
          {COLORS.map(({ id, label, hex }) => (
            <button key={id} type="button" className="choice" aria-pressed={decor.color === id}
              onClick={() => change((d) => ({ ...d, color: id }))}>
              <span className="swatch" style={{ background: hex }} />{label}
            </button>
          ))}
          {isHex(decor.color) && (
            <button type="button" className="choice" aria-pressed="true">
              <span className="swatch" style={{ background: decor.color }} />AI가 고른 색
            </button>
          )}
        </div>
        <h2>배경 무늬</h2>
        <div className="choices">
          {PATTERNS.map(({ id, label }) => (
            <button key={id} type="button" className="choice" aria-pressed={decor.pattern === id}
              onClick={() => change((d) => ({ ...d, pattern: id }))}>{label}</button>
          ))}
        </div>
        <h2>글자 크기</h2>
        <div className="choices">
          {[["normal", "보통"], ["large", "크게"]].map(([id, label]) => (
            <button key={id} type="button" className="choice" aria-pressed={decor.size === id}
              onClick={() => change((d) => ({ ...d, size: id }))}>{label}</button>
          ))}
        </div>
      </section>

      <section className="card">
        <h2>표지 글</h2>
        <ActionForm action={saveText} submitLabel="글 저장" resetOnSuccess={false}>
          <label>수첩 이름 (선택)<input key={`title-${decor.title}`} name="title" defaultValue={decor.title} maxLength={20} placeholder="비워 두면 태명으로 표시" /></label>
          <label>아기에게 한마디 (선택)<input key={`message-${decor.message}`} name="message" defaultValue={decor.message} maxLength={60} placeholder="예: 건강하게 만나자" /></label>
        </ActionForm>
      </section>

      <section className="card">
        <h2>표지 사진</h2>
        {failed && <p className="error" role="alert">사진을 불러오지 못했습니다. 시크릿 모드인지 확인해 주세요.</p>}
        {!failed && photos.length === 0 && <p>사진첩에 사진이 없습니다. <Link href="/photos">사진 추가하기</Link></p>}
        {photos.length > 0 && (
          <div className="choices">
            <button type="button" className="choice" aria-pressed={!photos.some((p) => p.id === decor.photoId)}
              onClick={() => change((d) => ({ ...d, photoId: null }))}>사진 없음</button>
            {photos.map((p) => (
              <button key={p.id} type="button" className="choice thumb" aria-pressed={decor.photoId === p.id}
                onClick={() => change((d) => ({ ...d, photoId: p.id }))}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.memo || `${formatDate(p.takenAt)} 사진`} />
              </button>
            ))}
          </div>
        )}
      </section>
      <p><Link href="/" className="choice">홈에서 보기</Link></p>
    </>
  );
}
