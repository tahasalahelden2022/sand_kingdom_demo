/**
 * Throne of Sands (عرش الرمال) — Reference Server-Authoritative Combat Resolver
 * Zero-dependency deterministic engine suitable for Node.js / Worker processes.
 * Ensures every battle is 100% reproducible given (inputs + combatSeed).
 */

export type TroopCategory = 'infantry' | 'cavalry' | 'archer' | 'siege';

export interface TroopStats {
  id: string;
  category: TroopCategory;
  tier: 1 | 2 | 3 | 4;
  attack: number;
  defense: number;
  hp: number;
  load: number;
  power: number;
}

export interface CombatantForce {
  ownerId: string;
  troops: Record<string, number>;
  atkBonusPct: number;     // Tech + Commander + Gear + VIP
  defBonusPct: number;
  specialty?: TroopCategory;
  wallBonusPct?: number;   // Defender only: Wall + Watchtower + Territory
  hospitalCapacityFree: number;
  hospitalSaveRate: number; // 0.50 .. 0.90
}

export interface BattleInput {
  combatSeed: number;
  targetType: 'MONSTER' | 'ENEMY_CASTLE' | 'THRONE';
  attackers: CombatantForce[]; // Supports multi-player Alliance Rallies
  defender: CombatantForce;
  availableLoot: { food: number; wood: number; iron: number; gold: number };
}

export interface BattleResolution {
  victory: boolean;
  combatSeed: number;
  counterMultiplier: number;
  attackerEffectiveScore: number;
  defenderEffectiveScore: number;
  attackerTotalLost: Record<string, number>;
  attackerTotalWounded: Record<string, number>;
  attackerSurvivors: Record<string, number>;
  defenderLost: Record<string, number>;
  defenderWounded: Record<string, number>;
  lootClaimed: { food: number; wood: number; iron: number; gold: number };
  timestampIso: string;
}

/** Deterministic seeded PRNG (Mulberry32) */
export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Infantry > Cavalry > Archer > Infantry (4-tier rock-paper-scissors triangle) */
export function computeCounterMultiplier(
  atkTroops: Record<string, number>,
  defTroops: Record<string, number>,
  catalog: Record<string, TroopStats>
): number {
  const getMix = (map: Record<string, number>) => {
    const mix: Record<TroopCategory, number> = { infantry: 0, cavalry: 0, archer: 0, siege: 0 };
    let total = 0;
    for (const [id, count] of Object.entries(map)) {
      if (count <= 0 || !catalog[id]) continue;
      mix[catalog[id].category] += count;
      total += count;
    }
    if (total > 0) {
      mix.infantry /= total;
      mix.cavalry /= total;
      mix.archer /= total;
      mix.siege /= total;
    }
    return mix;
  };

  const a = getMix(atkTroops);
  const d = getMix(defTroops);
  const advantage =
    a.infantry * d.cavalry + a.cavalry * d.archer + a.archer * d.infantry;
  const disadvantage =
    d.infantry * a.cavalry + d.cavalry * a.archer + d.archer * a.infantry;
  return Number(Math.max(0.84, Math.min(1.24, 1 + (advantage - disadvantage) * 0.45)).toFixed(3));
}

