"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import "./desktop-homepage.css";
const styles: Record<string, string> = {
  "root": "pc-home",
  "header": "pc-header",
  "brand": "pc-brand",
  "brandCloud": "pc-brandCloud",
  "signature": "pc-signature",
  "navigation": "pc-navigation",
  "scene": "pc-scene",
  "hero": "pc-hero",
  "heroLogo": "pc-heroLogo",
  "emphasis": "pc-emphasis",
  "tagline": "pc-tagline",
  "slogan": "pc-slogan",
  "character": "pc-character",
  "cloudLeft": "pc-cloudLeft",
  "cloudRight": "pc-cloudRight",
  "ghostCloudLeft": "pc-ghostCloudLeft",
  "ghostCloudRight": "pc-ghostCloudRight",
  "sparkLeft": "pc-sparkLeft",
  "sparkRight": "pc-sparkRight",
  "landLeft": "pc-landLeft",
  "landRight": "pc-landRight",
  "grass": "pc-grass",
  "searchForm": "pc-searchForm",
  "searchInput": "pc-searchInput",
  "searchButton": "pc-searchButton",
  "features": "pc-features",
  "feature": "pc-feature",
  "search": "pc-search",
  "book": "pc-book",
  "saved": "pc-saved",
  "featureIcon": "pc-featureIcon",
  "featureCopy": "pc-featureCopy",
  "chevron": "pc-chevron",
  "tags": "pc-tags",
  "activeTag": "pc-activeTag",
  "bodyCloudLeft": "pc-bodyCloudLeft",
  "bodyCloudRight": "pc-bodyCloudRight",
  "lowerLand": "pc-lowerLand",
};

function Art({ name, className = "", alt = "", width, height }: {
  name: string; className?: string; alt?: string; width: number; height: number;
}) {
  return <Image src={`/assets/desktop/${name}.png`} width={width} height={height} alt={alt}
    className={className} unoptimized draggable={false} />;
}
const menus = [
  { href: "/", icon: "home", label: "홈" },
  { href: "/search", icon: "search", label: "검색" },
  { href: "/library", icon: "book", label: "약 도감" },
  { href: "/saved", icon: "saved", label: "보관함" },
];
const features = [
  { href: "/search", name: "search", title: "의약품 검색", text: "약 이름으로 정보 찾기" },
  { href: "/library", name: "book", title: "약 도감", text: "의약품 정보 모아보기" },
  { href: "/saved", name: "saved", title: "보관함", text: "내가 저장한 약 보기" },
];

export function DesktopHomepage() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  function search(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (query.trim()) router.push(`/search?q=${encodeURIComponent(query.trim())}`);
  }
  return <section className={`pc-home ${styles.root}`} aria-label="약MI. 홈페이지">
    <header className={styles.header}>
      <div className={styles.brand}>
        <Art name="cloud" width={72} height={39} className={styles.brandCloud} />
        <Link href="/" aria-label="약MI. 홈"><Art name="header-logo" width={128} height={51} /></Link>
        <span className={styles.signature}>SISIDETAIL.</span>
      </div>
      <nav className={styles.navigation} aria-label="주 메뉴">
        {menus.map(menu => <Link key={menu.href} href={menu.href} aria-current={menu.href === "/" ? "page" : undefined}>
          <Art name={`nav-${menu.icon}`} width={47} height={42} /><span>{menu.label}</span>
        </Link>)}
      </nav>
    </header>
    <div className={styles.scene}>
      <div className={styles.hero} aria-labelledby="pc-home-title">
        <h1 id="pc-home-title" className="sr-only">약MI. 약에 대한 TMI. 먹기 전에 잠깐.</h1>
        <Art name="cloud" width={72} height={39} className={styles.cloudLeft} />
        <Art name="cloud" width={72} height={39} className={styles.cloudRight} />
        <Art name="ghost-cloud-left" width={110} height={58} className={styles.ghostCloudLeft} />
        <Art name="ghost-cloud-right" width={113} height={57} className={styles.ghostCloudRight} />
        <Art name="hero-emphasis" width={44} height={57} className={styles.emphasis} />
        <Art name="hero-logo" width={313} height={129} className={styles.heroLogo} />
        <Art name="hero-tagline" width={198} height={30} className={styles.tagline} />
        <Art name="hero-slogan" width={343} height={94} className={styles.slogan} />
        <Art name="hero-character" width={193} height={204} className={styles.character} />
        <Art name="spark" width={26} height={27} className={styles.sparkLeft} />
        <Art name="spark" width={26} height={27} className={styles.sparkRight} />
        <Art name="white-spark" width={45} height={43} className="pc-whiteSpark" />
        <Art name="spark-trail" width={56} height={43} className="pc-sparkTrail" />
        <Art name="small-white-spark" width={22} height={25} className="pc-smallSparkLeft" />
        <Art name="small-white-spark" width={22} height={25} className="pc-smallSparkRight" />
        <Art name="hero-land-left" width={442} height={169} className={styles.landLeft} />
        <Art name="hero-grass" width={587} height={18} className={styles.grass} />
        <Art name="hero-land-right" width={463} height={134} className={styles.landRight} />
      </div>
      <form className={styles.searchForm} role="search" onSubmit={search}>
        <label className={styles.searchInput}>
          <Art name="nav-search" width={44} height={42} />
          <span className="sr-only">약 이름</span>
          <input name="q" type="search" placeholder="약 이름을 입력해주세요" value={query}
            onChange={event => setQuery(event.target.value)} maxLength={100} required />
        </label>
        <button type="submit" className={styles.searchButton}>
          <Art name="search-button" width={174} height={63} alt="검색하기" />
        </button>
      </form>
      <div className={styles.features}>
        {features.map(feature => <Link href={feature.href} key={feature.href}
          className={`${styles.feature} ${styles[feature.name]}`}>
          <Art name={`card-${feature.name}-icon`} width={65} height={62} className={styles.featureIcon} />
          <span className={styles.featureCopy}>
            <span className="sr-only">{feature.title} · {feature.text}</span>
            <Art name={`card-${feature.name}-copy`} width={feature.name === "search" ? 168 : feature.name === "book" ? 163 : 147} height={70} />
          </span>
          <span className={styles.chevron} aria-hidden="true">›</span>
        </Link>)}
      </div>
      <nav className={styles.tags} aria-label="빠른 검색">
        <Link href="/library" className={styles.activeTag}># 전체 허가 의약품</Link>
        <Link href="/search?mode=easy"># e약은요</Link>
        <Link href="/identify"><Art name="pill" width={52} height={52} />모양으로 찾기</Link>
        <Link href="/identify?mode=photo"><Art name="camera" width={57} height={49} />사진으로 찾기</Link>
      </nav>
      <Art name="body-cloud-left" width={94} height={44} className={styles.bodyCloudLeft} />
      <Art name="body-cloud-right" width={100} height={38} className={styles.bodyCloudRight} />
      <Art name="lower-land" width={1487} height={103} className={styles.lowerLand} />
    </div>
  </section>;
}
