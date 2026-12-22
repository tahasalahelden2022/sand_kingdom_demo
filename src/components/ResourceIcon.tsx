import {
  Anvil,
  Axe,
  BookOpen,
  Castle,
  Crosshair,
  Crown,
  Flame,
  Hammer,
  HeartPulse,
  Shield,
  Swords,
  Warehouse,
  Wheat,
} from 'lucide-react';
import { BuildingId, ResourceKey } from '../game/types';

export function ResourceGlyph({ type, className = 'w-4 h-4' }: { type: ResourceKey; className?: string }) {
  switch (type) {
    case 'food':
      return <Wheat className={`${className} text-[#68d391]`} strokeWidth={2.2} />;
    case 'wood':
      return (
        <svg viewBox="0 0 24 24" className={`${className} text-[#d6a46c]`} fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M5 16l10-10a3 3 0 0 1 4 4L9 20a3 3 0 0 1-4-4z" />
          <path d="M7 18a3 3 0 0 0 0-4" />
          <path d="M12 9l3 3" />
        </svg>
      );
    case 'iron':
      return <Anvil className={`${className} text-[#b0c4d8]`} strokeWidth={2.1} />;
    case 'gold':
      return (
        <svg viewBox="0 0 24 24" className={`${className} text-[#f2cb72]`} fill="currentColor">
          <circle cx="12" cy="12" r="9" opacity="0.25" />
          <circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M12 7l1.5 3.2L17 11l-2.6 2.3.8 3.4L12 15l-3.2 1.7.8-3.4L7 11l3.5-.8L12 7z" />
        </svg>
      );
  }
}

export function BuildingGlyph({ id, className = 'w-5 h-5' }: { id: BuildingId; className?: string }) {
  switch (id) {
    case 'citadel':
      return <Crown className={className} />;
    case 'barracks':
      return <Swords className={className} />;
    case 'stables':
      return (
        <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M6 20V9c0-2 2-5 6-5 2 0 4 1 5 3l2 1-1 3-3-.5V20" />
          <path d="M6 13h6" />
          <circle cx="13.5" cy="7.5" r="0.7" fill="currentColor" />
        </svg>
      );
    case 'archery':
      return <Crosshair className={className} />;
    case 'siege':
      return <Flame className={className} />;
    case 'academy':
      return <BookOpen className={className} />;
    case 'hospital':
      return <HeartPulse className={className} />;
    case 'warehouse':
      return <Warehouse className={className} />;
    case 'embassy':
      return <Shield className={className} />;
    case 'farm':
      return <Wheat className={className} />;
    case 'sawmill':
      return <Axe className={className} />;
    case 'iron_mine':
      return <Hammer className={className} />;
    case 'gold_mine':
      return <Castle className={className} />;
  }
}
