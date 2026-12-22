import {
  AllianceMember,
  BuildingDef,
  BuildingId,
  ChatMessage,
  HeroDef,
  HeroGear,
  HeroId,
  ItemDef,
  ItemId,
  MapTile,
  QuestDef,
  ResourceKey,
  Resources,
  TechDef,
  TechId,
  TroopDef,
  TroopId,
} from './types';

import { CITY_PLOTS } from './isoGrid';

export const ASSETS = {
  cityBg: '/src/assets/images/pharaoh_city_clean_v5_1797934576043.jpg',
  cityBgV4: '/src/assets/images/city_pharaonic_expanded_1797848486020.jpg',
  cityBgV3: '/src/assets/images/city_citadel_v3_1797799051338.jpg',
  cityBgV2: '/src/assets/images/city_citadel_v2_1797794569479.jpg',
  cityBgLegacy: '/src/assets/images/citadel_city_bg_1797781633814.jpg',
  titleHero: '/src/assets/images/title_sultan_hero_1797781634935.jpg',
  worldMap: '/src/assets/images/pharaoh_world_map_v3_1797934575805.jpg',
  worldMapLegacy: '/src/assets/images/world_map_v2_1797794571369.jpg',
  desertTile: '/src/assets/images/desert_ground_tile_1797968911012.jpg',
  heroTariq: '/src/assets/images/pharaoh_hero_ahmose_1797859142885.jpg',
  heroLayla: '/src/assets/images/pharaoh_hero_hatshepsut_1797859143148.jpg',
  heroKhalid: '/src/assets/images/pharaoh_hero_thutmose_1797859141793.jpg',
  heroYoussef: '/src/assets/images/pharaoh_hero_imhotep_1797859143818.jpg',
  heroNefertari: '/src/assets/images/pharaoh_hero_nefertari_1797859143736.jpg',
  heroRamses: '/src/assets/images/pharaoh_hero_ramses_1797859143884.jpg',
  unitInfantry: '/src/assets/images/pharaoh_infantry_t5_6_1797934175323.jpg',
  infantryT1: '/src/assets/images/pharaoh_infantry_t1_2_1797934175737.jpg',
  infantryT3: '/src/assets/images/pharaoh_infantry_t3_4_1797934175153.jpg',
  infantryT5: '/src/assets/images/pharaoh_infantry_t5_6_1797934175323.jpg',
  infantryT7: '/src/assets/images/pharaoh_infantry_t7_8_1797934175008.jpg',
  infantryT9: '/src/assets/images/pharaoh_infantry_t9_10_1797934176845.jpg',
  infantryT11: '/src/assets/images/pharaoh_infantry_t11_12_1797934178436.jpg',
  unitCavalry: '/src/assets/images/unit_cavalry_art_1797782261265.jpg',
  unitArcher: '/src/assets/images/unit_archer_art_1797782260571.jpg',
  unitSiege: '/src/assets/images/unit_siege_art_1797782261279.jpg',
  castleEnemy: '/src/assets/images/castle_enemy_art_1797782259976.jpg',
  castleT1: '/src/assets/images/castle_tier1_iso_1797967966782.jpg',
  castleT2: '/src/assets/images/castle_tier2_iso_1797967969159.jpg',
  castleT3: '/src/assets/images/castle_tier3_iso_1797967976683.jpg',
  throneLegendary: '/src/assets/images/throne_legendary_art_1797782262348.jpg',
  thronePyramids: '/src/assets/images/throne_pyramids_iso_1797967966749.jpg',
  monsterDesert: '/src/assets/images/monster_desert_art_1797794571909.jpg',
  oasisResource: '/src/assets/images/oasis_resource_art_1797794571755.jpg',
  oasisWheat: '/src/assets/images/oasis_wheat_iso_1797973656465.jpg',
  oasisWood: '/src/assets/images/oasis_wood_iso_1797973660059.jpg',
  mineIron: '/src/assets/images/mine_iron_iso_1797973658114.jpg',
  mineGold: '/src/assets/images/mine_gold_iso_1797973658594.jpg',
  marchAttack: '/src/assets/images/march_attack_v2_1797973682327.jpg',
  marchScout: '/src/assets/images/march_scout_iso_1797973662332.jpg',
  marchCaravan: '/src/assets/images/march_caravan_iso_1797973661018.jpg',
  royalBanner: '/src/assets/images/royal_sultan_banner_1797794571996.jpg',
  bldCitadel: '/src/assets/images/bld_citadel_iso_1797795139191.jpg',
  bldBarracks: '/src/assets/images/bld_barracks_iso_1797795139466.jpg',
  bldStables: '/src/assets/images/bld_stables_iso_1797795139393.jpg',
  bldArchery: '/src/assets/images/bld_archery_iso_1797795140590.jpg',
  bldAcademy: '/src/assets/images/bld_academy_iso_1797795139361.jpg',
  bldSiege: '/src/assets/images/bld_siege_iso_1797795141751.jpg',
  bldEmbassy: '/src/assets/images/bld_embassy_iso_1797795901992.jpg',
  bldHospital: '/src/assets/images/bld_hospital_iso_1797795901606.jpg',
  bldWarehouse: '/src/assets/images/bld_warehouse_iso_1797795902363.jpg',
  bldFarm: '/src/assets/images/bld_farm_iso_1797795902792.jpg',
  bldSawmill: '/src/assets/images/bld_sawmill_iso_1797795902708.jpg',
  bldMine: '/src/assets/images/bld_mine_iso_1797795904786.jpg',
  bldCitadelT2: '/src/assets/images/bld_citadel_tier2_1797798292894.jpg',
  bldCitadelT3: '/src/assets/images/bld_citadel_tier3_1797798293538.jpg',
  mobScorpion: '/src/assets/images/mob_scorpion_iso_1797798288597.jpg',
  mobRaider: '/src/assets/images/mob_raider_iso_1797798291201.jpg',
  mobGolem: '/src/assets/images/mob_golem_iso_1797798290753.jpg',
  mobIfrit: '/src/assets/images/mob_ifrit_iso_1797798292646.jpg',
  mobMummy: '/src/assets/images/mob_mummy_iso_1797934575282.jpg',
  mobAnubis: '/src/assets/images/mob_anubis_iso_1797934577093.jpg',
  bldWatchtower: '/src/assets/images/bld_watchtower_iso_1797798592867.jpg',
  bldWatchtowerT2: '/src/assets/images/bld_watchtower_t2_1797798596434.jpg',
  bldWatchtowerT3: '/src/assets/images/bld_watchtower_t3_1797798595805.jpg',
  bldWall: '/src/assets/images/bld_wall_iso_1797798596369.jpg',
  bldWallT3: '/src/assets/images/bld_wall_t3_1797798598769.jpg',
  pharaohCitadel: '/src/assets/images/pharaoh_citadel_iso_1797800341679.jpg',
  pharaohBarracks: '/src/assets/images/pharaoh_barracks_iso_1797800341409.jpg',
  pharaohAcademy: '/src/assets/images/pharaoh_academy_clean_1797845585925.jpg',
  pharaohStables: '/src/assets/images/pharaoh_stables_iso_1797800341106.jpg',
  pharaohWatchtower: '/src/assets/images/pharaoh_watchtower_iso_1797800343975.jpg',
  pharaohSiege: '/src/assets/images/pharaoh_siege_iso_1797845586486.jpg',
  pharaohArchery: '/src/assets/images/pharaoh_archery_iso_1797845588009.jpg',
  pharaohEmbassy: '/src/assets/images/pharaoh_embassy_iso_1797845588127.jpg',
  pharaohHospital: '/src/assets/images/pharaoh_hospital_iso_1797845589873.jpg',
  pharaohWarehouse: '/src/assets/images/pharaoh_warehouse_iso_1797845588718.jpg',
  pharaohFarm: '/src/assets/images/pharaoh_farm_iso_1797848485171.jpg',
  pharaohSawmill: '/src/assets/images/pharaoh_sawmill_iso_1797848486829.jpg',
  pharaohGoldMine: '/src/assets/images/pharaoh_gold_mine_iso_1797848486957.jpg',
  pharaohIronMine: '/src/assets/images/pharaoh_iron_mine_iso_1797848484998.jpg',
} as const;

export const BUILDING_ISO_ART: Partial<Record<BuildingId, string>> = {
  citadel: ASSETS.pharaohCitadel,
  barracks: ASSETS.pharaohBarracks,
  stables: ASSETS.pharaohStables,
  archery: ASSETS.pharaohArchery,
  academy: ASSETS.pharaohAcademy,
  siege: ASSETS.pharaohSiege,
  embassy: ASSETS.pharaohEmbassy,
  hospital: ASSETS.pharaohHospital,
  warehouse: ASSETS.pharaohWarehouse,
  farm: ASSETS.pharaohFarm,
  sawmill: ASSETS.pharaohSawmill,
  iron_mine: ASSETS.pharaohIronMine,
  gold_mine: ASSETS.pharaohGoldMine,
  wall: ASSETS.bldWall,
  watchtower: ASSETS.pharaohWatchtower,
};

/** Returns the visually evolved isometric architecture sprite for a building at its current level. */
export function getBuildingArtForLevel(id: BuildingId, level: number): string | undefined {
  if (id === 'citadel') {
    return ASSETS.pharaohCitadel;
  }
  if (id === 'watchtower') {
    return ASSETS.pharaohWatchtower;
  }
  if (id === 'wall') {
    if (level >= 6) return ASSETS.bldWallT3;
    return ASSETS.bldWall;
  }
  return BUILDING_ISO_ART[id];
}

