# -*- coding: utf-8 -*-
"""notices_detail_raw.csv + 본문 이미지(포스터)를 읽고 정리한 한 줄 요약 -> notices_detail.csv"""
import csv, os
HERE = os.path.dirname(os.path.abspath(__file__))
SUMMARY = {
    "2027학년도 1학기 특별전과 시행 안내":
        "대상: 모집중지 학과(전공) 소속 재학생(휴학생 불가) / 기한: 2027-01-06~01-12 10:00~16:00, 수업학적팀(A6 학생회관 1층) 방문 제출",
    "2027학년도 1학기 일반전과 시행 안내":
        "대상: 1학년 1학차 이상 재학생(휴학생·편입생·미졸업생 불가) / 기한: 전과신청 2027-01-06~01-07 16:00(e-Advisor), 전입학과 면접 01-11~01-13, 결과 01-15 이후",
    "2027년 2월(2026학년도 전기) 졸업인증제 취득 신청방법 안내":
        "대상: 졸업예정학차 재학생·미졸업생 중 졸업인증제 미취득자 / 기한: 2026-12-15 10:00~12-24 17:00(e-Advisor 신청), 판정결과 2027-01-06 이후",
    "2026학년도 2학기 기말고사 부정행위 예방을 위한 조치 사항 안내(학생 유의사항)":
        "대상: 기말고사 응시 전체 학생 / 기한: 없음(신청 아님. 시험 중 스마트기기 착용·소지 금지, 강의동 Wi-Fi 차단 12-08~12-14는 이미 종료)",
    "2027학년도 1학기 휴학 및 복학 신청안내":
        "대상: 2027-1학기 휴학·복학 희망자(신입·재입학생은 첫 학기 휴학 불가, 입영·질병 예외) / 기한: 2026-12-15 10:00~2027-02-26 16:00",
}
with open(os.path.join(HERE, "notices_detail_raw.csv"), encoding="utf-8-sig") as f:
    rows = list(csv.DictReader(f))
with open(os.path.join(HERE, "notices_detail.csv"), "w", newline="", encoding="utf-8-sig") as f:
    w = csv.writer(f)
    w.writerow(["제목", "날짜", "링크", "한 줄 요약"])
    for r in rows:
        w.writerow([r["제목"], r["날짜"], r["링크"], SUMMARY.get(r["제목"], "요약 없음(본문 확인 필요)")])
print(f"저장: notices_detail.csv ({len(rows)}건)")
