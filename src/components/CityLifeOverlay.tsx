import React from 'react';

interface WalkerDef {
  id: string;
  /** SVG path in 1920x1080 stage coordinates verified directly against the backdrop image */
  path: string;
  durationSec: number;
  delaySec: number;
  tunicColor: string;
  accentColor: string;
  role: 'guard' | 'merchant' | 'priest' | 'citizen';
  /** True isometric depth scale (smaller in distance, larger in foreground) */
  scale: number;
}

interface BoatDef {
  id: string;
  path: string;
  durationSec: number;
  delaySec: number;
  scale: number;
}

interface BirdDef {
  id: string;
  path: string;
  durationSec: number;
  delaySec: number;
  scale: number;
  wingColor: string;
  shadowOffsetX: number;
  shadowOffsetY: number;
  flapSec: number;
}

/**
 * Every path below is pixel-audited on `pharaoh_city_clean_v5_1797934576043.jpg`
 * (1376x768 -> 1920x1080) so citizens stay strictly on sunlit stone avenues,
 * bridges, staircases, or wooden piers—never touching water, walls, palms, or roofs.
 */
const CITADEL_WALKERS: WalkerDef[] = [
  // 1) Grand Sphinx Avenue & Angled Front Stone Bridge (follows bridge centerline down-left)
  {
    id: 'sphinx-guard-1',
    path: 'M 950 756 L 950 924 L 840 1052 L 950 924 L 950 756',
    durationSec: 30,
    delaySec: 0,
    tunicColor: '#f5ead2',
    accentColor: '#b91c1c',
    role: 'guard',
    scale: 1.06,
  },
  {
    id: 'sphinx-guard-2',
    path: 'M 862 1030 L 964 918 L 964 762 L 964 918 L 862 1030',
    durationSec: 32,
    delaySec: -15,
    tunicColor: '#ebe0c5',
    accentColor: '#d4a64a',
    role: 'guard',
    scale: 1.02,
  },
  {
    id: 'sphinx-citizen-1',
    path: 'M 940 788 L 940 932 L 882 998 L 940 932 L 940 788',
    durationSec: 28,
    delaySec: -8,
    tunicColor: '#fef9ec',
    accentColor: '#0284c7',
    role: 'citizen',
    scale: 1.0,
  },

  // 2) Central Turquoise Lotus Pool Promenade (strictly outside water coping & inside palm beds)
  {
    id: 'pool-priest-1',
    path: 'M 786 438 L 892 340 L 1044 374 L 1126 462 L 1008 548 L 844 530 L 786 438',
    durationSec: 38,
    delaySec: 0,
    tunicColor: '#fcf8ef',
    accentColor: '#eab308',
    role: 'priest',
    scale: 0.86,
  },
  {
    id: 'pool-citizen-2',
    path: 'M 1114 462 L 1004 542 L 852 524 L 794 440 L 898 346 L 1038 380 L 1114 462',
    durationSec: 42,
    delaySec: -20,
    tunicColor: '#ede0c8',
    accentColor: '#0d9488',
    role: 'citizen',
    scale: 0.84,
  },

  // 3) Royal Palace Grand Staircase (centered cleanly between the twin marble balustrades)
  {
    id: 'palace-guard-1',
    path: 'M 1018 358 L 1110 278 L 1152 246 L 1110 278 L 1018 358',
    durationSec: 24,
    delaySec: -4,
    tunicColor: '#f6e7c4',
    accentColor: '#b91c1c',
    role: 'guard',
    scale: 0.78,
  },
  {
    id: 'palace-priest-2',
    path: 'M 1036 370 L 1158 258 L 1036 370',
    durationSec: 26,
    delaySec: -14,
    tunicColor: '#fff8e7',
    accentColor: '#d97706',
    role: 'priest',
    scale: 0.78,
  },

  // 4) Central South Plaza & West Courtyard (strictly sunlit open cream stone — clear of pool & walls)
  {
    id: 'center-avenue-merchant',
    path: 'M 756 588 L 938 552 L 1068 584 L 938 552 L 756 588',
    durationSec: 30,
    delaySec: -6,
    tunicColor: '#f3e5c7',
    accentColor: '#b45309',
    role: 'merchant',
    scale: 0.9,
  },
  {
    id: 'west-guard-patrol',
    path: 'M 262 560 L 368 606 L 262 560',
    durationSec: 20,
    delaySec: -3,
    tunicColor: '#ead9b8',
    accentColor: '#991b1b',
    role: 'guard',
    scale: 0.94,
  },

  // 5) East Straight Limestone Boulevard (strictly along clear road between academy, warehouse & east gate)
  {
    id: 'east-boulevard-merchant',
    path: 'M 1348 564 L 1546 462 L 1666 410 L 1546 462 L 1348 564',
    durationSec: 30,
    delaySec: -5,
    tunicColor: '#f4e8ce',
    accentColor: '#059669',
    role: 'merchant',
    scale: 0.88,
  },
  {
    id: 'east-plaza-guard',
    path: 'M 1492 678 L 1602 728 L 1492 678',
    durationSec: 21,
    delaySec: -10,
    tunicColor: '#efe2c6',
    accentColor: '#b91c1c',
    role: 'guard',
    scale: 0.95,
  },

  // 6) South-West Nile Stone Bridge (strictly down the center deck of the bridge)
  {
    id: 'west-bridge-farmer',
    path: 'M 164 854 L 268 796 L 368 738 L 268 796 L 164 854',
    durationSec: 26,
    delaySec: -7,
    tunicColor: '#e4cf9c',
    accentColor: '#15803d',
    role: 'merchant',
    scale: 0.96,
  },

  // 7) South-East Wooden Harbor Pier Boardwalk (strictly on open dock planks near water's edge)
  {
    id: 'dock-merchant-1',
    path: 'M 1356 978 L 1476 968 L 1608 914 L 1476 968 L 1356 978',
    durationSec: 27,
    delaySec: -2,
    tunicColor: '#f0e2c2',
    accentColor: '#b45309',
    role: 'merchant',
    scale: 1.0,
  },
  {
    id: 'dock-worker-2',
    path: 'M 1712 872 L 1628 918 L 1544 950 L 1628 918 L 1712 872',
    durationSec: 24,
    delaySec: -12,
    tunicColor: '#e7d5ad',
    accentColor: '#0f766e',
    role: 'citizen',
    scale: 0.98,
  },
];

