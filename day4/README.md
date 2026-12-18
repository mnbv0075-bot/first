# 바이브코딩 기반 AI Agent 제작 · 4일차

Claude Code와 함께 만든 웹 정보 수집 · 자동화 실습 모음입니다. 파이썬 표준 라이브러리만 씁니다.

| 폴더 | 내용 |
|---|---|
| [`cu_notice/`](cu_notice) | 대구가톨릭대 학사공지 수집 → 주간 HTML 리포트(A4 인쇄 지원) → 실패 시 웹훅 알림 |
| [`job_alio/`](job_alio) | 잡알리오(공공기관 채용정보) 공식 API로 IT · 대구경북 · 신입/인턴 공고 수집 → 필터 대시보드, 새 공고 알림 |
| [`mini_page/`](mini_page) | HTML · CSS · JavaScript 를 하나씩 바꿔 보는 공지 카드 필터 연습 페이지 |

## cu_notice
- `collect.py`: 공지 목록 수집(robots.txt 확인, 요청 간격 1.5초) → `notices.csv`. 사이트 접속 실패, 결과 0건, 저장 실패를 웹훅으로 알리고 `run_log.txt`에 기록합니다.
- `report.py`: `notices.csv` → `report.html`(차트, 검색, 인쇄/PDF 버튼)
- `detail.py`, `make_summary.py`: 최근 공지 5건의 상세 페이지를 읽어 대상과 기한을 한 줄로 요약 → `notices_detail.csv`
- `run_weekly.bat`: Windows 작업 스케줄러에 등록해 매주 실행

## job_alio
- `collect_jobs.py`: 공공데이터포털 API로 진행 중인 공고를 받아 지역, 분야, 신입/인턴 이름으로 거릅니다(최대 5페이지, 요청 간격 1초). 새 공고와 실패를 웹훅으로 알립니다. 인증키가 없으면 '예시 데이터' 모드로 돌아갑니다.
- `build_dashboard.py`: `jobs.json` → `dashboard.html`(지역/형태 필터, 검색, D-day, 마감 임박 강조, A4 인쇄)

## 실행 방법
```bash
cd cu_notice  && python collect.py && python report.py
cd job_alio   && python collect_jobs.py && python build_dashboard.py
```
웹훅 주소와 API 인증키는 각 폴더의 `.env.example`을 `.env`로 복사해 넣습니다. `.env`는 git에 올라가지 않습니다.

## 지킨 것
- 학교 사이트는 요청 간격과 개수 제한을 지키고, 로그인이 필요한 페이지는 다루지 않습니다.
- 채용 사이트는 페이지를 긁지 않고 공식 API를 씁니다.
- 알림과 로그에는 웹훅 주소, 인증키, 개인 경로가 들어가지 않습니다.