export function getBuildingTier(level: number): 1 | 2 | 3 {
  if (level >= 6) return 3;
  if (level >= 3) return 2;
  return 1;
}

/** Returns the painted AAA isometric castle artwork matching a castle's level tier on the World Map. */
export function getCastleArtForLevel(level: number): string {
  if (level >= 7) return ASSETS.castleT3;
  if (level >= 4) return ASSETS.castleT2;
  return ASSETS.castleT1;
}

/** Returns the painted AAA isometric oasis/mine landmark artwork for a World Map resource node. */
export function getResourceNodeArt(type: ResourceKey): string {
  switch (type) {
    case 'food':
      return ASSETS.oasisWheat;
    case 'wood':
      return ASSETS.oasisWood;
    case 'iron':
      return ASSETS.mineIron;
    case 'gold':
      return ASSETS.mineGold;
  }
}

export const MONSTER_ISO_ART: Record<
  'scorpion' | 'raider' | 'golem' | 'ifrit' | 'mummy' | 'anubis',
  string
> = {
  scorpion: ASSETS.mobScorpion,
  raider: ASSETS.mobRaider,
  golem: ASSETS.mobGolem,
  ifrit: ASSETS.mobIfrit,
  mummy: ASSETS.mobMummy,
  anubis: ASSETS.mobAnubis,
};

export function getMonsterSpriteUrl(tile: MapTile): string {
  // Upgrade existing saved desert raider tiles cleanly to authentic Pharaonic Mummy/Anubis warriors
  if (tile.spriteKind === 'mummy' || tile.id.includes('nomad') || tile.id.includes('raider')) {
    return MONSTER_ISO_ART.mummy;
  }
  if (tile.spriteKind === 'anubis' || tile.id.includes('hyena') || tile.id.includes('mamluk')) {
    return MONSTER_ISO_ART.anubis;
  }
  if (tile.spriteKind) return MONSTER_ISO_ART[tile.spriteKind];
  if (tile.level >= 6) return ASSETS.mobIfrit;
  if (tile.level >= 4) return ASSETS.mobAnubis;
  if (tile.level >= 3) return ASSETS.mobGolem;
  if (tile.level === 2) return ASSETS.mobMummy;
  return ASSETS.mobScorpion;
}

export const BUILDING_ISO_FILTER: Partial<Record<BuildingId, string>> = {};

export const TROOP_CATEGORY_ART: Record<'infantry' | 'cavalry' | 'archer' | 'siege', string> = {
  infantry: ASSETS.unitInfantry,
  cavalry: ASSETS.unitCavalry,
  archer: ASSETS.unitArcher,
  siege: ASSETS.unitSiege,
};

/** Returns the tier-appropriate unit artwork showing progressive armor & weapon evolution. */
export function getTroopArtForTier(
  category: 'infantry' | 'cavalry' | 'archer' | 'siege',
  tier: number
): string {
  if (category === 'infantry') {
    if (tier >= 11) return ASSETS.infantryT11;
    if (tier >= 9) return ASSETS.infantryT9;
    if (tier >= 7) return ASSETS.infantryT7;
    if (tier >= 5) return ASSETS.infantryT5;
    if (tier >= 3) return ASSETS.infantryT3;
    return ASSETS.infantryT1;
  }
  return TROOP_CATEGORY_ART[category];
}

export const RESOURCE_META: Record<
  ResourceKey,
  { name: string; short: string; color: string; bg: string }
> = {
  food: { name: 'القمح', short: 'قمح', color: '#68d391', bg: 'rgba(46, 138, 92, 0.22)' },
  wood: { name: 'الخشب', short: 'خشب', color: '#d6a46c', bg: 'rgba(168, 108, 49, 0.22)' },
  iron: { name: 'الحديد', short: 'حديد', color: '#a3b8cc', bg: 'rgba(84, 110, 135, 0.22)' },
  gold: { name: 'الذهب', short: 'ذهب', color: '#f2cb72', bg: 'rgba(212, 166, 74, 0.22)' },
};

export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  citadel: {
    id: 'citadel',
    name: 'القلعة الملكية',
    shortDesc: 'قصر الفرعون وحرم الحكم الأسمى. ترقيته تفتح مستويات أعلى وحجم مسيرة أكبر.',
    kind: 'core',
    maxLevel: 20,
    baseCost: { food: 400, wood: 500, iron: 200, gold: 80 },
    baseTimeSec: 18,
    pos: CITY_PLOTS.citadel.pos,
    scale: 1.28,
  },
  barracks: {
    id: 'barracks',
    name: 'الثكنة',
    shortDesc: 'تدريب المشاة الأشداء لصد الفرسان وحماية الجبهة الأمامية.',
    kind: 'military',
    maxLevel: 20,
    baseCost: { food: 220, wood: 300, iron: 120, gold: 40 },
    baseTimeSec: 12,
    pos: CITY_PLOTS.barracks.pos,
  },
  siege: {
    id: 'siege',
    name: 'ورشة الحصار',
    shortDesc: 'تصنيع المجانيق والكباش الحديدية لاقتحام القلاع المحصّنة.',
    kind: 'military',
    maxLevel: 20,
    baseCost: { food: 300, wood: 480, iron: 260, gold: 60 },
    baseTimeSec: 16,
    pos: CITY_PLOTS.siege.pos,
  },
  stables: {
    id: 'stables',
    name: 'الإسطبل الملكي',
    shortDesc: 'تربية وتدريب العربات الحربية والفرسان للغارات الخاطفة وهزيمة الرماة.',
    kind: 'military',
    maxLevel: 20,
    baseCost: { food: 340, wood: 280, iron: 140, gold: 50 },
    baseTimeSec: 14,
    pos: CITY_PLOTS.stables.pos,
  },
  archery: {
    id: 'archery',
    name: 'ميدان الرماية',
    shortDesc: 'تدريب رماة السهام المهرة لإضعاف المشاة من مسافة بعيدة.',
    kind: 'military',
    maxLevel: 20,
    baseCost: { food: 260, wood: 360, iron: 150, gold: 45 },
    baseTimeSec: 14,
    pos: CITY_PLOTS.archery.pos,
  },
  academy: {
    id: 'academy',
    name: 'الأكاديمية',
    shortDesc: 'بيت الحياة لبحث التقنيات الاقتصادية والحربية والدفاعية لمضاعفة قوة المملكة.',
    kind: 'support',
    maxLevel: 20,
    baseCost: { food: 280, wood: 320, iron: 220, gold: 70 },
    baseTimeSec: 15,
    pos: CITY_PLOTS.academy.pos,
  },
  embassy: {
    id: 'embassy',
    name: 'سفارة التحالف',
    shortDesc: 'مقر تحالف أسود الشرق واستلام العطايا اليومية ودعم الإخوة.',
    kind: 'support',
    maxLevel: 20,
    baseCost: { food: 200, wood: 260, iron: 120, gold: 50 },
    baseTimeSec: 12,
    pos: CITY_PLOTS.embassy.pos,
  },
  hospital: {
    id: 'hospital',
    name: 'المستشفى',
    shortDesc: 'علاج الجرحى العائدين من المعارك وإنقاذهم من الهلاك.',
    kind: 'support',
    maxLevel: 20,
    baseCost: { food: 260, wood: 220, iron: 140, gold: 40 },
    baseTimeSec: 12,
    pos: CITY_PLOTS.hospital.pos,
  },
  warehouse: {
    id: 'warehouse',
    name: 'المخزن',
    shortDesc: 'تأمين مواردك من النهب وتوسيع طاقة الحفظ الاحتياطي.',
    kind: 'support',
    maxLevel: 20,
    baseCost: { food: 180, wood: 260, iron: 130, gold: 30 },
    baseTimeSec: 10,
    pos: CITY_PLOTS.warehouse.pos,
  },
  farm: {
    id: 'farm',
    name: 'المزرعة',
    shortDesc: 'إنتاج القمح عبر قنوات النيل لإطعام الجيوش وتغطية تكاليف الترقية.',
    kind: 'resource',
    resourceProduced: 'food',
    maxLevel: 20,
    baseCost: { food: 90, wood: 160, iron: 60, gold: 15 },
    baseTimeSec: 8,
    pos: CITY_PLOTS.farm.pos,
  },
  sawmill: {
    id: 'sawmill',
    name: 'المنشرة',
    shortDesc: 'توفير الخشب اللازم لتوسيع المباني وصناعة آلات الحصار.',
    kind: 'resource',
    resourceProduced: 'wood',
    maxLevel: 20,
    baseCost: { food: 140, wood: 100, iron: 60, gold: 15 },
    baseTimeSec: 8,
    pos: CITY_PLOTS.sawmill.pos,
  },
  iron_mine: {
    id: 'iron_mine',
    name: 'منجم الحديد',
    shortDesc: 'استخراج الحديد من الجبال الشرقية لصناعة الدروع والسيوف.',
    kind: 'resource',
    resourceProduced: 'iron',
    maxLevel: 20,
    baseCost: { food: 180, wood: 200, iron: 90, gold: 25 },
    baseTimeSec: 10,
    pos: CITY_PLOTS.iron_mine.pos,
  },
  gold_mine: {
    id: 'gold_mine',
    name: 'منجم الذهب',
    shortDesc: 'تعدين الذهب الفرعوني لترقية الأمراء وإنهاء الطوابير فوراً.',
    kind: 'resource',
    resourceProduced: 'gold',
    maxLevel: 20,
    baseCost: { food: 220, wood: 240, iron: 160, gold: 30 },
    baseTimeSec: 12,
    pos: CITY_PLOTS.gold_mine.pos,
  },
  wall: {
    id: 'wall',
    name: 'السور الملكي',
    shortDesc: 'البوابة الصرحية المحصّنة وحامية المدينة الخارجية ضد الغزاة والحصار.',
    kind: 'support',
    maxLevel: 20,
    baseCost: { food: 240, wood: 380, iron: 260, gold: 45 },
    baseTimeSec: 14,
    pos: CITY_PLOTS.wall.pos,
  },
  watchtower: {
    id: 'watchtower',
    name: 'برج المراقبة',
    shortDesc: 'رصد الغارات القادمة وكشف تشكيلات العدو مبكراً وتعزيز مدى الرماة المدافعين.',
    kind: 'support',
    maxLevel: 20,
    baseCost: { food: 180, wood: 300, iron: 210, gold: 40 },
    baseTimeSec: 12,
    pos: CITY_PLOTS.watchtower.pos,
  },
};

