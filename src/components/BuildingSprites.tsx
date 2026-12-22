import { BuildingId } from '../game/types';

interface BuildingSpriteProps {
  id: BuildingId;
  level: number;
  isUpgrading?: boolean;
  className?: string;
}

/**
 * Hand-crafted multi-layered isometric Arabian architectural SVG sprites
 * that evolve visually across level tiers (1-2 sandstone, 3-5 bronze trim, 6+ gilded royal).
 */
export function BuildingSprite({ id, level, isUpgrading = false, className = 'w-16 h-16' }: BuildingSpriteProps) {
  const tier = level >= 6 ? 3 : level >= 3 ? 2 : 1;
  const domeFill =
    tier === 3
      ? 'url(#domeGold)'
      : id === 'citadel' || id === 'academy'
      ? 'url(#domeTurquoise)'
      : id === 'hospital'
      ? '#edf2f7'
      : id === 'gold_mine'
      ? 'url(#domeGold)'
      : 'url(#domeBronze)';

  const wallMain = tier === 3 ? '#c8a26a' : tier === 2 ? '#b88f59' : '#a97e4c';
  const wallDark = tier === 3 ? '#866235' : tier === 2 ? '#78552d' : '#6b4a26';
  const wallLight = tier === 3 ? '#ecd09b' : tier === 2 ? '#dfbd82' : '#d2ab71';

  return (
    <svg
      viewBox="0 0 96 96"
      className={`${className} overflow-visible drop-shadow-[0_6px_8px_rgba(0,0,0,0.58)]`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="domeGold" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fff0a8" />
          <stop offset="55%" stopColor="#dfa93d" />
          <stop offset="100%" stopColor="#8c5c12" />
        </linearGradient>
        <linearGradient id="domeTurquoise" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6be6dc" />
          <stop offset="50%" stopColor="#1ca3a0" />
          <stop offset="100%" stopColor="#0f5c5c" />
        </linearGradient>
        <linearGradient id="domeBronze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e5b879" />
          <stop offset="100%" stopColor="#754c21" />
        </linearGradient>
      </defs>

      {/* Soft grounded isometric shadow */}
      <ellipse cx="48" cy="78" rx="34" ry="12" fill="rgba(10,6,2,0.48)" />

      {id === 'citadel' && (
        <g>
          {/* Tier-3 golden aura */}
          {tier === 3 && (
            <ellipse cx="48" cy="76" rx="40" ry="15" fill="rgba(242,203,114,0.2)" />
          )}
          {/* Outer courtyard walls */}
          <polygon points="12,56 48,38 84,56 48,76" fill={wallLight} stroke={wallDark} strokeWidth="1.5" />
          <polygon points="12,56 48,76 48,84 12,64" fill={wallDark} />
          <polygon points="84,56 48,76 48,84 84,64" fill={wallMain} />
          {/* Grand arched gate */}
          <path d="M42,74 Q48,60 54,74 L54,81 L42,81 Z" fill="#1c1208" stroke="#f2cb72" strokeWidth="1.2" />
          {/* Side towers */}
          <rect x="14" y="34" width="12" height="28" rx="1" fill={wallMain} stroke={wallDark} strokeWidth="1" />
          <rect x="12" y="31" width="16" height="5" fill={wallLight} />
          <rect x="70" y="34" width="12" height="28" rx="1" fill={wallDark} stroke={wallDark} strokeWidth="1" />
          <rect x="68" y="31" width="16" height="5" fill={wallMain} />
          {/* Twin minarets */}
          <rect x="26" y="16" width="6" height="36" fill={wallLight} stroke={wallDark} strokeWidth="0.9" />
          <polygon points="29,6 25,17 33,17" fill="#1ca3a0" />
          <rect x="64" y="16" width="6" height="36" fill={wallMain} stroke={wallDark} strokeWidth="0.9" />
          <polygon points="67,6 63,17 71,17" fill="#1ca3a0" />
          {/* Central palace block */}
          <rect x="30" y="36" width="36" height="28" fill={wallLight} stroke={wallDark} strokeWidth="1.2" />
          {/* Central majestic dome */}
          <path d="M29,37 C29,12 67,12 67,37 Z" fill={domeFill} stroke="#f7d98e" strokeWidth="1.2" />
          {/* Golden finial crescent */}
          <line x1="48" y1="8" x2="48" y2="17" stroke="#f2cb72" strokeWidth="2" />
          <circle cx="48" cy="7" r="3" fill="#fff0a8" />
          {/* Waving royal banner */}
          <g className="animate-banner">
            <path d="M18,22 L28,25 L18,29 Z" fill="#1f9a61" stroke="#f2cb72" strokeWidth="0.7" />
          </g>
          <line x1="18" y1="20" x2="18" y2="33" stroke="#f2cb72" strokeWidth="1.4" />
        </g>
      )}

      {id === 'barracks' && (
        <g>
          <polygon points="18,62 48,46 78,62 48,78" fill={wallLight} stroke={wallDark} strokeWidth="1.3" />
          <polygon points="18,62 48,78 48,84 18,68" fill={wallDark} />
          <polygon points="78,62 48,78 48,84 78,68" fill={wallMain} />
          {/* Fortified hall */}
          <rect x="26" y="36" width="44" height="28" fill={wallMain} stroke={wallDark} strokeWidth="1.3" />
          <rect x="24" y="32" width="48" height="6" fill={wallLight} stroke={wallDark} strokeWidth="1" />
          {/* Battlements */}
          {[26, 36, 46, 56, 66].map((x) => (
            <rect key={x} x={x} y="27" width="6" height="5" fill={wallLight} stroke={wallDark} strokeWidth="0.8" />
          ))}
          {/* Arched steel door */}
          <path d="M40,64 Q48,48 56,64 Z" fill="#1d130a" stroke="#d4a64a" strokeWidth="1.4" />
          {/* Crossed swords emblem */}
          <path d="M36,44 L60,54 M60,44 L36,54" stroke="#fca5a5" strokeWidth="2.4" strokeLinecap="round" />
          {/* Crimson war flag */}
          <line x1="70" y1="15" x2="70" y2="32" stroke="#f2cb72" strokeWidth="1.5" />
          <path d="M70,16 L84,20 L70,25 Z" fill="#b8322b" className="animate-banner" />
        </g>
      )}

      {id === 'stables' && (
        <g>
          {/* Wooden corral fence */}
          <polygon points="14,62 48,45 82,62 48,80" fill="#8b6238" stroke="#4a3118" strokeWidth="1.5" />
          <polygon points="18,62 48,48 78,62 48,76" fill="#c79e65" />
          {/* Main stable barn with curved canopy */}
          <rect x="26" y="34" width="44" height="26" fill={wallMain} stroke={wallDark} strokeWidth="1.3" />
          <path d="M22,35 Q48,16 74,35 Z" fill="#8f221d" stroke="#f2cb72" strokeWidth="1.2" />
          <path d="M38,60 Q48,46 58,60 Z" fill="#1e1309" stroke="#d6a46c" strokeWidth="1.2" />
          {/* Hay bale */}
          <rect x="22" y="60" width="12" height="8" rx="2" fill="#e5bd5c" stroke="#8a621c" strokeWidth="1" />
          {/* Gold horseshoe emblem */}
          <path d="M44,29 A5,5 0 1 1 52,29" fill="none" stroke="#fff0a8" strokeWidth="2.2" strokeLinecap="round" />
        </g>
      )}

      {id === 'archery' && (
        <g>
          <polygon points="14,62 48,45 82,62 48,80" fill="#a88450" stroke={wallDark} strokeWidth="1.3" />
          {/* Guard platform & pavilion */}
          <rect x="20" y="38" width="28" height="24" fill={wallMain} stroke={wallDark} strokeWidth="1.2" />
          <polygon points="17,38 34,24 51,38" fill="#1f4e79" stroke="#f2cb72" strokeWidth="1.1" />
          {/* Two archery bullseye targets */}
          <g transform="translate(64, 52)">
            <line x1="-2" y1="6" x2="2" y2="18" stroke="#5b3a1d" strokeWidth="2" />
            <circle cx="0" cy="0" r="10" fill="#f7e7c4" stroke="#5b3a1d" strokeWidth="1.5" />
            <circle cx="0" cy="0" r="6.5" fill="#c93b33" />
            <circle cx="0" cy="0" r="3" fill="#f2cb72" />
            <line x1="-11" y1="-5" x2="-1" y2="0" stroke="#4a2e16" strokeWidth="1.5" />
          </g>
          {/* Blue banner */}
          <line x1="22" y1="16" x2="22" y2="30" stroke="#f2cb72" strokeWidth="1.4" />
          <path d="M22,17 L35,21 L22,25 Z" fill="#2563eb" className="animate-banner" />
        </g>
      )}

      {id === 'siege' && (
        <g>
          <polygon points="14,64 48,46 82,64 48,80" fill="#8d6b43" stroke="#4f371b" strokeWidth="1.3" />
          {/* Workshop forge shed */}
          <rect x="18" y="42" width="28" height="22" fill={wallDark} stroke="#3c2612" strokeWidth="1.2" />
          <polygon points="15,42 32,28 49,42" fill="#5b3a1e" stroke="#d4a64a" strokeWidth="1" />
          {/* Mini Trebuchet silhouette */}
          <line x1="56" y1="66" x2="66" y2="38" stroke="#4a2d13" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="76" y1="66" x2="66" y2="38" stroke="#4a2d13" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="48" y1="28" x2="80" y2="48" stroke="#8b5a2b" strokeWidth="4" strokeLinecap="round" />
          <circle cx="46" cy="27" r="5" fill="#ff7b29" stroke="#ffe066" strokeWidth="1.2" />
          <rect x="75" y="46" width="8" height="9" fill="#3a2f2a" stroke="#d4a64a" strokeWidth="0.9" />
        </g>
      )}

      {id === 'academy' && (
        <g>
          <polygon points="16,62 48,46 80,62 48,78" fill={wallLight} stroke={wallDark} strokeWidth="1.3" />
          <rect x="24" y="38" width="48" height="26" fill={wallLight} stroke={wallDark} strokeWidth="1.2" />
          {/* Sapphire / Turquoise observatory dome */}
          <path d="M27,39 C27,14 69,14 69,39 Z" fill="url(#domeTurquoise)" stroke="#f2cb72" strokeWidth="1.3" />
          {/* Telescope brass dome slit & astrolabe star */}
          <circle cx="48" cy="25" r="7" fill="none" stroke="#fff0a8" strokeWidth="1.5" />
          <path d="M48,15 L50,23 L58,25 L50,27 L48,35 L46,27 L38,25 L46,23 Z" fill="#fff0a8" opacity="0.9" />
          {/* Arched windows */}
          <rect x="34" y="48" width="7" height="12" rx="3.5" fill="#1b3a4b" stroke="#f2cb72" strokeWidth="0.9" />
          <rect x="55" y="48" width="7" height="12" rx="3.5" fill="#1b3a4b" stroke="#f2cb72" strokeWidth="0.9" />
        </g>
      )}

      {id === 'hospital' && (
        <g>
          <polygon points="16,62 48,46 80,62 48,78" fill="#efe9dc" stroke="#857863" strokeWidth="1.3" />
          <rect x="24" y="40" width="48" height="24" fill="#f5f0e6" stroke="#857863" strokeWidth="1.2" />
          {/* White Sanctuary Dome */}
          <path d="M30,41 C30,19 66,19 66,41 Z" fill="#f7fafc" stroke="#c7b89c" strokeWidth="1.2" />
          {/* Healing emerald cross/crescent */}
          <path d="M48,25 L48,35 M43,30 L53,30" stroke="#2f855a" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M42,64 Q48,50 54,64 Z" fill="#234e3e" stroke="#d4a64a" strokeWidth="1" />
        </g>
      )}

      {id === 'warehouse' && (
        <g>
          <polygon points="14,62 48,46 82,62 48,78" fill={wallMain} stroke={wallDark} strokeWidth="1.3" />
          <rect x="22" y="38" width="52" height="26" fill="#9a7243" stroke="#533719" strokeWidth="1.3" />
          {/* Reinforced bronze roof */}
          <polygon points="18,39 48,24 78,39" fill="#6b4a26" stroke="#d4a64a" strokeWidth="1.2" />
          {/* Gold locked vault door */}
          <rect x="38" y="46" width="20" height="18" rx="2" fill="#26190d" stroke="#f2cb72" strokeWidth="1.5" />
          <circle cx="48" cy="55" r="3" fill="#f2cb72" />
          {/* Crates outside */}
          <rect x="18" y="58" width="11" height="10" fill="#c99c5e" stroke="#593a17" strokeWidth="1" />
        </g>
      )}

      {id === 'embassy' && (
        <g>
          <polygon points="16,62 48,46 80,62 48,78" fill={wallLight} stroke={wallDark} strokeWidth="1.3" />
          <rect x="24" y="36" width="48" height="28" fill={wallLight} stroke={wallDark} strokeWidth="1.2" />
          <path d="M30,37 C30,17 66,17 66,37 Z" fill="#1e6b4a" stroke="#f2cb72" strokeWidth="1.3" />
          {/* Twin Alliance Standards */}
          <line x1="20" y1="22" x2="20" y2="54" stroke="#f2cb72" strokeWidth="1.6" />
          <path d="M20,23 L32,26 L20,30 Z" fill="#2e8a5c" className="animate-banner" />
          <line x1="76" y1="22" x2="76" y2="54" stroke="#f2cb72" strokeWidth="1.6" />
          <path d="M76,23 L64,26 L76,30 Z" fill="#d4a64a" className="animate-banner" />
          <path d="M42,64 Q48,49 54,64 Z" fill="#1b1209" stroke="#f2cb72" strokeWidth="1.2" />
        </g>
      )}

      {id === 'farm' && (
        <g>
          {/* Lush golden wheat field rows */}
          <polygon points="10,60 48,40 86,60 48,80" fill="#3a6b35" stroke="#224420" strokeWidth="1.4" />
          <polygon points="18,60 48,45 78,60 48,75" fill="#d9b24c" stroke="#99761c" strokeWidth="1" />
          <line x1="26" y1="60" x2="54" y2="48" stroke="#f3d474" strokeWidth="2.5" strokeDasharray="3 3" />
          <line x1="34" y1="66" x2="62" y2="52" stroke="#f3d474" strokeWidth="2.5" strokeDasharray="3 3" />
          <line x1="42" y1="71" x2="70" y2="58" stroke="#f3d474" strokeWidth="2.5" strokeDasharray="3 3" />
          {/* Mud-brick granary & windmill palm */}
          <rect x="20" y="34" width="22" height="18" fill={wallLight} stroke={wallDark} strokeWidth="1.1" />
          <path d="M18,35 Q31,22 44,35 Z" fill="#b8842a" />
          {/* Palm tree */}
          <path d="M68,54 Q70,40 66,30" stroke="#754c21" strokeWidth="3.5" fill="none" />
          <path d="M66,30 Q54,26 52,34 M66,30 Q78,26 80,34 M66,30 Q62,18 72,20" stroke="#48bb78" strokeWidth="3.5" strokeLinecap="round" fill="none" />
        </g>
      )}

      {id === 'sawmill' && (
        <g>
          <polygon points="14,62 48,46 82,62 48,78" fill="#6b4e2d" stroke="#3c2914" strokeWidth="1.3" />
          <rect x="24" y="38" width="38" height="22" fill="#9a6b3e" stroke="#4d3116" strokeWidth="1.2" />
          <polygon points="20,38 43,24 66,38" fill="#694321" stroke="#d6a46c" strokeWidth="1" />
          {/* Stacked timber logs */}
          <circle cx="66" cy="59" r="5" fill="#d6a46c" stroke="#4d3116" strokeWidth="1.2" />
          <circle cx="75" cy="59" r="5" fill="#d6a46c" stroke="#4d3116" strokeWidth="1.2" />
          <circle cx="70.5" cy="52" r="5" fill="#e5be8d" stroke="#4d3116" strokeWidth="1.2" />
          {/* Saw wheel */}
          <circle cx="42" cy="52" r="9" fill="#c2b29f" stroke="#4a4038" strokeWidth="1.5" strokeDasharray="3 2" />
          <circle cx="42" cy="52" r="2.5" fill="#4a4038" />
        </g>
      )}

      {id === 'iron_mine' && (
        <g>
          {/* Rocky desert cliff & mine mouth */}
          <polygon points="12,68 34,30 62,28 84,68" fill="#596470" stroke="#2d343b" strokeWidth="1.5" />
          <polygon points="26,68 48,38 72,68" fill="#707d8a" />
          <path d="M36,68 Q48,46 60,68 Z" fill="#181c20" stroke="#9aa8b8" strokeWidth="1.4" />
          {/* Glowing forge ember inside */}
          <ellipse cx="48" cy="62" rx="7" ry="4" fill="#ff7b29" opacity="0.7" />
          {/* Iron ore cart */}
          <rect x="64" y="58" width="16" height="10" rx="2" fill="#3a4552" stroke="#b0c4d8" strokeWidth="1.1" />
          <circle cx="72" cy="57" r="4" fill="#a3b8cc" />
        </g>
      )}

      {id === 'gold_mine' && (
        <g>
          <polygon points="12,68 32,32 64,30 84,68" fill="#7a5b2c" stroke="#3d2b12" strokeWidth="1.5" />
          <polygon points="28,68 48,38 70,68" fill="#9c7538" />
          <path d="M36,68 Q48,45 60,68 Z" fill="#211608" stroke="#f2cb72" strokeWidth="1.5" />
          {/* Glittering gold veins & nuggets */}
          <circle cx="28" cy="56" r="4" fill="#f2cb72" />
          <circle cx="67" cy="48" r="3.5" fill="#fff0a8" />
          <circle cx="48" cy="62" r="5" fill="#f2cb72" />
          <path d="M48,19 L50,25 L56,27 L50,29 L48,35 L46,29 L40,27 L46,25 Z" fill="#fff0a8" />
        </g>
      )}

      {id === 'wall' && (
        <g>
          {/* Fortified stepped desert rampart wall with lapis lazuli merlon trim */}
          <polygon points="8,62 48,42 88,62 48,82" fill={wallDark} stroke="#3d2912" strokeWidth="1.4" />
          <polygon points="10,58 48,38 86,58 48,78" fill={wallLight} stroke={wallDark} strokeWidth="1.3" />
          {/* Left & Right bastion towers */}
          <rect x="12" y="34" width="16" height="30" rx="1" fill={wallMain} stroke={wallDark} strokeWidth="1.2" />
          <rect x="10" y="30" width="20" height="5" fill="#1e4b85" stroke="#f2cb72" strokeWidth="0.9" />
          <rect x="68" y="34" width="16" height="30" rx="1" fill={wallDark} stroke="#3c2612" strokeWidth="1.2" />
          <rect x="66" y="30" width="20" height="5" fill="#1e4b85" stroke="#f2cb72" strokeWidth="0.9" />
          {/* Battlements along rampart */}
          {[28, 38, 48, 58].map((x) => (
            <rect key={x} x={x} y="43" width="6" height="6" fill={wallLight} stroke={wallDark} strokeWidth="0.8" />
          ))}
          {/* Reinforced arched gate */}
          <path d="M40,74 Q48,54 56,74 L56,79 L40,79 Z" fill="#1b1208" stroke="#f2cb72" strokeWidth="1.4" />
          <line x1="48" y1="59" x2="48" y2="79" stroke="#d4a64a" strokeWidth="1.2" />
          {/* Royal Lapis Shield Emblem */}
          <path d="M44,49 L52,49 L52,55 Q48,60 44,55 Z" fill="#2d6ca8" stroke="#f2cb72" strokeWidth="1" />
        </g>
      )}

      {id === 'watchtower' && (
        <g>
          {/* Tall sandstone & lapis lazuli scout beacon tower */}
          <polygon points="22,68 48,55 74,68 48,81" fill={wallDark} stroke="#3a2612" strokeWidth="1.3" />
          <polygon points="34,68 38,24 58,24 62,68" fill={wallMain} stroke={wallDark} strokeWidth="1.4" />
          <polygon points="48,68 48,24 58,24 62,68" fill={wallDark} opacity="0.45" />
          {/* Lapis lazuli balcony ring */}
          <rect x="31" y="21" width="34" height="8" rx="1" fill="#1d4d82" stroke="#f2cb72" strokeWidth="1.2" />
          <path d="M32,21 C32,10 64,10 64,21 Z" fill="url(#domeTurquoise)" stroke="#f2cb72" strokeWidth="1.2" />
          {/* Signal fire brazier */}
          <circle cx="48" cy="9" r="5" fill="#f59e0b" />
          <circle cx="48" cy="8" r="2.8" fill="#fef08a" />
          {/* Narrow archer slit */}
          <rect x="46" y="40" width="4" height="12" rx="2" fill="#18120c" stroke="#d4a64a" strokeWidth="0.8" />
          {/* Lapis scouting pennant */}
          <line x1="60" y1="14" x2="60" y2="28" stroke="#f2cb72" strokeWidth="1.3" />
          <path d="M60,15 L73,19 L60,23 Z" fill="#2d6ca8" stroke="#f2cb72" strokeWidth="0.7" className="animate-banner" />
        </g>
      )}

      {/* Construction Wooden Scaffolding when Upgrading */}
      {isUpgrading && (
        <g opacity="0.95">
          <line x1="20" y1="74" x2="20" y2="28" stroke="#e5b879" strokeWidth="2.4" />
          <line x1="76" y1="74" x2="76" y2="28" stroke="#e5b879" strokeWidth="2.4" />
          <line x1="16" y1="36" x2="80" y2="36" stroke="#f2cb72" strokeWidth="2.2" />
          <line x1="16" y1="54" x2="80" y2="54" stroke="#f2cb72" strokeWidth="2.2" />
          <line x1="20" y1="36" x2="76" y2="54" stroke="#c99c5e" strokeWidth="1.5" />
          <line x1="76" y1="36" x2="20" y2="54" stroke="#c99c5e" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
}
