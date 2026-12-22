/**
 * Throne of Sands (عرش الرمال) — Reference City Building Finite State Machine
 * Handles server-authoritative transitions, resource validation, queue limits,
 * VIP free-finish threshold, alliance help time reduction, and power calculation.
 */

export type BuildingFsmState = 'IDLE' | 'UPGRADING' | 'TRAINING' | 'RESEARCHING';

export interface ResourceBag {
  food: number;
  wood: number;
  iron: number;
  gold: number;
}

export interface BuildingSlot {
  slotIndex: number;
  buildingType: string;
  level: number;
  maxLevel: number;
  state: BuildingFsmState;
  startedAtMs: number | null;
  endsAtMs: number | null;
  helpReceivedCount: number;
  pendingCost: ResourceBag | null;
}

export interface CityContext {
  cityId: string;
  resources: ResourceBag;
  slots: BuildingSlot[];
  activeUpgradeQueueLimit: number;
  vipFreeFinishSec: number;
  vipBuildSpeedPct: number;
}

export type CityCommandResult =
  | { ok: true; state: BuildingFsmState; endsAtMs: number | null; level: number }
  | { ok: false; code: 'INVALID_SLOT' | 'BUSY' | 'QUEUE_FULL' | 'MAX_LEVEL' | 'INSUFFICIENT_RESOURCES' | 'NOT_ELIGIBLE' };

export function computeUpgradeCost(base: ResourceBag, currentLevel: number): ResourceBag {
  const mult = Math.pow(1.48, Math.max(0, currentLevel - 1));
  return {
    food: Math.round(base.food * mult),
    wood: Math.round(base.wood * mult),
    iron: Math.round(base.iron * mult),
    gold: Math.round(base.gold * mult),
  };
}

export function computeUpgradeDurationMs(
  baseSec: number,
  currentLevel: number,
  vipBuildSpeedPct: number
): number {
  const rawSec = baseSec * Math.pow(1.36, Math.max(0, currentLevel - 1));
  const scaled = rawSec / (1 + vipBuildSpeedPct / 100);
  return Math.max(3000, Math.round(scaled * 1000));
}

export function startUpgrade(
  city: CityContext,
  slotIndex: number,
  cost: ResourceBag,
  durationMs: number,
  nowMs: number
): CityCommandResult {
  const slot = city.slots.find((s) => s.slotIndex === slotIndex);
  if (!slot) return { ok: false, code: 'INVALID_SLOT' };
  if (slot.state !== 'IDLE') return { ok: false, code: 'BUSY' };
  if (slot.level >= slot.maxLevel) return { ok: false, code: 'MAX_LEVEL' };

  const activeUpgrades = city.slots.filter((s) => s.state === 'UPGRADING').length;
  if (activeUpgrades >= city.activeUpgradeQueueLimit) {
    return { ok: false, code: 'QUEUE_FULL' };
  }

  if (
    city.resources.food < cost.food ||
    city.resources.wood < cost.wood ||
    city.resources.iron < cost.iron ||
    city.resources.gold < cost.gold
  ) {
    return { ok: false, code: 'INSUFFICIENT_RESOURCES' };
  }

  city.resources.food -= cost.food;
  city.resources.wood -= cost.wood;
  city.resources.iron -= cost.iron;
  city.resources.gold -= cost.gold;

  slot.state = 'UPGRADING';
  slot.startedAtMs = nowMs;
  slot.endsAtMs = nowMs + durationMs;
  slot.helpReceivedCount = 0;
  slot.pendingCost = { ...cost };

  return { ok: true, state: slot.state, endsAtMs: slot.endsAtMs, level: slot.level };
}

export function applyAllianceHelp(
  city: CityContext,
  slotIndex: number,
  maxHelps: number,
  nowMs: number
): CityCommandResult {
  const slot = city.slots.find((s) => s.slotIndex === slotIndex);
  if (!slot || slot.state === 'IDLE' || slot.endsAtMs === null) {
    return { ok: false, code: 'NOT_ELIGIBLE' };
  }
  if (slot.helpReceivedCount >= maxHelps) {
    return { ok: false, code: 'NOT_ELIGIBLE' };
  }
  const remainingMs = Math.max(0, slot.endsAtMs - nowMs);
  const reductionMs = Math.max(15_000, Math.round(remainingMs * 0.08));
  slot.endsAtMs = Math.max(nowMs, slot.endsAtMs - reductionMs);
  slot.helpReceivedCount += 1;
  return { ok: true, state: slot.state, endsAtMs: slot.endsAtMs, level: slot.level };
}

export function tryFreeFinish(
  city: CityContext,
  slotIndex: number,
  nowMs: number
): CityCommandResult {
  const slot = city.slots.find((s) => s.slotIndex === slotIndex);
  if (!slot || slot.state !== 'UPGRADING' || slot.endsAtMs === null) {
    return { ok: false, code: 'NOT_ELIGIBLE' };
  }
  if (slot.endsAtMs - nowMs > city.vipFreeFinishSec * 1000) {
    return { ok: false, code: 'NOT_ELIGIBLE' };
  }
  return completeUpgrade(slot);
}

export function cancelUpgradeWithRefund(city: CityContext, slotIndex: number): CityCommandResult {
  const slot = city.slots.find((s) => s.slotIndex === slotIndex);
  if (!slot || slot.state !== 'UPGRADING') {
    return { ok: false, code: 'NOT_ELIGIBLE' };
  }
  if (slot.pendingCost) {
    // 50% standard resource refund on cancelled builds
    city.resources.food += Math.floor(slot.pendingCost.food * 0.5);
    city.resources.wood += Math.floor(slot.pendingCost.wood * 0.5);
    city.resources.iron += Math.floor(slot.pendingCost.iron * 0.5);
    city.resources.gold += Math.floor(slot.pendingCost.gold * 0.5);
  }
  slot.state = 'IDLE';
  slot.startedAtMs = null;
  slot.endsAtMs = null;
  slot.pendingCost = null;
  return { ok: true, state: 'IDLE', endsAtMs: null, level: slot.level };
}

export function tickCityTimers(city: CityContext, nowMs: number): number[] {
  const completedSlots: number[] = [];
  for (const slot of city.slots) {
    if (slot.state === 'UPGRADING' && slot.endsAtMs !== null && nowMs >= slot.endsAtMs) {
      completeUpgrade(slot);
      completedSlots.push(slot.slotIndex);
    }
  }
  return completedSlots;
}

function completeUpgrade(slot: BuildingSlot): CityCommandResult {
  slot.level = Math.min(slot.maxLevel, slot.level + 1);
  slot.state = 'IDLE';
  slot.startedAtMs = null;
  slot.endsAtMs = null;
  slot.pendingCost = null;
  return { ok: true, state: 'IDLE', endsAtMs: null, level: slot.level };
}

export function calculateBuildingPower(slots: BuildingSlot[]): number {
  return slots.reduce((sum, s) => {
    const weight = s.buildingType === 'citadel' ? 140 : s.buildingType === 'wall' ? 70 : 45;
    return sum + s.level * weight;
  }, 0);
}