export const BUILDING_LIST = Object.values(BUILDINGS);

const TROOP_TIER_REQ_LEVELS = [1, 3, 5, 7, 9, 11, 13, 15, 17, 18, 19, 20];

const TROOP_CATEGORY_NAMES_BY_TIER: Record<'infantry' | 'cavalry' | 'archer' | 'siege', string[]> = {
  infantry: [
    'جندي النيل',
    'حارس الدرع الخشبي',
    'حرس منفيس',
    'رماح طيبة',
    'مدجاي الصحراء',
    'حرس المعبد',
    'فيلق الكرنك',
    'نخبة أوزوريس',
    'حراس الفرعون',
    'كتيبة شمس رع',
    'سادة حورس',
    'الحرس الإمبراطوري المقدس',
  ],
  cavalry: [
    'خيّال الدلتا',
    'فارس سقارة',
    'عربة القصب',
    'فرسان النيل',
    'عربة البرونز',
    'فرسان طيبة',
    'رماحة الواحة',
    'فرسان الكرنك',
    'عربة شمس رع',
    'خالدُو العاصفة',
    'فرسان حورس الذهبيون',
    'العربة الملكية العظمى',
  ],
  archer: [
    'رامي البردي',
    'قناص البوابة',
    'رامي طيبة',
    'رماة الدلتا',
    'سهام اللازورد',
    'قناصة المعبد',
    'رماة النيل الذهبي',
    'حرس الأبراج الملكية',
    'رماة لهب رع',
    'قناصة الفجر المقدس',
    'رماة حورس',
    'الرماة الإمبراطوريون',
  ],
  siege: [
    'كبش الخشب',
    'مدكّ الحجر',
    'منجنيق سقارة',
    'برج الاقتحام',
    'مدكّ البوابات البرونزي',
    'منجنيق طيبة',
    'قاذفة لهب رع',
    'برج الكرنك المصفّح',
    'منجنيق الشمس الذهبية',
    'عملاق حصار أنوبيس',
    'هادم الأسوار الصرحي',
    'آلة الحرب الإمبراطورية',
  ],
};

function buildAllTroops(): Record<TroopId, TroopDef> {
  const result = {} as Record<TroopId, TroopDef>;
  const specs: {
    cat: 'infantry' | 'cavalry' | 'archer' | 'siege';
    buildingId: 'barracks' | 'stables' | 'archery' | 'siege';
    atk: number;
    def: number;
    hp: number;
    load: number;
    speed: number;
    power: number;
    time: number;
    food: number;
    wood: number;
    iron: number;
    gold: number;
  }[] = [
    { cat: 'infantry', buildingId: 'barracks', atk: 12, def: 16, hp: 34, load: 14, speed: 9, power: 4, time: 0.45, food: 25, wood: 15, iron: 8, gold: 1 },
    { cat: 'cavalry', buildingId: 'stables', atk: 18, def: 12, hp: 30, load: 16, speed: 18, power: 5, time: 0.55, food: 35, wood: 18, iron: 12, gold: 2 },
    { cat: 'archer', buildingId: 'archery', atk: 20, def: 10, hp: 24, load: 12, speed: 11, power: 5, time: 0.5, food: 22, wood: 32, iron: 10, gold: 2 },
    { cat: 'siege', buildingId: 'siege', atk: 28, def: 14, hp: 50, load: 38, speed: 7, power: 7, time: 0.9, food: 35, wood: 55, iron: 30, gold: 4 },
  ];

  for (const s of specs) {
    for (let tier = 1; tier <= 12; tier++) {
      const id = `${s.cat}_t${tier}` as TroopId;
      const mult = Math.pow(1.42, tier - 1);
      const costMult = Math.pow(1.38, tier - 1);
      result[id] = {
        id,
        category: s.cat,
        tier,
        name: TROOP_CATEGORY_NAMES_BY_TIER[s.cat][tier - 1],
        buildingId: s.buildingId,
        reqBuildingLevel: TROOP_TIER_REQ_LEVELS[tier - 1],
        attack: Math.round(s.atk * mult),
        defense: Math.round(s.def * mult),
        hp: Math.round(s.hp * mult),
        load: Math.round(s.load * Math.pow(1.18, tier - 1)),
        speed: s.speed + Math.floor((tier - 1) * 0.7),
        power: Math.round(s.power * Math.pow(1.46, tier - 1)),
        trainTimeSec: Number((s.time * Math.pow(1.22, tier - 1)).toFixed(2)),
        cost: {
          food: Math.round(s.food * costMult),
          wood: Math.round(s.wood * costMult),
          iron: Math.round(s.iron * costMult),
          gold: Math.round(s.gold * Math.pow(1.42, tier - 1)),
        },
      };
    }
  }
  return result;
}

export const TROOPS: Record<TroopId, TroopDef> = buildAllTroops();

export const TROOP_LIST = Object.values(TROOPS);

export const TROOP_CATEGORY_NAMES: Record<string, string> = {
  infantry: 'المشاة',
  cavalry: 'الفرسان',
  archer: 'الرماة',
  siege: 'الحصار',
};

export const TECHS: Record<TechId, TechDef> = {
  econ_food: {
    id: 'econ_food',
    branch: 'economy',
    name: 'قنوات الري',
    desc: 'يزيد إنتاج المزارع من القمح بنسبة ثابتة في كل مستوى.',
    bonusPerLevel: '+15% إنتاج القمح',
    maxLevel: 10,
    reqAcademyLevel: 1,
    baseCost: { food: 220, wood: 260, iron: 120, gold: 40 },
    baseTimeSec: 12,
  },
  econ_wood: {
    id: 'econ_wood',
    branch: 'economy',
    name: 'مناشير الفولاذ',
    desc: 'يرفع إنتاج المناشر من الخشب ومناجم الحديد والذهب.',
    bonusPerLevel: '+15% إنتاج الموارد',
    maxLevel: 10,
    reqAcademyLevel: 2,
    baseCost: { food: 260, wood: 300, iron: 160, gold: 55 },
    baseTimeSec: 15,
  },
  econ_gather: {
    id: 'econ_gather',
    branch: 'economy',
    name: 'قوافل الإمداد',
    desc: 'يسرّع جمع الموارد من خريطة المملكة ويرفع سعة الحمل.',
    bonusPerLevel: '+18% سرعة وحمل الجمع',
    maxLevel: 10,
    reqAcademyLevel: 2,
    baseCost: { food: 280, wood: 280, iron: 180, gold: 60 },
    baseTimeSec: 16,
  },
  mil_attack: {
    id: 'mil_attack',
    branch: 'military',
    name: 'السيوف الدمشقية',
    desc: 'يضاعف قوة هجوم جميع القوات في الهجوم والدفاع.',
    bonusPerLevel: '+10% هجوم الجيش',
    maxLevel: 10,
    reqAcademyLevel: 1,
    baseCost: { food: 300, wood: 280, iron: 260, gold: 70 },
    baseTimeSec: 16,
  },
  mil_defense: {
    id: 'mil_defense',
    branch: 'military',
    name: 'الدروع المصفّحة',
    desc: 'يزيد صلابة ودفاع وصحة جميع وحدات جيشك.',
    bonusPerLevel: '+10% دفاع الجيش',
    maxLevel: 10,
    reqAcademyLevel: 2,
    baseCost: { food: 300, wood: 300, iron: 280, gold: 75 },
    baseTimeSec: 18,
  },
  mil_march: {
    id: 'mil_march',
    branch: 'military',
    name: 'خرائط الصحراء',
    desc: 'يرفع سرعة تحرك الجيوش نحو الأهداف والمناجم.',
    bonusPerLevel: '+14% سرعة المسيرة',
    maxLevel: 10,
    reqAcademyLevel: 3,
    baseCost: { food: 340, wood: 320, iron: 220, gold: 80 },
    baseTimeSec: 18,
  },
  def_hospital: {
    id: 'def_hospital',
    branch: 'defense',
    name: 'الطب الملكي',
    desc: 'يرفع نسبة الجنود الجرحى القابلين للعلاج بدل فقدانهم.',
    bonusPerLevel: '+5% إنقاذ الجرحى',
    maxLevel: 10,
    reqAcademyLevel: 1,
    baseCost: { food: 260, wood: 220, iron: 160, gold: 50 },
    baseTimeSec: 14,
  },
  def_wall: {
    id: 'def_wall',
    branch: 'defense',
    name: 'تحصين الأبراج',
    desc: 'يعزز دفاع القلعة عند صد الغارات المعادية.',
    bonusPerLevel: '+12% دفاع القلعة',
    maxLevel: 10,
    reqAcademyLevel: 2,
    baseCost: { food: 240, wood: 360, iron: 240, gold: 60 },
    baseTimeSec: 15,
  },
  def_capacity: {
    id: 'def_capacity',
    branch: 'defense',
    name: 'تنظيم الصفوف',
    desc: 'يرفع الحد الأقصى لعدد الجنود في كل مسيرة عسكرية.',
    bonusPerLevel: '+60 جندي لكل مسيرة',
    maxLevel: 10,
    reqAcademyLevel: 3,
    baseCost: { food: 380, wood: 340, iron: 260, gold: 90 },
    baseTimeSec: 20,
  },
};

