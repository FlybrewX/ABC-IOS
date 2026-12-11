import React, { useId } from 'react';
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Image, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { DressUpCharacterId, DressUpItemId, DressUpOutfit } from '../data/dressUpColors';
export type { DressUpCharacterId } from '../data/dressUpColors';

const OUTLINE = '#423547';
const CHARACTERS = {
  boy: require('../../assets/images/characters/dress-up-boy-base.png'),
  girl: require('../../assets/images/characters/dress-up-girl-base-v2.png'),
};
const SHIRT_PATH = 'M47 22 L61 17 C62 46 98 46 99 17 L113 22 L138 51 L125 79 L113.5 70 L120.5 140 Q80 149 39.5 140 L46 70 L35 79 L22 51 Z';
// Fit the standing pose in sprite coordinates instead of enlarging the thumbnail.
const WORN_SHIRT_PATH = 'M439 656 C440 697 470 728 512 728 C554 728 584 697 585 656 C627 662 663 681 684 711 C702 738 719 775 730 802 Q703 833 670 847 L646 806 C641 852 647 900 657 947 Q663 974 655 991 C586 1010 438 1010 369 991 Q361 974 367 947 C377 900 383 852 378 806 L354 847 Q321 833 294 802 C305 775 322 738 340 711 C361 681 397 662 439 656 Z';
const PANTS_PATH = 'M36 24 Q80 31 124 24 Q136 55 133 84 L136 140 Q115 150 94 143 L80 79 L66 143 Q45 150 24 140 L27 84 Q24 55 36 24 Z';
const SHOE_PATH = 'M33 32 Q55 23 78 34 L79 59 Q80 72 85 91 Q89 115 74 126 Q47 143 11 132 Q-3 128 -3 108 Q-2 95 17 78 L29 50 Z';
const SOCK_PATH = 'M25 20 Q42 25 59 20 L59 80 Q60 99 51 111 Q39 119 13 112 Q-2 105 7 92 L25 75 Z';
const GLOVE_PATH = 'M22 15 L48 21 L47 43 L58 34 Q66 31 70 40 Q73 48 63 59 L55 68 L51 92 Q49 109 32 109 Q10 106 8 91 L5 61 Q4 51 13 49 L19 56 Z';
const WORN_GLOVE_PATH = 'M26 14 L64 22 Q72 34 70 53 Q82 60 78 76 Q74 85 63 86 L59 98 Q54 115 38 113 Q16 111 14 95 L9 62 Q7 51 12 40 Q18 22 26 14 Z';
const WORN_SOCK_PATH = 'M318 1260 Q368 1273 442 1260 L431 1334 Q426 1370 443 1410 L430 1464 Q413 1499 358 1506 L267 1496 Q226 1490 234 1454 Q240 1434 282 1400 L314 1368 Q316 1324 318 1260 Z';
// Keep the visible calf and tuck the sock just inside the sneaker's curved
// opening. Apply to the whole sock, including its outline and ribbing.
const SOCK_IN_SHOE_CLIP = 'M300 1200 H470 L428 1357 Q368 1343 308 1356 Z';

const SKIRT_PATH = 'M43 26 Q80 33 117 26 C122 66 137 103 150 131 Q80 151 10 131 C23 103 38 66 43 26 Z';
const WORN_SKIRT_PATH = 'M365 974 Q512 1002 659 974 C674 1050 705 1125 735 1183 Q512 1242 289 1183 C319 1125 350 1050 365 974 Z';

const RibbonBow: React.FC<{ color: string; shade: string }> = ({ color, shade }) => (
  <G>
    <Fabric d="M69 76 L40 142 L25 125 L6 130 L40 64 Z M91 76 L120 142 L135 125 L154 130 L120 64 Z" color={color} shade={shade} />
    <Fabric d="M72 56 C38 16 4 17 9 62 C3 107 37 108 72 77 Z M88 56 C122 16 156 17 151 62 C157 107 123 108 88 77 Z" color={color} shade={shade} />
    <Path d="M17 42 Q42 42 69 63 M143 42 Q118 42 91 63" fill="none" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={3} />
    <Path d="M20 83 Q46 77 68 69 M140 83 Q114 77 92 69" fill="none" stroke={OUTLINE} strokeOpacity={0.15} strokeWidth={3} />
    <Fabric d="M67 51 Q80 47 93 51 L94 82 Q80 90 66 82 Z" color={color} shade={shade} />
    <Path d="M73 55 L73 79" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={3} />
  </G>
);

const Flower: React.FC<{ color: string }> = ({ color }) => (
  <G>
    {[0, 60, 120, 180, 240, 300].map(angle => <Ellipse key={angle} cx={0} cy={-9} rx={5} ry={9} transform={`rotate(${angle})`} fill="#FFF9EF" />)}
    <Circle r={5} fill={color} stroke={OUTLINE} strokeOpacity={0.15} />
  </G>
);