/** Nile felucca boats strictly constrained inside deep open blue water (zero bridges, rocks, or docks!) */
const NILE_BOATS: BoatDef[] = [
  // Wide open central-right Nile basin (strictly between the front stone bridge & harbor dock)
  {
    id: 'felucca-main',
    path: 'M 956 1028 Q 1084 1002 1214 1024 Q 1084 1044 956 1028',
    durationSec: 44,
    delaySec: -6,
    scale: 1.05,
  },
  // Open mid-left Nile channel (strictly south-east of the west stone bridge, well clear of banks)
  {
    id: 'felucca-channel',
    path: 'M 384 892 Q 492 924 614 954 Q 492 946 384 892',
    durationSec: 48,
    delaySec: -19,
    scale: 0.88,
  },
];

/** Soaring flocks of white Nile ibis & golden desert falcons gliding above the capital */
const CITADEL_BIRDS: BirdDef[] = [
  {
    id: 'bird-1a',
    path: 'M -80 340 C 380 260, 880 180, 1460 290 C 1740 340, 1940 240, 2040 180',
    durationSec: 28,
    delaySec: 0,
    scale: 0.96,
    wingColor: '#fffaf0',
    shadowOffsetX: -36,
    shadowOffsetY: 96,
    flapSec: 0.62,
  },
  {
    id: 'bird-1b',
    path: 'M -120 368 C 340 290, 840 212, 1420 322 C 1700 372, 1900 272, 2020 210',
    durationSec: 28,
    delaySec: -0.9,
    scale: 0.82,
    wingColor: '#f7efd8',
    shadowOffsetX: -34,
    shadowOffsetY: 92,
    flapSec: 0.56,
  },
  {
    id: 'bird-1c',
    path: 'M -100 318 C 360 238, 860 158, 1440 268 C 1720 318, 1920 218, 2030 158',
    durationSec: 28,
    delaySec: -1.6,
    scale: 0.74,
    wingColor: '#fff8ea',
    shadowOffsetX: -32,
    shadowOffsetY: 88,
    flapSec: 0.68,
  },
  {
    id: 'bird-2a',
    path: 'M 2040 760 C 1560 660, 1080 540, 560 680 C 260 760, 40 720, -100 680',
    durationSec: 32,
    delaySec: -10,
    scale: 0.88,
    wingColor: '#f8f0dc',
    shadowOffsetX: -28,
    shadowOffsetY: 82,
    flapSec: 0.66,
  },
  {
    id: 'bird-2b',
    path: 'M 2060 788 C 1580 688, 1100 568, 580 708 C 280 788, 60 748, -80 708',
    durationSec: 32,
    delaySec: -11.2,
    scale: 0.72,
    wingColor: '#fffbf2',
    shadowOffsetX: -26,
    shadowOffsetY: 78,
    flapSec: 0.58,
  },
  {
    id: 'falcon-orbit',
    path: 'M 940 340 C 1180 280, 1260 440, 1020 510 C 780 580, 680 420, 940 340',
    durationSec: 24,
    delaySec: -4,
    scale: 1.08,
    wingColor: '#8c6239',
    shadowOffsetX: -48,
    shadowOffsetY: 118,
    flapSec: 1.25,
  },
];

