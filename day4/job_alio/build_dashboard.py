"""jobs.json 을 읽어 한 화면에서 골라 보는 dashboard.html 을 만듭니다.

- 데이터는 HTML 안에 넣어 두므로 파일을 더블클릭해도 열립니다(서버 불필요).
- 버튼 필터(지역 / 고용형태), 검색, 마감 임박 표시, A4 인쇄용 디자인.
"""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
JSON_FILE = os.path.join(HERE, "jobs.json")
OUT_FILE = os.path.join(HERE, "dashboard.html")

TEMPLATE = r"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>공공기관 IT 채용 · 대구경북</title>
<style>
  :root { --ink:#1d2433; --sub:#5b6475; --line:#e3e6ec; --bg:#f5f6f8; --card:#fff;
          --accent:#2563eb; --warn:#d9480f; --warn-bg:#fff1e8; --ok:#2b8a3e; }
  * { box-sizing:border-box; }
  body { margin:0; font-family:"Pretendard","Malgun Gothic",system-ui,sans-serif; color:var(--ink); background:var(--bg); }
  .wrap { max-width:1080px; margin:0 auto; padding:28px 20px 40px; }
  header h1 { margin:0 0 4px; font-size:24px; }
  header p { margin:0; color:var(--sub); font-size:14px; }
  .sample { margin:16px 0 0; padding:10px 14px; border-radius:8px; background:#fff8db; border:1px solid #f2d36b; font-size:14px; }
  .kpis { display:grid; grid-template-columns:repeat(3,1fr); gap:12px; margin:20px 0; }
  .kpi { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:14px 16px; }
  .kpi b { display:block; font-size:28px; margin-top:2px; font-variant-numeric:tabular-nums; }
  .kpi span { color:var(--sub); font-size:13px; }
  .kpi.warn b { color:var(--warn); }
  .toolbar { display:flex; flex-wrap:wrap; gap:16px; align-items:center; background:var(--card);
             border:1px solid var(--line); border-radius:12px; padding:12px 14px; margin-bottom:14px; }
  .group { display:flex; gap:6px; align-items:center; }
  .group > em { font-style:normal; color:var(--sub); font-size:13px; margin-right:2px; }
  .chip { border:1px solid var(--line); background:#fff; color:var(--ink); border-radius:999px;
          padding:6px 12px; font-size:13px; cursor:pointer; }
  .chip.active { background:var(--accent); border-color:var(--accent); color:#fff; }
  input[type=search] { flex:1; min-width:180px; padding:8px 12px; border:1px solid var(--line); border-radius:8px; font-size:14px; }
  label.soon { font-size:13px; display:flex; gap:6px; align-items:center; cursor:pointer; }
  .btn { border:0; background:var(--ink); color:#fff; border-radius:8px; padding:8px 12px; font-size:13px; cursor:pointer; }
  #count { color:var(--sub); font-size:13px; margin:0 2px 10px; }
  .list { display:grid; grid-template-columns:repeat(auto-fill,minmax(310px,1fr)); gap:12px; }
  .job { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:14px 16px;
         display:flex; flex-direction:column; gap:8px; }
  .job.urgent { border-color:#f5b08a; background:var(--warn-bg); }
  .job .top { display:flex; justify-content:space-between; gap:8px; align-items:flex-start; }
  .job .org { font-size:13px; color:var(--sub); }
  .job h3 { margin:0; font-size:16px; line-height:1.4; }
  .dday { flex:none; font-weight:700; font-size:13px; padding:3px 8px; border-radius:6px; background:#eef2ff; color:var(--accent); }
  .urgent .dday { background:var(--warn); color:#fff; }
  .tags { display:flex; flex-wrap:wrap; gap:6px; }
  .tag { font-size:12px; padding:2px 8px; border-radius:6px; background:#f0f2f5; color:#3b4252; }
  .meta { font-size:12px; color:var(--sub); margin-top:auto; display:flex; justify-content:space-between; }
  .meta a { color:var(--accent); text-decoration:none; font-weight:600; }
  .empty { padding:40px; text-align:center; color:var(--sub); background:var(--card); border:1px dashed var(--line); border-radius:12px; }
  footer { margin-top:24px; font-size:12px; color:var(--sub); }

  @page { size:A4 portrait; margin:14mm 12mm; }
  @media print {
    body { background:#fff; }
    .wrap { padding:0; max-width:none; }
    .toolbar, .no-print { display:none !important; }
    * { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    .list { grid-template-columns:1fr 1fr; gap:8px; }
    .job, .kpi, .kpis { break-inside:avoid; }
    .meta a { color:var(--ink); }
  }
</style>
</head>
<body>
<div class="wrap">
  <header>
    <h1>공공기관 IT 채용 · 대구경북</h1>
    <p>잡알리오(공공기관 채용정보) · 분야 정보통신 · 신입/인턴 · 갱신 <span id="updated"></span></p>
    <div class="sample" id="sample-note" hidden>⚠️ <b>예시 데이터입니다.</b> 실제 공고가 아닙니다. <code>.env</code> 에 인증키를 넣고 <code>collect_jobs.py</code> 를 실행하면 실제 공고로 바뀝니다.</div>
  </header>

  <section class="kpis">
    <div class="kpi"><span>진행 중 공고</span><b id="k-total">0</b></div>
    <div class="kpi warn"><span>7일 안에 마감</span><b id="k-soon">0</b></div>
    <div class="kpi"><span>인턴 공고</span><b id="k-intern">0</b></div>
  </section>

  <div class="toolbar">
    <div class="group" data-key="region"><em>지역</em>
      <button class="chip active" data-v="전체">전체</button>
      <button class="chip" data-v="대구">대구</button>
      <button class="chip" data-v="경북">경북</button>
    </div>
    <div class="group" data-key="type"><em>형태</em>
      <button class="chip active" data-v="전체">전체</button>
      <button class="chip" data-v="정규직">정규직</button>
      <button class="chip" data-v="인턴">인턴</button>
      <button class="chip" data-v="기타">계약·기타</button>
    </div>
    <input type="search" id="q" placeholder="기관명·제목 검색">
    <label class="soon"><input type="checkbox" id="soon"> 7일 안에 마감만</label>
    <button class="btn" id="print-btn">인쇄 / PDF</button>
  </div>

  <div id="count"></div>
  <div class="list" id="list"></div>
  <footer>출처: 재정경제부 공공기관 채용정보 조회서비스(공공데이터포털). 지원 전 반드시 원문 공고를 확인하세요.</footer>
</div>

<script>
const DATA = __DATA__;
const state = { region: "전체", type: "전체", q: "", soon: false };
const today = new Date(); today.setHours(0,0,0,0);

function dday(s) {
  if (!s) return null;
  const d = new Date(s + "T00:00:00");
  return Math.round((d - today) / 86400000);
}
function typeGroup(j) {
  const t = (j["고용형태"] || "") + " " + (j["제목"] || "");
  if (t.includes("인턴")) return "인턴";
  if (t.includes("정규직") && !t.includes("비정규")) return "정규직";
  return "기타";
}
function regionOf(j) {
  const r = j["지역"] || "";
  return { 대구: r.includes("대구"), 경북: r.includes("경북") || r.includes("경상북도") };
}
function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}

const jobs = DATA.jobs.map(j => ({ ...j, _d: dday(j["마감일"]), _t: typeGroup(j), _r: regionOf(j) }))
                     .filter(j => j._d === null || j._d >= 0);

function render() {
  const q = state.q.trim().toLowerCase();
  const shown = jobs.filter(j =>
    (state.region === "전체" || j._r[state.region]) &&
    (state.type === "전체" || j._t === state.type) &&
    (!state.soon || (j._d !== null && j._d <= 7)) &&
    (!q || (j["기관"] + " " + j["제목"]).toLowerCase().includes(q))
  );
  document.getElementById("count").textContent = `${shown.length}건 표시 / 전체 ${jobs.length}건 · 마감 임박 순`;
  const list = document.getElementById("list");
  if (!shown.length) { list.innerHTML = '<div class="empty">조건에 맞는 공고가 없습니다.</div>'; return; }
  list.innerHTML = shown.map(j => {
    const urgent = j._d !== null && j._d <= 7;
    const dd = j._d === null ? "상시" : j._d === 0 ? "오늘 마감" : `D-${j._d}`;
    const tags = [j["지역"], j["고용형태"], j["채용구분"], j["인원"] ? j["인원"] + "명" : ""].filter(Boolean)
                 .map(t => `<span class="tag">${esc(t)}</span>`).join("");
    const link = j["링크"] ? `<a href="${esc(j["링크"])}" target="_blank" rel="noopener">원문 보기 →</a>` : "<span>원문 없음(예시)</span>";
    return `<article class="job${urgent ? " urgent" : ""}">
      <div class="top"><div><div class="org">${esc(j["기관"])}</div><h3>${esc(j["제목"])}</h3></div><span class="dday">${dd}</span></div>
      <div class="tags">${tags}</div>
      <div class="meta"><span>${esc(j["시작일"])} ~ ${esc(j["마감일"] || "채용시까지")}</span>${link}</div>
    </article>`;
  }).join("");
}

document.getElementById("updated").textContent = DATA.updated;
document.getElementById("sample-note").hidden = !DATA.sample;
document.getElementById("k-total").textContent = jobs.length;
document.getElementById("k-soon").textContent = jobs.filter(j => j._d !== null && j._d <= 7).length;
document.getElementById("k-intern").textContent = jobs.filter(j => j._t === "인턴").length;

document.querySelectorAll(".group").forEach(g => g.addEventListener("click", e => {
  const b = e.target.closest(".chip"); if (!b) return;
  g.querySelectorAll(".chip").forEach(c => c.classList.toggle("active", c === b));
  state[g.dataset.key] = b.dataset.v; render();
}));
document.getElementById("q").addEventListener("input", e => { state.q = e.target.value; render(); });
document.getElementById("soon").addEventListener("change", e => { state.soon = e.target.checked; render(); });
document.getElementById("print-btn").addEventListener("click", () => window.print());
render();
</script>
</body>
</html>
"""


def main():
    if not os.path.exists(JSON_FILE):
        print("jobs.json 이 없습니다. 먼저 collect_jobs.py 를 실행하세요.", file=sys.stderr)
        return 1
    with open(JSON_FILE, encoding="utf-8") as f:
        data = json.load(f)
    blob = json.dumps(data, ensure_ascii=False).replace("</", "<\\/")
    with open(OUT_FILE, "w", encoding="utf-8") as f:
        f.write(TEMPLATE.replace("__DATA__", blob))
    kind = "예시" if data.get("sample") else "실제"
    print(f"dashboard.html 생성 ({kind} 데이터 {len(data.get('jobs', []))}건)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
