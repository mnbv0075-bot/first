// 필터 버튼: 눌렀을 때 버튼 강조만 바뀌고, 카드 필터링과 건수 갱신은 아직 없음
const buttons = document.querySelectorAll(".filter-btn");
const cards = document.querySelectorAll(".card");
const countEl = document.getElementById("count");

// 처음 열었을 때 전체 건수 표시
countEl.textContent = cards.length;

buttons.forEach((btn) => {
  btn.addEventListener("click", () => {
    buttons.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");

    // TODO: btn.dataset.category 에 맞는 카드만 보이게 하기
    // TODO: 보이는 카드 수로 건수 바꾸기
  });
});
