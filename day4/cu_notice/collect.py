# -*- coding: utf-8 -*-
"""대구가톨릭대 학사공지(수업/학적) 첫 페이지 수집 -> notices.csv

- 표준 라이브러리만 사용 (pip 설치 불필요)
- robots.txt 확인 후 허용될 때만 수집
- 요청 사이 1초 이상 대기, 첫 페이지만 수집
- 제목에 장학/취업/마감이 있으면 표시
- 실패하면 웹훅(.env 의 WEBHOOK_URL)으로 알림, 모든 실행은 run_log.txt 에 기록
  실패로 보는 상황: 사이트 접속 실패 / robots.txt 거부 / 결과 0건 / 저장 실패
"""
import csv
import html
import json
import os
import re
import sys
import time
import traceback
import urllib.error
import urllib.request
import urllib.robotparser
from datetime import datetime
from urllib.parse import urljoin

BASE = "https://www.cu.ac.kr"
LIST_URL = BASE + "/plaza/notice/lesson"
ROBOTS_URL = BASE + "/robots.txt"
USER_AGENT = "Mozilla/5.0 (compatible; notice-collector/1.0)"
DELAY_SEC = 1.5          # 요청 사이 대기 시간 (1초 이상)
KEYWORDS = ["장학", "취업", "마감"]

HERE = os.path.dirname(os.path.abspath(__file__))
OUT_FILE = os.path.join(HERE, "notices.csv")     # 작업 스케줄러에서 실행해도 이 폴더에 저장
RUN_LOG = os.path.join(HERE, "run_log.txt")
ENV_FILE = os.path.join(HERE, ".env")


class CollectError(Exception):
    """알림을 보낼 실패. stage 는 실패 단계(사람이 읽는 이름)."""
    def __init__(self, stage, detail):
        super().__init__(detail)
        self.stage = stage
        self.detail = detail


# ── 설정 / 기록 / 알림 ────────────────────────────────────────────────────
def load_env(path=ENV_FILE):
    """.env 의 KEY=VALUE 를 읽는다. 이미 환경변수에 있으면 그 값을 우선."""
    values = {}
    if os.path.exists(path):
        with open(path, encoding="utf-8-sig") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                values[k.strip()] = v.strip().strip('"').strip("'")
    if os.environ.get("WEBHOOK_URL"):
        values["WEBHOOK_URL"] = os.environ["WEBHOOK_URL"]
    return values


def scrub(text):
    """알림·기록에 개인 경로(사용자 이름이 든 폴더)가 들어가지 않게 가린다."""
    for path, label in ((HERE, "<작업폴더>"), (os.path.expanduser("~"), "~")):
        text = text.replace(path, label).replace(path.replace("\\", "/"), label)
    return text


def write_log(status, message):
    line = f"{datetime.now():%Y-%m-%d %H:%M:%S} | {status} | {message}\n"
    try:
        with open(RUN_LOG, "a", encoding="utf-8") as f:
            f.write(line)
    except OSError:
        print("    (run_log.txt 기록 실패)", file=sys.stderr)


def notify(webhook_url, stage, detail):
    """웹훅으로 실패 알림. 슬랙(text)·디스코드(content) 둘 다 받을 수 있는 형태.
    메시지에는 웹훅 주소나 개인정보를 넣지 않는다. 결과를 문자열로 돌려준다."""
    if not webhook_url:
        return "알림 생략(.env 에 WEBHOOK_URL 없음)"
    text = (
        "⚠️ 학사공지 수집 실패\n"
        f"- 시각: {datetime.now():%Y-%m-%d %H:%M}\n"
        f"- 단계: {stage}\n"
        f"- 오류: {detail}\n"
        f"- 수집 대상: {LIST_URL}\n"
        "- 조치: run_log.txt 를 확인하고 collect.py 를 다시 실행하세요."
    )
    body = json.dumps({"text": text, "content": text}).encode("utf-8")
    req = urllib.request.Request(
        webhook_url, data=body, method="POST",
        headers={"Content-Type": "application/json", "User-Agent": USER_AGENT},
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            return f"알림 전송 성공(HTTP {resp.status})"
    except Exception as e:                       # 알림 실패가 원래 오류를 가리지 않게
        return f"알림 전송 실패({type(e).__name__})"


# ── 수집 ──────────────────────────────────────────────────────────────────
def fetch(url):
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=30) as resp:
            charset = resp.headers.get_content_charset() or "utf-8"
            return resp.read().decode(charset, errors="replace")
    except urllib.error.HTTPError as e:
        raise CollectError("사이트 접속", f"HTTP {e.code} {e.reason} ({url})")
    except urllib.error.URLError as e:
        raise CollectError("사이트 접속", f"연결 실패: {e.reason} ({url})")
    except TimeoutError:
        raise CollectError("사이트 접속", f"응답 시간 초과 ({url})")