/** Sunlight water glints strictly inside real turquoise canals, central pool, and Nile river */
const WATER_GLINTS = [
  // Central hexagonal pool
  { x: 46.8, y: 40.2, w: 34, delay: '0.2s' },
  { x: 50.6, y: 42.4, w: 38, delay: '1.6s' },
  // Upper-left diagonal canal
  { x: 22.8, y: 39.2, w: 30, delay: '0.9s' },
  // Twin-palm lower-left canal
  { x: 30.8, y: 55.8, w: 34, delay: '1.2s' },
  { x: 36.4, y: 52.2, w: 30, delay: '2.2s' },
  // Lower-right canal
  { x: 65.4, y: 52.6, w: 32, delay: '0.5s' },
  { x: 75.8, y: 58.6, w: 34, delay: '1.9s' },
  // Open Nile river water
  { x: 23.0, y: 84.5, w: 48, delay: '0.4s' },
  { x: 32.5, y: 88.8, w: 54, delay: '1.5s' },
  { x: 56.5, y: 95.8, w: 62, delay: '0.8s' },
  { x: 63.0, y: 94.2, w: 48, delay: '2.3s' },
];

export const CityLifeGroundLayer: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-[28]"
    >
      {/* Subtle animated sunlight glints strictly inside real turquoise water */}
      {WATER_GLINTS.map((g, idx) => (
        <span
          key={idx}
          style={{
            left: `${g.x}%`,
            top: `${g.y}%`,
            width: `${g.w}px`,
            animationDelay: g.delay,
          }}
          className="absolute h-[2px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-transparent via-[#d6fbff]/80 to-transparent animate-water-glint"
        />
      ))}

      {/* Graceful Nile felucca sailboats cruising strictly inside open blue river water */}
      {NILE_BOATS.map((boat) => (
        <div
          key={boat.id}
          style={{
            offsetPath: `path('${boat.path}')`,
            offsetRotate: '0deg',
            animationDuration: `${boat.durationSec}s`,
            animationDelay: `${boat.delaySec}s`,
            transform: `translate(-50%, -65%) scale(${boat.scale})`,
          }}
          className="absolute top-0 left-0 animate-city-path"
        >
          <div className="relative flex flex-col items-center animate-float-slow">
            {/* Realistic soft turquoise water reflection & trailing wake ripple */}
            <span className="absolute -bottom-[2px] left-1/2 -translate-x-1/2 w-10 h-2 rounded-[50%] bg-[#0a3642]/55 blur-[1.2px]" />
            <span className="absolute -bottom-[1px] left-1/2 -translate-x-1/2 w-12 h-1 rounded-full bg-gradient-to-r from-transparent via-[#ccf6ff]/55 to-transparent" />
            <svg viewBox="0 0 42 30" className="relative w-9 h-7 drop-shadow-[0_2px_3px_rgba(0,0,0,0.35)]">
              <path d="M4 21 Q21 26 38 20 L34 25 Q21 28 8 24 Z" fill="#6b4222" stroke="#3c220e" strokeWidth="0.9" />
              <line x1="20" y1="4" x2="20" y2="21" stroke="#523116" strokeWidth="1.2" />
              <path d="M20 4 L32 19 L20 19 Z" fill="#fbf2df" stroke="#d4c19c" strokeWidth="0.8" />
              <path d="M20 7 L11 19 L20 19 Z" fill="#f3e5c7" stroke="#c8b087" strokeWidth="0.7" />
            </svg>
          </div>
        </div>
      ))}

      {/* Animated Ancient Egyptian citizens, priests, merchants & royal guards strolling along real roads */}
      {CITADEL_WALKERS.map((w) => (
        <div
          key={w.id}
          style={{
            offsetPath: `path('${w.path}')`,
            offsetRotate: '0deg',
            animationDuration: `${w.durationSec}s`,
            animationDelay: `${w.delaySec}s`,
            transform: `translate(-50%, -88%) scale(${w.scale})`,
          }}
          className="absolute top-0 left-0 animate-city-path"
        >
          <div
            style={{ animationDelay: `${(w.delaySec * -0.17) % 1}s` }}
            className="relative flex flex-col items-center animate-walker-bob"
          >
            {/* Unified lower-left sun contact shadow flush on sunlit limestone */}
            <span className="absolute -bottom-[1px] -left-[3px] w-3 h-1 rounded-full bg-[#24180c]/45 blur-[0.8px]" />
            <svg viewBox="0 0 14 20" className="w-[10px] h-[14px]">
              {w.role === 'guard' && (
                <line x1="11.5" y1="1" x2="11.5" y2="16" stroke="#d9c6a3" strokeWidth="1.1" strokeLinecap="round" />
              )}
              {w.role === 'merchant' && (
                <ellipse cx="11" cy="9.5" rx="2.1" ry="2.8" fill="#c27a3a" stroke="#5c3513" strokeWidth="0.6" />
              )}
              <circle cx="6.5" cy="4" r="2.2" fill="#8b5a34" />
              <path d="M4.2 3.8 Q6.5 1.1 8.8 3.8 L8.5 5.3 L4.5 5.3 Z" fill="#231914" />
              <path
                d="M4.2 6.8 L8.8 6.8 L9.8 14.5 L3.2 14.5 Z"
                fill={w.tunicColor}
                stroke="#3d2c1b"
                strokeWidth="0.55"
              />
              <path d="M4.2 6.9 Q6.5 8.8 8.8 6.9 L8.4 8.7 L4.6 8.7 Z" fill={w.accentColor} />
              <line x1="5.2" y1="14.5" x2="4.6" y2="18.2" stroke="#6e4425" strokeWidth="1.4" strokeLinecap="round" />
              <line x1="7.8" y1="14.5" x2="8.4" y2="18.2" stroke="#6e4425" strokeWidth="1.4" strokeLinecap="round" />
            </svg>
          </div>
        </div>
      ))}
    </div>
  );
};

