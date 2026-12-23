// 에이전트가 근거로 쓰는 자료. 원문을 확인하고 짧게 정리했다. (확인일: 2026-12-23)
// 내용을 추가할 때는 반드시 원문을 읽고 출처를 함께 적는다.
export type Guide = {
  id: string;
  title: string;
  weeks?: [from: number, to: number]; // 특정 시기에만 해당하는 자료
  keywords: string[];
  text: string;
  source: string;
  url: string;
};

const MSD_CARE = {
  source: "MSD 매뉴얼 일반인용, 임신 중 치료",
  url: "https://www.msdmanuals.com/ko/home/여성-건강-문제/정상-임신/임신-중-치료",
};
const KDCA_BP = {
  source: "질병관리청 국가건강정보포털, 임신 중 혈압 관리",
  url: "https://health.kdca.go.kr/healthinfo/biz/health/ntcnInfo/healthSourc/thtimtCntnts/thtimtCntntsView.do?thtimt_cntnts_sn=170",
};

export const GUIDES: Guide[] = [
  {
    id: "visit-interval",
    title: "산전 진찰 간격",
    keywords: ["검진", "진찰", "간격", "언제", "주기", "일정", "방문", "다음", "병원"],
    text: "첫 산전 방문 후 임신 28주차까지는 4주마다, 이후 36주차까지는 2주마다, 36주차부터 분만까지는 매주 진찰을 받습니다.",
    ...MSD_CARE,
  },
  {
    id: "visit-routine",
    title: "검진 때마다 확인하는 것",
    keywords: ["검진", "준비", "체중", "혈압", "소변", "단백질", "심장", "무슨", "검사"],
    text: "산전 방문 때마다 체중과 혈압을 기록하고 소변의 단백질을 검사합니다. 자궁 크기와 태아 심장박동도 확인합니다.",
    ...MSD_CARE,
  },
  {
    id: "ultrasound",
    title: "초음파 검사",
    weeks: [16, 20],
    keywords: ["초음파", "검사", "사진", "태아"],
    text: "대부분의 의사는 임신마다 16~20주차 사이에 최소 1회의 초음파 검사를 권장합니다. 출산 예정일이 불확실하거나 증상이 있으면 더 일찍 할 수 있습니다.",
    ...MSD_CARE,
  },
  {
    id: "diabetes",
    title: "임신당뇨병 검사",
    weeks: [24, 28],
    keywords: ["당뇨", "임당", "혈당", "금식", "공복", "검사", "포도당"],
    text: "주로 임신 24~28주에 진단합니다. 75g 검사는 최소 8시간 금식하거나 밤새 공복 후 아침에 하고, 50g 선별검사는 금식 여부와 상관없이 합니다. 어떤 방식인지, 금식이 필요한지 병원에 미리 확인하세요.",
    source: "질병관리청 국가건강정보포털, 임신당뇨병",
    url: "https://health.kdca.go.kr/healthinfo/biz/health/gnrlzHealthInfo/gnrlzHealthInfo/gnrlzHealthInfoView.do?cntnts_sn=6691",
  },
  {
    id: "blood-pressure",
    title: "임신 중 혈압",
    keywords: ["혈압", "고혈압", "임신중독증", "전자간증", "부종", "수치"],
    text: "임신 20주 이후 수축기 140mmHg 이상 또는 이완기 90mmHg 이상이면 임신 중 고혈압 질환을 의심할 수 있어 진료로 정확한 상태를 확인해야 합니다. 심한 두통, 오른쪽 윗배의 심한 통증, 시각장애, 소변량 감소는 위험 신호입니다.",
    ...KDCA_BP,
  },
  {
    id: "blood-pressure-care",
    title: "혈압 관리 습관",
    keywords: ["혈압", "음식", "짠", "소금", "약", "관리", "생활"],
    text: "혈압을 정기적으로 측정하고, 김치, 젓갈, 장아찌 같은 짠 음식을 줄입니다. 처방 없이 임의로 약을 먹지 않습니다.",
    ...KDCA_BP,
  },
  {
    id: "warning-signs",
    title: "의사에게 연락해야 하는 증상",
    keywords: ["증상", "통증", "출혈", "태동", "두통", "열", "양수", "아파", "어지러"],
    text: "질 출혈, 복부 통증이나 경련, 수축, 양수 유출, 24주 이후 태동 감소, 열, 지속되거나 비정상적인 두통, 시력 문제, 얼굴이나 손의 부종이 있으면 의사에게 연락하세요.",
    source: "MSD 매뉴얼 일반인용, 임신 중 증상 소개",
    url: "https://www.msdmanuals.com/ko/home/여성-건강-문제/임신-중-증상/임신-중-증상-소개",
  },
];

// 질문의 낱말과 임신 주차로 점수를 매겨 관련 있는 자료를 고른다.
export function searchGuides(query: string, weeks: number | null, limit = 3): Guide[] {
  return GUIDES.map((guide) => {
    const words = guide.keywords.filter((k) => query.includes(k)).length;
    const inSeason = weeks !== null && guide.weeks !== undefined && weeks >= guide.weeks[0] && weeks <= guide.weeks[1];
    const titleHit = query.includes(guide.title) ? 2 : 0;
    return { guide, score: words + titleHit + (inSeason && words > 0 ? 2 : 0) };
  })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ guide }) => guide);
}

export function guidesForWeek(weeks: number): Guide[] {
  return GUIDES.filter((g) => g.weeks && weeks >= g.weeks[0] && weeks <= g.weeks[1]);
}