const FlowerHat: React.FC<{ color: string; shade: string; worn: boolean }> = ({ color, shade, worn }) => (
  <G>
    <Fabric d="M13 80 Q80 58 147 80 C166 87 164 99 146 105 Q80 124 14 105 C-4 99 -6 87 13 80 Z" color={color} shade={shade} />
    <Fabric d="M25 82 L31 45 C35 3 125 3 129 45 L135 82 Q80 102 25 82 Z" color={color} shade={shade} />
    <Path d="M56 23 Q50 49 48 66 M104 23 Q110 49 112 66" fill="none" stroke={OUTLINE} strokeOpacity={0.12} strokeWidth={1.4} />
    <Path d="M43 42 Q47 22 68 22" fill="none" stroke="#FFFFFF" strokeOpacity={0.28} strokeWidth={3} />
    <Path d="M28 66 Q80 82 132 66 L135 82 Q80 100 25 82 Z" fill="#FFF3DC" stroke={OUTLINE} strokeOpacity={0.12} />
    <Path d="M17 96 Q80 117 143 96" fill="none" stroke="#FFFFFF" strokeOpacity={0.42} strokeWidth={1.7} />
    <Path d="M28 80 Q80 94 132 80" fill="none" stroke={OUTLINE} strokeOpacity={0.15} strokeWidth={1.6} />
    <G transform={worn ? 'translate(114 72) scale(.65 1.15)' : 'translate(114 72) scale(.7)'}>
      <Path d="M-4 7 Q-23 17 -22 0 Q-10 -5 -4 7 M4 7 Q24 16 22 -1 Q10 -5 4 7" fill="#78A878" stroke={OUTLINE} strokeOpacity={0.12} />
      <Flower color="#F3C34A" />
    </G>
  </G>
);

const BowShoe: React.FC<{ color: string; shade: string }> = ({ color, shade }) => (
  <G>
    <Fabric d="M28 48 Q42 18 71 33 Q88 56 84 89 L85 116 Q68 137 10 132 Q-4 128 -3 110 Q-2 94 17 79 Z" color={color} shade={shade} />
    <Path d="M31 49 Q52 37 71 45 L73 65 Q52 88 21 84 Z" fill="#F0C7AE" stroke={OUTLINE} strokeOpacity={0.2} />
    <Path d="M25 67 Q48 54 74 64 L76 73 Q47 64 22 77 Z" fill={color} stroke={OUTLINE} strokeOpacity={0.2} />
    <Path d="M-2 117 Q30 135 84 115 L82 128 Q39 147 1 133 Z" fill="#FFF9F0" stroke={OUTLINE} strokeOpacity={0.15} />
    <G transform="translate(13 64) scale(.4)"><RibbonBow color={color} shade={shade} /></G>
    <Path d="M7 111 Q24 100 42 102" fill="none" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={3} />
  </G>
);

const Frill: React.FC<{ color: string }> = ({ color }) => (
  <Path d="M0 0 Q10 -7 20 0 Q30 7 40 0 Q50 -7 60 0 Q70 7 80 0 Q90 -7 100 0 L100 12 Q90 19 80 12 Q70 5 60 12 Q50 19 40 12 Q30 5 20 12 Q10 19 0 12 Z" fill={color} stroke={OUTLINE} strokeOpacity={0.16} />
);

type FabricProps = { d: string; color: string; shade: string };

const Fabric: React.FC<FabricProps> = ({ d, color, shade }) => (
  <G>
    <Path d={d} fill={color} stroke={OUTLINE} strokeOpacity={0.26} strokeWidth={1.2} />
    <Path d={d} fill={'url(#' + shade + ')'} stroke="none" />
  </G>
);

const Sneaker: React.FC<{ color: string; shade: string }> = ({ color, shade }) => (
  <G>
    <Fabric d={SHOE_PATH} color={color} shade={shade} />
    <Path d="M-2 115 Q29 135 84 113 L81 129 Q42 149 2 134 Z" fill="#FFF9F0" stroke={OUTLINE} strokeOpacity={0.18} />
    <Path d="M35 40 Q58 48 77 39 L78 54 Q55 59 27 54 Z" fill="#FFFFFF" fillOpacity={0.3} stroke="none" />
    <Path d="M35 60 L73 64 M29 73 L77 78 M22 87 L80 93 M13 99 L80 107" fill="none" stroke="#FFFFFF" strokeWidth={3} />
    <Path d="M9 111 Q37 108 81 111" fill="none" stroke="#FFFFFF" strokeOpacity={0.65} strokeWidth={2} />
    <Path d="M3 129 Q42 142 81 124" fill="none" stroke={OUTLINE} strokeOpacity={0.16} />
  </G>
);

const Sock: React.FC<{ color: string; shade: string }> = ({ color, shade }) => (
  <G>
    <Fabric d={SOCK_PATH} color={color} shade={shade} />
    <Path d="M26 24 Q42 29 58 24 M26 31 Q42 36 58 31 M26 38 Q42 43 58 38" fill="none" stroke="#FFFFFF" strokeOpacity={0.55} strokeWidth={2} />
    <Path d="M30 47 L30 75 M37 48 L37 77 M44 49 L44 79 M51 47 L51 79" fill="none" stroke="#FFFFFF" strokeOpacity={0.18} />
    <Path d="M9 98 Q22 91 26 112 M46 85 Q59 88 58 97" fill="none" stroke={OUTLINE} strokeOpacity={0.16} />
  </G>
);

