// Live atmospheric vector background art for the login page: layered Sri Lankan highlands,
// Sigiriya-inspired monolith, tea terraces, coastal waves, swaying palms, sun halo and drifting mist.
// Uses theme-aware CSS tokens derived from the brand pack (theme.css) so light and dark themes
// both harmonize. Animations run on the compositor (transform/opacity) inside prefers-reduced-motion: no-preference.
import { useId } from "react";

interface PalmProps {
  x: number;
  y: number;
  scale?: number;
  lean?: number;
  frondClass: string;
}

function Palm({ x, y, scale = 1, lean = 0, frondClass }: PalmProps) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale}) rotate(${lean})`}>
      <path
        d="M0 0 C 8 -68, 22 -136, 12 -208"
        stroke="var(--ls-trunk)"
        strokeWidth="11"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M-1 0 C 7 -68, 21 -136, 11 -208"
        stroke="var(--ls-trunk-highlight)"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
        opacity=".45"
      />
      <g transform="translate(12 -208)">
        <g className={frondClass}>
          <path d="M0 0 C -36 -26, -78 -18, -104 12 C -68 -4, -36 -6, 0 2 Z" fill="var(--ls-palm)" />
          <path d="M0 0 C -26 -44, -66 -54, -96 -34 C -58 -36, -28 -22, 0 2 Z" fill="var(--ls-palm-light)" />
          <path d="M0 0 C 38 -30, 82 -22, 108 8 C 72 -8, 38 -8, 0 2 Z" fill="var(--ls-palm)" />
          <path d="M0 0 C 28 -46, 68 -56, 98 -36 C 60 -38, 30 -22, 0 2 Z" fill="var(--ls-palm-light)" />
          <path d="M0 0 C -12 -52, 8 -72, 34 -68 C 12 -52, 4 -28, 0 2 Z" fill="var(--ls-palm)" />
          <path d="M0 2 C -42 2, -68 22, -78 48 C -52 26, -26 14, 0 4 Z" fill="var(--ls-palm-dark)" />
          <path d="M0 2 C 42 4, 68 24, 78 50 C 52 28, 26 14, 0 4 Z" fill="var(--ls-palm-dark)" />
        </g>
      </g>
    </g>
  );
}

export function LoginScene() {
  const uid = useId().replace(/:/g, "");
  const sunGrad = `ls-sun-${uid}`;
  const mistGrad = `ls-mist-${uid}`;
  const seaGrad = `ls-sea-${uid}`;

  return (
    <div className="login-scene" aria-hidden="true">
      <div className="login-scene__glow" />
      <svg
        className="login-scene__svg"
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        focusable="false"
      >
        <defs>
          <radialGradient id={sunGrad} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="var(--sun)" stopOpacity=".75" />
            <stop offset="48%" stopColor="var(--orange)" stopOpacity=".24" />
            <stop offset="100%" stopColor="var(--orange)" stopOpacity="0" />
          </radialGradient>
          <linearGradient id={mistGrad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--ls-mist)" stopOpacity="0" />
            <stop offset="55%" stopColor="var(--ls-mist)" stopOpacity=".55" />
            <stop offset="100%" stopColor="var(--ls-mist)" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={seaGrad} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--ls-wave-1)" />
            <stop offset="100%" stopColor="var(--ls-wave-3)" />
          </linearGradient>
        </defs>

        {/* Sun & warm atmospheric halos */}
        <g transform="translate(1155 182)">
          <circle className="ls-sun-halo" cx="0" cy="0" r="195" fill={`url(#${sunGrad})`} />
          <circle className="ls-sun-ring" cx="0" cy="0" r="92" fill="var(--sun)" opacity=".16" />
          <circle className="ls-sun" cx="0" cy="0" r="52" fill="var(--sun)" opacity=".88" />
        </g>

        {/* Soft drifting sky clouds */}
        <g className="ls-cloud-a" fill="var(--ls-cloud)">
          <path d="M120 156 C 170 132, 260 134, 310 154 C 350 142, 415 148, 445 166 C 360 176, 190 176, 120 156 Z" />
          <path d="M840 112 C 890 92, 975 94, 1020 112 C 1055 102, 1110 108, 1135 122 C 1055 130, 910 130, 840 112 Z" opacity=".75" />
        </g>
        <g className="ls-cloud-b" fill="var(--ls-cloud)">
          <path d="M510 218 C 565 198, 650 202, 695 218 C 735 208, 795 212, 825 228 C 735 236, 585 236, 510 218 Z" opacity=".65" />
        </g>

        {/* Gliding coastal birds */}
        <g className="ls-birds" fill="none" stroke="var(--ls-bird)" strokeWidth="2.2" strokeLinecap="round">
          <path d="M235 224 Q 245 214, 255 224 Q 265 214, 275 224" />
          <path d="M286 244 Q 294 236, 302 244 Q 310 236, 318 244" opacity=".75" />
          <path d="M196 250 Q 203 243, 210 250 Q 217 243, 224 250" opacity=".6" />
        </g>

        {/* Distant Central Highlands mountain silhouette */}
        <g className="ls-drift-slow">
          <path
            d="M-160 620 C -20 530, 120 495, 250 532 C 390 572, 480 480, 625 496 C 770 512, 860 446, 1015 478 C 1170 510, 1320 454, 1600 520 V900 H-160 Z"
            fill="var(--ls-hill-far)"
          />
        </g>

        {/* Valley mist band */}
        <rect className="ls-mist" x="-120" y="455" width="1680" height="145" fill={`url(#${mistGrad})`} />

        {/* Iconic Sigiriya-inspired monolith on the right */}
        <g>
          <path
            d="M998 635 C 1020 590, 1032 505, 1054 452 C 1072 410, 1138 398, 1196 410 C 1236 420, 1252 465, 1262 528 C 1270 574, 1288 612, 1308 635 Z"
            fill="var(--ls-rock)"
          />
          <path
            d="M1186 408 C 1218 424, 1236 472, 1244 532 C 1252 580, 1272 612, 1308 635 L 1262 635 C 1238 595, 1226 544, 1216 492 C 1208 452, 1196 426, 1186 408 Z"
            fill="var(--ls-rock-shade)"
          />
          <path
            d="M1058 446 C 1084 410, 1142 398, 1196 410 C 1206 413, 1215 418, 1222 426 C 1170 420, 1110 426, 1058 446 Z"
            fill="var(--ls-canopy)"
          />
        </g>

        {/* Rolling tea-country hills */}
        <g className="ls-drift-mid">
          <path
            d="M-160 668 C 40 578, 240 584, 415 628 C 590 672, 740 562, 920 594 C 1100 626, 1290 546, 1600 608 V900 H-160 Z"
            fill="var(--ls-hill-mid)"
          />
          <g fill="none" stroke="var(--ls-hill-contour)" strokeWidth="2.5" strokeLinecap="round">
            <path d="M-60 672 C 110 622, 260 632, 410 662" />
            <path d="M620 648 C 770 606, 920 624, 1080 652" />
            <path d="M1120 628 C 1260 598, 1380 608, 1520 634" />
          </g>
        </g>

        {/* Verdant foreground slopes */}
        <path
          d="M-140 732 C 90 652, 310 676, 515 718 C 710 758, 910 674, 1130 698 C 1310 718, 1440 682, 1580 704 V900 H-140 Z"
          fill="var(--ls-hill-near)"
        />

        {/* Layered coastal waves */}
        <g className="ls-wave-a">
          <path
            d="M-180 758 C -20 734, 140 782, 300 758 C 460 734, 620 782, 780 758 C 940 734, 1100 782, 1260 758 C 1420 734, 1540 772, 1620 758 V900 H-180 Z"
            fill={`url(#${seaGrad})`}
          />
        </g>
        <g className="ls-wave-b">
          <path
            d="M-180 798 C -10 776, 150 822, 320 798 C 490 774, 650 822, 820 798 C 990 774, 1150 822, 1320 798 C 1460 778, 1550 806, 1620 798 V900 H-180 Z"
            fill="var(--ls-wave-2)"
          />
        </g>
        <path
          d="M-180 842 C 20 824, 180 858, 380 840 C 580 822, 740 858, 940 840 C 1140 822, 1340 858, 1620 838 V900 H-180 Z"
          fill="var(--ls-wave-3)"
        />

        {/* Framing coastal palms */}
        <Palm x={108} y={890} scale={1.18} lean={8} frondClass="ls-frond-a" />
        <Palm x={208} y={905} scale={0.82} lean={16} frondClass="ls-frond-b" />
        <Palm x={1332} y={892} scale={1.12} lean={-11} frondClass="ls-frond-b" />

        {/* Ambient golden sun-motes */}
        <g fill="var(--sun)">
          <circle className="ls-mote ls-mote--1" cx="290" cy="700" r="3.5" />
          <circle className="ls-mote ls-mote--2" cx="430" cy="650" r="2.5" />
          <circle className="ls-mote ls-mote--3" cx="1010" cy="675" r="3" />
          <circle className="ls-mote ls-mote--4" cx="1225" cy="710" r="3.5" />
          <circle className="ls-mote ls-mote--5" cx="1115" cy="595" r="2.5" />
        </g>
      </svg>
    </div>
  );
}
