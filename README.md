 🎬 영화 리뷰 감성 분석 & 종합 판정 서비스

> 영화 제목만 검색하면, AI가 실제 리뷰들을 읽고
> "이 영화 볼만한가?"를 대신 판단해주는 웹 서비스

> 📂 다른 프로젝트(공부일지, 공학용 계산기, 커리어 나침반, ROS 2)는 [아래 포트폴리오](#portfolio)에서 사진과 함께 볼 수 있어요.

---

## 1. 왜 만들었나요?

영화를 보기 전에 리뷰를 찾아보면, 리뷰가 너무 많아서 다 읽기 힘듭니다.
그래서 생각했습니다.

**"AI가 리뷰를 대신 읽고, 긍정인지 부정인지 판단해주면 어떨까?"**

이 아이디어로, 리뷰의 감정을 판별하는 AI 모델을 직접 학습시키고
영화 검색부터 종합 판정까지 자동으로 해주는 웹 서비스를 만들었습니다.

---

# 🎬 영화 리뷰 감성 분석 서비스

영화 제목을 검색하면 실제 리뷰를 자동으로 수집하고,
직접 학습시킨 AI 모델이 **긍정/부정을 판별**해서 종합 평가를 알려주는 웹 서비스입니다.

---



<img width="741" height="1243" alt="스크린샷 2026-07-23 134609" src="https://github.com/user-attachments/assets/0b02688d-3035-45d4-89d2-b133725f328e" />







## 😀 주요 기능

- **리뷰 감성 분석** : 리뷰를 입력하면 긍정/부정 자동 판별
- **영화 통합 검색** : 영화 제목 검색 → TMDB API로 실제 리뷰 수집 → 전체 리뷰 분석
- **종합 판정 시스템**
  - 80% 이상 → 🏆 강력 호평작!
  - 60~80% → 👍 대체로 호평
  - 40~60% → 😐 호불호 갈리는 영화
  - 40% 미만 → 💀 혹평작...
- **한국어 번역** : 영어 리뷰를 한국어로 번역해서 표시
- **포스터/개봉연도 표시** : 검색한 영화의 정보를 함께 제공

---

## 🤖 AI 모델

컴퓨터는 글을 읽지 못하기 때문에, 두 단계로 리뷰를 분석합니다.

1. **TF-IDF** : 리뷰 속 감정이 담긴 중요한 단어에 점수를 매겨 숫자로 변환
2. **로지스틱 회귀** : 긍정 단어와 부정 단어의 무게를 재는 저울처럼 판정

| 항목 | 내용 |
|:---|:---|
| 학습 데이터 | IMDB 영화 리뷰 50,000개 (aclImdb) |
| 벡터화 | TF-IDF (최대 특징 개수 20,000) |
| 모델 | 로지스틱 회귀 |
| **정확도** | **88.0%** |

> 모델 학습에는 **IMDB 리뷰 5만 개**를 사용했고,
> 실제 서비스의 리뷰는 **TMDB API**로 실시간 수집합니다.

---

## 🛠 사용 기술

- **Python** - 전체 개발 언어
- **scikit-learn** - AI 모델 학습 (TF-IDF + 로지스틱 회귀)
- **FastAPI** - 웹 서비스 및 API 구현
- **TMDB API** - 영화 정보 및 리뷰 수집
- **deep-translator** - 영어 리뷰 한국어 번역

---

## 📁 폴더 구조

- `data/` - 학습용 영화 리뷰 데이터
- `model/` - AI 모델 학습 코드
- `app/` - 웹 서비스 코드

---

## 🚀 실행 방법

```bash
# 1. 필요한 라이브러리 설치
pip install -r requirements.txt

# 2. 모델 학습 (model 폴더에서)
cd model
python train.py

# 3. 서버 실행 (app 폴더에서)
cd ../app
python -m uvicorn movie_search:app --reload

# 4. 브라우저에서 접속
# http://localhost:8000










```

---

<a id="portfolio"></a>

# 🗂 다른 프로젝트

> 브라우저에서 바로 열리는 웹 서비스 세 개와 ROS 2 패키지입니다.
> 코드와 자세한 설명은 [`midterm` 브랜치](https://github.com/mnbv0075-bot/first/tree/midterm)에 있습니다.

## ✈️ 공부일지: 비행 집중 타이머

> 공부할 시간을 정하고 이륙하면 세계지도 위로 비행기가 날아가고,
> 끝까지 집중하면 도착한 도시의 도장이 찍히는 공부 타이머 + 기록장

### ▶ 실제 동작 화면

<img src="docs/portfolio/study-demo.gif" width="720">

체크인 → 탑승권 → 탑승권을 뜯고 이륙 → 서울에서 이스탄불까지 비행 → 도착 도장 순서로 움직여요.

<img src="docs/portfolio/study-main.png" width="720">

| 탑승권 | 비행 중 | 도착 |
|:---:|:---:|:---:|
| <img src="docs/portfolio/study-pass.png" width="260"> | <img src="docs/portfolio/study-flight.png" width="260"> | <img src="docs/portfolio/study-arrive.png" width="260"> |
| 편명·게이트·좌석이 적힌 탑승권.<br>"뜯고 이륙"으로 타이머 시작 | 실제 대권 항로를 따라 비행기가 이동.<br>남은 시간·진행률·도착 예정 시각 | 도착 도장과 공부 메모,<br>라운지에서 뽀모도로 휴식 |

- **주요 기능** : 세계지도 목적지 선택, 집중 시간 25·50·90분, 기내 소음, 순수 모드, 세계일주 해제(3회·8회), 할 일·공부 기록·하루 순공부시간·7일 그래프
- **사용 기술** : HTML · CSS · JavaScript, SVG 세계지도, Web Audio API, localStorage
- **코드** : [`test/study-log/index.html`](https://github.com/mnbv0075-bot/first/blob/midterm/test/study-log/index.html)

## 🧮 공학용 계산기 NX-91

> 실제 공학용 계산기처럼 생기고 동작하는 웹 계산기

### ▶ 실제 동작 화면

<img src="docs/portfolio/calc-demo.gif" width="560">

`2×sin(30)+√(16)`을 입력해 5가 나오고, 이어서 `1÷3+1÷6`이 분수 `1/2`로 계산되는 모습이에요.

<img src="docs/portfolio/calculator.png" width="720">

- **주요 기능** : 삼각·로그·지수 함수, 순열·조합, 분수 ↔ 소수 변환, 공학 표기, 변수 메모리, 계산 기록, 키보드 입력
- **사용 기술** : HTML · CSS · JavaScript (직접 만든 재귀 하향 수식 해석기, `eval` 미사용)
- **코드** : [`test/scientific-calculator/index.html`](https://github.com/mnbv0075-bot/first/blob/midterm/test/scientific-calculator/index.html)

## 💼 AI·빅데이터 커리어 나침반

> 목표 직무와 실력을 고르면 AI가 채용공고를 찾아 요구 기술을 정리하고 주차별 커리큘럼을 짜 주는 서비스

<img src="docs/portfolio/career-app.png" width="720">

- **주요 기능** : 프로필 설정, 실시간 채용공고 검색, 요구 기술 분석, 맞춤 커리큘럼, 채용 사이트 바로가기
- **사용 기술** : HTML · CSS · JavaScript, Claude AI 웹 검색, localStorage
- **코드** : [`test/ai-career-app/index.html`](https://github.com/mnbv0075-bot/first/blob/midterm/test/ai-career-app/index.html)

## 🤖 ROS 2 패키지 midterm

> 로봇 프로그램끼리 토픽으로 값을 주고받는 연습용 노드

- **주요 기능** : `/float_count` 숫자 송수신, `/dist_monitor` 장애물 거리 20Hz 송수신과 10개 평균, TTC(충돌까지 남은 시간) 계산 (작성 중)
- **사용 기술** : Python, rclpy, std_msgs, colcon
- **코드** : [`midterm/`](https://github.com/mnbv0075-bot/first/tree/midterm/midterm)
