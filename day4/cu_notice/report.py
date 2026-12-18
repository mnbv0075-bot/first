# -*- coding: utf-8 -*-
"""notices.csv -> 이번 주 공지 리포트 report.html

사용법:  python report.py              (오늘이 속한 주, 월~일)
        python report.py 2026-12-18   (지정한 날짜가 속한 주)
표준 라이브러리만 사용.
"""
import csv
import html
import os
import sys
from datetime import date, datetime, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
CSV_FILE = os.path.join(HERE, "notices.csv")
OUT_FILE = os.path.join(HERE, "report.html")
SOURCE_URL = "https://www.cu.ac.kr/plaza/notice/lesson"
SOURCE_NAME = "대구가톨릭대학교 학사공지(수업/학적) 목록 첫 페이지"
KEYWORDS = ["장학", "취업", "마감"]
WEEKDAYS = ["월", "화", "수", "목", "금", "토", "일"]

# ── 색상: CLAUDE.md 색으로 바꿀 때는 이 블록만 수정 ──────────────────────
THEME_CSS = """
.viz-root {
  color-scheme: light;
  --page:           #f7f7f5;
  --surface-1:      #ffffff;
  --border:         #e4e4e0;
  --grid:           #ececea;
  --text-primary:   #191919;
  --text-secondary: #666666;
  --series-1:       #257de0;
  --accent-soft:    #e8f1fc;
}
@media (prefers-color-scheme: dark) {
  :root:where(:not([data-theme="light"])) .viz-root {
    color-scheme: dark;
    --page:           #111111;
    --surface-1:      #191919;
    --border:         #2e2e2e;
    --grid:           #2a2a2a;
    --text-primary:   #efefef;
    --text-secondary: #9c9c9c;
    --series-1:       #338ced;
    --accent-soft:    #1b2a3c;
  }
}
:root[data-theme="dark"] .viz-root {
  color-scheme: dark;
  --page: #111111; --surface-1: #191919; --border: #2e2e2e; --grid: #2a2a2a;
  --text-primary: #efefef; --text-secondary: #9c9c9c;
  --series-1: #338ced; --accent-soft: #1b2a3c;
}
"""


def esc(s):
    return html.escape(str(s), quote=True)


def load_rows():
    with open(CSV_FILE, encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))
    for r in rows:
        r["_date"] = datetime.strptime(r["날짜"], "%Y-%m-%d").date()
    return rows


def line_chart(days, counts, today):
    """요일별 공지 수 선 그래프 (SVG). 오늘 이후 요일은 점을 찍지 않는다."""
    W, H, L, R, T, B = 560, 240, 40, 16, 20, 36
    pw, ph = W - L - R, H - T - B
    ymax = max(2, max(counts))
    sx = lambda i: L + pw * i / 6
    sy = lambda v: T + ph - ph * v / ymax
    out = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="요일별 공지 수 선 그래프">']
    for v in range(0, ymax + 1):
        y = sy(v)
        out.append(f'<line x1="{L}" x2="{W-R}" y1="{y:.1f}" y2="{y:.1f}" class="grid"/>')
        out.append(f'<text x="{L-8}" y="{y+4:.1f}" class="tick" text-anchor="end">{v}</text>')
    past = [i for i, d in enumerate(days) if d <= today]
    for i, d in enumerate(days):
        cls = "tick" if d <= today else "tick future"
        out.append(f'<text x="{sx(i):.1f}" y="{H-14}" class="{cls}" text-anchor="middle">'
                   f'{WEEKDAYS[i]} {d.month}/{d.day}</text>')
    if past:
        pts = " ".join(f"{sx(i):.1f},{sy(counts[i]):.1f}" for i in past)
        out.append(f'<polyline points="{pts}" class="line"/>')
        for i in past:
            tip = f"{days[i].month}/{days[i].day}({WEEKDAYS[i]}) · {counts[i]}건"
            out.append(f'<circle cx="{sx(i):.1f}" cy="{sy(counts[i]):.1f}" r="4.5" class="dot"/>')
            out.append(f'<rect x="{sx(i)-pw/14:.1f}" y="{T}" width="{pw/7:.1f}" height="{ph}" '
                       f'class="hit" data-tip="{esc(tip)}"/>')
        peak = max(past, key=lambda i: counts[i])
        if counts[peak] > 0:
            out.append(f'<text x="{sx(peak):.1f}" y="{sy(counts[peak])-12:.1f}" class="dlabel" '
                       f'text-anchor="middle">{counts[peak]}건</text>')
    out.append("</svg>")
    return "".join(out)