export const TECH_LIST = Object.values(TECHS);

export const HEROES: Record<HeroId, HeroDef> = {
  tariq: {
    id: 'tariq',
    name: 'الأمير أحمس',
    title: 'محرر طيبة',
    specialty: 'infantry',
    portrait: ASSETS.heroTariq,
    accentColor: '#d4a64a',
    unlockCitadelLevel: 1,
    baseAttackBonus: 14,
    baseDefenseBonus: 18,
    baseMarchBonus: 10,
    baseLoadBonus: 15,
    bio: 'أمير شجاع يحمل سيف الخوبش ودرع حورس ليقود مشاة طيبة بصلابة لا تنكسر في قلب المعركة.',
  },
  layla: {
    id: 'layla',
    name: 'الأميرة حتشبسوت',
    title: 'سيدة السهام',
    specialty: 'archer',
    portrait: ASSETS.heroLayla,
    accentColor: '#2dd4bf',
    unlockCitadelLevel: 2,
    baseAttackBonus: 20,
    baseDefenseBonus: 10,
    baseMarchBonus: 16,
    baseLoadBonus: 24,
    bio: 'أميرة النيل الذكية وسيدة الرماة والقوافل السريعة، تصيب أهدافها بدقة من شرفات القصر الذهبي.',
  },
  khalid: {
    id: 'khalid',
    name: 'الأمير تحتمس',
    title: 'سيد العربات',
    specialty: 'cavalry',
    portrait: ASSETS.heroKhalid,
    accentColor: '#f59e0b',
    unlockCitadelLevel: 4,
    baseAttackBonus: 26,
    baseDefenseBonus: 14,
    baseMarchBonus: 24,
    baseLoadBonus: 12,
    bio: 'قائد العربات الحربية المظفّرة بتاج الخبرش الأزرق، يكتسح صفوف الأعداء بسرعة خاطفة.',
  },
  youssef: {
    id: 'youssef',
    name: 'الأمير إمحوتب',
    title: 'مهندس الحصار',
    specialty: 'siege',
    portrait: ASSETS.heroYoussef,
    accentColor: '#f97316',
    unlockCitadelLevel: 6,
    baseAttackBonus: 32,
    baseDefenseBonus: 20,
    baseMarchBonus: 14,
    baseLoadBonus: 32,
    bio: 'المهندس الملكي العبقري ومخترع آلات الحصار الثقيلة، يحطم الأسوار الصرحية بخطط دقيقة ونيران مقدسة.',
  },
  nefertari: {
    id: 'nefertari',
    name: 'الأميرة نفرتاري',
    title: 'شمس طيبة',
    specialty: 'archer',
    portrait: ASSETS.heroNefertari,
    accentColor: '#fde047',
    unlockCitadelLevel: 9,
    baseAttackBonus: 36,
    baseDefenseBonus: 22,
    baseMarchBonus: 26,
    baseLoadBonus: 34,
    bio: 'ملكة السهام الذهبية وحاكمة الكرنك، تضاعف قوة الرماة بسهام الشمس المتوهجة وسرعة الإمداد الملكي.',
  },
  ramses: {
    id: 'ramses',
    name: 'فرعون رمسيس',
    title: 'حامي العرش الذهبي',
    specialty: 'cavalry',
    portrait: ASSETS.heroRamses,
    accentColor: '#38bdf8',
    unlockCitadelLevel: 12,
    baseAttackBonus: 44,
    baseDefenseBonus: 28,
    baseMarchBonus: 30,
    baseLoadBonus: 28,
    bio: 'الفرعون الأعظم ذو التاج المزدوج، يقود الحملات الملكية الكبرى بعربات الإلكتروم لانتصار مصر الأبدي.',
  },
};

export const HERO_LIST = Object.values(HEROES);

export const MAX_MARCH_SLOTS = 6;

export const ITEMS: Record<ItemId, ItemDef> = {
  speed_10s: {
    id: 'speed_10s',
    name: 'لفافة تسريع (10ث)',
    desc: 'تقلّص مدة البناء أو البحث أو التدريب أو المسيرة بمقدار 10 ثوانٍ.',
    kind: 'speedup',
    value: 10,
    goldPrice: 12,
  },
  speed_30s: {
    id: 'speed_30s',
    name: 'لفافة تسريع (30ث)',
    desc: 'تقلّص المؤقت النشط بمقدار 30 ثانية فوراً.',
    kind: 'speedup',
    value: 30,
    goldPrice: 30,
  },
  speed_2m: {
    id: 'speed_2m',
    name: 'لفافة تسريع ملكية (2د)',
    desc: 'تقلّص المؤقت النشط بمقدار دقيقتين كاملتين.',
    kind: 'speedup',
    value: 120,
    goldPrice: 80,
  },
  pack_food: {
    id: 'pack_food',
    name: 'حزمة قمح (1,200)',
    desc: 'تضيف 1,200 من القمح إلى خزائن قلعتك مباشرة.',
    kind: 'resource',
    resourceKey: 'food',
    value: 1200,
    goldPrice: 20,
  },
  pack_wood: {
    id: 'pack_wood',
    name: 'حزمة خشب (1,200)',
    desc: 'تضيف 1,200 من الخشب إلى خزائن قلعتك مباشرة.',
    kind: 'resource',
    resourceKey: 'wood',
    value: 1200,
    goldPrice: 20,
  },
  pack_iron: {
    id: 'pack_iron',
    name: 'حزمة حديد (800)',
    desc: 'تضيف 800 من الحديد إلى خزائن قلعتك مباشرة.',
    kind: 'resource',
    resourceKey: 'iron',
    value: 800,
    goldPrice: 25,
  },
  pack_gold: {
    id: 'pack_gold',
    name: 'صندوق دنانير (250)',
    desc: 'يضيف 250 من الذهب إلى خزينة السلطان.',
    kind: 'resource',
    resourceKey: 'gold',
    value: 250,
    goldPrice: 0,
  },
  shield_10m: {
    id: 'shield_10m',
    name: 'درع السلام (10 دقائق)',
    desc: 'يحمي قلعتك من غارات الأعداء لمدة 10 دقائق.',
    kind: 'shield',
    value: 600,
    goldPrice: 45,
  },
  teleport_scroll: {
    id: 'teleport_scroll',
    name: 'لفافة النقل الملكي',
    desc: 'تنقل قلعتك فوراً إلى أي إحداثيات استراتيجية على خريطة المملكة.',
    kind: 'teleport',
    value: 1,
    goldPrice: 60,
  },
};

export const ITEM_LIST = Object.values(ITEMS);

export const THRONE_CENTER = { x: 500, y: 500 };
export const PLAYER_TILE_POS = { x: 205, y: 795 };
export const WORLD_CHUNK_SIZE = 100; // 10x10 = 100 multiplayer-ready spatial chunks across 1000x1000 kingdom
export const ALLIANCE_TERRITORY = {
  name: 'أرض تحالف أسود الشرق',
  cx: PLAYER_TILE_POS.x,
  cy: PLAYER_TILE_POS.y,
  radius: 38,
  bonusLabel: '+10% دفاع التحالف',
};

/** Darkened Forbidden Land surrounding the Legendary Throne that slows all marches (like Revenge of Sultans) */
export const THRONE_SLOW_ZONE = {
  name: 'الأرض المحظورة حول العرش',
  radius: 175,
  speedMultiplier: 0.45, // Marches move at 45% speed inside (~2.2× slower)
  penaltyLabel: '×2.2 أبطأ',
};

/** Concentric map progression zones measured by Euclidean distance from the Legendary Throne (500, 500) */
export const WORLD_ZONES = [
  {
    id: 'inner',
    name: 'الحرم الملكي',
    label: 'الحرم الملكي · موارد م5–7 · زعماء م7–9',
    radius: 185,
  },
  {
    id: 'middle',
    name: 'نطاق الأمراء',
    label: 'نطاق الأمراء · موارد م3–4 · وحوش م4–6',
    radius: 330,
  },
  {
    id: 'outer',
    name: 'أطراف المملكة',
    label: 'أطراف المملكة · موارد م1–2 · وحوش م1–3',
    radius: 460,
  },
] as const;

