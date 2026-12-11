"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { PixelIcon } from "./pixel-icon";
import { OriginalArt } from "./original-art";
import { PotionCharacter } from "./potion-character";
import { DesktopHomepage } from "./desktop-homepage";

function DesktopHome({ onSearch }: { onSearch: (value: string) => void }) {
  const cards = [
    { href: "/search", icon: "search" as const, title: "의약품 검색", body: "약 이름으로 정보 찾기", tone: "blue" },
    { href: "/library", icon: "book" as const, title: "약 도감", body: "의약품 정보 모아보기", tone: "lavender" },
    { href: "/saved", icon: "bookmark" as const, title: "보관함", body: "내가 저장한 약 보기", tone: "coral" },
  ];
  return <section className="desktop-home" aria-labelledby="desktop-home-title">
    <div className="desktop-hero"><OriginalArt part="cloud" className="desktop-cloud desktop-cloud-left" /><OriginalArt part="cloud" className="desktop-cloud desktop-cloud-right" /><div className="desktop-hero-copy"><OriginalArt part="logo" label="약MI." className="desktop-logo" /><p id="desktop-home-title">약에 대한 TMI.</p><OriginalArt part="slogan" label="먹기 전에 잠깐." className="desktop-slogan" /></div><div className="desktop-potion-wrap"><span className="desktop-spark desktop-spark-left" aria-hidden="true">✦</span><PotionCharacter animated /><span className="desktop-spark desktop-spark-right" aria-hidden="true">✦</span></div><div className="desktop-meadow" aria-hidden="true"><OriginalArt part="meadowLeft" /><OriginalArt part="meadowRight" /></div></div>
    <div className="desktop-home-body"><form className="desktop-search-form" onSubmit={(event) => { event.preventDefault(); const input = event.currentTarget.elements.namedItem("desktop-query") as HTMLInputElement; if (input.value.trim()) onSearch(input.value.trim()); }}><label className="desktop-search-input"><PixelIcon name="search" /><span className="sr-only">약 이름</span><input name="desktop-query" placeholder="약 이름을 입력해주세요" maxLength={100} /></label><button type="submit" className="desktop-search-button">검색하기 <span aria-hidden="true">›</span></button></form><div className="desktop-feature-grid">{cards.map((card) => <Link key={card.href} href={card.href} className={`desktop-feature-card tone-${card.tone}`}><PixelIcon name={card.icon} className="desktop-feature-icon" /><span><strong>{card.title}</strong><small>{card.body}</small></span><b aria-hidden="true">›</b></Link>)}</div><div className="desktop-quick-tags" aria-label="빠른 검색"><Link className="is-active" href="/library"># 전체 허가 의약품</Link><Link href="/search?mode=easy"># e약은요</Link><Link href="/identify">💊 모양으로 찾기</Link><Link href="/identify?mode=photo">▣ 사진으로 찾기</Link></div></div>
  </section>;
}

export function HomeScreen() {
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();
  function search(event: FormEvent<HTMLFormElement>) { event.preventDefault(); if (!query.trim()) { setError("약 이름을 입력해주세요."); return; } router.push(`/search?q=${encodeURIComponent(query.trim())}`); }
  return <><DesktopHomepage /><DesktopHome onSearch={(value) => router.push(`/search?q=${encodeURIComponent(value)}`)} /><section className="original-home" aria-labelledby="hero-title"><h1 id="hero-title" className="sr-only">약에 대한 TMI.</h1><div className="original-home-visual"><OriginalArt part="homeTitle" label="약MI." className="home-service-logo" /><p className="home-tagline">약에 대한 TMI.</p><OriginalArt part="slogan" label="먹기 전에 잠깐." className="home-slogan" /><div className="home-potion-stage"><span className="home-star star-left" aria-hidden="true">✦</span><span className="home-star star-right" aria-hidden="true">✦</span><PotionCharacter animated /><div className="pixel-meadow" aria-hidden="true"><OriginalArt part="meadowLeft" /><OriginalArt part="meadowRight" /></div></div></div><div className="original-home-controls"><form className="original-home-form" onSubmit={search}><label className="search-input"><PixelIcon name="search" /><span className="sr-only">약 이름</span><input required maxLength={100} placeholder="약 이름을 입력해주세요" value={query} onChange={(event) => { setQuery(event.target.value); setError(""); }} /></label><button className="art-button" type="submit"><OriginalArt part="search" /><span className="sr-only">검색하기</span></button></form>{error && <p className="search-status" role="status">{error}</p>}<div className="original-quick-actions"><Link className="art-button" href="/identify?mode=photo"><OriginalArt part="photo" /><span className="sr-only">사진으로 찾기</span></Link><Link className="art-button" href="/identify"><OriginalArt part="shape" /><span className="sr-only">모양으로 찾기</span></Link></div></div></section></>;
}
