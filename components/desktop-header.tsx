"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import "./desktop-header.css";

const menus = [
  { href: "/", icon: "home", label: "홈" },
  { href: "/search", icon: "search", label: "검색" },
  { href: "/library", icon: "book", label: "약 도감" },
  { href: "/saved", icon: "saved", label: "보관함" },
];

export function DesktopHeader({ pathname = "/" }: { pathname?: string }) {
  return <header className="desktop-header">
    <div className="desktop-header-brand">
      <Image src="/assets/desktop/cloud.png" width={72} height={39} alt="" className="desktop-header-cloud" unoptimized />
      <Link href="/" aria-label="약MI. 홈"><Image src="/assets/desktop/header-logo.png" width={128} height={51} alt="약MI." unoptimized /></Link>
      <span className="desktop-header-signature">SISIDETAIL.</span>
    </div>
    <nav aria-label="PC 주 메뉴">
      {menus.map(menu => {
        const active = menu.href === "/" ? pathname === "/" : pathname.startsWith(menu.href) || (menu.href === "/search" && (pathname.startsWith("/identify") || pathname.startsWith("/medicines")));
        return <Link key={menu.href} href={menu.href} aria-current={active ? "page" : undefined}>
          <Image src={`/assets/desktop/nav-${menu.icon}.png`} width={47} height={42} alt="" unoptimized /><span>{menu.label}</span>
        </Link>;
      })}
    </nav>
  </header>;
}

export function DesktopNavigation() {
  return <DesktopHeader pathname={usePathname()} />;
}