def bar_chart(kw_counts):
    """키워드별 공지 수 막대 그래프 (SVG). 막대 끝 4px 둥글게, 기준선에 고정."""
    W, H, L, R, T, B = 360, 240, 40, 16, 28, 36
    pw, ph = W - L - R, H - T - B
    ymax = max(2, max(kw_counts.values()))
    sy = lambda v: T + ph - ph * v / ymax
    slot = pw / len(KEYWORDS)
    bw = min(44, slot * 0.45)
    out = [f'<svg viewBox="0 0 {W} {H}" role="img" aria-label="키워드별 공지 수 막대 그래프">']
    for v in range(0, ymax + 1):
        y = sy(v)
        out.append(f'<line x1="{L}" x2="{W-R}" y1="{y:.1f}" y2="{y:.1f}" class="grid"/>')
        out.append(f'<text x="{L-8}" y="{y+4:.1f}" class="tick" text-anchor="end">{v}</text>')
    base = sy(0)
    for i, k in enumerate(KEYWORDS):
        v = kw_counts[k]
        cx = L + slot * (i + 0.5)
        x0 = cx - bw / 2
        if v > 0:
            top = sy(v)
            r = min(4, (base - top))
            out.append(
                f'<path class="bar" d="M{x0:.1f},{base:.1f} V{top+r:.1f} '
                f'Q{x0:.1f},{top:.1f} {x0+r:.1f},{top:.1f} H{x0+bw-r:.1f} '
                f'Q{x0+bw:.1f},{top:.1f} {x0+bw:.1f},{top+r:.1f} V{base:.1f} Z"/>')
        lab_y = (sy(v) if v > 0 else base) - 8
        out.append(f'<text x="{cx:.1f}" y="{lab_y:.1f}" class="dlabel" text-anchor="middle">{v}건</text>')
        out.append(f'<text x="{cx:.1f}" y="{H-14}" class="tick" text-anchor="middle">{esc(k)}</text>')
        out.append(f'<rect x="{cx-slot/2:.1f}" y="{T}" width="{slot:.1f}" height="{ph}" class="hit" '
                   f'data-tip="{esc(f"{k} 포함 · {v}건")}"/>')
    out.append("</svg>")
    return "".join(out)


def build(ref_day):
    rows = load_rows()
    monday = ref_day - timedelta(days=ref_day.weekday())
    days = [monday + timedelta(days=i) for i in range(7)]
    week = sorted([r for r in rows if monday <= r["_date"] <= days[-1]],
                  key=lambda r: (r["_date"], r["제목"]), reverse=True)

    counts = [sum(1 for r in week if r["_date"] == d) for d in days]
    kw_counts = {k: sum(1 for r in week if r[k]) for k in KEYWORDS}
    n_total = len(week)
    n_kw = sum(1 for r in week if r["키워드"])
    n_pinned = sum(1 for r in week if r["구분"] == "공지")
    assert n_total == sum(counts)  # 표 건수 = 요일별 합계 = 핵심 숫자

    csv_time = datetime.fromtimestamp(os.path.getmtime(CSV_FILE))
    now = datetime.now()
    period = f"{monday:%Y.%m.%d}({WEEKDAYS[0]}) ~ {days[-1]:%Y.%m.%d}({WEEKDAYS[6]})"

    if week:
        trs = []
        for idx, r in enumerate(week, 1):
            d = r["_date"]
            kw = " ".join(f'<span class="chip">{esc(k)}</span>' for k in KEYWORDS if r[k]) or "-"
            kind = '<span class="pin">공지</span>' if r["구분"] == "공지" else "일반"
            trs.append(
                f"<tr><td class='num'>{idx}</td><td>{kind}</td>"
                f"<td class='nowrap'>{d:%m.%d}({WEEKDAYS[d.weekday()]})</td>"
                f"<td><a href='{esc(r['링크'])}' target='_blank' rel='noopener'>{esc(r['제목'])}</a></td>"
                f"<td>{kw}</td></tr>")
        tbody = "".join(trs)
    else:
        tbody = "<tr><td colspan='5' class='empty'>이번 주에 등록된 공지가 없습니다.</td></tr>"

    kw_note = ("이번 주 공지 중 키워드가 들어간 제목은 없습니다."
               if n_kw == 0 else f"키워드가 들어간 공지 {n_kw}건 (한 공지에 여러 키워드 가능)")

    page = f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>이번 주 학사공지 리포트 · {monday:%Y.%m.%d}</title>