// Trace the calf and ankle in sprite coordinates rather than stretching the
// thumbnail sock, whose upright silhouette does not follow the standing pose.
const WornSock: React.FC<{ color: string; shade: string }> = ({ color, shade }) => (
  <G>
    <Fabric d={WORN_SOCK_PATH} color={color} shade={shade} />
    <Path d="M320 1273 Q370 1285 435 1273 M322 1284 Q370 1296 433 1284" fill="none" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={4} />
    <Path d="M335 1300 Q341 1333 333 1367 M352 1302 Q358 1335 350 1370 M371 1302 Q377 1335 369 1370 M391 1300 Q397 1334 389 1370 M411 1298 Q417 1332 409 1365" fill="none" stroke="#FFFFFF" strokeOpacity={0.2} strokeWidth={3} />
  </G>
);

// Rounded sleeve openings follow the upper arms. Soft chest/side lighting and
// curved seams give the shirt the same volume as the painted base character.
const WornTshirt: React.FC<{ color: string; shade: string }> = ({ color, shade }) => (
  <G strokeLinejoin="round" strokeLinecap="round">
    <Defs>
      <RadialGradient id={shade + 'chest'} cx="42%" cy="30%" r="66%">
        <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.3} />
        <Stop offset="55%" stopColor="#FFFFFF" stopOpacity={0.07} />
        <Stop offset="100%" stopColor="#FFFFFF" stopOpacity={0} />
      </RadialGradient>
      <LinearGradient id={shade + 'sides'} x1="0%" y1="0%" x2="100%" y2="0%">
        <Stop offset="0%" stopColor="#392532" stopOpacity={0.22} />
        <Stop offset="30%" stopColor="#392532" stopOpacity={0} />
        <Stop offset="66%" stopColor="#392532" stopOpacity={0} />
        <Stop offset="100%" stopColor="#392532" stopOpacity={0.26} />
      </LinearGradient>
    </Defs>
    <Path d={WORN_SHIRT_PATH} fill={color} stroke={OUTLINE} strokeOpacity={0.24} strokeWidth={3} />
    <Path d={WORN_SHIRT_PATH} fill={'url(#' + shade + ')'} />
    <Path d={WORN_SHIRT_PATH} fill={'url(#' + shade + 'chest)'} />
    <Path d={WORN_SHIRT_PATH} fill={'url(#' + shade + 'sides)'} />
    {/* A narrow ribbed collar covers the undershirt edge without covering skin. */}
    <Path d="M439 656 C440 697 470 728 512 728 C554 728 584 697 585 656 L598 660 C596 709 560 743 512 743 C464 743 428 709 426 660 Z" fill={color} />
    <Path d="M439 656 C440 697 470 728 512 728 C554 728 584 697 585 656" fill="none" stroke={OUTLINE} strokeOpacity={0.24} strokeWidth={3} />
    <Path d="M431 664 C434 706 467 736 512 736 C557 736 590 706 593 664" fill="none" stroke="#FFFFFF" strokeOpacity={0.3} strokeWidth={3} />
    {[false, true].map(mirrored => (
      <G key={String(mirrored)} transform={mirrored ? 'translate(1024 0) scale(-1 1)' : undefined}>
        <Path d="M379 690 C366 724 364 770 378 806" fill="none" stroke={OUTLINE} strokeOpacity={0.12} strokeWidth={3} />
        <Path d="M294 802 Q321 833 354 847 L363 831 Q332 820 303 782 Z" fill={color} />
        <Path d="M294 802 Q321 833 354 847 L363 831 Q332 820 303 782 Z" fill={OUTLINE} fillOpacity={0.12} />
        <Path d="M303 802 Q326 825 355 835" fill="none" stroke="#FFFFFF" strokeOpacity={0.32} strokeWidth={3} />
        <Path d="M389 827 Q401 856 397 887 M380 948 Q393 936 410 941" fill="none" stroke={OUTLINE} strokeOpacity={0.09} strokeWidth={4} />
        <Path d="M404 765 Q395 797 399 819" fill="none" stroke="#FFFFFF" strokeOpacity={0.14} strokeWidth={7} />
      </G>
    ))}
    <Path d="M368 975 C448 994 576 994 656 975 L655 991 C586 1010 438 1010 369 991 Z" fill={color} />
    <Path d="M368 975 C448 994 576 994 656 975 L655 991 C586 1010 438 1010 369 991 Z" fill={OUTLINE} fillOpacity={0.1} />
    <Path d="M377 979 C452 996 572 996 647 979" fill="none" stroke="#FFFFFF" strokeOpacity={0.3} strokeWidth={3} />
  </G>
);

const Glove: React.FC<{ color: string; shade: string; worn?: boolean }> = ({ color, shade, worn = false }) => (
  <G>
    <Fabric d={worn ? WORN_GLOVE_PATH : GLOVE_PATH} color={color} shade={shade} />
    <Path d={worn ? 'M23 20 L66 28 L70 40 L18 32 Z' : 'M21 20 L48 26 L47 36 L20 30 Z'} fill="#FFFFFF" fillOpacity={0.28} stroke={OUTLINE} strokeOpacity={0.12} />
    <Path d={worn ? 'M24 70 L24 94 M34 70 L34 101 M44 70 L44 102 M54 71 L53 96' : 'M18 66 L18 88 M27 66 L27 94 M36 66 L36 96 M45 65 L44 90'} fill="none" stroke={OUTLINE} strokeOpacity={0.16} strokeWidth={1.5} />
    <Path d="M13 57 Q10 87 18 96" fill="none" stroke="#FFFFFF" strokeOpacity={0.3} strokeWidth={2} />
    <Path d={worn ? 'M52 57 L63 61' : 'M48 56 L60 44'} fill="none" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={2} />
  </G>
);

