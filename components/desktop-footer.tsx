import Image from "next/image";
import "./desktop-footer.css";

export function DesktopFooter() {
  return <footer className="desktop-footer" aria-label="사이트 정보">
    <div className="pc-footer">
      <div className="pc-footerHeading">
        <span className="pc-footerBrand">
          <Image src="/assets/desktop/footer-logo.png" width={97} height={40} alt="약MI." unoptimized />
          <span>/ SISIDETAIL.</span>
        </span>
        <span className="pc-footerSource">의약품 정보 제공 · 식품의약품안전처</span>
      </div>
      <div className="pc-footerNotes">
        <p>※ 참고용 정보이며 진단·처방을 대신하지 않습니다. 복용 전 의사·약사와 상담하세요.</p>
        <p>데이터 출처: 식품의약품안전처 e약은요 · 의약품 제품 허가정보 · 낱알식별 정보 (공공데이터포털)</p>
        <p>도감·보관함 정보는 이 기기의 브라우저에만 저장됩니다.</p>
        <p>문의: <a href="mailto:sisisikang0@gmail.com">sisisikang0@gmail.com</a></p>
      </div>
      <Image src="/assets/desktop/footer-land.png" width={582} height={115} alt="" className="pc-footerLand" unoptimized />
    </div>
  </footer>;
}
