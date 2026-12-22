import {
  BUILDINGS,
  BUILDING_LIST,
  createInitialChatMessages,
  createInitialMapTiles,
  HEROES,
  HERO_LIST,
  MAX_MARCH_SLOTS,
  PLAYER_TILE_POS,
  TECHS,
  THRONE_CENTER,
  THRONE_SLOW_ZONE,
  TROOPS,
  TROOP_LIST,
  VIP_LEVELS,
  VipLevelDef,
  WORLD_CHUNK_SIZE,
} from './config';
import {
  BattleReport,
  BuildingId,
  GameState,
  HeroGear,
  HeroId,
  IncomingRaid,
  MapTile,
  ResourceKey,
  Resources,
  TechId,
  TroopCategory,
  TroopId,
} from './types';

export const SAVE_KEY = 'revenge_of_sultans_ar_save_v1';
const SAVE_VERSION = 1;

export function emptyResources(): Resources {
  return { food: 0, wood: 0, iron: 0, gold: 0 };
}

export function canAfford(have: Resources, cost: Resources): boolean {
  return (
    have.food >= cost.food &&
    have.wood >= cost.wood &&
    have.iron >= cost.iron &&
    have.gold >= cost.gold
  );
}

export function subtractResources(have: Resources, cost: Resources): Resources {
  return {
    food: Math.max(0, have.food - cost.food),
    wood: Math.max(0, have.wood - cost.wood),
    iron: Math.max(0, have.iron - cost.iron),
    gold: Math.max(0, have.gold - cost.gold),
  };
}

export function addResources(have: Resources, gain: Partial<Resources>): Resources {
  return {
    food: have.food + (gain.food ?? 0),
    wood: have.wood + (gain.wood ?? 0),
    iron: have.iron + (gain.iron ?? 0),
    gold: have.gold + (gain.gold ?? 0),
  };
}

export function formatNum(n: number): string {
  const val = Math.floor(n);
  if (val >= 1_000_000) return `${(val / 1_000_000).toFixed(1)}M`;
  if (val >= 100_000) return `${Math.floor(val / 1000)}K`;
  return val.toLocaleString('en-US');
}

export function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getInstantGoldCost(remainingMs: number): number {
  const sec = Math.max(0, remainingMs / 1000);
  return Math.max(5, Math.ceil(sec * 0.45));
}

export function getBuildingUpgradeCost(id: BuildingId, currentLevel: number): Resources {
  const def = BUILDINGS[id];
  const mult = Math.pow(1.48, Math.max(0, currentLevel - 1));
  return {
    food: Math.round(def.baseCost.food * mult),
    wood: Math.round(def.baseCost.wood * mult),
    iron: Math.round(def.baseCost.iron * mult),
    gold: Math.round(def.baseCost.gold * mult),
  };
}

export function getVipInfo(vipPoints: number): VipLevelDef {
  let current = VIP_LEVELS[0];
  for (const v of VIP_LEVELS) {
    if (vipPoints >= v.pointsRequired) current = v;
    else break;
  }
  return current;
}

export function getNextVipDef(level: number): VipLevelDef | null {
  return VIP_LEVELS.find((v) => v.level === level + 1) ?? null;
}

export function isFreeFinishEligible(state: GameState, remainingMs: number): boolean {
  const vip = getVipInfo(state.vipPoints || 0);
  return remainingMs <= vip.freeFinishSec * 1000;
}

export function getBuildingUpgradeTimeSec(id: BuildingId, currentLevel: number, vipPoints = 0): number {
  const def = BUILDINGS[id];
  const vip = getVipInfo(vipPoints);
  const raw = def.baseTimeSec * Math.pow(1.36, Math.max(0, currentLevel - 1));
  return Math.max(3, Math.round(raw / (1 + vip.buildSpeedPct / 100)));
}

export function getTechUpgradeCost(id: TechId, currentLevel: number): Resources {
  const def = TECHS[id];
  const mult = Math.pow(1.52, currentLevel);
  return {
    food: Math.round(def.baseCost.food * mult),
    wood: Math.round(def.baseCost.wood * mult),
    iron: Math.round(def.baseCost.iron * mult),
    gold: Math.round(def.baseCost.gold * mult),
  };
}

export function getTechUpgradeTimeSec(id: TechId, currentLevel: number, vipPoints = 0): number {
  const def = TECHS[id];
  const vip = getVipInfo(vipPoints);
  const raw = def.baseTimeSec * Math.pow(1.38, currentLevel);
  return Math.max(3, Math.round(raw / (1 + vip.buildSpeedPct / 100)));
}

export function getResourceProductionPerHour(state: GameState, key: ResourceKey): number {
  const buildingMap: Record<ResourceKey, BuildingId> = {
    food: 'farm',
    wood: 'sawmill',
    iron: 'iron_mine',
    gold: 'gold_mine',
  };
  const bId = buildingMap[key];
  const level = state.buildings[bId].level;
  const baseByKey: Record<ResourceKey, number> = {
    food: 1600,
    wood: 1500,
    iron: 950,
    gold: 260,
  };
  const levelMult = 1 + (level - 1) * 0.42;
  let techMult = 1;
  if (key === 'food') techMult += state.techs.econ_food * 0.15;
  else techMult += state.techs.econ_wood * 0.15;
  const vip = getVipInfo(state.vipPoints || 0);
  const vipMult = 1 + vip.resourcePct / 100;
  return Math.round(baseByKey[key] * levelMult * techMult * vipMult);
}