// Fit the worn band to the head rather than stretching the choice thumbnail.
// The cap or sunhat covers the inner edge of the headphone band.
const WornHeadphoneBand: React.FC<{ color: string; hasHat: boolean }> = ({ color, hasHat }) => {
  const band = hasHat
    ? 'M240 448 L207 285 C194 -68 830 -68 817 285 L784 448'
    : 'M240 448 L200 320 C160 -64 864 -64 824 320 L784 448';
  return (
    <G fill="none" strokeLinecap="round" strokeLinejoin="round">
      <Path d={band} stroke={OUTLINE} strokeOpacity={0.3} strokeWidth={40} />
      <Path d={band} stroke={color} strokeWidth={32} />
      <Path d={band} stroke="#FFFFFF" strokeOpacity={0.28} strokeWidth={6} />
    </G>
  );
};

const WornHeadphoneCups: React.FC<{ color: string }> = ({ color }) => (
  <G strokeLinejoin="round" strokeLinecap="round">
    <Rect x={186} y={418} width={108} height={158} rx={43} fill={color} stroke={OUTLINE} strokeOpacity={0.3} strokeWidth={5} />
    <Rect x={730} y={418} width={108} height={158} rx={43} fill={color} stroke={OUTLINE} strokeOpacity={0.3} strokeWidth={5} />
    <Rect x={280} y={429} width={30} height={136} rx={14} fill="#3C3C53" />
    <Rect x={714} y={429} width={30} height={136} rx={14} fill="#3C3C53" />
    <Path d="M208 450 L208 539 M816 450 L816 539" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={10} />
  </G>
);

const SchoolBackpack: React.FC<{ color: string; showStraps?: boolean }> = ({ color, showStraps = true }) => {
  const shade = 'backpack' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <G strokeLinejoin="round" strokeLinecap="round">
      <Defs>
        <LinearGradient id={shade} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.3} />
          <Stop offset="45%" stopColor="#FFFFFF" stopOpacity={0.04} />
          <Stop offset="100%" stopColor="#000000" stopOpacity={0.2} />
        </LinearGradient>
      </Defs>
      {showStraps && (
        <G fill="none">
          <Path d="M39 55 C7 63 7 120 35 132 M121 55 C153 63 153 120 125 132" stroke={OUTLINE} strokeOpacity={0.28} strokeWidth={12} />
          <Path d="M39 55 C7 63 7 120 35 132 M121 55 C153 63 153 120 125 132" stroke={color} strokeWidth={8} />
        </G>
      )}
      <Path d="M65 32 L65 23 C65 7 95 7 95 23 L95 32" fill="none" stroke={OUTLINE} strokeOpacity={0.3} strokeWidth={10} />
      <Path d="M65 32 L65 23 C65 7 95 7 95 23 L95 32" fill="none" stroke={color} strokeWidth={7} />
      <Rect x={21} y={92} width={22} height={39} rx={7} fill={color} stroke={OUTLINE} strokeOpacity={0.24} strokeWidth={1.5} />
      <Rect x={117} y={92} width={22} height={39} rx={7} fill={color} stroke={OUTLINE} strokeOpacity={0.24} strokeWidth={1.5} />
      <Fabric d="M33 61 C33 12 127 12 127 61 L130 128 Q130 145 113 146 L47 146 Q30 145 30 128 Z" color={color} shade={shade} />
      <Path d="M43 61 C43 25 117 25 117 61" fill="none" stroke={OUTLINE} strokeOpacity={0.28} strokeWidth={2} />
      <Path d="M47 57 C49 30 111 30 113 57" fill="none" stroke="#FFFFFF" strokeOpacity={0.5} strokeWidth={2} />
      <Rect x={112} y={55} width={4} height={11} rx={2} fill="#FFF1C8" stroke={OUTLINE} strokeOpacity={0.2} />
      <Fabric d="M44 100 Q44 86 58 86 L102 86 Q116 86 116 100 L116 128 Q80 139 44 128 Z" color={color} shade={shade} />
      <Path d="M47 97 L113 97" stroke={OUTLINE} strokeOpacity={0.35} strokeWidth={2} />
      <Path d="M47 94 L113 94 M50 124 Q80 133 110 124" fill="none" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={1.5} />
      <Rect x={104} y={97} width={4} height={11} rx={2} fill="#FFF1C8" stroke={OUTLINE} strokeOpacity={0.2} />
      <Rect x={68} y={58} width={24} height={18} rx={5} fill="#FFF7DE" stroke={OUTLINE} strokeOpacity={0.15} />
      <Path d="M80 61 L82 65 L87 66 L83 69 L84 73 L80 71 L76 73 L77 69 L73 66 L78 65 Z" fill={color} />
    </G>
  );
};

