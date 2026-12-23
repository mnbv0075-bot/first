import { useId } from "react";

const WIDTH = 640;
const HEIGHT = 240;
const LEFT = 24;
const SPAN = WIDTH - LEFT * 2;

const middle = (t: number) => 122 - t * 26 + Math.sin(t * Math.PI * 4 + 2.4) * 34;
const half = (t: number) => 30 + Math.sin(t * Math.PI) * 22;

// 가운데 선을 따라 위아래로 두께를 준 띠
function ribbon(shift: number, scale: number) {
  const steps = Array.from({ length: 61 }, (_, i) => i / 60);
  const point = (t: number, side: number) =>
    `${(LEFT + t * SPAN).toFixed(1)} ${(middle(t + shift) + side * half(t) * scale).toFixed(1)}`;
  return `M${steps.map((t) => point(t, -1)).join("L")}L${steps.toReversed().map((t) => point(t, 1)).join("L")}Z`;
}
const BACK = ribbon(0.09, 1.15);
const FRONT = ribbon(0, 1);

// 임신 40주를 물결로 보여 준다. weeks 가 있으면 지금 위치에 점을 찍는다. 물결의 높이에는 뜻이 없다.
export function Wave({ weeks, days = 0 }: { weeks?: number; days?: number }) {
  const id = useId();
  const t = weeks === undefined ? null : Math.min(1, Math.max(0, (weeks + days / 7) / 40));
  const x = t === null ? 0 : LEFT + t * SPAN;
  return (
    <svg className="wave" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img"
      aria-label={weeks === undefined ? "임신 40주를 나타내는 물결 그림" : `임신 40주 가운데 ${weeks}주 ${days}일 위치`}>
      <defs>
        <linearGradient id={`${id}a`}>
          <stop offset="0" stopColor="var(--wave-2)" />
          <stop offset=".3" stopColor="var(--wave-1)" />
          <stop offset=".55" stopColor="var(--wave-2)" />
          <stop offset=".78" stopColor="var(--wave-1)" />
          <stop offset="1" stopColor="var(--wave-2)" />
        </linearGradient>
        <linearGradient id={`${id}b`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="var(--wave-2)" />
          <stop offset="1" stopColor="var(--wave-1)" />
        </linearGradient>
      </defs>
      <path d={BACK} fill={`url(#${id}b)`} opacity=".45" />
      <path d={FRONT} fill={`url(#${id}a)`} opacity=".9" />
      {t !== null && (
        <>
          <line x1={x} x2={x} y1={middle(t)} y2={HEIGHT} stroke="var(--text)" strokeDasharray="3 5" opacity=".5" />
          <circle cx={x} cy={middle(t)} r="10" fill="var(--main)" stroke="#fff" strokeWidth="4" />
        </>
      )}
    </svg>
  );
}
