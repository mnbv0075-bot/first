import Link from "next/link";

const ITEMS = [
  { href: "/checkups", label: "검진 기록", d: "M9 4h6v3H9zM7 5.5H5V20h14V5.5h-2M8.5 12h7M8.5 16h5" },
  { href: "/appointments", label: "일정", d: "M4 6h16v14H4zM4 10.5h16M8.5 3.5V8M15.5 3.5V8" },
  { href: "/hospitals", label: "병원 찾기", d: "M12 21s7-6.2 7-11.3A7 7 0 0 0 5 9.700C5 14.800 12 21 12 21zM12 7v5.500M9.250 9.750h5.500" },
  { href: "/photos", label: "사진첩", d: "M4 5h16v14H4zM4 16l5-5 4 4 2.500-2.500L20 17M15.500 9h.01" },
  { href: "/dreams", label: "태몽", d: "M19.5 14.5A8 8 0 1 1 10 4.500a6.500 6.500 0 0 0 9.500 10zM17 4v4M15 6h4" },
  { href: "/decorate", label: "꾸미기", d: "M4 20l1-4L16 5l3 3L8 19zM13.500 7.500l3 3" },
];

export function Shortcuts() {
  return (
    <ul className="shortcuts">
      {ITEMS.map(({ href, label, d }) => (
        <li key={href}>
          <Link href={href}>
            <span><svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg></span>
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