const WornBackpackStraps: React.FC<{ color: string }> = ({ color }) => (
  <G strokeLinejoin="round" strokeLinecap="round">
    {[false, true].map(mirrored => (
      <G key={String(mirrored)} transform={mirrored ? 'translate(1024 0) scale(-1 1)' : undefined}>
        <Path d="M411 940 Q410 973 368 980" fill="none" stroke={OUTLINE} strokeOpacity={0.25} strokeWidth={25} />
        <Path d="M411 940 Q410 973 368 980" fill="none" stroke={color} strokeWidth={19} />
        <Path d="M393 669 Q421 665 431 690 C396 716 397 763 411 821 L432 924 Q437 950 413 961 L394 968 L372 853 C350 748 354 700 393 669 Z" fill={color} stroke={OUTLINE} strokeOpacity={0.25} strokeWidth={4} />
        <Path d="M400 687 C370 720 380 780 392 828 L414 932" fill="none" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={6} />
        <Rect x={383} y={871} width={41} height={30} rx={7} fill="#FFF1C8" stroke={OUTLINE} strokeOpacity={0.25} strokeWidth={4} />
        <Path d="M392 886 L415 886" stroke={color} strokeWidth={7} />
      </G>
    ))}
  </G>
);

const WatchFace: React.FC<{ color: string }> = ({ color }) => (
  <G strokeLinejoin="round" strokeLinecap="round">
    <Rect x={114} y={74} width={13} height={16} rx={4} fill={color} stroke={OUTLINE} strokeOpacity={0.3} strokeWidth={2} />
    <Circle cx={80} cy={82} r={38} fill={color} stroke={OUTLINE} strokeOpacity={0.35} strokeWidth={2} />
    <Circle cx={80} cy={82} r={29} fill="#FFFDF3" stroke={OUTLINE} strokeOpacity={0.15} strokeWidth={1.5} />
    <Path d="M80 58 L80 62 M104 82 L100 82 M80 106 L80 102 M56 82 L60 82" stroke="#655472" strokeWidth={2.5} />
    <Path d="M68 72 L80 82 L96 64" fill="none" stroke="#4A3D5B" strokeWidth={4} />
    <Circle cx={80} cy={82} r={3.5} fill="#4A3D5B" />
    <Path d="M53 71 Q56 58 69 55" fill="none" stroke="#FFFFFF" strokeOpacity={0.6} strokeWidth={3} />
  </G>
);

const Watch: React.FC<{ color: string }> = ({ color }) => (
  <G>
    <Rect x={59} y={7} width={42} height={146} rx={15} fill={color} stroke={OUTLINE} strokeOpacity={0.3} strokeWidth={2} />
    <Path d="M66 16 L66 42 M66 121 L66 143" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={3} />
    <WatchFace color={color} />
  </G>
);

// The worn band follows the wrist's cross-section, perpendicular to the arm.
// The thumbnail keeps its long, open strap; this closed band wraps at both sides.
const WornWatch: React.FC<{ color: string }> = ({ color }) => {
  const shade = 'watchBand' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const band = 'M-46 -20 Q0 -27 46 -20 Q54 0 46 20 Q0 27 -46 20 Q-54 0 -46 -20 Z';
  return (
    <G strokeLinejoin="round" strokeLinecap="round">
      <Defs>
        <LinearGradient id={shade} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.35} />
          <Stop offset="45%" stopColor="#FFFFFF" stopOpacity={0.04} />
          <Stop offset="100%" stopColor="#000000" stopOpacity={0.24} />
        </LinearGradient>
      </Defs>
      <Path d={band} fill={color} stroke={OUTLINE} strokeOpacity={0.3} strokeWidth={2} />
      <Path d={band} fill={'url(#' + shade + ')'} />
      <Path d="M-44 -15 Q0 -22 44 -15" fill="none" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={2} />
      <Path d="M-44 -15 Q-49 0 -44 15 M44 -15 Q49 0 44 15" fill="none" stroke={OUTLINE} strokeOpacity={0.2} strokeWidth={3} />
      <G transform="scale(.85 .78) translate(-80 -82)">
        <WatchFace color={color} />
      </G>
    </G>
  );
};

