"""잡알리오(공공기관 채용정보) 공식 API로 IT · 대구경북 · 신입/인턴 공고를 모읍니다.

- 인증키(ALIO_API_KEY)와 웹훅(WEBHOOK_URL)은 .env 에서 읽습니다. 코드에 적지 않습니다.
- 인증키가 없으면 '예시 데이터' 모드로 돌아갑니다. (화면에도 예시라고 표시됨)
- 요청 개수 제한: 최대 MAX_PAGES 페이지 x ROWS_PER_PAGE 건, 요청 사이 DELAY_SEC 초.
- 결과: jobs.json(대시보드용), jobs.csv(엑셀용), 실행 기록은 run_log.txt
- 새로 올라온 공고가 있으면 웹훅으로 알림, 실패하면 실패 알림.
"""
import csv
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date, datetime

HERE = os.path.dirname(os.path.abspath(__file__))
ENV_FILE = os.path.join(HERE, ".env")
JSON_FILE = os.path.join(HERE, "jobs.json")
CSV_FILE = os.path.join(HERE, "jobs.csv")
SEEN_FILE = os.path.join(HERE, "seen_ids.json")
RUN_LOG = os.path.join(HERE, "run_log.txt")

API_URL = "https://apis.data.go.kr/1051000/recruitment/list"
DETAIL_PAGE = "https://job.alio.go.kr/recruitview.do?idx={sn}"

# ── 조건 (이름으로 거릅니다: 코드표가 바뀌어도 안전) ──────────────
REGION_WORDS = ["대구", "경북", "경상북도"]
FIELD_WORDS = ["정보통신"]            # NCS 대분류 '정보통신' = IT
LEVEL_WORDS = ["신입", "인턴"]        # 채용구분 신입 또는 고용형태 인턴
MAX_PAGES = 5
ROWS_PER_PAGE = 100
DELAY_SEC = 1.0
TIMEOUT = 15


class CollectError(Exception):
    def __init__(self, stage, detail):
        super().__init__(f"{stage}: {detail}")
        self.stage, self.detail = stage, detail


