import { ResourceKey } from '../game/types';

/** Shared isometric castle level tier (1..6) so every castle range looks unmistakably distinct. */
export function getCastleVisualTier(level: number): 1 | 2 | 3 | 4 | 5 | 6 {
  if (level >= 12) return 6;
  if (level >= 9) return 5;
  if (level >= 7) return 4;
  if (level >= 5) return 3;
  if (level >= 3) return 2;
  return 1;
}

export function getCastleTierLabel(level: number): string {
  const tier = getCastleVisualTier(level);
  switch (tier) {
    case 6:
      return 'إمبراطورية أسطورية';
    case 5:
      return 'قصر ملكي مذهّب';
    case 4:
      return 'حصن المعبد الكبير';
    case 3:
      return 'قلعة مسوّرة';
    case 2:
      return 'حصن صحراوي';
    default:
      return 'مخيم متقدّم';
  }
}

interface MapCastleSpriteProps {
  level: number;
  isPlayer?: boolean;
  isConquered?: boolean;
  className?: string;
}

/**
 * Hand-crafted transparent-background isometric castles styled like Revenge of Sultans
 * with Ancient Egyptian architecture. Every level tier (1..6) has a distinct silhouette,
 * height, wall geometry, obelisks, domes, braziers, and banners.
 */