// Choices and worn pieces share the same fabric, seams, and highlights.
const ClothingShape: React.FC<{ item: DressUpItemId; color: string; worn?: boolean; character?: DressUpCharacterId }> = ({ item, color, worn = false, character = 'boy' }) => {
  const shade = 'fabric' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const girl = character === 'girl';
  const Shoe = girl ? BowShoe : Sneaker;
  let artwork: React.ReactNode;

  switch (item) {
    case 'tshirt':
      artwork = worn ? <WornTshirt color={color} shade={shade} /> : (
        <G>
          <Fabric d={SHIRT_PATH} color={color} shade={shade} />
          <Path d="M61 18 C63 48 97 48 99 18" fill="none" stroke="#FFFFFF" strokeOpacity={0.48} strokeWidth={2.4} />
          <Path d="M42 135 Q80 143 118 135" fill="none" stroke={OUTLINE} strokeOpacity={0.18} />
          <Path d="M24 52 L36 76 M124 76 L136 52" stroke="#FFFFFF" strokeOpacity={0.38} />
          <Path d="M52 51 Q48 86 50 119" fill="none" stroke="#FFFFFF" strokeOpacity={0.14} strokeWidth={3} />
          <Path d="M109 75 Q107 102 112 124" fill="none" stroke={OUTLINE} strokeOpacity={0.1} strokeWidth={2} />
        </G>
      );
      if (girl) artwork = (
        <G>
          {artwork}
          {worn ? (
            <G>
              {[false, true].map(mirrored => (
                <G key={String(mirrored)} transform={mirrored ? 'translate(1024 0) scale(-1 1)' : undefined}>
                  <Fabric d="M380 686 Q333 682 314 731 Q296 767 294 802 Q321 833 354 847 L378 806 Q360 754 380 686 Z" color={color} shade={shade} />
                  <Path d="M303 802 Q326 825 355 835 M333 716 Q320 749 321 774" fill="none" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={4} />
                  <Path d="M309 809 Q326 827 351 835" fill="none" stroke={OUTLINE} strokeOpacity={0.15} strokeWidth={4} />
                </G>
              ))}
              <G transform="translate(512 816) scale(2.3)"><Flower color={color} /></G>
            </G>
          ) : (
            <G>
              <Fabric d="M47 22 Q23 24 22 51 L35 79 L46 70 Q38 48 47 22 Z M113 22 Q137 24 138 51 L125 79 L114 70 Q122 48 113 22 Z" color={color} shade={shade} />
              <G transform="translate(80 88) scale(.8)"><Flower color={color} /></G>
            </G>
          )}
        </G>
      );
      break;
    case 'skirt': {
      const d = worn ? WORN_SKIRT_PATH : SKIRT_PATH;
      artwork = (
        <G>
          <Fabric d={d} color={color} shade={shade} />
          <Path d={worn ? 'M365 974 Q512 1002 659 974 L665 1002 Q512 1030 359 1002 Z' : 'M43 26 Q80 33 117 26 L119 37 Q80 44 41 37 Z'} fill={color} stroke={OUTLINE} strokeOpacity={0.17} strokeWidth={worn ? 3 : 1} />
          <Path d={worn ? 'M390 1024 L347 1174 M449 1034 L429 1188 M512 1039 L512 1196 M575 1034 L595 1188 M634 1024 L677 1174' : 'M49 43 L31 128 M64 46 L58 133 M80 47 L80 136 M96 46 L102 133 M111 43 L129 128'} fill="none" stroke={OUTLINE} strokeOpacity={0.15} strokeWidth={worn ? 6 : 1.6} />
          <Path d={worn ? 'M309 1179 Q512 1230 715 1179' : 'M17 130 Q80 146 143 130'} fill="none" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={worn ? 5 : 1.7} />
          <G transform={worn ? 'translate(458 979) scale(.67)' : 'translate(65 27) scale(.19)'}><RibbonBow color={color} shade={shade} /></G>
        </G>
      );
      break;
    }
    case 'hat':
      artwork = <FlowerHat color={color} shade={shade} worn={worn} />;
      break;
    case 'pants':
      artwork = (
        <G>
          <Fabric d={PANTS_PATH} color={color} shade={shade} />
          <Path d="M35 29 Q80 36 125 29 L128 39 Q80 46 32 39 Z" fill="#FFFFFF" fillOpacity={0.16} stroke="none" />
          <Path d="M44 43 Q44 60 62 65 M116 43 Q116 60 98 65 M80 42 L80 79 M29 134 Q46 141 65 136 M95 136 Q114 141 131 134" fill="none" stroke={OUTLINE} strokeOpacity={0.23} />
          <Path d="M48 73 L39 123 M111 73 L121 123" fill="none" stroke="#FFFFFF" strokeOpacity={0.2} strokeWidth={2} />
          <Circle cx={80} cy={36} r={2.5} fill="#FFF7DB" stroke={OUTLINE} strokeOpacity={0.16} />
        </G>
      );
      break;
    case 'cap':
      artwork = (
        <G>
          <Fabric d="M28 86 C24 -5 136 -5 133 86 Q80 112 28 86 Z" color={color} shade={shade} />
          <Path d="M80 19 Q104 48 103 91 M80 19 Q57 48 56 91" fill="none" stroke={OUTLINE} strokeOpacity={0.15} />
          <Fabric d="M29 80 C67 72 114 78 137 94 Q151 103 134 110 Q71 126 21 106 Q10 98 29 80 Z" color={color} shade={shade} />
          <Path d="M25 102 Q78 119 135 105" fill="none" stroke="#FFFFFF" strokeOpacity={0.38} strokeWidth={2} />
          <Ellipse cx={80} cy={55} rx={13} ry={15} fill="#FFFFFF" fillOpacity={0.24} stroke="none" />
          <Path d="M80 44 L83 51 L90 52 L85 58 L86 65 L80 62 L74 65 L75 58 L70 52 L77 51 Z" fill="#FFF7DB" stroke="none" />
          <Ellipse cx={80} cy={18} rx={5} ry={3} fill={color} stroke={OUTLINE} strokeOpacity={0.2} />
        </G>
      );
      break;
    case 'shoes':
      artwork = worn ? (
        <G>
          <G transform="translate(220 1300) scale(2.7 1.6)"><Shoe color={color} shade={shade} /></G>
          <G transform="translate(805 1300) scale(-2.7 1.6)"><Shoe color={color} shade={shade} /></G>
        </G>
      ) : (
        <G>
          <G transform="translate(5 14) scale(.85)"><Shoe color={color} shade={shade} /></G>
          <G transform="translate(155 14) scale(-.85 .85)"><Shoe color={color} shade={shade} /></G>
        </G>
      );
      break;
    case 'gloves':
      artwork = worn ? (
        <G>
          <G transform="translate(165 950) scale(1.8 1.5)"><Glove color={color} shade={shade} worn /></G>
          <G transform="translate(859 950) scale(-1.8 1.5)"><Glove color={color} shade={shade} worn /></G>
        </G>
      ) : (
        <G>
          <G transform="translate(17 15) scale(.85)"><Glove color={color} shade={shade} /></G>
          <G transform="translate(143 15) scale(-.85 .85)"><Glove color={color} shade={shade} /></G>
        </G>
      );
      break;
    case 'socks':
      artwork = worn ? (
        <G>
          <WornSock color={color} shade={shade} />
          <G transform="translate(1024 0) scale(-1 1)"><WornSock color={color} shade={shade} /></G>
        </G>
      ) : (
        <G>
          <G transform="translate(9 15) scale(.88)"><Sock color={color} shade={shade} /></G>
          <G transform="translate(151 15) scale(-.88 .88)"><Sock color={color} shade={shade} /></G>
        </G>
      );
      if (girl) artwork = <G>{artwork}{[false, true].map(mirrored => (
        <G key={String(mirrored)} transform={mirrored ? (worn ? 'translate(1024 0) scale(-1 1)' : 'translate(160 0) scale(-1 1)') : undefined}>
          <G transform={worn ? 'translate(310 1254) scale(1.4 1.5)' : 'translate(29 29) scale(.35 .7)'}><Frill color={color} /></G>
        </G>
      ))}</G>;
      break;
    case 'headphones':
      artwork = worn ? <WornHeadphoneCups color={color} /> : (
        <G>
          <Path d="M24 92 L24 73 C24 5 136 5 136 73 L136 92" fill="none" stroke={OUTLINE} strokeOpacity={0.3} strokeWidth={17} />
          <Path d="M24 92 L24 73 C24 5 136 5 136 73 L136 92" fill="none" stroke={color} strokeWidth={14} />
          <Path d="M26 66 C32 12 128 12 134 66" fill="none" stroke="#FFFFFF" strokeOpacity={0.4} strokeWidth={3} />
          <Rect x={10} y={78} width={29} height={48} rx={13} fill={color} stroke={OUTLINE} strokeOpacity={0.3} strokeWidth={1.5} />
          <Rect x={121} y={78} width={29} height={48} rx={13} fill={color} stroke={OUTLINE} strokeOpacity={0.3} strokeWidth={1.5} />
          <Rect x={29} y={82} width={12} height={40} rx={6} fill="#3C3C53" />
          <Rect x={119} y={82} width={12} height={40} rx={6} fill="#3C3C53" />
          <Path d="M17 88 L17 114 M143 88 L143 114" stroke="#FFFFFF" strokeOpacity={0.45} strokeWidth={3} />
        </G>
      );
      break;
    case 'sunglasses':
      artwork = (
        <G>
          <Path d="M8 59 L23 67 M137 67 L152 59" fill="none" stroke={color} strokeWidth={9} />
          <Path d="M19 61 Q45 52 72 61 L69 88 Q45 106 25 89 Z M88 61 Q115 52 141 61 L135 89 Q115 106 91 88 Z" fill="#34425B" stroke={OUTLINE} strokeOpacity={0.25} strokeWidth={9} />
          <Path d="M19 61 Q45 52 72 61 L69 88 Q45 106 25 89 Z M88 61 Q115 52 141 61 L135 89 Q115 106 91 88 Z M72 66 Q80 61 88 66" fill="#34425B" stroke={color} strokeWidth={7} />
          <Path d="M31 65 L27 78 M40 64 L32 85 M101 65 L96 79 M111 64 L103 85" stroke="#FFFFFF" strokeOpacity={0.35} strokeWidth={3} />
        </G>
      );
      break;
    case 'watch':
      artwork = worn ? <WornWatch color={color} /> : <Watch color={color} />;
      break;
    case 'bag':
      artwork = worn ? <WornBackpackStraps color={color} /> : <SchoolBackpack color={color} />;
      if (girl) artwork = <G>{artwork}<G transform={worn ? 'translate(390 771) scale(1.1)' : 'translate(80 111) scale(.8)'}><Flower color={color} /></G></G>;
      break;
  }

  return (
    <G strokeLinejoin="round" strokeLinecap="round">
      <Defs>
        <LinearGradient id={shade} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor="#FFFFFF" stopOpacity={0.36} />
          <Stop offset="35%" stopColor="#FFFFFF" stopOpacity={0.08} />
          <Stop offset="65%" stopColor="#000000" stopOpacity={0.02} />
          <Stop offset="100%" stopColor="#000000" stopOpacity={0.22} />
        </LinearGradient>
      </Defs>
      {artwork}
    </G>
  );
};