export const CityLifeSkyLayer: React.FC = () => {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden z-[115]"
    >
      {/* Subtle drifting incense & brazier smoke wisps above the front gate & watchtower */}
      <span
        style={{ left: '47.2%', top: '61.5%' }}
        className="absolute w-3.5 h-3.5 rounded-full bg-[#efe5d0]/30 blur-[3px] animate-brazier-smoke"
      />
      <span
        style={{ left: '51.4%', top: '62.2%', animationDelay: '1.8s' }}
        className="absolute w-3 h-3 rounded-full bg-[#efe5d0]/28 blur-[3px] animate-brazier-smoke"
      />
      <span
        style={{ left: '63.75%', top: '66.8%', animationDelay: '0.9s' }}
        className="absolute w-3.5 h-3.5 rounded-full bg-[#fff0c2]/32 blur-[3px] animate-brazier-smoke"
      />

      {/* Soaring Nile ibis flocks & circling desert falcons WITH synchronized ground shadows */}
      {CITADEL_BIRDS.map((b) => (
        <React.Fragment key={b.id}>
          <div
            style={{
              offsetPath: `path('${b.path}')`,
              offsetRotate: 'auto',
              animationDuration: `${b.durationSec}s`,
              animationDelay: `${b.delaySec}s`,
              transform: `translate(${b.shadowOffsetX}px, ${b.shadowOffsetY}px) scale(${b.scale * 0.85})`,
            }}
            className="absolute top-0 left-0 animate-city-path opacity-22"
          >
            <svg viewBox="0 0 28 16" className="w-6 h-3.5 blur-[1.4px]">
              <path d="M2 8 Q8 2 14 8 Q20 2 26 8 Q20 11 14 9 Q8 11 2 8 Z" fill="#1a120a" />
            </svg>
          </div>
          <div
            style={{
              offsetPath: `path('${b.path}')`,
              offsetRotate: 'auto',
              animationDuration: `${b.durationSec}s`,
              animationDelay: `${b.delaySec}s`,
              transform: `scale(${b.scale})`,
            }}
            className="absolute top-0 left-0 animate-city-path"
          >
            <svg
              viewBox="0 0 28 16"
              style={{ animationDuration: `${b.flapSec}s` }}
              className="w-6 h-4 drop-shadow-[0_2px_2px_rgba(0,0,0,0.28)] animate-wing-flap"
            >
              <path
                d="M1 8 Q7 1 13.5 7.5 L14.5 7.5 Q21 1 27 8 Q20 6 14 9.8 Q8 6 1 8 Z"
                fill={b.wingColor}
                stroke="#3d2c1b"
                strokeWidth="0.65"
                strokeLinejoin="round"
              />
              <path d="M14 5 L14 11.8" stroke="#3d2c1b" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
          </div>
        </React.Fragment>
      ))}
    </div>
  );
};