export function MapCastleSprite({
  level,
  isPlayer = false,
  isConquered = false,
  className = 'w-24 h-24',
}: MapCastleSpriteProps) {
  const tier = getCastleVisualTier(level);
  const uid = `cst_${isPlayer ? 'p' : isConquered ? 'c' : 'e'}_${tier}`;

  // Ownership color language: Player (royal lapis + gold), Enemy (crimson + bronze), Conquered (emerald/muted)
  const bannerMain = isConquered ? '#2f855a' : isPlayer ? '#2563eb' : '#dc2626';
  const bannerTrim = isConquered ? '#86efac' : isPlayer ? '#93c5fd' : '#fca5a5';
  const roofMain = isConquered ? '#3b5246' : isPlayer ? '#1e4b85' : '#7f1d1d';
  const roofLight = isConquered ? '#527360' : isPlayer ? '#3b82f6' : '#b91c1c';
  const glowColor = isPlayer ? 'rgba(90, 163, 232, 0.34)' : 'rgba(239, 68, 68, 0.25)';

  // Stone material progressively evolves from raw mudbrick -> dressed sandstone -> limestone -> gilded obsidian
  const stoneLight =
    tier >= 6 ? '#f5dca0' : tier >= 5 ? '#f2d99d' : tier >= 4 ? '#ecd19c' : tier >= 3 ? '#e2c187' : tier === 2 ? '#d4ad72' : '#c49a5d';
  const stoneMid =
    tier >= 6 ? '#d4a64a' : tier >= 5 ? '#cfa052' : tier >= 4 ? '#c49552' : tier >= 3 ? '#b88b4e' : tier === 2 ? '#a97d48' : '#9b6e3c';
  const stoneDark =
    tier >= 6 ? '#704d18' : tier >= 5 ? '#6e4d20' : tier >= 4 ? '#6e4e26' : tier >= 3 ? '#6b4c28' : tier === 2 ? '#614322' : '#583b1e';

  return (
    <svg
      viewBox="0 0 120 112"
      className={`${className} overflow-visible ${isConquered ? 'opacity-80 saturate-75' : ''}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}_gold`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff7cc" />
          <stop offset="48%" stopColor="#e5b74c" />
          <stop offset="100%" stopColor="#8c5a10" />
        </linearGradient>
        <linearGradient id={`${uid}_roof`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={roofLight} />
          <stop offset="100%" stopColor={roofMain} />
        </linearGradient>
        <radialGradient id={`${uid}_aura`} cx="50%" cy="55%" r="50%">
          <stop offset="0%" stopColor={tier >= 6 ? 'rgba(255,224,112,0.52)' : glowColor} />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
      </defs>

      {/* Tier 4+ ground halo & crisp desert contact shadow */}
      {(tier >= 4 || isPlayer) && (
        <ellipse cx="60" cy="82" rx={tier >= 5 ? 54 : 46} ry={tier >= 5 ? 24 : 20} fill={`url(#${uid}_aura)`} />
      )}
      <ellipse cx="60" cy="84" rx={32 + tier * 3.2} ry={12 + tier * 1.1} fill="rgba(16,10,4,0.52)" />

      {/* ══════════════ TIER 1 (Lv 1–2): Desert Mudbrick Outpost ══════════════ */}
      {tier === 1 && (
        <g>
          {/* Low irregular sand-stone platform */}
          <polygon points="24,74 60,56 96,74 60,92" fill="#c79e65" stroke={stoneDark} strokeWidth="1.4" />
          <polygon points="24,74 60,92 60,97 24,79" fill={stoneDark} />
          <polygon points="96,74 60,92 60,97 96,79" fill={stoneMid} />
          {/* Timber palisade fence */}
          <path d="M29,71 L29,61 M35,68 L35,58 M41,65 L41,55 M79,65 L79,55 M85,68 L85,58 M91,71 L91,61" stroke="#6f4720" strokeWidth="3" strokeLinecap="round" />
          {/* Mudbrick central tent & watch hut */}
          <polygon points="44,62 60,53 76,62 60,71" fill={stoneLight} stroke={stoneDark} strokeWidth="1.2" />
          <polygon points="44,62 60,71 60,81 44,72" fill={stoneMid} stroke={stoneDark} strokeWidth="1" />
          <polygon points="76,62 60,71 60,81 76,72" fill={stoneDark} />
          {/* Cloth tent roof */}
          <polygon points="40,62 60,44 80,62 60,70" fill={`url(#${uid}_roof)`} stroke="#e5c882" strokeWidth="1" />
          {/* Small wooden watchtower */}
          <rect x="69" y="45" width="11" height="22" fill={stoneMid} stroke={stoneDark} strokeWidth="1" />
          <polygon points="67,45 74.5,39 82,45" fill={stoneLight} stroke={stoneDark} strokeWidth="1" />
          {/* Gate opening */}
          <path d="M55,81 Q60,72 65,81 Z" fill="#1e1208" />
          {/* Campfire */}
          <circle cx="42" cy="75" r="3" fill="#f59e0b" className="animate-brazier" />
          {/* Single banner */}
          <line x1="60" y1="30" x2="60" y2="46" stroke="#f2cb72" strokeWidth="1.6" />
          <path d="M60,31 L73,34 L60,38 Z" fill={bannerMain} stroke={bannerTrim} strokeWidth="0.7" className="animate-banner" />
        </g>
      )}

      {/* ══════════════ TIER 2 (Lv 3–4): Fortified Sandstone Fort ══════════════ */}
      {tier === 2 && (
        <g>
          <polygon points="18,74 60,52 102,74 60,96" fill={stoneLight} stroke={stoneDark} strokeWidth="1.5" />
          <polygon points="18,74 60,96 60,101 18,79" fill={stoneDark} />
          <polygon points="102,74 60,96 60,101 102,79" fill={stoneMid} />
          {/* Left & Right fortified bastion walls */}
          <polygon points="22,56 60,75 60,89 22,70" fill={stoneMid} stroke={stoneDark} strokeWidth="1.2" />
          <polygon points="98,56 60,75 60,89 98,70" fill={stoneDark} />
          {/* Crenellations */}
          {[24, 34, 44, 52].map((x) => (
            <rect key={x} x={x} y={53 + (x - 24) * 0.45} width="5" height="5" fill={stoneLight} stroke={stoneDark} strokeWidth="0.8" />
          ))}
          {[66, 76, 86].map((x) => (
            <rect key={x} x={x} y={66 - (x - 66) * 0.48} width="5" height="5" fill={stoneMid} stroke={stoneDark} strokeWidth="0.8" />
          ))}
          {/* Corner square towers */}
          <rect x="19" y="42" width="14" height="30" fill={stoneMid} stroke={stoneDark} strokeWidth="1.2" />
          <rect x="17" y="39" width="18" height="5" fill={stoneLight} stroke={stoneDark} strokeWidth="1" />
          <rect x="87" y="42" width="14" height="30" fill={stoneDark} stroke="#3b2510" strokeWidth="1.1" />
          <rect x="85" y="39" width="18" height="5" fill={stoneMid} stroke={stoneDark} strokeWidth="1" />
          {/* Central Keep */}
          <rect x="40" y="34" width="40" height="34" fill={stoneLight} stroke={stoneDark} strokeWidth="1.3" />
          <rect x="38" y="30" width="44" height="6" fill={`url(#${uid}_roof)`} stroke="#f2cb72" strokeWidth="1" />
          <path d="M47,68 Q60,52 73,68 Z" fill="#23140a" stroke="#d4a64a" strokeWidth="1.3" />
          {/* Outer bronze arched gate */}
          <path d="M51,92 Q60,74 69,92 Z" fill="#180f07" stroke="#d4a64a" strokeWidth="1.4" />
          <line x1="60" y1="78" x2="60" y2="92" stroke="#d4a64a" strokeWidth="1.1" />
          {/* Twin Banners */}
          <line x1="26" y1="24" x2="26" y2="40" stroke="#f2cb72" strokeWidth="1.4" />
          <path d="M26,25 L39,28 L26,32 Z" fill={bannerMain} stroke={bannerTrim} strokeWidth="0.7" className="animate-banner" />
          <line x1="94" y1="24" x2="94" y2="40" stroke="#f2cb72" strokeWidth="1.4" />
          <path d="M94,25 L81,28 L94,32 Z" fill={bannerMain} stroke={bannerTrim} strokeWidth="0.7" className="animate-banner" />
        </g>
      )}

      {/* ══════════════ TIER 3 (Lv 5–6): Walled Pharaonic Citadel ══════════════ */}
      {tier === 3 && (
        <g>
          <polygon points="12,73 60,48 108,73 60,98" fill={stoneLight} stroke={stoneDark} strokeWidth="1.5" />
          <polygon points="12,73 60,98 60,104 12,79" fill={stoneDark} />
          <polygon points="108,73 60,98 60,104 108,79" fill={stoneMid} />
          {/* Rampart walls with colored frieze */}
          <polygon points="16,55 60,78 60,93 16,70" fill={stoneMid} stroke={stoneDark} strokeWidth="1.2" />
          <polygon points="104,55 60,78 60,93 104,70" fill={stoneDark} />
          <polygon points="16,56 60,79 60,82 16,59" fill={roofMain} />
          <polygon points="104,56 60,79 60,82 104,59" fill={roofLight} opacity="0.8" />
          {/* Flared Pylon Gateway Towers */}
          <polygon points="36,78 40,42 54,42 56,82" fill={stoneLight} stroke={stoneDark} strokeWidth="1.2" />
          <polygon points="64,82 66,42 80,42 84,78" fill={stoneMid} stroke={stoneDark} strokeWidth="1.2" />
          <rect x="38" y="38" width="18" height="5" fill={roofMain} stroke="#f2cb72" strokeWidth="1" />
          <rect x="64" y="38" width="18" height="5" fill={roofMain} stroke="#f2cb72" strokeWidth="1" />
          {/* Arched gate bridge */}
          <rect x="52" y="54" width="16" height="14" fill={stoneMid} stroke={stoneDark} strokeWidth="1" />
          <path d="M54,92 Q60,72 66,92 Z" fill="#160d06" stroke="#f2cb72" strokeWidth="1.4" />
          {/* Inner sanctuary keep & dome */}
          <rect x="44" y="28" width="32" height="22" fill={stoneLight} stroke={stoneDark} strokeWidth="1.2" />
          <path d="M44,29 C44,12 76,12 76,29 Z" fill={`url(#${uid}_roof)`} stroke="#f7d98e" strokeWidth="1.3" />
          <circle cx="60" cy="14" r="3" fill="#fff0a8" />
          {/* Corner braziers */}
          <circle cx="24" cy="54" r="3.4" fill="#f59e0b" className="animate-brazier" />
          <circle cx="96" cy="54" r="3.4" fill="#f59e0b" className="animate-brazier" />
          {/* Banners */}
          <line x1="46" y1="22" x2="46" y2="39" stroke="#f2cb72" strokeWidth="1.5" />
          <path d="M46,23 L32,27 L46,31 Z" fill={bannerMain} stroke={bannerTrim} strokeWidth="0.7" className="animate-banner" />
          <line x1="74" y1="22" x2="74" y2="39" stroke="#f2cb72" strokeWidth="1.5" />
          <path d="M74,23 L88,27 L74,31 Z" fill={bannerMain} stroke={bannerTrim} strokeWidth="0.7" className="animate-banner" />
        </g>
      )}

      {/* ══════════════ TIER 4 (Lv 7–8): Grand Temple Fortress with Obelisks ══════════════ */}
      {tier === 4 && (
        <g>
          {/* Elevated stepped plinth */}
          <polygon points="8,75 60,48 112,75 60,102" fill={stoneDark} stroke="#2f1f0b" strokeWidth="1.4" />
          <polygon points="12,70 60,44 108,70 60,96" fill={stoneLight} stroke={stoneDark} strokeWidth="1.4" />
          <polygon points="12,70 60,96 60,101 12,75" fill={stoneDark} />
          <polygon points="108,70 60,96 60,101 108,75" fill={stoneMid} />
          {/* Outer fortified colonnade wall */}
          <polygon points="16,52 60,75 60,91 16,68" fill={stoneMid} stroke={stoneDark} strokeWidth="1.2" />
          <polygon points="104,52 60,75 60,91 104,68" fill={stoneDark} />
          {/* 4 Corner Turrets */}
          <rect x="13" y="36" width="13" height="28" fill={stoneMid} stroke={stoneDark} strokeWidth="1.1" />
          <polygon points="11,36 19.5,28 28,36" fill={`url(#${uid}_roof)`} stroke="#f2cb72" strokeWidth="1" />
          <rect x="94" y="36" width="13" height="28" fill={stoneDark} stroke={stoneDark} strokeWidth="1.1" />
          <polygon points="92,36 100.5,28 109,36" fill={`url(#${uid}_roof)`} stroke="#f2cb72" strokeWidth="1" />
          {/* Twin Obelisks flanking royal gateway */}
          <polygon points="36,80 38,34 42,34 44,80" fill={stoneLight} stroke={stoneDark} strokeWidth="1" />
          <polygon points="38,34 40,26 42,34" fill={`url(#${uid}_gold)`} />
          <polygon points="76,80 78,34 82,34 84,80" fill={stoneMid} stroke={stoneDark} strokeWidth="1" />
          <polygon points="78,34 80,26 82,34" fill={`url(#${uid}_gold)`} />
          {/* Grand central temple palace */}
          <rect x="40" y="28" width="40" height="38" fill={stoneLight} stroke={stoneDark} strokeWidth="1.3" />
          <rect x="37" y="25" width="46" height="6" fill={`url(#${uid}_gold)`} stroke={stoneDark} strokeWidth="0.9" />
          {/* Tall sapphire/crimson royal dome */}
          <path d="M40,26 C40,4 80,4 80,26 Z" fill={`url(#${uid}_roof)`} stroke="#ffe89e" strokeWidth="1.5" />
          <line x1="60" y1="2" x2="60" y2="10" stroke="#fff0a8" strokeWidth="2.2" />
          <circle cx="60" cy="2" r="3" fill="#fff8cc" />
          {/* Gilded entrance */}
          <path d="M51,92 Q60,70 69,92 Z" fill="#180e06" stroke="#f7d98e" strokeWidth="1.6" />
          <path d="M55,66 Q60,55 65,66 Z" fill="#1c1108" stroke="#f2cb72" strokeWidth="1.2" />
          {/* Glowing Braziers */}
          <circle cx="29" cy="60" r="3.6" fill="#ff9f1c" className="animate-brazier" />
          <circle cx="91" cy="60" r="3.6" fill="#ff9f1c" className="animate-brazier" />
          {/* Imperial Banners */}
          <line x1="20" y1="16" x2="20" y2="29" stroke="#f2cb72" strokeWidth="1.5" />
          <path d="M20,17 L34,20 L20,24 Z" fill={bannerMain} stroke="#fff0a8" strokeWidth="0.8" className="animate-banner" />
          <line x1="100" y1="16" x2="100" y2="29" stroke="#f2cb72" strokeWidth="1.5" />
          <path d="M100,17 L86,20 L100,24 Z" fill={bannerMain} stroke="#fff0a8" strokeWidth="0.8" className="animate-banner" />
        </g>
      )}

      {/* ══════════════ TIER 5 (Lv 9–11): Gilded Royal Palace ══════════════ */}
      {tier === 5 && (
        <g>
          {/* Tiered royal base with turquoise reflecting canal */}
          <polygon points="6,74 60,44 114,74 60,104" fill="#2c2013" stroke="#d4a64a" strokeWidth="1.3" />
          <polygon points="10,70 60,44 110,70 60,96" fill={stoneLight} stroke="#d4a64a" strokeWidth="1.3" />
          <polygon points="16,74 60,97 60,100 16,77" fill="#1da5a8" opacity="0.85" />
          <polygon points="104,74 60,97 60,100 104,77" fill="#0f6c78" opacity="0.85" />
          {/* Side colonnaded wings */}
          <polygon points="14,50 42,64 42,80 14,66" fill={stoneMid} stroke={stoneDark} strokeWidth="1.2" />
          <polygon points="106,50 78,64 78,80 106,66" fill={stoneDark} />
          <polygon points="12,50 42,36 44,50 14,60" fill={`url(#${uid}_roof)`} stroke="#f2cb72" strokeWidth="1" />
          <polygon points="108,50 78,36 76,50 106,60" fill={`url(#${uid}_roof)`} stroke="#f2cb72" strokeWidth="1" />
          {/* Tall golden-tipped Obelisks */}
          <polygon points="28,74 30,22 35,22 37,74" fill={stoneLight} stroke="#7c5618" strokeWidth="1" />
          <polygon points="30,22 32.5,12 35,22" fill={`url(#${uid}_gold)`} />
          <polygon points="83,74 85,22 90,22 92,74" fill={stoneMid} stroke="#7c5618" strokeWidth="1" />
          <polygon points="85,22 87.5,12 90,22" fill={`url(#${uid}_gold)`} />
          {/* Monumental Golden Stepped Palace & Central Dome */}
          <rect x="38" y="34" width="44" height="34" fill={stoneLight} stroke="#926720" strokeWidth="1.3" />
          <polygon points="34,34 60,22 86,34" fill={`url(#${uid}_gold)`} stroke="#78350f" strokeWidth="1" />
          <path d="M40,26 C40,3 80,3 80,26 Z" fill={`url(#${uid}_gold)`} stroke="#fff7cc" strokeWidth="1.5" />
          {/* Colored inner lantern turret */}
          <ellipse cx="60" cy="24" rx="11" ry="5" fill={roofMain} stroke="#ffe89e" strokeWidth="1" />
          <circle cx="60" cy="1" r="4" fill="#fff7b8" />
          {/* Royal Arch & Steps */}
          <path d="M49,92 Q60,66 71,92 Z" fill="#130b05" stroke="#fff0a8" strokeWidth="1.8" />
          <polygon points="50,92 70,92 74,100 46,100" fill="#e5c882" stroke="#7c5618" strokeWidth="0.9" />
          {/* 4 Bright Corner Braziers */}
          <circle cx="19" cy="52" r="3.8" fill="#ffb703" className="animate-brazier" />
          <circle cx="101" cy="52" r="3.8" fill="#ffb703" className="animate-brazier" />
          <circle cx="43" cy="70" r="3.2" fill="#ffd166" className="animate-brazier" />
          <circle cx="77" cy="70" r="3.2" fill="#ffd166" className="animate-brazier" />
          {/* Silk banners */}
          <line x1="25" y1="24" x2="25" y2="42" stroke="#fff0a8" strokeWidth="1.5" />
          <path d="M25,25 L10,29 L25,34 Z" fill={bannerMain} stroke="#fff0a8" strokeWidth="0.8" className="animate-banner" />
          <line x1="95" y1="24" x2="95" y2="42" stroke="#fff0a8" strokeWidth="1.5" />
          <path d="M95,25 L110,29 L95,34 Z" fill={bannerMain} stroke="#fff0a8" strokeWidth="0.8" className="animate-banner" />
        </g>
      )}

      {/* ══════════════ TIER 6 (Lv 12+): Legendary Golden-Obsidian Empire Citadel ══════════════ */}
      {tier === 6 && (
        <g>
          {/* Radiant golden sun-ring halo on ground */}
          <ellipse cx="60" cy="78" rx="58" ry="26" fill="none" stroke="#ffe58f" strokeWidth="1.6" strokeDasharray="8 6" opacity="0.72" />
          {/* Stepped obsidian & gold imperial platform */}
          <polygon points="4,74 60,42 116,74 60,106" fill="#1d160e" stroke="#f7d98e" strokeWidth="1.8" />
          <polygon points="10,69 60,43 110,69 60,96" fill={`url(#${uid}_gold)`} stroke="#5c3d0c" strokeWidth="1.2" />
          <polygon points="15,66 60,44 105,66 60,89" fill="#2a1e12" stroke="#ffe58f" strokeWidth="1" />
          {/* Four corner lapis-obsidian towers with golden spires */}
          <rect x="10" y="34" width="14" height="30" fill="#1f1a16" stroke="#f2cb72" strokeWidth="1.2" />
          <polygon points="9,34 17,19 25,34" fill={`url(#${uid}_gold)`} stroke="#fff7cc" strokeWidth="0.8" />
          <rect x="96" y="34" width="14" height="30" fill="#1f1a16" stroke="#f2cb72" strokeWidth="1.2" />
          <polygon points="95,34 103,19 111,34" fill={`url(#${uid}_gold)`} stroke="#fff7cc" strokeWidth="0.8" />
          {/* Twin colossal obelisks */}
          <polygon points="27,72 30,16 35,16 38,72" fill="#231c15" stroke="#ffe58f" strokeWidth="1.1" />
          <polygon points="30,16 32.5,5 35,16" fill="#fff3b0" />
          <polygon points="82,72 85,16 90,16 93,72" fill="#231c15" stroke="#ffe58f" strokeWidth="1.1" />
          <polygon points="85,16 87.5,5 90,16" fill="#fff3b0" />
          {/* Central Imperial Citadel Tower & Sun Dome */}
          <rect x="37" y="26" width="46" height="42" fill="#2a2016" stroke="#f7d98e" strokeWidth="1.4" />
          <rect x="34" y="22" width="52" height="6" fill={`url(#${uid}_gold)`} />
          <path d="M38,23 C38,-2 82,-2 82,23 Z" fill={`url(#${uid}_gold)`} stroke="#fffbe6" strokeWidth="1.6" />
          {/* Floating radiant Sun-Disc Crown */}
          <circle cx="60" cy="-6" r="7.5" fill="#fff3a8" stroke="#f59e0b" strokeWidth="1.8" className="animate-brazier" />
          <path d="M44,-6 Q52,-12 60,-6 Q68,-12 76,-6" fill="none" stroke="#ffe58f" strokeWidth="2.2" strokeLinecap="round" />
          {/* Winged royal gateway */}
          <path d="M47,94 Q60,64 73,94 Z" fill="#0f0a06" stroke="#fff0a8" strokeWidth="2" />
          <path d="M48,74 Q60,68 72,74" fill="none" stroke="#f2cb72" strokeWidth="2" />
          {/* Banners */}
          <line x1="17" y1="10" x2="17" y2="23" stroke="#fff0a8" strokeWidth="1.5" />
          <path d="M17,11 L3,16 L17,21 Z" fill={bannerMain} stroke="#fff0a8" strokeWidth="0.9" className="animate-banner" />
          <line x1="103" y1="10" x2="103" y2="23" stroke="#fff0a8" strokeWidth="1.5" />
          <path d="M103,11 L117,16 L103,21 Z" fill={bannerMain} stroke="#fff0a8" strokeWidth="0.9" className="animate-banner" />
        </g>
      )}
    </svg>
  );
}

interface ThronePalaceSpriteProps {
  captured?: boolean;
  className?: string;
}

/**
 * Colossal transparent-background isometric Legendary Throne centerpiece
 * floating naturally inside the darkened Forbidden Zone like Revenge of Sultans.
 */
export function ThronePalaceSprite({ captured = false, className = 'w-44 h-44' }: ThronePalaceSpriteProps) {
  const banner = captured ? '#10b981' : '#b91c1c';
  const domeAccent = captured ? '#34d399' : '#f59e0b';
  return (
    <svg viewBox="0 0 180 165" className={`${className} overflow-visible`} aria-hidden="true">
      <defs>
        <linearGradient id="throne_gold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fffce0" />
          <stop offset="40%" stopColor="#f2c14e" />
          <stop offset="100%" stopColor="#8c5812" />
        </linearGradient>
        <linearGradient id="throne_obs" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#32281e" />
          <stop offset="100%" stopColor="#120d08" />
        </linearGradient>
        <radialGradient id="throne_sun_glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={captured ? 'rgba(52,211,153,0.55)' : 'rgba(255,224,112,0.72)'} />
          <stop offset="55%" stopColor="rgba(242,175,64,0.2)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0)" />
        </radialGradient>
      </defs>

      {/* Deep ambient throne shadow & golden carved rune ring */}
      <ellipse cx="90" cy="122" rx="82" ry="34" fill="rgba(6,4,2,0.7)" />
      <ellipse cx="90" cy="118" rx="79" ry="32" fill="none" stroke="url(#throne_gold)" strokeWidth="2.4" strokeDasharray="10 6" opacity="0.88" />

      {/* Outer monumental stepped terrace */}
      <polygon points="14,112 90,72 166,112 90,152" fill="url(#throne_obs)" stroke="#f2cb72" strokeWidth="2" />
      <polygon points="24,104 90,70 156,104 90,138" fill="#3e2d1a" stroke="#d4a64a" strokeWidth="1.4" />
      <polygon points="34,98 90,69 146,98 90,127" fill="url(#throne_gold)" stroke="#5c3a0d" strokeWidth="1.2" />

      {/* Glowing golden carved stairs descending forward */}
      <polygon points="74,126 106,126 116,148 64,148" fill="#d9ad52" stroke="#5c3a0d" strokeWidth="1" />
      {[131, 136, 141, 145].map((y) => (
        <line key={y} x1={74 - (y - 126) * 0.4} y1={y} x2={106 + (y - 126) * 0.4} y2={y} stroke="#784f18" strokeWidth="1.2" />
      ))}

      {/* Twin colossal corner bastions */}
      <rect x="20" y="64" width="22" height="44" fill="url(#throne_obs)" stroke="#f2cb72" strokeWidth="1.5" />
      <polygon points="18,64 31,48 44,64" fill="url(#throne_gold)" stroke="#fff7cc" strokeWidth="1" />
      <rect x="138" y="64" width="22" height="44" fill="url(#throne_obs)" stroke="#f2cb72" strokeWidth="1.5" />
      <polygon points="136,64 149,48 162,64" fill="url(#throne_gold)" stroke="#fff7cc" strokeWidth="1" />

      {/* Twin Towering Imperial Obelisks */}
      <polygon points="46,102 51,26 59,26 64,102" fill="#2b2117" stroke="#f7d98e" strokeWidth="1.4" />
      <polygon points="51,26 55,10 59,26" fill="url(#throne_gold)" />
      <polygon points="116,102 121,26 129,26 134,102" fill="#2b2117" stroke="#f7d98e" strokeWidth="1.4" />
      <polygon points="121,26 125,10 129,26" fill="url(#throne_gold)" />

      {/* Central Colossal Palace Block */}
      <rect x="60" y="48" width="60" height="58" fill="#241b12" stroke="#ffe58f" strokeWidth="1.8" />
      <rect x="56" y="44" width="68" height="8" fill="url(#throne_gold)" stroke="#5c3a0d" strokeWidth="1" />
      {/* Royal Lapis & Gold Fluted Columns */}
      {[68, 79, 101, 112].map((x) => (
        <rect key={x} x={x - 2} y="52" width="4" height="36" fill="#d9ad52" stroke="#5c3a0d" strokeWidth="0.6" />
      ))}

      {/* Grand Arched Throne Portal */}
      <path d="M78,124 Q90,82 102,124 Z" fill="#090603" stroke="#fff0a8" strokeWidth="2.4" />
      <path d="M84,116 Q90,94 96,116 Z" fill={domeAccent} opacity="0.32" />

      {/* Monumental Sun Dome */}
      <path d="M60,46 C60,10 120,10 120,46 Z" fill="url(#throne_gold)" stroke="#fffce0" strokeWidth="2" />
      <path d="M74,45 C74,18 106,18 106,45" fill="none" stroke="#8c5812" strokeWidth="1.2" opacity="0.6" />
      <path d="M90,14 L90,45" stroke="#fffbe6" strokeWidth="1.6" opacity="0.7" />

      {/* Radiant Floating Sun-Disc Crown */}
      <circle cx="90" cy="8" r="24" fill="url(#throne_sun_glow)" />
      <circle cx="90" cy="8" r="9.5" fill="#fff7b8" stroke="#f59e0b" strokeWidth="2" className="animate-brazier" />
      <path d="M66,8 Q78,-2 90,8 Q102,-2 114,8" fill="none" stroke="#fff0a8" strokeWidth="3" strokeLinecap="round" />

      {/* 4 Blazing Imperial Corner Braziers */}
      <circle cx="31" cy="46" r="5" fill="#ff9f1c" className="animate-brazier" />
      <circle cx="149" cy="46" r="5" fill="#ff9f1c" className="animate-brazier" />
      <circle cx="67" cy="112" r="4.2" fill="#ffd166" className="animate-brazier" />
      <circle cx="113" cy="112" r="4.2" fill="#ffd166" className="animate-brazier" />

      {/* Majestic Waving Banners */}
      <line x1="22" y1="30" x2="22" y2="54" stroke="#fff0a8" strokeWidth="1.8" />
      <path d="M22,31 L2,38 L22,45 Z" fill={banner} stroke="#fff0a8" strokeWidth="1" className="animate-banner" />
      <line x1="158" y1="30" x2="158" y2="54" stroke="#fff0a8" strokeWidth="1.8" />
      <path d="M158,31 L178,38 L158,45 Z" fill={banner} stroke="#fff0a8" strokeWidth="1" className="animate-banner" />
    </svg>
  );
}

interface ResourceNodeSpriteProps {
  type: ResourceKey;
  level: number;
  className?: string;
}

/** Transparent-background isometric resource oasis/mine landmarks (replaces rotated diamond JPEG). */
export function ResourceNodeSprite({ type, level, className = 'w-20 h-20' }: ResourceNodeSpriteProps) {
  const high = level >= 5;
  return (
    <svg viewBox="0 0 92 84" className={`${className} overflow-visible`} aria-hidden="true">
      <ellipse cx="46" cy="64" rx="34" ry="14" fill="rgba(16,10,4,0.45)" />

      {type === 'food' && (
        <g>
          {/* Lush irrigated wheat terrace */}
          <polygon points="12,56 46,38 80,56 46,74" fill="#2e6f3d" stroke="#1b4324" strokeWidth="1.4" />
          <polygon points="19,56 46,42 73,56 46,70" fill="#d9b24c" stroke="#926f17" strokeWidth="1" />
          {/* Irrigation canal sparkle */}
          <path d="M25,52 L67,60" stroke="#38bdf8" strokeWidth="2.8" strokeLinecap="round" opacity="0.85" />
          {/* Wheat rows */}
          <path d="M30,48 L48,57 M38,44 L58,54 M24,58 L42,66" stroke="#fde68a" strokeWidth="2.2" strokeDasharray="3 2.5" />
          {/* Palm trees */}
          <path d="M24,52 Q22,38 25,28" stroke="#6d4723" strokeWidth="3" fill="none" />
          <path d="M25,28 Q14,25 12,33 M25,28 Q34,24 38,31 M25,28 Q22,18 30,20" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" fill="none" />
          {high && (
            <>
              <path d="M68,54 Q70,40 67,30" stroke="#6d4723" strokeWidth="3" fill="none" />
              <path d="M67,30 Q58,26 55,34 M67,30 Q77,25 81,33 M67,30 Q66,18 74,21" stroke="#4ade80" strokeWidth="3" strokeLinecap="round" fill="none" />
            </>
          )}
          {/* Golden granary hut */}
          <rect x="44" y="31" width="14" height="14" fill="#e5c882" stroke="#6b4a26" strokeWidth="1" />
          <path d="M42,32 Q51,21 60,32 Z" fill="#c98e2c" stroke="#78350f" strokeWidth="0.9" />
        </g>
      )}

      {type === 'wood' && (
        <g>
          <polygon points="14,56 46,40 78,56 46,72" fill="#4f6b36" stroke="#28381b" strokeWidth="1.4" />
          {/* Tall oasis cedar & palms */}
          <path d="M30,54 Q28,36 31,24" stroke="#633f1d" strokeWidth="3.5" fill="none" />
          <path d="M31,24 Q18,22 15,31 M31,24 Q42,20 46,29 M31,24 Q28,12 37,16" stroke="#16a34a" strokeWidth="3.4" strokeLinecap="round" fill="none" />
          <path d="M58,50 Q60,34 57,24" stroke="#633f1d" strokeWidth="3.2" fill="none" />
          <path d="M57,24 Q46,22 44,30 M57,24 Q68,20 71,28 M57,24 Q54,14 63,16" stroke="#22c55e" strokeWidth="3.2" strokeLinecap="round" fill="none" />
          {/* Stacked timber logs */}
          <circle cx="42" cy="60" r="4.6" fill="#d6a46c" stroke="#533315" strokeWidth="1.1" />
          <circle cx="51" cy="60" r="4.6" fill="#d6a46c" stroke="#533315" strokeWidth="1.1" />
          <circle cx="46.5" cy="53" r="4.6" fill="#e5be8d" stroke="#533315" strokeWidth="1.1" />
          {high && <circle cx="60" cy="60" r="4.2" fill="#c99053" stroke="#533315" strokeWidth="1" />}
        </g>
      )}

      {type === 'iron' && (
        <g>
          {/* Jagged slate-stone iron ridge */}
          <polygon points="10,60 32,24 58,20 82,60 46,72" fill="#52606e" stroke="#28313a" strokeWidth="1.5" />
          <polygon points="24,62 46,32 72,62 46,70" fill="#6b7a8a" />
          {/* Timber-framed mine entrance */}
          <path d="M35,62 Q46,42 57,62 Z" fill="#15191f" stroke="#a3b8cc" strokeWidth="1.6" />
          <ellipse cx="46" cy="58" rx="6" ry="3.5" fill="#38bdf8" opacity="0.38" />
          {/* Gleaming iron ingots */}
          <polygon points="56,57 68,53 74,58 62,62" fill="#cbd5e1" stroke="#334155" strokeWidth="1" />
          <polygon points="58,52 67,49 72,53 63,56" fill="#e2e8f0" stroke="#334155" strokeWidth="0.9" />
          {high && <path d="M46,16 L48,22 L54,24 L48,26 L46,32 L44,26 L38,24 L44,22 Z" fill="#bae6fd" opacity="0.9" />}
        </g>
      )}

      {type === 'gold' && (
        <g>
          {/* Sun-baked royal gold mountain vein */}
          <polygon points="10,60 34,22 60,18 82,60 46,72" fill="#7c561e" stroke="#3b2609" strokeWidth="1.5" />
          <polygon points="24,62 46,32 72,62 46,70" fill="#9c702b" />
          {/* Golden mine portal */}
          <path d="M35,62 Q46,42 57,62 Z" fill="#1d1306" stroke="#f2cb72" strokeWidth="1.8" />
          {/* Sparkling gold crystal clusters */}
          <polygon points="24,52 29,39 34,52" fill="#fde047" stroke="#92400e" strokeWidth="0.9" />
          <polygon points="61,54 67,38 73,54" fill="#facc15" stroke="#92400e" strokeWidth="0.9" />
          <circle cx="46" cy="59" r="5" fill="#fde047" stroke="#854d0e" strokeWidth="1" />
          {/* Twinkling treasure star */}
          <path
            d="M46,12 L48.5,19 L55.5,21.5 L48.5,24 L46,31 L43.5,24 L36.5,21.5 L43.5,19 Z"
            fill="#fff7b8"
            className={high ? 'animate-brazier' : undefined}
          />
        </g>
      )}
    </svg>
  );
}