export function createInitialMapTiles(): MapTile[] {
  return [
    // ── Player Starting Citadel (Outer SW Frontier, surrounded by fair starter targets) ──
    {
      id: 'player_citadel',
      type: 'PLAYER',
      name: 'قلعتك',
      level: 1,
      x: PLAYER_TILE_POS.x,
      y: PLAYER_TILE_POS.y,
    },

    // ── THE LEGENDARY THRONE — EXACT CENTER OF THE EXPANDED KINGDOM (500, 500) ──
    {
      id: 'sultan_throne',
      type: 'THRONE',
      name: 'العرش الأسطوري',
      level: 10,
      x: THRONE_CENTER.x,
      y: THRONE_CENTER.y,
      ownerName: 'الحرس الإمبراطوري',
      garrison: {
        infantry_t3: 240,
        cavalry_t3: 180,
        archer_t3: 200,
        siege_t2: 80,
      },
      loot: { food: 26000, wood: 26000, iron: 18000, gold: 8000 },
      xpReward: 2200,
      power: 16500,
    },

    // ════════════════════════════════════════════════════════════════
    // ZONE 1: OUTER DESERT FRONTIER (dist ≈ 340..450) — Lv 1–3
    // ════════════════════════════════════════════════════════════════
    // Starter Monsters around Player Citadel & Outer Edges
    {
      id: 'm_scorp_1',
      type: 'MONSTER',
      spriteKind: 'scorpion',
      name: 'عقرب الرمال',
      level: 1,
      x: 132,
      y: 724,
      garrison: { infantry_t1: 18 },
      loot: { food: 450, wood: 380, iron: 200, gold: 55 },
      xpReward: 68,
      power: 72,
    },
    {
      id: 'm_raider_1',
      type: 'MONSTER',
      spriteKind: 'mummy',
      name: 'مومياء القافلة',
      level: 1,
      x: 292,
      y: 842,
      garrison: { infantry_t1: 14, archer_t1: 10 },
      loot: { food: 490, wood: 410, iron: 230, gold: 65 },
      xpReward: 78,
      power: 106,
    },
    {
      id: 'm_scorp_1b',
      type: 'MONSTER',
      spriteKind: 'scorpion',
      name: 'عقرب الوادي',
      level: 1,
      x: 152,
      y: 882,
      garrison: { infantry_t1: 20 },
      loot: { food: 480, wood: 400, iron: 220, gold: 60 },
      xpReward: 72,
      power: 80,
    },
    {
      id: 'm_hyena_2',
      type: 'MONSTER',
      spriteKind: 'anubis',
      name: 'حارس أنوبيس',
      level: 2,
      x: 112,
      y: 604,
      garrison: { cavalry_t1: 28, infantry_t1: 16 },
      loot: { food: 820, wood: 650, iron: 390, gold: 105 },
      xpReward: 125,
      power: 204,
    },
    {
      id: 'm_nomad_2',
      type: 'MONSTER',
      spriteKind: 'mummy',
      name: 'مومياء السراب',
      level: 2,
      x: 422,
      y: 896,
      garrison: { infantry_t1: 30, archer_t1: 22 },
      loot: { food: 880, wood: 720, iron: 430, gold: 118 },
      xpReward: 140,
      power: 230,
    },
    {
      id: 'm_scorp_2',
      type: 'MONSTER',
      spriteKind: 'scorpion',
      name: 'أم العقارب',
      level: 2,
      x: 846,
      y: 232,
      garrison: { infantry_t1: 36, cavalry_t1: 18 },
      loot: { food: 920, wood: 780, iron: 460, gold: 130 },
      xpReward: 150,
      power: 234,
    },
    {
      id: 'm_golem_3',
      type: 'MONSTER',
      spriteKind: 'golem',
      name: 'عملاق الصخر',
      level: 3,
      x: 148,
      y: 342,
      garrison: { infantry_t2: 34, siege_t1: 12 },
      loot: { food: 1450, wood: 1250, iron: 780, gold: 210 },
      xpReward: 225,
      power: 356,
    },
    {
      id: 'm_golem_3b',
      type: 'MONSTER',
      spriteKind: 'golem',
      name: 'حارس الجرف',
      level: 3,
      x: 882,
      y: 678,
      garrison: { infantry_t2: 38, archer_t1: 24 },
      loot: { food: 1550, wood: 1320, iron: 820, gold: 230 },
      xpReward: 240,
      power: 424,
    },

    // Outer Resource Oases (Lv 1–2)
    {
      id: 'r_food_1',
      type: 'RESOURCE',
      name: 'واحة القمح',
      level: 1,
      x: 128,
      y: 786,
      resourceType: 'food',
      resourceRemaining: 4200,
    },
    {
      id: 'r_wood_1',
      type: 'RESOURCE',
      name: 'غابة النخيل',
      level: 1,
      x: 268,
      y: 734,
      resourceType: 'wood',
      resourceRemaining: 4200,
    },
    {
      id: 'r_iron_1',
      type: 'RESOURCE',
      name: 'وادي الحديد',
      level: 2,
      x: 218,
      y: 902,
      resourceType: 'iron',
      resourceRemaining: 3600,
    },
    {
      id: 'r_gold_1',
      type: 'RESOURCE',
      name: 'منجم الكهرمان',
      level: 2,
      x: 102,
      y: 506,
      resourceType: 'gold',
      resourceRemaining: 1650,
    },
    {
      id: 'r_food_1b',
      type: 'RESOURCE',
      name: 'مزارع الدلتا',
      level: 1,
      x: 492,
      y: 112,
      resourceType: 'food',
      resourceRemaining: 4500,
    },
    {
      id: 'r_wood_1b',
      type: 'RESOURCE',
      name: 'واحة الأرز',
      level: 2,
      x: 888,
      y: 446,
      resourceType: 'wood',
      resourceRemaining: 4800,
    },
    {
      id: 'r_iron_1b',
      type: 'RESOURCE',
      name: 'تلال النحاس',
      level: 2,
      x: 782,
      y: 842,
      resourceType: 'iron',
      resourceRemaining: 4200,
    },
    {
      id: 'r_gold_1b',
      type: 'RESOURCE',
      name: 'تلال الرمال الذهبية',
      level: 2,
      x: 248,
      y: 196,
      resourceType: 'gold',
      resourceRemaining: 1900,
    },

    // Outer Rival Castles (Lv 2–3)
    {
      id: 'c_rival_1',
      type: 'ENEMY_CASTLE',
      name: 'قلعة الرمل',
      level: 2,
      x: 342,
      y: 912,
      ownerName: 'الوالي جسّار',
      garrison: { infantry_t1: 55, archer_t1: 40, cavalry_t1: 25 },
      loot: { food: 1950, wood: 1750, iron: 1050, gold: 280 },
      xpReward: 280,
      power: 545,
    },
    {
      id: 'c_rival_1b',
      type: 'ENEMY_CASTLE',
      name: 'مرصد الغرب',
      level: 3,
      x: 118,
      y: 236,
      ownerName: 'الوالي قاسم',
      garrison: { infantry_t1: 72, archer_t1: 50, cavalry_t2: 18 },
      loot: { food: 2650, wood: 2300, iron: 1450, gold: 390 },
      xpReward: 360,
      power: 880,
    },

    // ════════════════════════════════════════════════════════════════
    // ZONE 2: MIDDLE DYNASTY RING (dist ≈ 200..320) — Lv 3–6
    // ════════════════════════════════════════════════════════════════
    // Mid-Tier Monsters & Bosses
    {
      id: 'm_mamluk_4',
      type: 'MONSTER',
      spriteKind: 'raider',
      name: 'مماليك السراب',
      level: 4,
      x: 318,
      y: 654,
      garrison: { cavalry_t2: 52, archer_t2: 28 },
      loot: { food: 2250, wood: 1850, iron: 1250, gold: 320 },
      xpReward: 340,
      power: 800,
    },
    {
      id: 'm_scorp_4',
      type: 'MONSTER',
      spriteKind: 'scorpion',
      name: 'ملك العقارب الأسود',
      level: 4,
      x: 688,
      y: 668,
      garrison: { infantry_t2: 60, cavalry_t2: 32 },
      loot: { food: 2450, wood: 2050, iron: 1400, gold: 360 },
      xpReward: 380,
      power: 800,
      isBoss: true,
    },
    {
      id: 'm_ifrit_5',
      type: 'MONSTER',
      spriteKind: 'ifrit',
      name: 'حارس العاصفة',
      level: 5,
      x: 274,
      y: 388,
      garrison: { infantry_t2: 75, cavalry_t2: 45, archer_t2: 40 },
      loot: { food: 3600, wood: 3100, iron: 2100, gold: 520 },
      xpReward: 510,
      power: 1450,
    },
    {
      id: 'm_anubis_5',
      type: 'MONSTER',
      spriteKind: 'anubis',
      name: 'قائد أنوبيس المظلم',
      level: 5,
      x: 738,
      y: 368,
      garrison: { infantry_t2: 80, cavalry_t2: 48, archer_t2: 42 },
      loot: { food: 3900, wood: 3350, iron: 2300, gold: 580 },
      xpReward: 560,
      power: 1620,
    },
    {
      id: 'm_guardian_6',
      type: 'MONSTER',
      spriteKind: 'golem',
      name: 'عملاق اللازورد',
      level: 6,
      x: 520,
      y: 236,
      garrison: { infantry_t3: 55, cavalry_t3: 38, archer_t3: 42 },
      loot: { food: 5200, wood: 4500, iron: 3100, gold: 820 },
      xpReward: 740,
      power: 2480,
      isBoss: true,
    },
    {
      id: 'm_mummy_6',
      type: 'MONSTER',
      spriteKind: 'mummy',
      name: 'فرعون الرماد',
      level: 6,
      x: 504,
      y: 774,
      garrison: { infantry_t3: 58, cavalry_t3: 40, archer_t3: 45 },
      loot: { food: 5500, wood: 4700, iron: 3300, gold: 880 },
      xpReward: 780,
      power: 2620,
      isBoss: true,
    },

    // Mid-Tier Resource Oases (Lv 3–4)
    {
      id: 'r_food_2',
      type: 'RESOURCE',
      name: 'بستان السلطان',
      level: 3,
      x: 342,
      y: 304,
      resourceType: 'food',
      resourceRemaining: 8400,
    },
    {
      id: 'r_wood_2',
      type: 'RESOURCE',
      name: 'أرز الجبل',
      level: 3,
      x: 696,
      y: 288,
      resourceType: 'wood',
      resourceRemaining: 8200,
    },
    {
      id: 'r_iron_2',
      type: 'RESOURCE',
      name: 'جبل الفولاذ',
      level: 3,
      x: 248,
      y: 528,
      resourceType: 'iron',
      resourceRemaining: 7200,
    },
    {
      id: 'r_gold_2',
      type: 'RESOURCE',
      name: 'عرق الذهب',
      level: 4,
      x: 768,
      y: 522,
      resourceType: 'gold',
      resourceRemaining: 3600,
    },
    {
      id: 'r_food_3',
      type: 'RESOURCE',
      name: 'سهول الفجر',
      level: 4,
      x: 626,
      y: 768,
      resourceType: 'food',
      resourceRemaining: 10500,
    },
    {
      id: 'r_wood_3',
      type: 'RESOURCE',
      name: 'غابة الملوك',
      level: 4,
      x: 392,
      y: 742,
      resourceType: 'wood',
      resourceRemaining: 10200,
    },

    // Middle Ring Rival Castles (Lv 4–6)
    {
      id: 'c_rival_2',
      type: 'ENEMY_CASTLE',
      name: 'حصن السحاب',
      level: 4,
      x: 786,
      y: 662,
      ownerName: 'الأمير مروان',
      garrison: { infantry_t2: 65, archer_t2: 50, cavalry_t2: 45, siege_t1: 18 },
      loot: { food: 3500, wood: 3000, iron: 1950, gold: 520 },
      xpReward: 490,
      power: 1596,
    },
    {
      id: 'c_rival_5',
      type: 'ENEMY_CASTLE',
      name: 'عرين العقاب',
      level: 5,
      x: 664,
      y: 192,
      ownerName: 'القائد شاهين',
      garrison: { infantry_t2: 95, cavalry_t3: 30, archer_t2: 65, siege_t1: 20 },
      loot: { food: 4800, wood: 4300, iron: 2800, gold: 760 },
      xpReward: 680,
      power: 2290,
    },
    {
      id: 'c_rival_3',
      type: 'ENEMY_CASTLE',
      name: 'قلعة النار',
      level: 6,
      x: 282,
      y: 256,
      ownerName: 'السلطان برهان',
      garrison: { infantry_t3: 50, cavalry_t3: 40, archer_t3: 45, siege_t2: 24 },
      loot: { food: 6200, wood: 5600, iron: 3900, gold: 1050 },
      xpReward: 860,
      power: 2836,
    },

    // ════════════════════════════════════════════════════════════════
    // ZONE 3: INNER ROYAL SANCTUM (dist ≈ 95..175 around 500,500) — Lv 5–9!
    // ════════════════════════════════════════════════════════════════
    // Elite Guardians of the Throne (Lv 7–9 Bosses)
    {
      id: 'm_ifrit_7',
      type: 'MONSTER',
      spriteKind: 'ifrit',
      name: 'عفريت اللهب',
      level: 7,
      x: 378,
      y: 468,
      garrison: { infantry_t3: 75, cavalry_t3: 55, archer_t3: 60 },
      loot: { food: 6800, wood: 6200, iron: 4200, gold: 1150 },
      xpReward: 950,
      power: 3500,
      isBoss: true,
    },
    {
      id: 'm_anubis_8',
      type: 'MONSTER',
      spriteKind: 'anubis',
      name: 'حارس العرش الذهبي',
      level: 8,
      x: 626,
      y: 472,
      garrison: { infantry_t3: 95, cavalry_t3: 70, archer_t3: 78, siege_t2: 24 },
      loot: { food: 9200, wood: 8400, iron: 5800, gold: 1750 },
      xpReward: 1180,
      power: 4750,
      isBoss: true,
    },
    {
      id: 'm_ifrit_9',
      type: 'MONSTER',
      spriteKind: 'ifrit',
      name: 'سلطان الجحيم',
      level: 9,
      x: 500,
      y: 632,
      garrison: { infantry_t3: 115, cavalry_t3: 90, archer_t3: 95, siege_t2: 40 },
      loot: { food: 12000, wood: 11000, iron: 8000, gold: 2400 },
      xpReward: 1400,
      power: 6100,
      isBoss: true,
    },
    {
      id: 'm_golem_8',
      type: 'MONSTER',
      spriteKind: 'golem',
      name: 'تمثال الكرنك الحامي',
      level: 8,
      x: 500,
      y: 368,
      garrison: { infantry_t3: 98, cavalry_t3: 72, archer_t3: 80, siege_t2: 28 },
      loot: { food: 9800, wood: 8900, iron: 6200, gold: 1850 },
      xpReward: 1240,
      power: 4950,
      isBoss: true,
    },

    // Legendary Inner-Sanctum Resource Oases (Lv 5–7 — richest yields right beside the Throne!)
    {
      id: 'r_gold_3',
      type: 'RESOURCE',
      name: 'كنز القافلة الملكي',
      level: 7,
      x: 422,
      y: 558,
      resourceType: 'gold',
      resourceRemaining: 10500,
    },
    {
      id: 'r_gold_4',
      type: 'RESOURCE',
      name: 'عرق الفرعون الذهبي',
      level: 7,
      x: 582,
      y: 562,
      resourceType: 'gold',
      resourceRemaining: 11200,
    },
    {
      id: 'r_iron_3',
      type: 'RESOURCE',
      name: 'مناجم العرش الحديدية',
      level: 6,
      x: 416,
      y: 406,
      resourceType: 'iron',
      resourceRemaining: 16500,
    },
    {
      id: 'r_food_4',
      type: 'RESOURCE',
      name: 'جنان النيل المقدسة',
      level: 6,
      x: 588,
      y: 408,
      resourceType: 'food',
      resourceRemaining: 22000,
    },
    {
      id: 'r_wood_4',
      type: 'RESOURCE',
      name: 'بساتين الأرز الملكية',
      level: 5,
      x: 368,
      y: 558,
      resourceType: 'wood',
      resourceRemaining: 16000,
    },
    {
      id: 'r_iron_4',
      type: 'RESOURCE',
      name: 'محاجر الصوان الأعظم',
      level: 6,
      x: 642,
      y: 554,
      resourceType: 'iron',
      resourceRemaining: 17500,
    },

    // Inner-Sanctum Imperial Guard Castles (Lv 7–8)
    {
      id: 'c_rival_4',
      type: 'ENEMY_CASTLE',
      name: 'بوابة الشرق الملكية',
      level: 7,
      x: 662,
      y: 382,
      ownerName: 'السلطان قيصر',
      garrison: { infantry_t3: 85, cavalry_t3: 65, archer_t3: 70, siege_t2: 35 },
      loot: { food: 8400, wood: 7800, iron: 5200, gold: 1500 },
      xpReward: 1150,
      power: 4550,
    },
    {
      id: 'c_rival_6',
      type: 'ENEMY_CASTLE',
      name: 'معقل الغسق الإمبراطوري',
      level: 8,
      x: 342,
      y: 618,
      ownerName: 'السلطان دحام',
      garrison: { infantry_t3: 110, cavalry_t3: 85, archer_t3: 90, siege_t2: 42 },
      loot: { food: 10500, wood: 9800, iron: 6800, gold: 2100 },
      xpReward: 1380,
      power: 5900,
    },
    // ── Deterministic Multiplayer-Scale Concentric Realm Expansion (~70 extra tiles across all 4 quadrants) ──
    ...generateConcentricKingdomTiles(),
  ];
}

