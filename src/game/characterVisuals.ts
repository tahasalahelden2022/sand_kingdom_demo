import { TroopCategory } from './types';

export interface TroopVisualStyle {
  rankTitle: string;
  eraLabel: string;
  weaponLabel: string;
  armorLabel: string;
  frameColor: string;
  auraRgba: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  imgFilter: string;
  scale: number;
  hasGlow: boolean;
  hasCrown: boolean;
  hasSunHalo: boolean;
  tierStars: number;
}

const TROOP_TIER_RANKS: { rank: string; era: string }[] = [
  { rank: 'جندي مجنّد', era: 'عصر الحجر الرملي' },
  { rank: 'محارب نظامي', era: 'عصر الحجر الرملي' },
  { rank: 'صف النخبة', era: 'عصر البرونز' },
  { rank: 'حامي الدلتا', era: 'عصر البرونز' },
  { rank: 'فارس اللازورد', era: 'عصر اللازورد' },
  { rank: 'نخبة المعبد', era: 'عصر اللازورد' },
  { rank: 'بطل الكرنك', era: 'عصر الذهب' },
  { rank: 'حارس الفرعون', era: 'عصر الذهب' },
  { rank: 'سليل رع', era: 'عصر شمس رع' },
  { rank: 'خالد الرمال', era: 'عصر شمس رع' },
  { rank: 'سيد حورس', era: 'العصر الإمبراطوري' },
  { rank: 'أسطورة مصر', era: 'العصر الإمبراطوري' },
];

const CATEGORY_BASE_HUE: Record<TroopCategory, number> = {
  infantry: 0,
  cavalry: 6,
  archer: -6,
  siege: -12,
};

const TROOP_GEAR_BY_CATEGORY: Record<
  TroopCategory,
  { weapon: string; armor: string }[]
> = {
  infantry: [
    { weapon: 'رمح خشبي', armor: 'إزار كتان بسيط' },
    { weapon: 'رمح مقوى ودرع جلد', armor: 'حزام جلد مضفور' },
    { weapon: 'رمح برونزي حاد', armor: 'صدرية جلد مرصّع' },
    { weapon: 'رمح ودرع عين حورس', armor: 'درع جلد بواقيات برونز' },
    { weapon: 'خوبش برونزي معقوف', armor: 'قشور لازورد وفيروز' },
    { weapon: 'خوبش المعبد ودرع أنوبيس', armor: 'خوذة ريش ودرع فيروزي' },
    { weapon: 'فأس الكرنك المذهّب', armor: 'لاميلار برونز وذهب' },
    { weapon: 'فأس مزدوج ودرع الصقر', armor: 'كتفيات صقر وخوذة مجنّحة' },
    { weapon: 'خوبش الشمس الملتهب', armor: 'صفائح ذهب وعقيق' },
    { weapon: 'نصل رع ودرع الشمس', armor: 'تاج قرص الشمس والكوبرا' },
    { weapon: 'رمح حورس النوراني', armor: 'إلكتروم ولازورد مجنّح' },
    { weapon: 'مطرد عنخ المقدس', armor: 'درع أجنحة حورس الإمبراطوري' },
  ],
  cavalry: [
    { weapon: 'حربة خشبية', armor: 'رداء كتان خفيف' },
    { weapon: 'حربة نحاسية', armor: 'درع جلد خفيف' },
    { weapon: 'قوس عربة قصير', armor: 'عربة قصب سريعة' },
    { weapon: 'رمح برونزي', armor: 'واقيات برونز وأحزمة' },
    { weapon: 'سيف خوبش راكب', armor: 'عربة برونز مصفّحة' },
    { weapon: 'رمح طيبة طويل', armor: 'قشور لازورد ملكية' },
    { weapon: 'رمح الواحة المذهّب', armor: 'دروع خيل مذهّبة' },
    { weapon: 'حربة الكرنك', armor: 'تاج خبرش أزرق ودرع صقر' },
    { weapon: 'رمح الشمس الذهبي', armor: 'عربة رع المشعّة' },
    { weapon: 'سيف العاصفة المشتعل', armor: 'صفائح ذهب ملكي' },
    { weapon: 'حربة حورس الخالدة', armor: 'إلكتروم مجنّح' },
    { weapon: 'رمح الفرعون الأعظم', armor: 'العربة الملكية العظمى' },
  ],
  archer: [
    { weapon: 'قوس بردي بسيط', armor: 'رداء كتان' },
    { weapon: 'قوس خشبي مشدود', armor: 'كنانة جلدية' },
    { weapon: 'قوس طيبة المركّب', armor: 'واقيات ذراع جلد' },
    { weapon: 'سهام برونزية حادة', armor: 'صديري جلد مضفّر' },
    { weapon: 'قوس لازورد مزدوج', armor: 'أكمام فيروز وبرونز' },
    { weapon: 'سهام المعبد المسننة', armor: 'زي لازورد ملكي' },
    { weapon: 'قوس النيل المذهّب', armor: 'قلادة أوسخ وكتفيات ذهب' },
    { weapon: 'قوس الأبراج الثقيل', armor: 'خوذة ريش ودرع ذهبي' },
    { weapon: 'سهام لهب رع', armor: 'عباءة شمس قرمزية' },
    { weapon: 'قوس الفجر المقدس', armor: 'درع ذهب وعقيق' },
    { weapon: 'قوس أجنحة حورس', armor: 'تاج ريش مضيء وإلكتروم' },
    { weapon: 'قوس الشمس الإمبراطوري', armor: 'زي ملكة الكرنك الذهبي' },
  ],
  siege: [
    { weapon: 'كبش خشب خام', armor: 'هيكل حبال متين' },
    { weapon: 'مدكّ حجري ثقيل', armor: 'سقف خشب مقوّى' },
    { weapon: 'منجنيق سقارة', armor: 'إطار خشب ملبّس نحاس' },
    { weapon: 'برج اقتحام أولي', armor: 'ألواح جلد مبلّل' },
    { weapon: 'مدكّ برونزي مدبّب', armor: 'تدريع برونز جانبي' },
    { weapon: 'منجنيق طيبة الثقيل', armor: 'صفائح لازورد وبرونز' },
    { weapon: 'قاذفة لهب رع', armor: 'هيكل مقاوم للنار مذهّب' },
    { weapon: 'برج الكرنك المصفّح', armor: 'دروع صقر برونزية' },
    { weapon: 'منجنيق الشمس الذهبية', armor: 'صفائح ذهب ونار مقدسة' },
    { weapon: 'عملاق حصار أنوبيس', armor: 'تدريع أسود ومذهّب' },
    { weapon: 'هادم الأسوار الصرحي', armor: 'إلكتروم ومخالب حورس' },
    { weapon: 'آلة الحرب الإمبراطورية', armor: 'درع التاج المزدوج الأسطوري' },
  ],
};

