"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "홈" },
  { href: "/checkups", label: "검진" },
  { href: "/appointments", label: "일정" },
  { href: "/hospitals", label: "병원" },
  { href: "/photos", label: "사진" },
  { href: "/agent", label: "AI 준비" },
  { href: "/profile", label: "내 정보" },
];

export function Nav() {
  const pathname = usePathname();
  return (
    <nav className="nav" aria-label="주요 메뉴">
      {LINKS.map(({ href, label }) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}>
          {label}
        </Link>
      ))}
    </nav>
  );
}
