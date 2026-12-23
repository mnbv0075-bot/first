"use client";

export default function ErrorPage() {
  return (
    <div className="card notice" role="alert">
      <h2>화면을 표시하지 못했습니다</h2>
      <p>저장된 기록은 지워지지 않았습니다. 다시 시도해 주세요.</p>
      <button type="button" onClick={() => location.reload()}>다시 시도</button>
    </div>
  );
}
