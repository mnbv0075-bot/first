# midterm

ROS 2 `ament_python` 패키지 `midterm`과, 함께 만든 웹 페이지 세 개를 모은 저장소예요.

> 아래 사진은 실제 화면을 캡처한 것이고, 공부일지 사진 속 기록은 보여 주기용 예시 데이터예요.

## ✈️ 공부일지: 비행 집중 타이머

목적지, 집중 시간, 과목을 고르면 탑승권이 나와요. 이륙하면 세계지도 위로 비행기가 날아가고, 끝까지 집중하면 도착 도장이 찍혀요. 할 일, 공부 기록, 하루 순공부시간, 뽀모도로 휴식이 함께 있어요.

- 파일: [`test/study-log/index.html`](test/study-log/index.html)
- 설명서: [`test/study-log/CLAUDE.md`](test/study-log/CLAUDE.md)

| 메인(체크인) | 휴대폰 |
|---|---|
| <img src="docs/screenshots/study-main.png" width="520"> | <img src="docs/screenshots/study-mobile.png" width="260"> |

| 탑승권 | 비행 중 | 도착 |
|---|---|---|
| <img src="docs/screenshots/study-pass.png" width="300"> | <img src="docs/screenshots/study-flight.png" width="300"> | <img src="docs/screenshots/study-arrive.png" width="300"> |

## 🧮 공학용 계산기 (NX-91)

삼각·로그·지수 함수, 순열과 조합, 분수 변환, 변수 메모리를 쓸 수 있는 계산기예요.

- 파일: [`test/scientific-calculator/index.html`](test/scientific-calculator/index.html)

<img src="docs/screenshots/calculator.png" width="720">

## 💼 AI·빅데이터 커리어 나침반

목표 직무와 실력을 고르면 채용공고의 요구 기술을 정리하고 주차별 커리큘럼을 짜 주는 페이지예요.

- 파일: [`test/ai-career-app/index.html`](test/ai-career-app/index.html)

<img src="docs/screenshots/career-app.png" width="720">

## 🤖 ROS 2 패키지 `midterm`

| 실행 파일 | 하는 일 |
|---|---|
| `float_publisher` / `float_subscriber` | `/float_count`에 0.5초마다 0.1씩 늘어나는 값을 주고받음 |
| `obstacle_pub` / `obstacle_sub` | `/dist_monitor`로 장애물 거리를 20Hz로 주고받고 10개 평균을 계산 |
| `ttc_calc` / `ttc_alert` | 충돌까지 남은 시간(TTC) 계산과 경고 (작성 중) |

```bash
colcon build --packages-select midterm
source install/setup.bash
ros2 run midterm float_publisher
```