<style>
{THEME_CSS}
* {{ box-sizing: border-box; }}
body {{ margin: 0; }}
.viz-root {{ background: var(--page); color: var(--text-primary); min-height: 100vh;
  font-family: "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif;
  padding: 32px 20px 24px; }}
.wrap {{ max-width: 980px; margin: 0 auto; }}
header h1 {{ font-size: 24px; margin: 0 0 6px; letter-spacing: -0.02em; }}
header p {{ margin: 0; color: var(--text-secondary); font-size: 14px; }}
.card {{ background: var(--surface-1); border: 1px solid var(--border); border-radius: 12px; padding: 18px 20px; }}
.kpis {{ display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 22px 0 12px; }}
.kpi .label {{ font-size: 13px; color: var(--text-secondary); }}
.kpi .value {{ font-size: 36px; font-weight: 700; margin-top: 4px; font-variant-numeric: tabular-nums; }}
.kpi .value small {{ font-size: 16px; font-weight: 500; color: var(--text-secondary); margin-left: 2px; }}
.kpi .sub {{ font-size: 12px; color: var(--text-secondary); margin-top: 2px; }}
.charts {{ display: grid; grid-template-columns: 3fr 2fr; gap: 12px; margin-bottom: 12px; }}
h2 {{ font-size: 15px; margin: 0 0 2px; }}
.hint {{ font-size: 12px; color: var(--text-secondary); margin: 0 0 8px; }}
svg {{ width: 100%; height: auto; display: block; overflow: visible; }}
.grid {{ stroke: var(--grid); stroke-width: 1; }}
.tick {{ fill: var(--text-secondary); font-size: 12px; }}
.tick.future {{ opacity: .45; }}
.dlabel {{ fill: var(--text-primary); font-size: 12px; font-weight: 600; }}
.line {{ fill: none; stroke: var(--series-1); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }}
.dot {{ fill: var(--series-1); stroke: var(--surface-1); stroke-width: 2; }}
.bar {{ fill: var(--series-1); }}
.hit {{ fill: transparent; cursor: default; }}
.hit:hover {{ fill: var(--text-primary); fill-opacity: .04; }}
table {{ width: 100%; border-collapse: collapse; font-size: 14px; }}
th {{ text-align: left; font-weight: 600; font-size: 12px; color: var(--text-secondary);
  border-bottom: 1px solid var(--border); padding: 8px 10px; }}
td {{ border-bottom: 1px solid var(--grid); padding: 10px; vertical-align: top; }}
tfoot td {{ border-bottom: 0; font-weight: 600; }}
td.num {{ color: var(--text-secondary); width: 36px; font-variant-numeric: tabular-nums; }}
td.nowrap {{ white-space: nowrap; font-variant-numeric: tabular-nums; }}
td.empty {{ text-align: center; color: var(--text-secondary); padding: 24px; }}
a {{ color: var(--text-primary); text-decoration-color: var(--border); text-underline-offset: 3px; }}
a:hover {{ text-decoration-color: var(--series-1); }}
.pin {{ font-size: 12px; font-weight: 600; padding: 2px 8px; border-radius: 999px;
  background: var(--accent-soft); color: var(--text-primary); white-space: nowrap; }}
