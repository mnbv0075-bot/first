# -*- coding: utf-8 -*-
"""학사공지 목록에서 최근 공지 5개를 골라 상세 페이지 본문 수집 -> notices_detail_raw.csv

- 표준 라이브러리만 사용
- robots.txt 확인 후 허용될 때만 수집
- 최대 5개, 요청 사이 1.5초 대기
- 상세 페이지 구조:
    div.board_view
      div.view_info    : 제목(h6), 작성일, 작성자, 조회수
      div.view_images  : 본문 포스터 이미지(img)  <- 이 게시판은 핵심 내용이 대부분 여기
      div.view_content : 편집기로 쓴 본문 텍스트
      ul.attach        : 첨부파일 링크
- 한 줄 요약은 이 원본(raw)을 읽고 notices_detail.csv 에 따로 정리
"""
import csv
import html
import os
import re
import time
import urllib.request
import urllib.robotparser

BASE = "https://www.cu.ac.kr"
LIST_URL = BASE + "/plaza/notice/lesson"
USER_AGENT = "Mozilla/5.0 (compatible; notice-collector/1.0)"
DELAY_SEC = 1.5
MAX_ITEMS = 5
HERE = os.path.dirname(os.path.abspath(__file__))
OUT_FILE = os.path.join(HERE, "notices_detail_raw.csv")


def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    with urllib.request.urlopen(req, timeout=30) as resp:
        return resp.read().decode(resp.headers.get_content_charset() or "utf-8", errors="replace")


def strip_tags(s):
    s = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", s, flags=re.S)
    s = re.sub(r"<br\s*/?>|</p>|</div>|</li>", "\n", s)
    s = html.unescape(re.sub(r"<[^>]+>", " ", s))
    return "\n".join(" ".join(line.split()) for line in s.splitlines() if line.strip())


def block(page, cls, tag="div"):
    m = re.search(rf'<{tag} class="{cls}"[^>]*>(.*?)</{tag}>\s*(?:<|$)', page, re.S)
    return m.group(1) if m else ""


def parse_list(page):
    rows = []
    for tr in re.findall(r"<tr>(.*?)</tr>", page, re.S):
        a = re.search(r"<a href=['\"]([^'\"]*mode=view[^'\"]*)['\"][^>]*>(.*?)</a>", tr, re.S)
        d = re.search(r"<td>(\d{4}/\d{2}/\d{2})</td>", tr)
        if a and d:
            rows.append({
                "제목": strip_tags(a.group(2)),
                "날짜": d.group(1).replace("/", "-"),
                "링크": BASE + html.unescape(a.group(1)),
            })
    return rows


def parse_detail(page):
    view = page[page.find('class="board_view"'):]
    title = re.search(r"<h6>(.*?)</h6>", view, re.S)
    images = re.findall(r'<img[^>]+src="([^"]+)"', block(view, "view_images"))
    content = block(view, "view_content")
    images += re.findall(r'<img[^>]+src="([^"]+)"', content)
    attach = [strip_tags(x) for x in re.findall(r"<a href=\"/bbs/nfupload_down[^\"]*\">(.*?)</a>",
                                                  block(view, "attach", "ul"), re.S)]
    return {
        "전체제목": strip_tags(title.group(1)) if title else "",
        "본문텍스트": strip_tags(content),
        "본문이미지": " | ".join(BASE + s if s.startswith("/") else s for s in images),
        "첨부파일": " | ".join(attach),
    }


def main():
    rp = urllib.robotparser.RobotFileParser()
    rp.parse(fetch(BASE + "/robots.txt").splitlines())
    if not rp.can_fetch(USER_AGENT, LIST_URL):
        raise SystemExit("robots.txt 가 수집을 허용하지 않습니다.")
    print("[1] robots.txt 허용 확인")

    time.sleep(DELAY_SEC)
    rows = parse_list(fetch(LIST_URL))
    # 상단 고정 공지와 일반 공지가 섞여 있으므로 날짜 기준 최신순 정렬 후 5개
    rows.sort(key=lambda r: r["날짜"], reverse=True)
    picked = rows[:MAX_ITEMS]
    print(f"[2] 목록 {len(rows)}건 중 최근 {len(picked)}건 선택")

    for i, r in enumerate(picked, 1):
        time.sleep(DELAY_SEC)
        r.update(parse_detail(fetch(r["링크"])))
        if r["전체제목"]:
            r["제목"] = r["전체제목"]
        print(f"  ({i}) {r['날짜']} {r['제목']}")
        print(f"      텍스트 {len(r['본문텍스트'])}자 / 이미지 {len(r['본문이미지'].split(' | ')) if r['본문이미지'] else 0}개 / 첨부 {r['첨부파일'] or '없음'}")

    fields = ["제목", "날짜", "링크", "본문텍스트", "본문이미지", "첨부파일"]
    with open(OUT_FILE, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore")
        w.writeheader()
        w.writerows(picked)
    print(f"[3] 저장: {OUT_FILE}")


if __name__ == "__main__":
    main()