export const DressUpItemArt: React.FC<{ item: DressUpItemId; color: string; size: number; character?: DressUpCharacterId }> = ({ item, color, size, character }) => (
  <Svg width={size} height={size} viewBox="0 0 160 160" accessible={false} pointerEvents="none">
    <ClothingShape item={item} color={color} character={character} />
  </Svg>
);

export const DressUpCharacterPortrait: React.FC<{ character: DressUpCharacterId; size: number }> = ({ character, size }) => (
  <Svg width={size} height={size} viewBox="0 0 1024 700" accessible={false} pointerEvents="none">
    <Image href={CHARACTERS[character]} x={0} y={0} width={1024} height={1536} />
  </Svg>
);

const WORN_TRANSFORMS: Partial<Record<DressUpItemId, string>> = {
  pants: 'translate(235 916) scale(3.5 2.55)',
  cap: 'translate(45 -35) scale(5.8 3.4)',
  sunglasses: 'translate(185 190) scale(4.1 3)',
  watch: 'translate(271 934) rotate(25)',
  hat: 'translate(32 -35) scale(6 3.4)',
};

// Physical layering keeps socks underneath pants/shoes and the headphone band
// behind the cap. Only the ear cushions sit in front of the cap and hair. The
// backpack body is behind the character, with its straps on top of the shirt.
const OUTFIT_LAYERS: DressUpItemId[] = ['socks', 'pants', 'tshirt', 'skirt', 'shoes', 'gloves', 'cap', 'hat', 'headphones', 'sunglasses', 'watch', 'bag'];
const DROP_HINTS: Record<DressUpItemId, { x: number; y: number; width: number; height: number }[]> = {
  tshirt: [{ x: 350, y: 650, width: 324, height: 365 }],
  pants: [{ x: 320, y: 980, width: 390, height: 320 }],
  skirt: [{ x: 289, y: 974, width: 446, height: 268 }],
  hat: [{ x: 72, y: 10, width: 880, height: 350 }],
  shoes: [{ x: 225, y: 1380, width: 220, height: 135 }, { x: 585, y: 1380, width: 220, height: 135 }],
  cap: [{ x: 180, y: 35, width: 680, height: 315 }],
  gloves: [{ x: 170, y: 970, width: 140, height: 160 }, { x: 720, y: 970, width: 140, height: 160 }],
  socks: [{ x: 300, y: 1290, width: 125, height: 130 }, { x: 600, y: 1290, width: 125, height: 130 }],
  headphones: [{ x: 165, y: 15, width: 700, height: 570 }],
  sunglasses: [{ x: 245, y: 350, width: 550, height: 160 }],
  watch: [{ x: 215, y: 885, width: 120, height: 100 }],
  bag: [{ x: 280, y: 640, width: 464, height: 390 }],
};