export function getHeroXpRequired(level: number): number {
  return Math.round(90 * Math.pow(1.35, level - 1));
}

export function getHeroBonuses(state: GameState, heroId?: HeroId) {
  if (!heroId || !state.heroes[heroId]?.unlocked) {
    return { atk: 0, def: 0, march: 0, load: 0, specialty: null as TroopCategory | null };
  }
  const def = HEROES[heroId];
  const hs = state.heroes[heroId];
  const gear: HeroGear = hs.gear ?? { weapon: 1, armor: 1, mount: 1 };
  const lvlScale = 1 + (hs.level - 1) * 0.12 + (hs.stars - 1) * 0.15;
  return {
    atk: def.baseAttackBonus * lvlScale + hs.atkPoints * 4 + (gear.weapon - 1) * 5,
    def: def.baseDefenseBonus * lvlScale + hs.defPoints * 4 + (gear.armor - 1) * 5,
    march: def.baseMarchBonus * lvlScale + hs.logPoints * 5 + (gear.mount - 1) * 6,
    load: def.baseLoadBonus * lvlScale + hs.logPoints * 6 + (gear.mount - 1) * 6,
    specialty: def.specialty,
  };
}

export function getHeroGearCost(slot: keyof HeroGear, currentLevel: number): Resources {
  const baseIron = slot === 'armor' ? 160 : slot === 'weapon' ? 140 : 120;
  const baseGold = slot === 'mount' ? 40 : 35;
  const mult = Math.pow(1.45, Math.max(0, currentLevel - 1));
  return {
    food: 0,
    wood: 0,
    iron: Math.round(baseIron * mult),
    gold: Math.round(baseGold * mult),
  };
}

export function getMarchCapacity(state: GameState): number {
  const citadel = state.buildings.citadel.level;
  return 160 + (citadel - 1) * 90 + state.techs.def_capacity * 60;
}

/** Maximum concurrent campaigns/marches (scales smoothly with Citadel up to 6). */
export function getMaxMarchSlots(state: GameState): number {
  const lvl = state.buildings.citadel.level;
  if (lvl >= 9) return MAX_MARCH_SLOTS;
  if (lvl >= 7) return 5;
  if (lvl >= 5) return 4;
  if (lvl >= 3) return 3;
  return 2;
}

export function getHospitalCapacity(state: GameState): number {
  const lvl = state.buildings.hospital.level;
  return 120 + (lvl - 1) * 140;
}

export function getTotalWounded(state: GameState): number {
  return TROOP_LIST.reduce((sum, t) => sum + (state.wounded[t.id] || 0), 0);
}

export function getTotalTroopsInMap(map: Partial<Record<TroopId, number>>): number {
  return Object.values(map).reduce((a, b) => a + (b ?? 0), 0);
}

export function getTotalOwnedTroops(state: GameState): number {
  const home = TROOP_LIST.reduce((sum, t) => sum + (state.troops[t.id] || 0), 0);
  const marching = state.marches.reduce((sum, m) => sum + getTotalTroopsInMap(m.troops), 0);
  return home + marching;
}

export function getPlayerPower(state: GameState): number {
  const buildingPower = BUILDING_LIST.reduce((sum, b) => {
    const lvl = state.buildings[b.id].level;
    return sum + lvl * (b.id === 'citadel' ? 140 : 45);
  }, 0);
  const techPower = Object.values(state.techs).reduce((sum, lvl) => sum + lvl * 95, 0);
  const heroPower = HERO_LIST.reduce((sum, h) => {
    const hs = state.heroes[h.id];
    if (!hs.unlocked) return sum;
    const gear = hs.gear ?? { weapon: 1, armor: 1, mount: 1 };
    const gearBonus = (gear.weapon + gear.armor + gear.mount - 3) * 35;
    return sum + 120 + hs.level * 65 + (hs.stars - 1) * 140 + gearBonus;
  }, 0);
  const homeArmyPower = TROOP_LIST.reduce((sum, t) => sum + (state.troops[t.id] || 0) * t.power, 0);
  const marchArmyPower = state.marches.reduce((sum, m) => {
    return (
      sum +
      Object.entries(m.troops).reduce((ms, [id, count]) => {
        return ms + (count ?? 0) * TROOPS[id as TroopId].power;
      }, 0)
    );
  }, 0);
  return Math.round(buildingPower + techPower + heroPower + homeArmyPower + marchArmyPower);
}

export function getTroopForcePower(troops: Partial<Record<TroopId, number>>): number {
  return Object.entries(troops).reduce((sum, [id, count]) => {
    return sum + (count ?? 0) * TROOPS[id as TroopId].power;
  }, 0);
}