/** Deterministic PRNG (Mulberry32) so every player shares identical kingdom tile coordinates (multiplayer-ready) */
function seededRand(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateConcentricKingdomTiles(): MapTile[] {
  const rng = seededRand(20261222);
  const extra: MapTile[] = [];
  const resTypes: Array<{ key: 'food' | 'wood' | 'iron' | 'gold'; name: string }> = [
    { key: 'food', name: 'واحة قمح' },
    { key: 'wood', name: 'غابة أرز' },
    { key: 'iron', name: 'محجر حديد' },
    { key: 'gold', name: 'منجم ذهب' },
  ];
  const monsterPool: Array<{
    kind: 'scorpion' | 'mummy' | 'anubis' | 'golem' | 'raider' | 'ifrit';
    name: string;
  }> = [
    { kind: 'scorpion', name: 'عقرب الكثبان' },
    { kind: 'mummy', name: 'مومياء الرمال' },
    { kind: 'anubis', name: 'حارس أنوبيس' },
    { kind: 'raider', name: 'فرسان السراب' },
    { kind: 'golem', name: 'عملاق الصخر' },
    { kind: 'ifrit', name: 'عفريت الصحراء' },
  ];
  const castleOwners = [
    'الأمير رمسيس',
    'الوالي أمنحتب',
    'القائد تحتمس',
    'الأمير خفرع',
    'الوالي سنفرو',
    'السلطان أخناتون',
    'القائد حورمحب',
    'الأمير زوسر',
    'الوالي منقرع',
    'السلطان أحمس',
  ];

  // Placed slots guard so tiles never overlap the player starter zone, throne, or each other
  const placed: Array<{ x: number; y: number }> = [
    { x: THRONE_CENTER.x, y: THRONE_CENTER.y },
    { x: PLAYER_TILE_POS.x, y: PLAYER_TILE_POS.y },
  ];
  const isClear = (x: number, y: number, minDist = 42) => {
    if (x < 48 || x > 952 || y < 52 || y > 948) return false;
    // Keep wide royal plaza open around the Throne
    if (Math.hypot(x - THRONE_CENTER.x, y - THRONE_CENTER.y) < 76) return false;
    return placed.every((p) => Math.hypot(x - p.x, y - p.y) >= minDist);
  };

  // Generate 44 extra Resource Oases distributed radially (higher level closer to 500,500!)
  for (let i = 0; i < 160 && extra.filter((e) => e.type === 'RESOURCE').length < 44; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 105 + rng() * 395;
    const x = Math.round(THRONE_CENTER.x + Math.cos(angle) * dist);
    const y = Math.round(THRONE_CENTER.y + Math.sin(angle) * dist);
    if (!isClear(x, y, 48)) continue;
    placed.push({ x, y });
    const level =
      dist < 175 ? (rng() > 0.45 ? 7 : 6) : dist < 260 ? 5 : dist < 345 ? 4 : dist < 415 ? 3 : dist < 460 ? 2 : 1;
    const rt = resTypes[Math.floor(rng() * resTypes.length)];
    const amount = Math.round((rt.key === 'gold' ? 1600 : 3400) * (1 + (level - 1) * 0.85));
    extra.push({
      id: `proc_r_${i}`,
      type: 'RESOURCE',
      name: `${rt.name} م${level}`,
      level,
      x,
      y,
      resourceType: rt.key,
      resourceRemaining: amount,
    });
  }

  // Generate 26 extra Desert Monsters scaling strictly higher closer to the Throne (Lv 1..9)
  for (let i = 0; i < 140 && extra.filter((e) => e.type === 'MONSTER').length < 26; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 115 + rng() * 385;
    const x = Math.round(THRONE_CENTER.x + Math.cos(angle) * dist);
    const y = Math.round(THRONE_CENTER.y + Math.sin(angle) * dist);
    if (!isClear(x, y, 52)) continue;
    placed.push({ x, y });
    const level =
      dist < 165 ? 9 : dist < 210 ? 8 : dist < 260 ? 7 : dist < 310 ? 6 : dist < 355 ? 5 : dist < 400 ? 4 : dist < 445 ? 3 : dist < 475 ? 2 : 1;
    const mDef = monsterPool[Math.min(monsterPool.length - 1, Math.floor((level - 1) / 1.5))];
    const isBoss = level >= 7 && rng() > 0.55;
    const scale = Math.pow(1.48, level - 1);
    extra.push({
      id: `proc_m_${i}`,
      type: 'MONSTER',
      spriteKind: mDef.kind,
      name: `${mDef.name}${isBoss ? ' (زعيم)' : ''}`,
      level,
      x,
      y,
      isBoss,
      garrison:
        level >= 7
          ? { infantry_t3: Math.round(45 + level * 7), cavalry_t3: Math.round(28 + level * 5), archer_t3: Math.round(30 + level * 5) }
          : level >= 4
          ? { infantry_t2: Math.round(28 + level * 6), cavalry_t2: Math.round(18 + level * 4), archer_t2: Math.round(18 + level * 4) }
          : { infantry_t1: Math.round(14 + level * 7), archer_t1: Math.round(8 + level * 4) },
      loot: {
        food: Math.round(480 * scale),
        wood: Math.round(420 * scale),
        iron: Math.round(260 * scale),
        gold: Math.round(70 * scale),
      },
      xpReward: Math.round(65 * Math.pow(1.42, level - 1)),
      power: Math.round(90 * Math.pow(1.62, level - 1)),
    });
  }

  // Generate 10 extra Rival Kingdom Castles across the 4 quadrants (multiplayer feel!)
  for (let i = 0; i < 80 && extra.filter((e) => e.type === 'ENEMY_CASTLE').length < 10; i++) {
    const angle = rng() * Math.PI * 2;
    const dist = 160 + rng() * 340;
    const x = Math.round(THRONE_CENTER.x + Math.cos(angle) * dist);
    const y = Math.round(THRONE_CENTER.y + Math.sin(angle) * dist);
    if (!isClear(x, y, 68)) continue;
    placed.push({ x, y });
    const level = dist < 210 ? 8 : dist < 275 ? 6 : dist < 350 ? 5 : dist < 420 ? 3 : 2;
    const scale = Math.pow(1.45, level - 1);
    const owner = castleOwners[i % castleOwners.length];
    extra.push({
      id: `proc_c_${i}`,
      type: 'ENEMY_CASTLE',
      name: `قلعة ${owner.split(' ')[1] || 'النيل'}`,
      level,
      x,
      y,
      ownerName: owner,
      garrison:
        level >= 6
          ? { infantry_t3: Math.round(38 + level * 6), cavalry_t3: Math.round(26 + level * 4), archer_t3: Math.round(28 + level * 4) }
          : { infantry_t2: Math.round(24 + level * 6), cavalry_t2: Math.round(16 + level * 4), archer_t2: Math.round(16 + level * 4) },
      loot: {
        food: Math.round(1100 * scale),
        wood: Math.round(980 * scale),
        iron: Math.round(620 * scale),
        gold: Math.round(170 * scale),
      },
      xpReward: Math.round(150 * Math.pow(1.38, level - 1)),
      power: Math.round(260 * Math.pow(1.56, level - 1)),
    });
  }

  return extra;
}

export const QUESTS: QuestDef[] = [
  {
    id: 'q_citadel_2',
    title: 'توسيع القلعة',
    desc: 'قم بترقية القلعة إلى المستوى 2.',
    category: 'main',
    rewardResources: { food: 900, wood: 900, iron: 450, gold: 120 },
    rewardItems: { speed_30s: 2 },
    rewardXp: 80,
    check: (s) => ({ current: s.buildings.citadel.level, target: 2 }),
  },
  {
    id: 'q_train_60',
    title: 'حشد الجيوش',
    desc: 'درّب 60 جندياً إضافياً في الثكنة أو الإسطبل أو الميدان.',
    category: 'main',
    rewardResources: { food: 750, wood: 650, iron: 350, gold: 90 },
    rewardItems: { speed_10s: 3 },
    rewardXp: 65,
    check: (s) => ({ current: s.stats.troopsTrained, target: 60 }),
  },
  {
    id: 'q_monster_1',
    title: 'أولى الغزوات',
    desc: 'اقضِ على وحش صحراوي واحد على خريطة المملكة.',
    category: 'main',
    rewardResources: { food: 800, wood: 800, iron: 400, gold: 150 },
    rewardItems: { speed_30s: 1, pack_food: 1 },
    rewardXp: 120,
    check: (s) => ({ current: s.stats.monstersDefeated, target: 1 }),
  },
  {
    id: 'q_academy_1',
    title: 'نور المعرفة',
    desc: 'ابحث تقنية واحدة في الأكاديمية.',
    category: 'main',
    rewardResources: { food: 650, wood: 750, iron: 500, gold: 110 },
    rewardItems: { speed_30s: 2 },
    rewardXp: 90,
    check: (s) => ({
      current: Object.values(s.techs).reduce((a, b) => a + b, 0),
      target: 1,
    }),
  },
  {
    id: 'q_gather_500',
    title: 'خيرات الواحة',
    desc: 'اجمع 500 من الموارد عبر إرسال مسيرة جمع على الخريطة.',
    category: 'daily',
    rewardResources: { food: 600, wood: 600, iron: 300, gold: 80 },
    rewardItems: { pack_wood: 1 },
    rewardXp: 75,
    check: (s) => ({ current: s.stats.resourcesGathered, target: 500 }),
  },
  {
    id: 'q_citadel_4',
    title: 'صعود الإمبراطورية',
    desc: 'قم بترقية القلعة إلى المستوى 4 لفتح الأمير تحتمس.',
    category: 'main',
    rewardResources: { food: 2200, wood: 2200, iron: 1200, gold: 320 },
    rewardItems: { speed_2m: 2, shield_10m: 1 },
    rewardXp: 260,
    check: (s) => ({ current: s.buildings.citadel.level, target: 4 }),
  },
  {
    id: 'q_castle_1',
    title: 'سقوط الخصم',
    desc: 'اهزم قلعة سلطان منافس على خريطة المملكة.',
    category: 'main',
    rewardResources: { food: 2600, wood: 2600, iron: 1600, gold: 450 },
    rewardItems: { speed_2m: 2, pack_gold: 1 },
    rewardXp: 350,
    check: (s) => ({ current: s.stats.castlesConquered, target: 1 }),
  },
  {
    id: 'q_monsters_5',
    title: 'حامي القوافل',
    desc: 'اقضِ على 5 من وحوش الصحراء.',
    category: 'daily',
    rewardResources: { food: 1800, wood: 1600, iron: 1000, gold: 280 },
    rewardItems: { speed_30s: 3 },
    rewardXp: 220,
    check: (s) => ({ current: s.stats.monstersDefeated, target: 5 }),
  },
  {
    id: 'q_throne',
    title: 'سيد السلاطين',
    desc: 'افتح العرش الأسطوري في شمال المملكة وتوّج إمبراطوريتك.',
    category: 'main',
    rewardResources: { food: 15000, wood: 15000, iron: 10000, gold: 4000 },
    rewardItems: { speed_2m: 5 },
    rewardXp: 1000,
    check: (s) => ({ current: s.stats.throneCaptured ? 1 : 0, target: 1 }),
  },
];

export const GEAR_META: Record<
  keyof HeroGear,
  { name: string; bonusLabel: string; ironBase: number; goldBase: number }
> = {
  weapon: { name: 'خوبش فرعوني', bonusLabel: '+5% هجوم', ironBase: 140, goldBase: 35 },
  armor: { name: 'درع حورس', bonusLabel: '+5% دفاع', ironBase: 160, goldBase: 35 },
  mount: { name: 'عربة طيبة', bonusLabel: '+6% سرعة وحمل', ironBase: 120, goldBase: 40 },
};

export const ALLIANCE_MEMBERS: AllianceMember[] = [
  {
    id: 'm1',
    name: 'السلطان منصور',
    role: 'قائد التحالف',
    citadelLevel: 12,
    power: 18400,
    status: 'متصل الآن',
  },
  {
    id: 'm2',
    name: 'الأمير سيف الدين',
    role: 'قائد حرب',
    citadelLevel: 9,
    power: 11250,
    status: 'متصل الآن',
  },
  {
    id: 'm3',
    name: 'الشيخ حمزة',
    role: 'فارس',
    citadelLevel: 7,
    power: 6840,
    status: 'نشط منذ ساعة',
  },
  {
    id: 'm4',
    name: 'الفارسة نورة',
    role: 'فارس',
    citadelLevel: 6,
    power: 4920,
    status: 'متصل الآن',
  },
  {
    id: 'm5',
    name: 'الأمير راشد',
    role: 'فارس',
    citadelLevel: 5,
    power: 3350,
    status: 'نشط اليوم',
  },
];

export interface WheelRewardDef {
  id: string;
  label: string;
  color: string;
  kind: 'gold' | 'food' | 'wood' | 'iron' | 'item';
  amount: number;
  itemId?: ItemId;
}

export const WHEEL_REWARDS: WheelRewardDef[] = [
  { id: 'w1', label: '150 ذهب', color: '#8a5d1c', kind: 'gold', amount: 150 },
  { id: 'w2', label: 'لفافة 30ث', color: '#2b4766', kind: 'item', amount: 2, itemId: 'speed_30s' },
  { id: 'w3', label: '1,500 قمح', color: '#245238', kind: 'food', amount: 1500 },
  { id: 'w4', label: 'لفافة 2د', color: '#5c2c52', kind: 'item', amount: 1, itemId: 'speed_2m' },
  { id: 'w5', label: '1,500 خشب', color: '#5c3c20', kind: 'wood', amount: 1500 },
  { id: 'w6', label: 'درع سلام', color: '#214259', kind: 'item', amount: 1, itemId: 'shield_10m' },
  { id: 'w7', label: '900 حديد', color: '#394654', kind: 'iron', amount: 900 },
  { id: 'w8', label: '350 ذهب', color: '#a36f1d', kind: 'gold', amount: 350 },
];

export interface VipLevelDef {
  level: number;
  pointsRequired: number;
  freeFinishSec: number;
  buildSpeedPct: number;
  marchSpeedPct: number;
  resourcePct: number;
  atkDefPct: number;
  dailyGold: number;
}

export const VIP_LEVELS: VipLevelDef[] = [
  { level: 1, pointsRequired: 0, freeFinishSec: 10, buildSpeedPct: 0, marchSpeedPct: 0, resourcePct: 5, atkDefPct: 0, dailyGold: 25 },
  { level: 2, pointsRequired: 100, freeFinishSec: 18, buildSpeedPct: 5, marchSpeedPct: 4, resourcePct: 10, atkDefPct: 2, dailyGold: 45 },
  { level: 3, pointsRequired: 250, freeFinishSec: 28, buildSpeedPct: 10, marchSpeedPct: 8, resourcePct: 15, atkDefPct: 4, dailyGold: 70 },
  { level: 4, pointsRequired: 480, freeFinishSec: 40, buildSpeedPct: 14, marchSpeedPct: 12, resourcePct: 22, atkDefPct: 6, dailyGold: 100 },
  { level: 5, pointsRequired: 800, freeFinishSec: 55, buildSpeedPct: 18, marchSpeedPct: 16, resourcePct: 30, atkDefPct: 9, dailyGold: 140 },
  { level: 6, pointsRequired: 1250, freeFinishSec: 75, buildSpeedPct: 22, marchSpeedPct: 20, resourcePct: 38, atkDefPct: 12, dailyGold: 190 },
  { level: 7, pointsRequired: 1850, freeFinishSec: 100, buildSpeedPct: 26, marchSpeedPct: 25, resourcePct: 46, atkDefPct: 15, dailyGold: 250 },
  { level: 8, pointsRequired: 2600, freeFinishSec: 130, buildSpeedPct: 30, marchSpeedPct: 30, resourcePct: 55, atkDefPct: 18, dailyGold: 320 },
  { level: 9, pointsRequired: 3500, freeFinishSec: 160, buildSpeedPct: 35, marchSpeedPct: 35, resourcePct: 65, atkDefPct: 22, dailyGold: 420 },
  { level: 10, pointsRequired: 4600, freeFinishSec: 200, buildSpeedPct: 42, marchSpeedPct: 40, resourcePct: 80, atkDefPct: 28, dailyGold: 600 },
];

export interface DailyLoginReward {
  day: number;
  title: string;
  resources: Partial<Resources>;
  itemId?: ItemId;
  itemCount?: number;
  vipPoints: number;
}

export const DAILY_LOGIN_REWARDS: DailyLoginReward[] = [
  { day: 1, title: 'تحية الفجر', resources: { food: 1000, wood: 1000, gold: 60 }, vipPoints: 30 },
  { day: 2, title: 'عتاد القافلة', resources: { iron: 800, gold: 90 }, itemId: 'speed_30s', itemCount: 2, vipPoints: 40 },
  { day: 3, title: 'بركة الواحة', resources: { food: 2200, wood: 2200, iron: 1000 }, vipPoints: 50 },
  { day: 4, title: 'درع السلام', resources: { gold: 130 }, itemId: 'shield_10m', itemCount: 1, vipPoints: 65 },
  { day: 5, title: 'نفير الفرسان', resources: { food: 3500, iron: 1800, gold: 170 }, itemId: 'speed_2m', itemCount: 1, vipPoints: 85 },
  { day: 6, title: 'خزينة الوالي', resources: { wood: 4500, iron: 2400, gold: 240 }, vipPoints: 110 },
  { day: 7, title: 'كنز السلطان', resources: { food: 6000, wood: 6000, iron: 4000, gold: 450 }, itemId: 'speed_2m', itemCount: 2, vipPoints: 160 },
];

export function createInitialChatMessages(now: number): ChatMessage[] {
  return [
    {
      id: 'c1',
      channel: 'kingdom',
      sender: 'السلطان قيصر',
      role: 'حاكم بوابة الشرق',
      text: 'من يتجرأ على الاقتراب من العرش الأسطوري في شمال المملكة؟',
      timestamp: now - 1000 * 60 * 14,
    },
    {
      id: 'c2',
      channel: 'kingdom',
      sender: 'الأميرة نورة',
      role: 'تحالف أسود الشرق',
      text: 'ظهرت قوافل غنية في واحة القمح وغابة النخيل جنوب القلعة!',
      timestamp: now - 1000 * 60 * 7,
    },
    {
      id: 'c3',
      channel: 'alliance',
      sender: 'السلطان منصور',
      role: 'قائد التحالف',
      text: 'أهلاً بك يا بطل في تحالف أسود الشرق! اطلب المساعدة عند البناء لتقليص الوقت فوراً.',
      timestamp: now - 1000 * 60 * 10,
    },
    {
      id: 'c4',
      channel: 'alliance',
      sender: 'الأمير سيف الدين',
      role: 'قائد حرب',
      text: 'لا تنسَ جمع غنائم الصناديق اليومية وتطوير الفرسان لصد الغارات.',
      timestamp: now - 1000 * 60 * 4,
    },
  ];
}

export const ALLIANCE_CHAT_REPLIES: { sender: string; role: string; text: string }[] = [
  { sender: 'السلطان منصور', role: 'قائد التحالف', text: 'نحن معك يا سلطاننا! ابدأ بالهجوم على وحوش المستوى 1 لجمع الذهب سريعاً.' },
  { sender: 'الأمير سيف الدين', role: 'قائد حرب', text: 'جهّز الرماة والفرسان وحصّن الأكاديمية؛ مثلث التفوق يصنع الفارق في المعركة!' },
  { sender: 'الفارسة نورة', role: 'فارس', text: 'فكرة حكيمة! تذكّر تفعيل درع السلام إن انخفض عدد الجنود في السور.' },
  { sender: 'الشيخ حمزة', role: 'فارس', text: 'العرش الأسطوري بانتظار أقوى تحالف في المملكة. للأمام يا أسود الشرق!' },
];


