/**
 * 방어 층위의 순서와 색. 한 곳에서만 정한다.
 *
 * 예전에는 이 지도가 Art, Explorer, ReportView, Network, rubric, WhatIf 여섯 곳에
 * 복사돼 있었다. 그래서 색각 이상에서 구분되지 않는 색 하나를 고치려 할 때
 * 다섯 곳이 남았다. 색을 바꿀 일이 있으면 이 파일만 고친다.
 *
 * 색 선택 근거. dataviz 검증기(scripts/validate_palette.js)로 네 색을 함께 재서
 * all-pairs 기준을 넘긴 조합이다.
 *   - 정상 시력 최악 쌍 dE 16.0  (하한 15. 이 항목은 라벨로 면제되지 않는 하드 게이트)
 *   - 색각 분리  최악 쌍 dE  7.9  (6~8 구간이라 라벨·틈 같은 보조 표시가 있어야 한다)
 *   - 대비       해소 2.69 로 3:1 미달 → 눈에 보이는 값 라벨로 보완한다
 * 그래서 이 색을 쓰는 자리에는 반드시 층위 이름을 글자로 함께 적는다.
 * 색만으로 층위를 알게 두면 안 된다.
 *
 * 해소는 #6366f1(indigo) 이었다. 탐지 #2563eb 와 색각 이상에서 dE 1.9,
 * 정상 시력에서도 6.6 이어서 사실상 같은 색이었다.
 */

/** 방어가 놓이는 순서. 바꾸면 뜻이 달라지므로 화면은 늘 이 순서로 그린다 */
export const LAYER_ORDER = ["예방", "탐지", "해소", "복구"];

/** 검증된 층위 색 */
export const LAYER_HEX = {
  예방: "#d97706",
  탐지: "#2563eb",
  해소: "#e87ba4",
  복구: "#059669",
};

/** 같은 색의 Tailwind 배경 클래스. 임의 값으로 적어 정확한 색을 보장한다 */
export const LAYER_BG = {
  예방: "bg-[#d97706]",
  탐지: "bg-[#2563eb]",
  해소: "bg-[#e87ba4]",
  복구: "bg-[#059669]",
};

/** 넓은 면을 칠할 때 쓰는 연한 짝. 윤곽선은 LAYER_HEX 를 쓴다 */
export const LAYER_TINT = {
  예방: "#fde68a",
  탐지: "#bfdbfe",
  해소: "#fce7f3",
  복구: "#bbf7d0",
};

export const layerHex = (l) => LAYER_HEX[l] || "#94a3b8";
export const layerBg = (l) => LAYER_BG[l] || "bg-slate-400";