export function getArmyLoad(
  troops: Partial<Record<TroopId, number>>,
  state: GameState,
  heroId?: HeroId
): number {
  const raw = Object.entries(troops).reduce((sum, [id, count]) => {
    return sum + (count ?? 0) * TROOPS[id as TroopId].load;
  }, 0);
  const techBonus = 1 + state.techs.econ_gather * 0.18;
  const heroBonus = 1 + getHeroBonuses(state, heroId).load / 100;
  return Math.round(raw * techBonus * heroBonus);
}

/** Returns true if a world coordinate lies inside the darkened Forbidden Zone surrounding the Throne. */
export function isInsideThroneSlowZone(x: number, y: number): boolean {
  return Math.hypot(x - THRONE_CENTER.x, y - THRONE_CENTER.y) <= THRONE_SLOW_ZONE.radius;
}

/**
 * Samples the Bezier-curved march path between (fromX,fromY) and (toX,toY) to measure
 * how much of the route crosses the darkened Forbidden Zone around the Legendary Throne.
 */
export function computeThroneSlowZoneImpact(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
): { entersSlowZone: boolean; fractionInside: number; penaltyMult: number } {
  const dx = toX - fromX;
  const dy = toY - fromY;
  const dist = Math.hypot(dx, dy) || 1;
  const arcLift = Math.min(72, dist * 0.19);
  const nx = -dy / dist;
  const ny = dx / dist;
  const sign = ny < 0 ? 1 : -1;
  const cx = (fromX + toX) / 2 + nx * arcLift * sign;
  const cy = (fromY + toY) / 2 + ny * arcLift * sign - arcLift * 0.25;

  const samples = 24;
  let insideCount = 0;
  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const u = 1 - t;
    const px = u * u * fromX + 2 * u * t * cx + t * t * toX;
    const py = u * u * fromY + 2 * u * t * cy + t * t * toY;
    if (isInsideThroneSlowZone(px, py)) insideCount += 1;
  }
  const fractionInside = insideCount / (samples + 1);
  if (fractionInside <= 0) {
    return { entersSlowZone: false, fractionInside: 0, penaltyMult: 1 };
  }
  const penaltyMult =
    (1 - fractionInside) + fractionInside / THRONE_SLOW_ZONE.speedMultiplier;
  return { entersSlowZone: true, fractionInside, penaltyMult };
}

export function getMarchDurationMs(
  troops: Partial<Record<TroopId, number>>,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  state: GameState,
  heroId?: HeroId
): number {
  const dist = Math.hypot(toX - fromX, toY - fromY);
  const entries = Object.entries(troops).filter(([, c]) => (c ?? 0) > 0);
  const slowestSpeed =
    entries.length > 0
      ? Math.min(...entries.map(([id]) => TROOPS[id as TroopId].speed))
      : 10;
  const techSpeed = 1 + state.techs.mil_march * 0.14;
  const heroSpeed = 1 + getHeroBonuses(state, heroId).march / 100;
  const vipSpeed = 1 + getVipInfo(state.vipPoints || 0).marchSpeedPct / 100;
  const slowInfo = computeThroneSlowZoneImpact(fromX, fromY, toX, toY);
  // Deliberate strategic march pace like Revenge of Sultans (amplified inside the Forbidden Zone)
  const baseSec =
    ((dist / (slowestSpeed * 0.92)) / (techSpeed * heroSpeed * vipSpeed)) *
    slowInfo.penaltyMult;
  return Math.max(12000, Math.min(240000, Math.round(baseSec * 1000)));
}

export function getScoutDurationMs(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number
): number {
  const dist = Math.hypot(toX - fromX, toY - fromY);
  const slowInfo = computeThroneSlowZoneImpact(fromX, fromY, toX, toY);
  const baseMs = Math.max(9000, Math.min(65000, Math.round(dist * 34)));
  return Math.round(baseMs * slowInfo.penaltyMult);
}

/**
 * Computes realistic resource gathering duration based on actual load, resource rarity,
 * oasis level, gathering tech, and VIP bonuses (like Revenge of Sultans).
 */
export function getGatherDurationMs(
  loadAmount: number,
  resourceType: ResourceKey,
  tileLevel: number,
  state: GameState,
  _heroId?: HeroId
): number {
  const targetAmount = Math.max(100, loadAmount);
  // Base units harvested per second per resource rarity (gold is rarest & slowest)
  const baseRateByType: Record<ResourceKey, number> = {
    food: 68,
    wood: 64,
    iron: 42,
    gold: 20,
  };
  const levelBoost = 1 + Math.max(0, tileLevel - 1) * 0.08;
  const techBoost = 1 + state.techs.econ_gather * 0.18;
  const vipBoost = 1 + getVipInfo(state.vipPoints || 0).resourcePct / 100;
  const unitsPerSec = baseRateByType[resourceType] * levelBoost * techBoost * vipBoost;
  const rawSec = targetAmount / Math.max(1, unitsPerSec);
  // Keep gathering tangible and strategic (min 22s, max 5 min)
  return Math.max(22000, Math.min(300000, Math.round(rawSec * 1000)));
}

function createEmptyTroops(): Record<TroopId, number> {
  const map = {} as Record<TroopId, number>;
  for (const t of TROOP_LIST) {
    map[t.id] = 0;
  }
  return map;
}

