import { BuildingId } from './types';

export type EvolutionEra = 1 | 2 | 3 | 4 | 5;

export interface BuildingEvolutionVisual {
  level: number;
  era: EvolutionEra;
  eraName: string;
  /** Distinct Arabic architectural milestone unlocked at this exact level. */
  stageTitle: string;
  /** Concise description of what visually changed at this level. */
  visualPerk: string;
  /** CSS border/accent hex matching the current era. */
  accentHex: string;
  /** Soft ground aura color matching the current level. */
  auraRgba: string;
  /** Flame/brazier color class for corner lamps & torches. */
  flameColor: string;
  /** Banner cloth primary color. */
  bannerPrimary: string;
  /** Banner trim color. */
  bannerTrim: string;
  /** Stepped foundation plinth count (0..3). */
  plinthLayers: number;
  /** Gentle capped scale multiplier so buildings grow in stature without spilling over roads. */
  scaleFactor: number;
  /** Progressive golden warmth / contrast / luster filter applied on top of base sprite. */
  toneFilter: string;
  /** Architectural props unlocked progressively at each exact level (1..20). */
  hasCornerPedestals: boolean;     // Lv 2+
  hasBanners: boolean;             // Lv 3+
  hasCornerBraziers: boolean;      // Lv 4+
  hasRoofCrest: boolean;           // Lv 5+
  hasMiniObelisks: boolean;        // Lv 6+
  hasSolarHalo: boolean;           // Lv 7+
  hasCelestialFire: boolean;       // Lv 8+
  hasWingedSunArc: boolean;        // Lv 9+
  hasImperialStandards: boolean;   // Lv 10+
  hasRotatingSeal: boolean;        // Lv 12+
  hasElectrumPillars: boolean;     // Lv 15+
  hasSolarCrown: boolean;          // Lv 18+
  /** Number of golden chevron/star pips on nameplate (0..5). */
  chevronCount: number;
}

const LEVEL_PERKS: Record<number, { title: string; perk: string }> = {
  1: { title: 'الأساس الرملي', perk: 'بناء أولي من الحجر الرملي والطوب اللبن.' },
  2: { title: 'قواعد الحجر المصقول', perk: 'إضافة قواعد ركنية مصقولة وأطراف معمارية محددة.' },
  3: { title: 'أعلام اللازورد', perk: 'رفع رايتين فيروزيتين مرفرفتين على جانبي المدخل.' },
  4: { title: 'مشاعل البرونز', perk: 'إشعال مشعلين برونزيين متوهجين عند زوايا المبنى.' },
  5: { title: 'شعار القرص الملكي', perk: 'تثبيت تاج لازوردي وقرص شمسي فوق السقف.' },
  6: { title: 'المسلتان الصغيرتان', perk: 'تشييد مسلتين مذهبتين صغيرتين لحراسة الواجهة.' },
  7: { title: 'هالة الشمس الذهبية', perk: 'إضاءة دائرية ذهبية تحيط بقاعدة المبنى.' },
  8: { title: 'النار الفيروزية المقدسة', perk: 'تحويل لهب المشاعل إلى نار فيروزية سماوية.' },
  9: { title: 'جناحا الشمس المجنحة', perk: 'ظهور قوس الشمس المجنحة المذهب فوق المبنى.' },
  10: { title: 'الرايات الإمبراطورية', perk: 'ترقية الرايات إلى قرمزي ملكي مطرز بالذهب.' },
  11: { title: 'صقل الذهب المصهور', perk: 'زيادة بريق الجدران وتدرجات الكورنيش الذهبي.' },
  12: { title: 'الختم الفرعوني الدائر', perk: 'إضافة حلقة هندسية مضيئة تدور تحت الأساس.' },
  13: { title: 'بريق الإلكتروم', perk: 'ترقية خامات الواجهة إلى مزيج الذهب والفضة.' },
  14: { title: 'تتويج الأبراج', perk: 'تعزيز توهج المسلات وتكثيف الشعاع الملكي.' },
  15: { title: 'أعمدة النور المقدسة', perk: 'إضافة أعمدة زخرفية مضيئة في الزوايا الأمامية.' },
  16: { title: 'الهالة المزدوجة', perk: 'مضاعفة إشراقة القاعدة بتدرج فيروزي ذهبي.' },
  17: { title: 'نار رع الأبدية', perk: 'تحويل جميع المشاعل إلى لهب ذهبي سماوي ساطع.' },
  18: { title: 'تاج الشمس الأعظم', perk: 'بروز تاج شمسي ملكي متوهج أعلى القمة.' },
  19: { title: 'زينة الأسرة الخالدة', perk: 'أقصى تباين ملكي ولمعان ذهبي للزخارف.' },
  20: { title: 'ذروة المجد الفرعوني', perk: 'الشكل الإمبراطوري الكامل مع أقصى إشعاع وتفاصيل.' },
};