export function resolveAuthoritativeBattle(
  input: BattleInput,
  catalog: Record<string, TroopStats>
): BattleResolution {
  const rng = createSeededRng(input.combatSeed);

  // Aggregate all attacking rally participants into a combined force map
  const combinedAtk: Record<string, number> = {};
  let weightedAtkBonus = 0;
  let weightedDefBonus = 0;
  let totalAtkUnits = 0;
  let totalLoadCap = 0;

  for (const f of input.attackers) {
    for (const [id, cnt] of Object.entries(f.troops)) {
      if (cnt <= 0 || !catalog[id]) continue;
      combinedAtk[id] = (combinedAtk[id] ?? 0) + cnt;
      totalAtkUnits += cnt;
      weightedAtkBonus += cnt * f.atkBonusPct;
      weightedDefBonus += cnt * f.defBonusPct;
      totalLoadCap += cnt * catalog[id].load;
    }
  }

  const avgAtkBonus = totalAtkUnits > 0 ? weightedAtkBonus / totalAtkUnits : 0;
  const avgDefBonus = totalAtkUnits > 0 ? weightedDefBonus / totalAtkUnits : 0;

  const counterMult = computeCounterMultiplier(combinedAtk, input.defender.troops, catalog);

  let atkScore = 0;
  for (const [id, cnt] of Object.entries(combinedAtk)) {
    const t = catalog[id];
    const siegeWallMult =
      t.category === 'siege' && input.targetType !== 'MONSTER' ? 1.38 : 1.0;
    const unitAtk = t.attack * (1 + avgAtkBonus / 100) * siegeWallMult;
    const unitDur = (t.defense * 0.7 + t.hp * 0.45) * (1 + avgDefBonus / 100);
    atkScore += cnt * (unitAtk * 0.65 + unitDur * 0.35);
  }
  atkScore *= counterMult;

  const wallMult = 1 + (input.defender.wallBonusPct ?? 0) / 100;
  let defScore = 0;
  for (const [id, cnt] of Object.entries(input.defender.troops)) {
    const t = catalog[id];
    if (!t || cnt <= 0) continue;
    const unitAtk = t.attack * (1 + input.defender.atkBonusPct / 100);
    const unitDur = (t.defense * 0.75 + t.hp * 0.45) * (1 + input.defender.defBonusPct / 100);
    defScore += cnt * (unitAtk * 0.55 + unitDur * 0.45) * wallMult;
  }

  // Deterministic +-4% battle variance derived solely from server seed
  const variance = 0.96 + rng() * 0.08;
  const effectiveAtk = atkScore * variance;
  const victory = effectiveAtk >= defScore;

  const atkCasualtyRate = victory
    ? Math.min(0.65, Math.pow(defScore / Math.max(1, effectiveAtk), 1.35) * 0.52)
    : Math.min(0.88, 0.48 + (1 - effectiveAtk / Math.max(1, defScore)) * 0.4);

  const defCasualtyRate = victory
    ? 1.0
    : Math.min(0.8, Math.pow(effectiveAtk / Math.max(1, defScore), 1.1) * 0.72);

  // Distribute attacker casualties into Wounded (up to Hospital Cap) vs Dead
  const totalAtkHospFree = input.attackers.reduce((s, f) => s + f.hospitalCapacityFree, 0);
  const avgSaveRate = input.attackers[0]?.hospitalSaveRate ?? 0.6;
  let usedAtkHosp = 0;

  const attackerTotalLost: Record<string, number> = {};
  const attackerTotalWounded: Record<string, number> = {};
  const attackerSurvivors: Record<string, number> = {};

  for (const [id, cnt] of Object.entries(combinedAtk)) {
    const casualties = Math.min(cnt, Math.round(cnt * atkCasualtyRate));
    const wounded = Math.min(
      Math.round(casualties * avgSaveRate),
      Math.max(0, totalAtkHospFree - usedAtkHosp)
    );
    usedAtkHosp += wounded;
    const dead = Math.max(0, casualties - wounded);
    const alive = Math.max(0, cnt - casualties);

    if (dead > 0) attackerTotalLost[id] = dead;
    if (wounded > 0) attackerTotalWounded[id] = wounded;
    if (alive > 0) attackerSurvivors[id] = alive;
  }

  let usedDefHosp = 0;
  const defenderLost: Record<string, number> = {};
  const defenderWounded: Record<string, number> = {};
  for (const [id, cnt] of Object.entries(input.defender.troops)) {
    if (cnt <= 0) continue;
    const casualties = Math.min(cnt, Math.round(cnt * defCasualtyRate));
    const wounded = Math.min(
      Math.round(casualties * input.defender.hospitalSaveRate),
      Math.max(0, input.defender.hospitalCapacityFree - usedDefHosp)
    );
    usedDefHosp += wounded;
    const dead = Math.max(0, casualties - wounded);
    if (dead > 0) defenderLost[id] = dead;
    if (wounded > 0) defenderWounded[id] = wounded;
  }

  // Clamp loot to surviving carry capacity
  let lootClaimed = { food: 0, wood: 0, iron: 0, gold: 0 };
  if (victory) {
    const availTotal =
      input.availableLoot.food +
      input.availableLoot.wood +
      input.availableLoot.iron +
      input.availableLoot.gold;
    const scale = availTotal > totalLoadCap ? totalLoadCap / Math.max(1, availTotal) : 1;
    lootClaimed = {
      food: Math.floor(input.availableLoot.food * scale),
      wood: Math.floor(input.availableLoot.wood * scale),
      iron: Math.floor(input.availableLoot.iron * scale),
      gold: Math.floor(input.availableLoot.gold * scale),
    };
  }

  return {
    victory,
    combatSeed: input.combatSeed,
    counterMultiplier: counterMult,
    attackerEffectiveScore: Math.round(effectiveAtk),
    defenderEffectiveScore: Math.round(defScore),
    attackerTotalLost,
    attackerTotalWounded,
    attackerSurvivors,
    defenderLost,
    defenderWounded,
    lootClaimed,
    timestampIso: new Date().toISOString(),
  };
}