/**
 * Computes a unique progressive Pharaonic visual presentation for every troop tier (1..12)
 * so each tier reads distinctly by artwork, armor/weapon labels, frame, aura, and emblem.
 */
export function getTroopVisualStyle(
  category: TroopCategory,
  rawTier: number
): TroopVisualStyle {
  const tier = Math.max(1, Math.min(12, rawTier));
  const meta = TROOP_TIER_RANKS[tier - 1];
  const gear = TROOP_GEAR_BY_CATEGORY[category][tier - 1];
  const isUpperOfPair = tier % 2 === 0;
  // For infantry (6 distinct artworks covering pairs), keep colors true to the art with subtle upgrade sheen
  const hueStep =
    category === 'infantry'
      ? isUpperOfPair
        ? 4
        : 0
      : CATEGORY_BASE_HUE[category] + (tier - 1) * (tier >= 10 ? 4 : 2);
  const brightness =
    category === 'infantry'
      ? (isUpperOfPair ? 1.07 : 1.0).toFixed(2)
      : (0.9 + tier * 0.024).toFixed(2);
  const contrast =
    category === 'infantry'
      ? (isUpperOfPair ? 1.06 : 1.0).toFixed(2)
      : (0.98 + tier * 0.015).toFixed(2);
  const saturate =
    category === 'infantry'
      ? (isUpperOfPair ? 1.1 : 1.0).toFixed(2)
      : (0.9 + tier * 0.042).toFixed(2);
  const sepia =
    category === 'infantry'
      ? '0'
      : tier <= 2
      ? '0.16'
      : tier <= 4
      ? '0.08'
      : tier >= 7 && tier <= 9
      ? '0.12'
      : '0.04';

  const imgFilter = `brightness(${brightness}) contrast(${contrast}) saturate(${saturate}) sepia(${sepia}) hue-rotate(${hueStep}deg)`;

  if (tier >= 10) {
    return {
      rankTitle: meta.rank,
      eraLabel: meta.era,
      weaponLabel: gear.weapon,
      armorLabel: gear.armor,
      frameColor: tier === 12 ? '#ffd166' : tier === 11 ? '#f97316' : '#f43f5e',
      auraRgba:
        tier === 12
          ? 'rgba(255, 209, 102, 0.52)'
          : tier === 11
          ? 'rgba(249, 115, 22, 0.44)'
          : 'rgba(244, 63, 94, 0.4)',
      badgeBg: 'rgba(61, 14, 26, 0.96)',
      badgeBorder: tier === 12 ? '#ffd166' : '#fb7185',
      badgeText: tier === 12 ? '#fff4cc' : '#ffe4e6',
      imgFilter,
      scale: isUpperOfPair ? 1.06 : 1.0,
      hasGlow: true,
      hasCrown: true,
      hasSunHalo: true,
      tierStars: tier - 7,
    };
  }

  if (tier >= 7) {
    return {
      rankTitle: meta.rank,
      eraLabel: meta.era,
      weaponLabel: gear.weapon,
      armorLabel: gear.armor,
      frameColor: '#f2cb72',
      auraRgba: `rgba(242, 203, 114, ${0.24 + (tier - 7) * 0.07})`,
      badgeBg: 'rgba(56, 39, 10, 0.95)',
      badgeBorder: '#f2cb72',
      badgeText: '#fff0a8',
      imgFilter,
      scale: isUpperOfPair ? 1.05 : 1.0,
      hasGlow: true,
      hasCrown: tier >= 8,
      hasSunHalo: tier >= 9,
      tierStars: 3,
    };
  }

  if (tier >= 4) {
    return {
      rankTitle: meta.rank,
      eraLabel: meta.era,
      weaponLabel: gear.weapon,
      armorLabel: gear.armor,
      frameColor: '#38bdf8',
      auraRgba: `rgba(56, 189, 248, ${0.18 + (tier - 4) * 0.06})`,
      badgeBg: 'rgba(14, 45, 59, 0.95)',
      badgeBorder: '#52b8d8',
      badgeText: '#d6f5ff',
      imgFilter,
      scale: isUpperOfPair ? 1.05 : 1.0,
      hasGlow: tier >= 5,
      hasCrown: false,
      hasSunHalo: false,
      tierStars: 2,
    };
  }

  return {
    rankTitle: meta.rank,
    eraLabel: meta.era,
    weaponLabel: gear.weapon,
    armorLabel: gear.armor,
    frameColor: '#c49a52',
    auraRgba: 'rgba(196, 154, 82, 0.14)',
    badgeBg: 'rgba(31, 23, 16, 0.95)',
    badgeBorder: '#c49a52',
    badgeText: '#f3e7ce',
    imgFilter,
    scale: isUpperOfPair ? 1.04 : 1.0,
    hasGlow: false,
    hasCrown: false,
    hasSunHalo: false,
    tierStars: 1,
  };
}