.chip {{ font-size: 12px; padding: 2px 8px; border-radius: 999px; border: 1px solid var(--border); white-space: nowrap; }}
footer {{ margin-top: 20px; font-size: 12px; color: var(--text-secondary); line-height: 1.7; }}
footer a {{ color: var(--text-secondary); }}
#tip {{ position: fixed; pointer-events: none; background: var(--text-primary); color: var(--surface-1);
  font-size: 12px; padding: 6px 9px; border-radius: 6px; opacity: 0; transition: opacity .1s; white-space: nowrap; }}
@media (max-width: 720px) {{ .kpis, .charts {{ grid-template-columns: 1fr; }} }}

/* ── 화면 전용 도구 막대: 검색창 + 인쇄 버튼 ───────────────────────── */
.toolbar {{ display: flex; gap: 8px; align-items: center; margin-top: 16px; }}
.toolbar input {{ flex: 1; max-width: 320px; font: inherit; font-size: 14px; padding: 8px 12px;
  border: 1px solid var(--border); border-radius: 8px; background: var(--surface-1); color: var(--text-primary); }}
.toolbar button {{ font: inherit; font-size: 14px; padding: 8px 14px; border-radius: 8px; cursor: pointer;
  border: 1px solid var(--series-1); background: var(--series-1); color: #fff; }}
.toolbar .result {{ font-size: 13px; color: var(--text-secondary); }}

/* ── 인쇄용 디자인 (Ctrl+P / PDF 저장) ─────────────────────────────── */
@page {{ size: A4 portrait; margin: 14mm 12mm; }}
@media print {{
  /* 인쇄는 다크모드와 상관없이 항상 밝은 색 */
  .viz-root, :root:where(:not([data-theme="light"])) .viz-root {{
    color-scheme: light;
    --page: #ffffff; --surface-1: #ffffff; --border: #d6d6d2; --grid: #e6e6e3;
    --text-primary: #111111; --text-secondary: #555555; --series-1: #257de0; --accent-soft: #e8f1fc;
  }}
  * {{ -webkit-print-color-adjust: exact; print-color-adjust: exact; }}
  .no-print, .toolbar, #tip {{ display: none !important; }}
  .viz-root {{ min-height: 0; padding: 0; background: #fff; }}
  .wrap {{ max-width: none; }}
  /* A4 세로 폭(약 186mm)에서도 화면과 같은 배치 유지 */
  .kpis {{ grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 14px 0 8px; }}
  .charts {{ grid-template-columns: 3fr 2fr; gap: 8px; margin-bottom: 8px; }}
  .card {{ padding: 12px 14px; border-radius: 8px; box-shadow: none; }}
  .kpi .value {{ font-size: 28px; }}
  /* 차트·카드·표 행이 페이지 중간에서 잘리지 않게 */
  .card, .kpis, .charts, svg, tr, footer {{ break-inside: avoid; page-break-inside: avoid; }}
  h2, .hint {{ break-after: avoid; page-break-after: avoid; }}
  thead {{ display: table-header-group; }}   /* 표가 다음 장으로 넘어가면 머리글 반복 */
  tfoot {{ display: table-row-group; }}      /* 합계는 마지막에 한 번만 */
  section.card:has(#detail) {{ break-inside: auto; page-break-inside: auto; }}  /* 긴 표는 행 단위로 넘김 */
  tbody tr[hidden] {{ display: none; }}
  a {{ text-decoration: none; color: inherit; }}
  .hit:hover {{ fill: transparent; }}
}}
</style>
</head>
<body>
<div class="viz-root"><div class="wrap">
<header>
  <h1>이번 주 학사공지 리포트</h1>
  <p>{period} · 학사공지(수업/학적)</p>
  <div class="toolbar no-print">
    <input type="search" id="q" placeholder="제목 검색 (예: 전과, 휴학)" aria-label="제목 검색">
    <button type="button" id="print-btn">인쇄 / PDF 저장</button>
    <span class="result" id="q-result"></span>
  </div>
</header>

<section class="kpis">
  <div class="card kpi"><div class="label">이번 주 공지</div>
    <div class="value" id="kpi-total">{n_total}<small>건</small></div><div class="sub">아래 상세 표의 행 수</div></div>
  <div class="card kpi"><div class="label">키워드 포함 (장학·취업·마감)</div>
    <div class="value" id="kpi-kw">{n_kw}<small>건</small></div><div class="sub">제목 기준</div></div>
  <div class="card kpi"><div class="label">상단 고정 공지</div>
    <div class="value" id="kpi-pin">{n_pinned}<small>건</small></div><div class="sub">구분이 ‘공지’인 글</div></div>
</section>

<section class="charts">
  <div class="card"><h2>요일별 공지 수</h2>
    <p class="hint">등록일 기준 · 흐린 요일은 아직 오지 않은 날</p>{line_chart(days, counts, ref_day)}</div>
  <div class="card"><h2>키워드별 공지 수</h2>
    <p class="hint">{esc(kw_note)}</p>{bar_chart(kw_counts)}</div>
</section>

<section class="card">
  <h2>상세 목록</h2>
  <p class="hint">제목을 누르면 학교 홈페이지의 원문이 열립니다.</p>
  <table id="detail">
    <thead><tr><th>#</th><th>구분</th><th>등록일</th><th>제목</th><th>키워드</th></tr></thead>
    <tbody>{tbody}</tbody>
    <tfoot><tr><td colspan="5">합계 {n_total}건</td></tr></tfoot>
  </table>
</section>

<footer>
  생성 시각: {now:%Y-%m-%d %H:%M:%S}<br>
  출처: <a href="{SOURCE_URL}" target="_blank" rel="noopener">{SOURCE_NAME}</a>
  ({SOURCE_URL}) · 수집 파일 notices.csv (수집 {csv_time:%Y-%m-%d %H:%M}, 전체 {len(rows)}건 중 이번 주 {n_total}건)<br>
  목록에 표시된 제목을 그대로 사용했으므로, 사이트에서 잘린 긴 제목은 ‘..’로 끝납니다.
</footer>
</div></div>
<div id="tip" role="tooltip"></div>
<script>
const tip = document.getElementById('tip');
document.querySelectorAll('.hit').forEach(el => {{
  el.addEventListener('mousemove', e => {{
    tip.textContent = el.dataset.tip; tip.style.opacity = 1;
    tip.style.left = (e.clientX + 12) + 'px'; tip.style.top = (e.clientY - 30) + 'px';
  }});
  el.addEventListener('mouseleave', () => tip.style.opacity = 0);
}});

// 제목 검색: 상세 표에서 검색어가 들어간 행만 보이기
const q = document.getElementById('q');
const qResult = document.getElementById('q-result');
const rowsEl = [...document.querySelectorAll('#detail tbody tr')].filter(tr => !tr.querySelector('td.empty'));
q.addEventListener('input', () => {{
  const word = q.value.trim().toLowerCase();
  let shown = 0;
  rowsEl.forEach(tr => {{
    const hit = !word || tr.textContent.toLowerCase().includes(word);
    tr.hidden = !hit;
    if (hit) shown++;
  }});
  qResult.textContent = word ? `검색 결과 ${{shown}}건 / 전체 ${{rowsEl.length}}건` : '';
}});

document.getElementById('print-btn').addEventListener('click', () => window.print());
</script>
</body>
</html>"""
    with open(OUT_FILE, "w", encoding="utf-8") as f:
        f.write(page)
    return n_total, n_kw, n_pinned, counts, kw_counts, period


def main():
    ref = datetime.strptime(sys.argv[1], "%Y-%m-%d").date() if len(sys.argv) > 1 else date.today()
    n_total, n_kw, n_pinned, counts, kw_counts, period = build(ref)
    print(f"기간: {period}")
    print(f"이번 주 공지 {n_total}건 / 키워드 포함 {n_kw}건 / 상단 고정 {n_pinned}건")
    print("요일별:", ", ".join(f"{w} {c}" for w, c in zip(WEEKDAYS, counts)))
    print("키워드별:", ", ".join(f"{k} {v}" for k, v in kw_counts.items()))
    print(f"저장: {OUT_FILE}")


if __name__ == "__main__":
    main()