def check_robots():
    """robots.txt 를 읽어 목록 페이지 수집 허용 여부를 반환."""
    rp = urllib.robotparser.RobotFileParser()
    rp.parse(fetch(ROBOTS_URL).splitlines())
    return rp.can_fetch(USER_AGENT, LIST_URL)


def strip_tags(s):
    s = re.sub(r"<[^>]+>", " ", s)
    return re.sub(r"\s+", " ", html.unescape(s)).strip()


def parse(page):
    """목록 표(tbody)의 각 행에서 구분, 제목, 날짜, 링크를 추출."""
    m = re.search(r'<div class="board_list">.*?<tbody>(.*?)</tbody>', page, re.S)
    if not m:
        return []
    rows = []
    seen = set()
    for tr in re.findall(r"<tr>(.*?)</tr>", m.group(1), re.S):
        a = re.search(r"<a href=['\"]([^'\"]*mode=view[^'\"]*)['\"][^>]*>(.*?)</a>", tr, re.S)
        date = re.search(r"<td>\s*(\d{4}/\d{2}/\d{2})\s*</td>", tr)
        if not a or not date:
            continue
        first_td = re.search(r"<td>(.*?)</td>", tr, re.S)
        kind = strip_tags(re.sub(r"<!--.*?-->", "", first_td.group(1), flags=re.S)) if first_td else ""
        link = urljoin(BASE, html.unescape(a.group(1)))
        if link in seen:
            continue
        seen.add(link)
        title = strip_tags(a.group(2))
        hits = [k for k in KEYWORDS if k in title]
        row = {
            "구분": "공지" if kind == "공지" else "일반",
            "제목": title,
            "날짜": date.group(1).replace("/", "-"),
            "링크": link,
        }
        for k in KEYWORDS:
            row[k] = "O" if k in hits else ""
        row["키워드"] = ",".join(hits)
        rows.append(row)
    return rows


def collect():
    print(f"[1] robots.txt 확인: {ROBOTS_URL}")
    if not check_robots():
        raise CollectError("robots.txt", "수집이 허용되지 않은 경로입니다.")
    print("    -> 허용됨")

    time.sleep(DELAY_SEC)  # 요청 간 대기
    print(f"[2] 첫 페이지 수집: {LIST_URL}")
    rows = parse(fetch(LIST_URL))
    if not rows:
        raise CollectError("결과 0건", "공지를 찾지 못했습니다. 페이지 구조가 바뀌었을 수 있습니다.")

    fields = ["구분", "제목", "날짜", "링크"] + KEYWORDS + ["키워드"]
    try:
        with open(OUT_FILE, "w", newline="", encoding="utf-8-sig") as f:  # 엑셀 한글 호환
            w = csv.DictWriter(f, fieldnames=fields)
            w.writeheader()
            w.writerows(rows)
    except OSError as e:
        hint = " (엑셀 등에서 notices.csv 를 열어 두었는지 확인)" if isinstance(e, PermissionError) else ""
        raise CollectError("저장", f"{type(e).__name__}: {e.strerror or e}{hint}")

    print(f"[3] 저장 완료: {os.path.basename(OUT_FILE)}")
    print(f"\n총 수집 건수: {len(rows)}건")
    for k in KEYWORDS:
        print(f"  '{k}' 포함: {sum(1 for r in rows if r[k])}건")
    print(f"  키워드 1개 이상: {sum(1 for r in rows if r['키워드'])}건")
    return rows


def main():
    env = load_env()
    try:
        rows = collect()
    except CollectError as e:
        stage, detail = e.stage, scrub(e.detail)
    except Exception as e:                       # 예상 못한 오류도 알림
        stage, detail = "예상하지 못한 오류", scrub(f"{type(e).__name__}: {e}")
        traceback.print_exc()
    else:
        write_log("성공", f"{len(rows)}건 저장")
        return 0

    print(f"\n[실패] {stage}: {detail}", file=sys.stderr)
    result = notify(env.get("WEBHOOK_URL", ""), stage, detail)
    print(f"    -> {result}", file=sys.stderr)
    write_log("실패", f"{stage} | {detail} | {result}")
    return 1


if __name__ == "__main__":
    sys.exit(main())