export const DressUpCharacter: React.FC<{
  height: number;
  character?: DressUpCharacterId;
  outfit: DressUpOutfit;
  activeItem: DressUpItemId;
  isHappy?: boolean;
  showDropHint?: boolean;
}> = ({ height, character = 'boy', outfit, activeItem, isHappy = false, showDropHint = false }) => {
  // The cap replaces the hair crown while the fringe and face stay visible.
  const capClip = 'capClip' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const sockClip = 'sockClip' + useId().replace(/[^a-zA-Z0-9]/g, '');
  return (
    <Svg width={height * (2 / 3)} height={height} viewBox="0 0 1024 1536" accessible={false} pointerEvents="none">
      <Defs>
        <ClipPath id={capClip}>
          <Path d="M0 355 Q512 280 1024 355 L1024 1536 L0 1536 Z" />
        </ClipPath>
        <ClipPath id={sockClip}>
          <Path d={SOCK_IN_SHOE_CLIP} />
          <Path d={SOCK_IN_SHOE_CLIP} transform="translate(1024 0) scale(-1 1)" />
        </ClipPath>
      </Defs>
      <Ellipse cx={512} cy={1494} rx={269} ry={25} fill="#66799B" opacity={0.14} />
      {/* The backpack and mirrored straps share the torso's x=512 centerline. */}
      {outfit.bag && (
        <G id="backpack-body" transform="translate(192 560) scale(4 3.1)">
          <SchoolBackpack color={outfit.bag} showStraps={false} />
        </G>
      )}
      <Image href={CHARACTERS[character]} x={0} y={0} width={1024} height={1536} clipPath={outfit.cap || outfit.hat ? 'url(#' + capClip + ')' : undefined} />
      {OUTFIT_LAYERS.map(item => (
        <React.Fragment key={item}>
          {item === 'cap' && outfit.headphones && (
            <G id="headphone-band">
              <WornHeadphoneBand color={outfit.headphones} hasHat={!!(outfit.cap || outfit.hat)} />
            </G>
          )}
          {outfit[item] && (
            <G id={'outfit-' + item} transform={WORN_TRANSFORMS[item]}
              clipPath={item === 'socks' && outfit.shoes ? 'url(#' + sockClip + ')' : undefined}>
              <ClothingShape item={item} color={outfit[item]} character={character} worn />
            </G>
          )}
        </React.Fragment>
      ))}
      {showDropHint ? DROP_HINTS[activeItem].map((area, index) => (
        <Rect key={index} {...area} rx={40} fill="#BCE4DC" fillOpacity={0.2} stroke="#3F9D91" strokeWidth={9} strokeDasharray="24 20" />
      )) : null}
      {isHappy ? (
        <G fill="#F5BE38">
          <Path d="M130 707 L141 742 L176 753 L141 764 L130 799 L119 764 L84 753 L119 742 Z" />
          <Path d="M887 834 L898 869 L933 880 L898 891 L887 926 L876 891 L841 880 L876 869 Z" />
          <Circle cx={143} cy={963} r={14} fill="#E88DAA" />
          <Circle cx={904} cy={694} r={14} fill="#7EABC5" />
        </G>
      ) : null}
    </Svg>
  );
};