function createInitialTroops(): Record<TroopId, number> {
  const map = createEmptyTroops();
  map.infantry_t1 = 35;
  map.cavalry_t1 = 20;
  map.archer_t1 = 25;
  map.siege_t1 = 5;
  return map;
}

export function createInitialGameState(sultanName = 'السلطان طارق'): GameState {
  const now = Date.now();
  return {
    version: SAVE_VERSION,
    sultanName: sultanName.trim() || 'السلطان طارق',
    allianceName: 'أسود الشرق',
    lastTributeDay: '',
    muted: false,
    createdAt: now,
    lastSavedAt: now,
    shieldEndsAt: now + 1000 * 60 * 15, // 15-min starter peace shield
    resources: {
      food: 4200,
      wood: 3800,
      iron: 2100,
      gold: 480,
    },
    buildings: {
      citadel: { level: 1 },
      barracks: { level: 1 },
      stables: { level: 1 },
      archery: { level: 1 },
      siege: { level: 1 },
      academy: { level: 1 },
      hospital: { level: 1 },
      warehouse: { level: 1 },
      embassy: { level: 1 },
      farm: { level: 1, uncollected: 120, lastHarvestAt: now },
      sawmill: { level: 1, uncollected: 110, lastHarvestAt: now },
      iron_mine: { level: 1, uncollected: 65, lastHarvestAt: now },
      gold_mine: { level: 1, uncollected: 25, lastHarvestAt: now },
      wall: { level: 1 },
      watchtower: { level: 1 },
    },
    troops: createInitialTroops(),
    wounded: createEmptyTroops(),
    techs: {
      econ_food: 0,
      econ_wood: 0,
      econ_gather: 0,
      mil_attack: 0,
      mil_defense: 0,
      mil_march: 0,
      def_hospital: 0,
      def_wall: 0,
      def_capacity: 0,
    },
    heroes: {
      tariq: {
        unlocked: true,
        level: 1,
        xp: 0,
        stars: 1,
        skillPoints: 1,
        atkPoints: 0,
        defPoints: 0,
        logPoints: 0,
        gear: { weapon: 1, armor: 1, mount: 1 },
      },
      layla: {
        unlocked: false,
        level: 1,
        xp: 0,
        stars: 1,
        skillPoints: 0,
        atkPoints: 0,
        defPoints: 0,
        logPoints: 0,
        gear: { weapon: 1, armor: 1, mount: 1 },
      },
      khalid: {
        unlocked: false,
        level: 1,
        xp: 0,
        stars: 1,
        skillPoints: 0,
        atkPoints: 0,
        defPoints: 0,
        logPoints: 0,
        gear: { weapon: 1, armor: 1, mount: 1 },
      },
      youssef: {
        unlocked: false,
        level: 1,
        xp: 0,
        stars: 1,
        skillPoints: 0,
        atkPoints: 0,
        defPoints: 0,
        logPoints: 0,
        gear: { weapon: 1, armor: 1, mount: 1 },
      },
      nefertari: {
        unlocked: false,
        level: 1,
        xp: 0,
        stars: 1,
        skillPoints: 0,
        atkPoints: 0,
        defPoints: 0,
        logPoints: 0,
        gear: { weapon: 1, armor: 1, mount: 1 },
      },
      ramses: {
        unlocked: false,
        level: 1,
        xp: 0,
        stars: 1,
        skillPoints: 0,
        atkPoints: 0,
        defPoints: 0,
        logPoints: 0,
        gear: { weapon: 1, armor: 1, mount: 1 },
      },
    },
    items: {
      speed_10s: 4,
      speed_30s: 2,
      speed_2m: 1,
      pack_food: 2,
      pack_wood: 2,
      pack_iron: 1,
      pack_gold: 1,
      shield_10m: 1,
      teleport_scroll: 1,
    },
    upgradeQueue: null,
    trainQueues: [],
    researchQueue: null,
    healQueue: null,
    mapTiles: createInitialMapTiles(),
    marches: [],
    reports: [],
    claimedQuests: [],
    scoutedTileIds: [],
    helpUsedForUpgrade: false,
    helpUsedForResearch: false,
    allianceChests: 2,
    lastFreeSpinDay: '',
    incomingRaid: null,
    nextRaidCheckAt: now + 1000 * 60 * 3,
    stats: {
      monstersDefeated: 0,
      castlesConquered: 0,
      resourcesGathered: 0,
      troopsTrained: 0,
      battlesWon: 0,
      battlesLost: 0,
      throneCaptured: false,
    },
    victoryShown: false,
    vipPoints: 40,
    vipChestClaimedDay: '',
    loginStreak: 1,
    lastLoginClaimDay: '',
    chatMessages: createInitialChatMessages(now),
    cityCoords: { ...PLAYER_TILE_POS },
  };
}

export function grantHeroXp(state: GameState, heroId: HeroId, xpAmount: number): { leveledUp: boolean; newLevel: number } {
  const hs = state.heroes[heroId];
  if (!hs || !hs.unlocked || xpAmount <= 0) {
    return { leveledUp: false, newLevel: hs?.level ?? 1 };
  }
  let xp = hs.xp + xpAmount;
  let level = hs.level;
  let sp = hs.skillPoints;
  let leveledUp = false;
  while (level < 30 && xp >= getHeroXpRequired(level)) {
    xp -= getHeroXpRequired(level);
    level += 1;
    sp += 1;
    leveledUp = true;
  }
  hs.xp = xp;
  hs.level = level;
  hs.skillPoints = sp;
  return { leveledUp, newLevel: level };
}