def load_env():
    env = {}
    if os.path.exists(ENV_FILE):
        with open(ENV_FILE, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    env[k.strip()] = v.strip().strip('"').strip("'")
    for k in ("ALIO_API_KEY", "WEBHOOK_URL"):
        if os.environ.get(k):
            env[k] = os.environ[k]
    return env


def scrub(text, secrets=()):
    """알림·로그에 인증키, 웹훅 주소, 내 폴더 경로가 새지 않게 가립니다."""
    text = str(text)
    for s in secrets:
        if s:
            text = text.replace(s, "<비밀값>")
            text = text.replace(urllib.parse.quote(s, safe=""), "<비밀값>")
    home = os.path.expanduser("~")
    for p in (HERE, home):
        for form in (p, p.replace("\\", "/")):
            text = text.replace(form, "~" if p == home else "<작업폴더>")
    return text


def write_log(status, msg):
    with open(RUN_LOG, "a", encoding="utf-8") as f:
        f.write(f"{datetime.now():%Y-%m-%d %H:%M:%S} | {status} | {msg}\n")


def send_webhook(url, text):
    if not url:
        return "알림 생략(.env 에 WEBHOOK_URL 없음)"
    body = json.dumps({"text": text, "content": text[:1900]}).encode("utf-8")
    req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            return f"알림 전송(HTTP {r.status})"
    except Exception as e:  # 알림 실패가 수집 결과를 덮지 않게
        return f"알림 전송 실패({type(e).__name__})"


# ── API 호출 ───────────────────────────────────────────────────
def fetch_page(key, page):
    # '인코딩 키'를 넣어도 동작하도록, % 가 있으면 한 번 풀어서 다시 인코딩
    if "%" in key:
        key = urllib.parse.unquote(key)
    params = {
        "serviceKey": key,
        "resultType": "json",
        "ongoingYn": "Y",           # 진행 중인 공고만
        "pageNo": page,
        "numOfRows": ROWS_PER_PAGE,
    }
    url = API_URL + "?" + urllib.parse.urlencode(params)
    req = urllib.request.Request(url, headers={"User-Agent": "job-alio-student-project/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=TIMEOUT) as r:
            raw = r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        hint = " (인증키가 아직 승인 전이거나 잘못됐을 수 있습니다)" if e.code in (401, 403) else ""
        raise CollectError("API 접속", f"HTTP {e.code}{hint}")
    except (urllib.error.URLError, TimeoutError) as e:
        raise CollectError("API 접속", getattr(e, "reason", e))
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        # 키 오류는 XML 로 오는 경우가 많음
        msg = "응답이 JSON 이 아닙니다"
        if "SERVICE_KEY" in raw or "SERVICE KEY" in raw.upper():
            msg += " (인증키 오류: 승인 대기 중이거나 키를 잘못 넣었을 수 있습니다)"
        raise CollectError("API 응답", msg)
    code = str(data.get("resultCode", "200"))
    if code not in ("200", "00", "0"):
        raise CollectError("API 응답", f"resultCode={code} {data.get('resultMsg', '')}")
    items = data.get("result") or []
    if isinstance(items, dict):
        items = [items]
    return items, int(data.get("totalCount") or 0)


def text_of(item, *keys):
    vals = []
    for k in keys:
        v = item.get(k)
        if isinstance(v, list):
            v = ",".join(map(str, v))
        if v:
            vals.append(str(v))
    return " ".join(vals)


def match(item):
    region = text_of(item, "workRgnNmLst", "workRgnNm")
    field = text_of(item, "ncsCdNmLst", "ncsCdNm")
    level = text_of(item, "recrutSeNm", "hireTypeNmLst", "hireTypeNm", "recrutPbancTtl")
    return (any(w in region for w in REGION_WORDS)
            and any(w in field for w in FIELD_WORDS)
            and any(w in level for w in LEVEL_WORDS))


def to_date(s):
    s = "".join(ch for ch in str(s or "") if ch.isdigit())
    if len(s) >= 8:
        try:
            return date(int(s[:4]), int(s[4:6]), int(s[6:8])).isoformat()
        except ValueError:
            pass
    return ""


def normalize(item):
    sn = item.get("recrutPblntSn") or item.get("sn") or ""
    return {
        "id": str(sn),
        "기관": item.get("instNm", ""),
        "제목": item.get("recrutPbancTtl", ""),
        "지역": text_of(item, "workRgnNmLst", "workRgnNm"),
        "분야": text_of(item, "ncsCdNmLst", "ncsCdNm"),
        "채용구분": item.get("recrutSeNm", ""),
        "고용형태": text_of(item, "hireTypeNmLst", "hireTypeNm"),
        "인원": item.get("recrutNope", ""),
        "시작일": to_date(item.get("pbancBgngYmd")),
        "마감일": to_date(item.get("pbancEndYmd")),
        "링크": item.get("srcUrl") or (DETAIL_PAGE.format(sn=sn) if sn else ""),
    }


def collect_api(key):
    found, total = [], None
    for page in range(1, MAX_PAGES + 1):
        items, total = fetch_page(key, page)
        found += [normalize(i) for i in items if match(i)]
        if page * ROWS_PER_PAGE >= total or not items:
            break
        time.sleep(DELAY_SEC)
    return found, total


def sample_jobs():
    """인증키가 없을 때 화면을 미리 보기 위한 가상의 공고 (실제 기관 아님)."""
    t = date.today().toordinal()
    d = lambda n: date.fromordinal(t + n).isoformat()
    rows = [
        ("예시기관 A", "[예시] 2027년 상반기 신입 전산직 공개채용", "대구", "정규직", "신입", 3, -10, 5),
        ("예시기관 B", "[예시] 청년인턴(체험형) 정보보안 분야", "경북", "청년인턴(체험형)", "신입", 5, -3, 12),
        ("예시기관 C", "[예시] 데이터 분석 청년인턴(채용형)", "대구", "청년인턴(채용형)", "신입", 2, -1, 20),
        ("예시기관 D", "[예시] IT 인프라 운영 신입 채용", "경북", "정규직", "신입", 1, -15, 2),
        ("예시기관 E", "[예시] 정보시스템 유지보수 무기계약직", "대구", "무기계약직", "신입+경력", 2, -5, 9),
        ("예시기관 F", "[예시] 디지털전환팀 청년인턴", "경북", "청년인턴(체험형)", "신입", 4, 0, 30),
    ]
    return [{
        "id": f"sample-{i}", "기관": a, "제목": b, "지역": c, "분야": "정보통신",
        "채용구분": s, "고용형태": h, "인원": n, "시작일": d(st), "마감일": d(en), "링크": "",
    } for i, (a, b, c, h, s, n, st, en) in enumerate(rows, 1)]


# ── 저장과 새 공고 확인 ─────────────────────────────────────────
def save(jobs, is_sample, total):
    jobs.sort(key=lambda j: j["마감일"] or "9999")
    payload = {"updated": f"{datetime.now():%Y-%m-%d %H:%M}", "sample": is_sample,
               "scanned": total, "jobs": jobs}
    try:
        with open(JSON_FILE, "w", encoding="utf-8") as f:
            json.dump(payload, f, ensure_ascii=False, indent=1)
        with open(CSV_FILE, "w", encoding="utf-8-sig", newline="") as f:
            cols = ["기관", "제목", "지역", "분야", "채용구분", "고용형태", "인원", "시작일", "마감일", "링크"]
            w = csv.DictWriter(f, fieldnames=cols, extrasaction="ignore")
            w.writeheader()
            w.writerows(jobs)
    except PermissionError:
        raise CollectError("저장", "파일이 다른 프로그램(엑셀 등)에서 열려 있습니다")
    except OSError as e:
        raise CollectError("저장", type(e).__name__)


def new_jobs(jobs):
    seen = set()
    if os.path.exists(SEEN_FILE):
        with open(SEEN_FILE, encoding="utf-8") as f:
            seen = set(json.load(f))
    first_run = not os.path.exists(SEEN_FILE)
    fresh = [j for j in jobs if j["id"] not in seen]
    with open(SEEN_FILE, "w", encoding="utf-8") as f:
        json.dump(sorted(seen | {j["id"] for j in jobs}), f)
    return [] if first_run else fresh   # 첫 실행엔 전부 '새 공고'라 알림 폭탄 방지


def main():
    env = load_env()
    key, hook = env.get("ALIO_API_KEY", ""), env.get("WEBHOOK_URL", "")
    secrets = (key, hook)
    try:
        if key:
            jobs, total = collect_api(key)
            is_sample = False
        else:
            jobs, total, is_sample = sample_jobs(), None, True
        save(jobs, is_sample, total)
        if is_sample:
            write_log("예시", f"인증키 없음 → 예시 데이터 {len(jobs)}건")
            print(f"[예시 모드] .env 에 ALIO_API_KEY 가 없어 예시 데이터 {len(jobs)}건을 저장했습니다.")
            return 0
        fresh = new_jobs(jobs)
        note = ""
        if fresh:
            lines = [f"🆕 새 공공기관 IT 채용공고 {len(fresh)}건 (대구·경북)"]
            for j in fresh[:10]:
                lines.append(f"- {j['기관']} | {j['제목']} | 마감 {j['마감일'] or '미정'}\n  {j['링크']}")
            note = " / " + send_webhook(hook, "\n".join(lines))
        write_log("성공", f"전체 {total}건 중 조건 일치 {len(jobs)}건, 새 공고 {len(fresh)}건{note}")
        print(f"조건 일치 {len(jobs)}건 저장 (전체 진행 중 공고 {total}건 확인, 새 공고 {len(fresh)}건){note}")
        return 0
    except CollectError as e:
        detail = scrub(e.detail, secrets)
        msg = "\n".join([
            "⚠️ 채용공고 수집 실패",
            f"- 시각: {datetime.now():%Y-%m-%d %H:%M}",
            f"- 단계: {e.stage}",
            f"- 오류: {detail}",
            "- 조치: run_log.txt 를 확인하고 collect_jobs.py 를 다시 실행하세요.",
        ])
        result = send_webhook(hook, msg)
        write_log("실패", f"{e.stage}: {detail} / {result}")
        print(msg + f"\n({result})", file=sys.stderr)
        return 1
    except Exception as e:
        detail = scrub(f"{type(e).__name__}: {e}", secrets)
        result = send_webhook(hook, f"⚠️ 채용공고 수집 실패\n- 예상 못한 오류: {detail}")
        write_log("실패", f"예상 못한 오류: {detail} / {result}")
        print(detail, file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