export interface HeroVisualStyle {
  rankTitle: string;
  dominantSkill: 'attack' | 'defense' | 'speed' | 'balanced';
  dominantLabel: string;
  dominantColor: string;
  frameColor: string;
  glowShadow: string;
  imgFilter: string;
  hasSolarHalo: boolean;
  hasRoyalCrest: boolean;
  hasWingedAura: boolean;
  overlayGradient: string;
}

/**
 * Dynamically adapts a Pharaonic Prince's portrait frame, aura, lighting, and title
 * to reflect their current level, star promotion tier, and strongest skill branch.
 */
export function getHeroVisualStyle(
  level: number,
  stars: number,
  atkPoints: number,
  defPoints: number,
  logPoints: number,
  accentColor = '#d4a64a'
): HeroVisualStyle {
  const rankTitle =
    level >= 15
      ? 'الفرعون الخالد'
      : level >= 10
      ? 'قائد النيل الأعلى'
      : level >= 7
      ? 'سيد الفيالق الملكية'
      : level >= 4
      ? 'أمير الحرب'
      : level >= 2
      ? 'حارس القصر'
      : 'أمير ناشئ';

  let dominantSkill: 'attack' | 'defense' | 'speed' | 'balanced' = 'balanced';
  let dominantLabel = 'قيادة متوازنة';
  let dominantColor = accentColor;

  if (atkPoints > defPoints && atkPoints > logPoints && atkPoints >= 1) {
    dominantSkill = 'attack';
    dominantLabel = 'بأس سيف رع';
    dominantColor = '#f87171';
  } else if (defPoints > atkPoints && defPoints > logPoints && defPoints >= 1) {
    dominantSkill = 'defense';
    dominantLabel = 'درع حورس المنيع';
    dominantColor = '#60a5fa';
  } else if (logPoints > atkPoints && logPoints > defPoints && logPoints >= 1) {
    dominantSkill = 'speed';
    dominantLabel = 'رياح الصحراء';
    dominantColor = '#4ade80';
  }

  const brightness = (1 + Math.min(0.14, (level - 1) * 0.01 + (stars - 1) * 0.02)).toFixed(2);
  const contrast = (1 + Math.min(0.12, (stars - 1) * 0.025)).toFixed(2);
  const saturate = (1 + Math.min(0.22, (level - 1) * 0.015 + (stars - 1) * 0.035)).toFixed(2);

  const frameColor =
    stars >= 5
      ? '#ffd166'
      : stars >= 4
      ? '#f59e0b'
      : stars >= 3
      ? '#f2cb72'
      : stars >= 2
      ? accentColor
      : '#8c6b39';

  const glowShadow =
    stars >= 4 || level >= 10
      ? `0 0 28px ${dominantColor}55, 0 0 12px ${frameColor}44`
      : stars >= 2 || level >= 4
      ? `0 0 18px ${frameColor}38`
      : 'none';

  return {
    rankTitle,
    dominantSkill,
    dominantLabel,
    dominantColor,
    frameColor,
    glowShadow,
    imgFilter: `brightness(${brightness}) contrast(${contrast}) saturate(${saturate})`,
    hasSolarHalo: stars >= 3 || level >= 5,
    hasRoyalCrest: stars >= 2 || level >= 3,
    hasWingedAura: stars >= 5 || level >= 10,
    overlayGradient: `linear-gradient(145deg, ${dominantColor}2e 0%, transparent 48%, ${accentColor}22 100%)`,
  };
}