export function getCategoryMix(troops: Partial<Record<TroopId, number>>): Record<TroopCategory, number> {
  const mix: Record<TroopCategory, number> = { infantry: 0, cavalry: 0, archer: 0, siege: 0 };
  let total = 0;
  for (const [id, count] of Object.entries(troops)) {
    const c = count ?? 0;
    if (c <= 0) continue;
    mix[TROOPS[id as TroopId].category] += c;
    total += c;
  }
  if (total > 0) {
    mix.infantry /= total;
    mix.cavalry /= total;
    mix.archer /= total;
    mix.siege /= total;
  }
  return mix;
}

export function computeCounterMultiplier(
  atkMix: Record<TroopCategory, number>,
  defMix: Record<TroopCategory, number>
): number {
  // Infantry > Cavalry > Archer > Infantry (classic strategy triangle)
  const advantage =
    atkMix.infantry * defMix.cavalry +
    atkMix.cavalry * defMix.archer +
    atkMix.archer * defMix.infantry;
  const disadvantage =
    defMix.infantry * atkMix.cavalry +
    defMix.cavalry * atkMix.archer +
    defMix.archer * atkMix.infantry;
  return Math.max(0.84, Math.min(1.22, 1 + (advantage - disadvantage) * 0.45));
}

export function getCounterMultiplierForForces(
  attacker: Partial<Record<TroopId, number>>,
  defender: Partial<Record<TroopId, number>>
): number {
  return computeCounterMultiplier(getCategoryMix(attacker), getCategoryMix(defender));
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function resolveBattle(
  state: GameState,
  target: MapTile,
  attackerTroops: Partial<Record<TroopId, number>>,
  heroId?: HeroId,
  combatSeed?: number
): {
  report: BattleReport;
  survivingTroops: Partial<Record<TroopId, number>>;
  woundedTroops: Partial<Record<TroopId, number>>;
  loot: Resources;
  victory: boolean;
} {
  const defenderTroops: Partial<Record<TroopId, number>> = { ...(target.garrison || {}) };
  const atkMix = getCategoryMix(attackerTroops);
  const defMix = getCategoryMix(defenderTroops);
  const counterMult = computeCounterMultiplier(atkMix, defMix);

  const heroBonus = getHeroBonuses(state, heroId);
  const vipAtkDef = getVipInfo(state.vipPoints || 0).atkDefPct / 100;
  const atkTechMult = 1 + state.techs.mil_attack * 0.1 + vipAtkDef;
  const defTechMult = 1 + state.techs.mil_defense * 0.1 + vipAtkDef;

  let atkScore = 0;
  for (const [id, count] of Object.entries(attackerTroops)) {
    const c = count ?? 0;
    if (c <= 0) continue;
    const t = TROOPS[id as TroopId];
    const specBonus = heroBonus.specialty === t.category ? 1.12 : 1;
    const siegeWallBonus =
      t.category === 'siege' && (target.type === 'ENEMY_CASTLE' || target.type === 'THRONE')
        ? 1.35
        : 1;
    const unitAtk = t.attack * atkTechMult * (1 + heroBonus.atk / 100) * specBonus * siegeWallBonus;
    const unitDur = (t.defense * 0.7 + t.hp * 0.45) * defTechMult * (1 + heroBonus.def / 100);
    atkScore += c * (unitAtk * 0.65 + unitDur * 0.35);
  }
  atkScore *= counterMult;

  let defScore = 0;
  const wallBonus = target.type === 'THRONE' ? 1.25 : target.type === 'ENEMY_CASTLE' ? 1.15 : 1.0;
  for (const [id, count] of Object.entries(defenderTroops)) {
    const c = count ?? 0;
    if (c <= 0) continue;
    const t = TROOPS[id as TroopId];
    defScore += c * (t.attack * 0.55 + (t.defense * 0.75 + t.hp * 0.45) * 0.45) * wallBonus;
  }

  // Deterministic seeded variance (matches server-authoritative combat resolver)
  const rng = mulberry32(combatSeed ?? (Math.floor(target.x * 13 + target.y * 37) ^ Date.now()));
  const variance = 0.96 + rng() * 0.08;
  const effectiveAtk = atkScore * variance;
  const victory = effectiveAtk >= defScore;

  const ratio = victory
    ? Math.min(0.68, Math.pow(defScore / Math.max(1, effectiveAtk), 1.35) * 0.55)
    : Math.min(0.88, 0.48 + (1 - effectiveAtk / Math.max(1, defScore)) * 0.42);

  const defLossRatio = victory ? 1.0 : Math.min(0.82, Math.pow(effectiveAtk / Math.max(1, defScore), 1.1) * 0.75);

  const healRate = Math.min(0.88, 0.52 + state.techs.def_hospital * 0.05);
  const hospitalFree = Math.max(0, getHospitalCapacity(state) - getTotalWounded(state));
  let hospitalUsed = 0;

  const attackerLost: Partial<Record<TroopId, number>> = {};
  const attackerWounded: Partial<Record<TroopId, number>> = {};
  const survivingTroops: Partial<Record<TroopId, number>> = {};

  for (const [id, count] of Object.entries(attackerTroops)) {
    const tid = id as TroopId;
    const c = count ?? 0;
    if (c <= 0) continue;
    const totalCasualties = Math.min(c, Math.round(c * ratio));
    const desiredWounded = Math.round(totalCasualties * healRate);
    const actualWounded = Math.min(desiredWounded, Math.max(0, hospitalFree - hospitalUsed));
    hospitalUsed += actualWounded;
    const dead = Math.max(0, totalCasualties - actualWounded);
    const survived = Math.max(0, c - totalCasualties);

    if (dead > 0) attackerLost[tid] = dead;
    if (actualWounded > 0) attackerWounded[tid] = actualWounded;
    if (survived > 0) survivingTroops[tid] = survived;
  }

  const defenderLost: Partial<Record<TroopId, number>> = {};
  for (const [id, count] of Object.entries(defenderTroops)) {
    const tid = id as TroopId;
    const c = count ?? 0;
    if (c <= 0) continue;
    defenderLost[tid] = Math.min(c, Math.round(c * defLossRatio));
  }

  let loot = emptyResources();
  if (victory && target.loot) {
    const loadCap = Math.max(getArmyLoad(survivingTroops, state, heroId), 1500);
    const totalAvail = target.loot.food + target.loot.wood + target.loot.iron + target.loot.gold;
    const lootScale = totalAvail > loadCap ? loadCap / totalAvail : 1;
    loot = {
      food: Math.round(target.loot.food * lootScale),
      wood: Math.round(target.loot.wood * lootScale),
      iron: Math.round(target.loot.iron * lootScale),
      gold: Math.round(target.loot.gold * lootScale),
    };
  }

  const xpGained = victory ? target.xpReward ?? 50 : Math.round((target.xpReward ?? 50) * 0.25);

  const report: BattleReport = {
    id: `rep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: Date.now(),
    title: victory
      ? target.type === 'THRONE'
        ? 'فتح العرش الأسطوري!'
        : `انتصار في ${target.name}`
      : `تراجع أمام ${target.name}`,
    targetName: target.name,
    targetType: target.type,
    victory,
    read: false,
    heroId,
    attackerInitial: { ...attackerTroops },
    attackerLost,
    attackerWounded,
    defenderInitial: defenderTroops,
    defenderLost,
    loot,
    xpGained,
    powerDelta: -getTroopForcePower(attackerLost) - getTroopForcePower(attackerWounded),
    summary: victory
      ? `سحقت جيوشك دفاعات ${target.name} وغنمت الموارد وارتفعت هيبة السلطان.`
      : `صمدت دفاعات ${target.name} واضطرت قواتك للانسحاب. عزّز الجيش وأعد الكرّة.`,
  };

  return { report, survivingTroops, woundedTroops: attackerWounded, loot, victory };
}

export function applyOfflineProgress(raw: GameState): GameState {
  const now = Date.now();
  const elapsedSec = Math.max(0, Math.min(60 * 60 * 6, (now - (raw.lastSavedAt || now)) / 1000));
  const next: GameState = structuredClone(raw);

  // Sync missing fields safely and merge expanded world map landmarks for existing saves
  const templateTiles = createInitialMapTiles();
  if (!next.mapTiles || next.mapTiles.length === 0) {
    next.mapTiles = templateTiles;
  } else {
    const existingById = new Map(next.mapTiles.map((t) => [t.id, t]));
    for (const tpl of templateTiles) {
      const cur = existingById.get(tpl.id);
      if (!cur) {
        next.mapTiles.push(tpl);
      } else {
        if (tpl.spriteKind && !cur.spriteKind) cur.spriteKind = tpl.spriteKind;
        if (tpl.isBoss && !cur.isBoss) cur.isBoss = tpl.isBoss;
      }
    }
  }
  if (!next.trainQueues) next.trainQueues = [];
  if (!next.marches) next.marches = [];
  if (!next.reports) next.reports = [];
  if (!next.claimedQuests) next.claimedQuests = [];
  if (!next.scoutedTileIds) next.scoutedTileIds = [];
  if (typeof next.helpUsedForUpgrade !== 'boolean') next.helpUsedForUpgrade = false;
  if (typeof next.helpUsedForResearch !== 'boolean') next.helpUsedForResearch = false;
  if (typeof next.allianceChests !== 'number') next.allianceChests = 1;
  if (!next.lastFreeSpinDay) next.lastFreeSpinDay = '';
  if (next.incomingRaid === undefined) next.incomingRaid = null;
  if (!next.nextRaidCheckAt) next.nextRaidCheckAt = now + 1000 * 60 * 3;
  if (typeof next.vipPoints !== 'number') next.vipPoints = 40;
  if (!next.vipChestClaimedDay) next.vipChestClaimedDay = '';
  if (typeof next.loginStreak !== 'number') next.loginStreak = 1;
  if (!next.lastLoginClaimDay) next.lastLoginClaimDay = '';
  if (!next.chatMessages || next.chatMessages.length === 0) {
    next.chatMessages = createInitialChatMessages(now);
  }
  if (!next.buildings.wall) next.buildings.wall = { level: 1 };
  if (!next.buildings.watchtower) next.buildings.watchtower = { level: 1 };
  if (typeof next.items.teleport_scroll !== 'number') next.items.teleport_scroll = 1;
  if (!next.cityCoords) {
    const pt = next.mapTiles.find((t) => t.type === 'PLAYER');
    next.cityCoords = pt ? { x: pt.x, y: pt.y } : { ...PLAYER_TILE_POS };
  }
  // Auto-migrate older saves onto the expanded concentric Throne-centered (500,500) world map
  const savedThrone = next.mapTiles.find((t) => t.type === 'THRONE');
  if (!savedThrone || savedThrone.x !== 500 || savedThrone.y !== 500 || next.mapTiles.length < 90) {
    // Safely return any marching troops back to the citadel so zero soldiers are lost
    if (next.marches && next.marches.length > 0) {
      next.marches.forEach((m) => {
        if (m.purpose !== 'SCOUT') {
          Object.entries(m.troops || {}).forEach(([tid, cnt]) => {
            const k = tid as TroopId;
            if (typeof cnt === 'number' && cnt > 0) {
              next.troops[k] = (next.troops[k] || 0) + cnt;
            }
          });
        }
      });
      next.marches = [];
    }
    const freshTiles = createInitialMapTiles();
    next.cityCoords = { ...PLAYER_TILE_POS };
    next.mapTiles = freshTiles;
  }
  // Ensure all 48 troop tiers (T1..T12) exist cleanly on older saves
  if (!next.troops) next.troops = createEmptyTroops();
  if (!next.wounded) next.wounded = createEmptyTroops();
  TROOP_LIST.forEach((t) => {
    if (typeof next.troops[t.id] !== 'number') next.troops[t.id] = 0;
    if (typeof next.wounded[t.id] !== 'number') next.wounded[t.id] = 0;
  });

  // Ensure all 6 Princes exist and auto-unlock any earned by current Citadel level
  const curCitadel = next.buildings.citadel.level;
  HERO_LIST.forEach((h) => {
    if (!next.heroes[h.id]) {
      const earned = curCitadel >= h.unlockCitadelLevel;
      next.heroes[h.id] = {
        unlocked: earned,
        level: 1,
        xp: 0,
        stars: 1,
        skillPoints: earned ? 1 : 0,
        atkPoints: 0,
        defPoints: 0,
        logPoints: 0,
        gear: { weapon: 1, armor: 1, mount: 1 },
      };
    } else {
      if (!next.heroes[h.id].gear) {
        next.heroes[h.id].gear = { weapon: 1, armor: 1, mount: 1 };
      }
      if (!next.heroes[h.id].unlocked && curCitadel >= h.unlockCitadelLevel) {
        next.heroes[h.id].unlocked = true;
        next.heroes[h.id].skillPoints = Math.max(1, next.heroes[h.id].skillPoints);
      }
    }
  });

  // Accrue uncollected resources while away
  (['farm', 'sawmill', 'iron_mine', 'gold_mine'] as BuildingId[]).forEach((bId) => {
    const resKey = BUILDINGS[bId].resourceProduced!;
    const perSec = getResourceProductionPerHour(next, resKey) / 3600;
    const cap = getResourceProductionPerHour(next, resKey) * 3;
    const current = next.buildings[bId].uncollected ?? 0;
    next.buildings[bId].uncollected = Math.min(cap, current + perSec * elapsedSec);
    next.buildings[bId].lastHarvestAt = now;
  });

  next.lastSavedAt = now;
  return next;
}

export function createEnemyRaid(state: GameState, now: number): IncomingRaid {
  const candidates = state.mapTiles.filter(
    (t) => (t.type === 'ENEMY_CASTLE' || t.type === 'MONSTER') && !t.defeated
  );
  const source =
    candidates[Math.floor(Math.random() * candidates.length)] ||
    state.mapTiles.find((t) => t.type === 'MONSTER') ||
    {
      id: 'raider_camp',
      name: 'لصوص الصحراء',
      x: 240,
      y: 360,
    };
  const scale = Math.max(0.7, Math.min(2.8, state.buildings.citadel.level * 0.42));
  const troops: Partial<Record<TroopId, number>> = {
    infantry_t1: Math.round(20 * scale),
    cavalry_t1: Math.round(14 * scale),
    archer_t1: Math.round(12 * scale),
  };
  return {
    id: `raid_${now}_${Math.random().toString(36).slice(2, 5)}`,
    attackerName: 'غارة ' + source.name,
    fromTileId: source.id,
    fromX: source.x,
    fromY: source.y,
    troops,
    power: getTroopForcePower(troops),
    startedAt: now,
    endsAt: now + 35000, // 35s warning so player can shield or train
  };
}

export function resolveDefenseRaid(
  state: GameState,
  raid: IncomingRaid
): { report: BattleReport; defended: boolean; lostResources: Resources } {
  const vipDef = getVipInfo(state.vipPoints || 0).atkDefPct / 100;
  const wallLvl = state.buildings.wall?.level ?? 1;
  const towerLvl = state.buildings.watchtower?.level ?? 1;
  const wallMult =
    1 +
    state.techs.def_wall * 0.12 +
    state.buildings.citadel.level * 0.04 +
    wallLvl * 0.07 +
    towerLvl * 0.04;
  const defTechMult = 1 + state.techs.mil_defense * 0.1 + vipDef;
  let defScore = 0;
  for (const t of TROOP_LIST) {
    const c = state.troops[t.id] || 0;
    if (c <= 0) continue;
    defScore += c * (t.attack * 0.45 + (t.defense * 0.8 + t.hp * 0.5) * 0.55) * defTechMult * wallMult;
  }
  let atkScore = 0;
  for (const [id, count] of Object.entries(raid.troops)) {
    const c = count ?? 0;
    if (c <= 0) continue;
    const t = TROOPS[id as TroopId];
    atkScore += c * (t.attack * 0.65 + (t.defense * 0.6 + t.hp * 0.4) * 0.35);
  }

  const defended = defScore >= atkScore * 0.92;
  const lossRatio = defended
    ? Math.min(0.32, (atkScore / Math.max(1, defScore)) * 0.24)
    : Math.min(0.5, 0.28 + (1 - defScore / Math.max(1, atkScore)) * 0.22);

  const healRate = Math.min(0.88, 0.55 + state.techs.def_hospital * 0.05);
  const hospitalFree = Math.max(0, getHospitalCapacity(state) - getTotalWounded(state));
  let usedHosp = 0;

  const defenderInitial: Partial<Record<TroopId, number>> = {};
  const defenderLost: Partial<Record<TroopId, number>> = {};
  const defenderWounded: Partial<Record<TroopId, number>> = {};

  for (const t of TROOP_LIST) {
    const c = state.troops[t.id] || 0;
    if (c <= 0) continue;
    defenderInitial[t.id] = c;
    const casualties = Math.min(c, Math.round(c * lossRatio));
    if (casualties <= 0) continue;
    const toWound = Math.min(Math.round(casualties * healRate), Math.max(0, hospitalFree - usedHosp));
    usedHosp += toWound;
    const dead = Math.max(0, casualties - toWound);
    state.troops[t.id] = Math.max(0, c - casualties);
    if (toWound > 0) {
      state.wounded[t.id] = (state.wounded[t.id] || 0) + toWound;
      defenderWounded[t.id] = toWound;
    }
    if (dead > 0) defenderLost[t.id] = dead;
  }

  let lostResources = emptyResources();
  let loot = emptyResources();
  if (defended) {
    loot = { food: 350, wood: 300, iron: 200, gold: 45 };
    state.resources = addResources(state.resources, loot);
    state.stats.battlesWon += 1;
  } else {
    const protectedCap = state.buildings.warehouse.level * 12000;
    const raidableFood = Math.max(0, state.resources.food - Math.min(protectedCap, state.resources.food * 0.7));
    const raidableWood = Math.max(0, state.resources.wood - Math.min(protectedCap, state.resources.wood * 0.7));
    lostResources = {
      food: Math.min(600, Math.round(raidableFood * 0.2)),
      wood: Math.min(500, Math.round(raidableWood * 0.2)),
      iron: Math.min(250, Math.round(state.resources.iron * 0.1)),
      gold: 0,
    };
    state.resources = subtractResources(state.resources, lostResources);
    state.stats.battlesLost += 1;
  }

  const report: BattleReport = {
    id: `rep_raid_${Date.now()}`,
    timestamp: Date.now(),
    title: defended ? `صدّ ${raid.attackerName}!` : `تضرر السور أمام ${raid.attackerName}`,
    targetName: raid.attackerName,
    targetType: 'RAID',
    victory: defended,
    read: false,
    attackerInitial: { ...raid.troops },
    attackerLost: defended ? { ...raid.troops } : {},
    attackerWounded: {},
    defenderInitial,
    defenderLost,
    loot: defended ? loot : emptyResources(),
    xpGained: defended ? 45 : 10,
    powerDelta: -getTroopForcePower(defenderLost),
    summary: defended
      ? `صمدت أسوار قلعتك وحطمت جيش ${raid.attackerName} وغنمت بقايا إمداداته.`
      : `نجح العدو في نهب جزء من الموارد (${lostResources.food} قمح · ${lostResources.wood} خشب). فعّل درع السلام أو عزّز الحامية.`,
  };

  return { report, defended, lostResources };
}

export function loadGameState(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || typeof parsed !== 'object' || !parsed.buildings) return null;
    return applyOfflineProgress(parsed);
  } catch {
    return null;
  }
}

export function saveGameState(state: GameState): void {
  try {
    const snapshot = { ...state, lastSavedAt: Date.now() };
    localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function resetSave(): void {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
}

export function getHomeCoords(state?: GameState) {
  return state?.cityCoords ?? PLAYER_TILE_POS;
}

export function getSpatialChunkId(x: number, y: number): string {
  const cx = Math.max(0, Math.floor(x / WORLD_CHUNK_SIZE));
  const cy = Math.max(0, Math.floor(y / WORLD_CHUNK_SIZE));
  return `${cx}:${cy}`;
}