export function getBuildingEvolution(_id: BuildingId, rawLevel: number): BuildingEvolutionVisual {
  const level = Math.max(1, Math.min(20, Math.floor(rawLevel)));
  const era: EvolutionEra =
    level >= 13 ? 5 : level >= 9 ? 4 : level >= 6 ? 3 : level >= 3 ? 2 : 1;

  const eraName =
    era === 5
      ? 'طراز الإلكتروم السماوي'
      : era === 4
      ? 'طراز ذهب الشمس'
      : era === 3
      ? 'الطراز البرونزي الملكي'
      : era === 2
      ? 'طراز اللازورد والفيروز'
      : 'طراز الحجر الرملي';

  const accentHex =
    era === 5
      ? '#7ce2ec'
      : era === 4
      ? '#ffe066'
      : era === 3
      ? '#f2cb72'
      : era === 2
      ? '#5aa3e8'
      : '#d4a64a';

  const auraRgba =
    era === 5
      ? 'rgba(124, 226, 236, 0.34)'
      : era === 4
      ? 'rgba(255, 224, 102, 0.32)'
      : era === 3
      ? 'rgba(242, 203, 114, 0.28)'
      : era === 2
      ? 'rgba(90, 163, 232, 0.22)'
      : 'rgba(212, 166, 74, 0.14)';

  const flameColor =
    level >= 17
      ? '#fff5b8'
      : level >= 8
      ? '#67e8f9'
      : level >= 6
      ? '#ffe066'
      : '#f59e0b';

  const bannerPrimary =
    level >= 13 ? '#0e7490' : level >= 10 ? '#991b1b' : level >= 6 ? '#1e3a8a' : '#0f766e';
  const bannerTrim = level >= 6 ? '#ffe066' : '#f2cb72';

  const plinthLayers = level >= 13 ? 3 : level >= 7 ? 2 : level >= 2 ? 1 : 0;

  // Gentle linear-capped growth (max +8% at Lv 20) so buildings never spill across roads
  const scaleFactor = Number((1 + Math.min(0.08, (level - 1) * 0.0042)).toFixed(4));

  // Progressive visual tone shift on EVERY single level so Lv N and Lv N+1 visibly differ
  const brightness = (1.0 + Math.min(0.14, (level - 1) * 0.0072)).toFixed(3);
  const contrast = (1.0 + Math.min(0.14, (level - 1) * 0.007)).toFixed(3);
  const saturate = (1.0 + Math.min(0.24, (level - 1) * 0.0125)).toFixed(3);
  const sepia = era >= 4 ? '0.09' : era === 3 ? '0.05' : '0.01';
  const hueRotate = era === 5 && level % 2 === 0 ? '-4deg' : '0deg';
  const toneFilter = `brightness(${brightness}) contrast(${contrast}) saturate(${saturate}) sepia(${sepia}) hue-rotate(${hueRotate})`;

  const perkEntry = LEVEL_PERKS[level] ?? LEVEL_PERKS[20];
  const chevronCount =
    level >= 18 ? 5 : level >= 13 ? 4 : level >= 9 ? 3 : level >= 6 ? 2 : level >= 3 ? 1 : 0;

  return {
    level,
    era,
    eraName,
    stageTitle: perkEntry.title,
    visualPerk: perkEntry.perk,
    accentHex,
    auraRgba,
    flameColor,
    bannerPrimary,
    bannerTrim,
    plinthLayers,
    scaleFactor,
    toneFilter,
    hasCornerPedestals: level >= 2,
    hasBanners: level >= 3,
    hasCornerBraziers: level >= 4,
    hasRoofCrest: level >= 5,
    hasMiniObelisks: level >= 6,
    hasSolarHalo: level >= 7,
    hasCelestialFire: level >= 8,
    hasWingedSunArc: level >= 9,
    hasImperialStandards: level >= 10,
    hasRotatingSeal: level >= 12,
    hasElectrumPillars: level >= 15,
    hasSolarCrown: level >= 18,
    chevronCount,
  };
}
