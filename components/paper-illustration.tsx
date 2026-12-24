export function PaperIllustration() {
  return (
    <svg className="paper-illustration" viewBox="0 0 360 245" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="sheet" x1="120" y1="25" x2="245" y2="204" gradientUnits="userSpaceOnUse"><stop stopColor="#FFFFFF"/><stop offset="1" stopColor="#F4F0FF"/></linearGradient>
        <linearGradient id="back" x1="105" y1="60" x2="243" y2="210" gradientUnits="userSpaceOnUse"><stop stopColor="#AA96FF"/><stop offset="1" stopColor="#7055E7"/></linearGradient>
        <filter id="paper-shadow" x="48" y="0" width="270" height="245" filterUnits="userSpaceOnUse"><feGaussianBlur stdDeviation="9"/></filter>
      </defs>
      <ellipse cx="187" cy="210" rx="98" ry="13" fill="#7155D8" opacity=".17" filter="url(#paper-shadow)"/>
      <ellipse cx="184" cy="124" rx="153" ry="78" transform="rotate(-17 184 124)" stroke="#B5A4F5" strokeDasharray="4 6"/>
      <g transform="rotate(-15 174 124)">
        <rect x="106" y="38" width="123" height="162" rx="9" fill="url(#back)" stroke="#7155D8" strokeWidth="1.5"/>
        <path d="M124 66h70M124 77h55M124 164h77M124 175h52" stroke="#D8CEFF" strokeWidth="4" strokeLinecap="round"/>
      </g>
      <g transform="rotate(10 193 122)">
        <path d="M139 34h76l34 34v124a9 9 0 0 1-9 9H139a9 9 0 0 1-9-9V43a9 9 0 0 1 9-9Z" fill="url(#sheet)" stroke="#8069E7" strokeWidth="1.7"/>
        <path d="M215 34v25a9 9 0 0 0 9 9h25" fill="#DCD1FF" stroke="#8069E7" strokeWidth="1.7" strokeLinejoin="round"/>
        <rect x="148" y="86" width="58" height="31" rx="6" fill="#7458EA"/>
        <text x="177" y="107" textAnchor="middle" fill="white" fontSize="16" fontWeight="700" fontFamily="Arial, sans-serif">PDF</text>
        <path d="M149 135h78m-78 12h78m-78 12h60m-60 12h43" stroke="#C1B3F0" strokeWidth="4" strokeLinecap="round"/>
      </g>
      <circle cx="67" cy="85" r="5" fill="#A78BFA"/><circle cx="287" cy="151" r="4" fill="#A78BFA"/>
      <path d="M283 44v16m-8-8h16" stroke="#8D73EB" strokeWidth="2.5" strokeLinecap="round"/>
      <path d="M74 163v12m-6-6h12" stroke="#A58FF1" strokeWidth="2" strokeLinecap="round"/>
    </svg>
  );
}
