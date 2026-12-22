import { useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Clock,
  Crown,
  Flame,
  HeartPulse,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  BUILDINGS,
  HERO_LIST,
  MAX_MARCH_SLOTS,
  RESOURCE_META,
  TECH_LIST,
  TROOPS,
  TROOP_LIST,
  getBuildingArtForLevel,
  getTroopArtForTier,
} from '../game/config';
import { getBuildingEvolution } from '../game/buildingEvolution';
import { getTroopVisualStyle } from '../game/characterVisuals';
import {
  canAfford,
  formatDuration,
  formatNum,
  getBuildingUpgradeCost,
  getBuildingUpgradeTimeSec,
  getHospitalCapacity,
  getInstantGoldCost,
  getMarchCapacity,
  getMaxMarchSlots,
  getResourceProductionPerHour,
  getTechUpgradeCost,
  getTechUpgradeTimeSec,
  getTotalOwnedTroops,
  getTotalWounded,
  isFreeFinishEligible,
} from '../game/engine';
import {
  BuildingId,
  GameState,
  ResourceKey,
  Resources,
  TechBranch,
  TechId,
  TroopId,
} from '../game/types';
import { BuildingSprite } from './BuildingSprites';
import { CutoutBuildingImg } from './CutoutBuildingImg';
import { ResourceGlyph } from './ResourceIcon';

interface BuildingModalProps {
  buildingId: BuildingId;
  state: GameState;
  now: number;
  onClose: () => void;
  onUpgradeBuilding: (id: BuildingId) => void;
  onInstantFinishUpgrade: () => void;
  onTrainTroop: (troopId: TroopId, count: number) => void;
  onInstantFinishTrain: (buildingId: 'barracks' | 'stables' | 'archery' | 'siege') => void;
  onStartResearch: (techId: TechId) => void;
  onInstantFinishResearch: () => void;
  onHealAll: () => void;
  onInstantFinishHeal: () => void;
  onHarvestResource: (id: BuildingId) => void;
  onClaimAllianceTribute: () => void;
  onGoToWorld: () => void;
  onUseSpeedup: (target: 'upgrade' | 'research' | 'heal' | 'train', buildingId?: string) => void;
  onFreeFinishUpgrade: () => void;
  onFreeFinishResearch: () => void;
}

function CostRow({ cost, have }: { cost: Resources; have: Resources }) {
  const keys: ResourceKey[] = ['food', 'wood', 'iron', 'gold'];
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
      {keys.map((k) => {
        if (cost[k] <= 0) return null;
        const ok = have[k] >= cost[k];
        return (
          <span
            key={k}
            className={`flex items-center gap-1 tabular-nums font-semibold ${
              ok ? 'text-[#f3e7ce]' : 'text-[#f87171]'
            }`}
          >
            <ResourceGlyph type={k} className="w-3.5 h-3.5" />
            <span>{formatNum(cost[k])}</span>
          </span>
        );
      })}
    </div>
  );
}

export function BuildingModal({
  buildingId,
  state,
  now,
  onClose,
  onUpgradeBuilding,
  onInstantFinishUpgrade,
  onTrainTroop,
  onInstantFinishTrain,
  onStartResearch,
  onInstantFinishResearch,
  onHealAll,
  onInstantFinishHeal,
  onHarvestResource,
  onClaimAllianceTribute,
  onGoToWorld,
  onUseSpeedup,
  onFreeFinishUpgrade,
  onFreeFinishResearch,
}: BuildingModalProps) {
  const def = BUILDINGS[buildingId];
  const bState = state.buildings[buildingId];
  const upgradeCost = getBuildingUpgradeCost(buildingId, bState.level);
  const upgradeTimeSec = getBuildingUpgradeTimeSec(buildingId, bState.level, state.vipPoints || 0);
  const affordableUpgrade = canAfford(state.resources, upgradeCost);
  const isUpgradingThis = state.upgradeQueue?.buildingId === buildingId;
  const anyUpgradeBusy = state.upgradeQueue !== null;
  const isMaxLevel = bState.level >= def.maxLevel;

  const isMilitary = def.kind === 'military';
  const buildingTroops = useMemo(
    () => (isMilitary ? TROOP_LIST.filter((t) => t.buildingId === buildingId) : []),
    [buildingId, isMilitary]
  );

  const [selectedTroopId, setSelectedTroopId] = useState<TroopId | null>(
    buildingTroops[0]?.id ?? null
  );
  const [tierFilter, setTierFilter] = useState<'all' | '1-4' | '5-8' | '9-12'>('all');
  const [trainCount, setTrainCount] = useState<number>(20);
  const [techBranch, setTechBranch] = useState<TechBranch>('military');

  const evo = getBuildingEvolution(buildingId, bState.level);
  const nextEvo = !isMaxLevel ? getBuildingEvolution(buildingId, bState.level + 1) : null;

  const filteredBuildingTroops = useMemo(() => {
    if (tierFilter === '1-4') return buildingTroops.filter((t) => t.tier <= 4);
    if (tierFilter === '5-8') return buildingTroops.filter((t) => t.tier >= 5 && t.tier <= 8);
    if (tierFilter === '9-12') return buildingTroops.filter((t) => t.tier >= 9);
    return buildingTroops;
  }, [buildingTroops, tierFilter]);

  const activeTroop =
    selectedTroopId && TROOPS[selectedTroopId]?.buildingId === buildingId
      ? TROOPS[selectedTroopId]
      : buildingTroops[0];

  const maxAffordableTrain = useMemo(() => {
    if (!activeTroop) return 0;
    const limits = (['food', 'wood', 'iron', 'gold'] as ResourceKey[]).map((k) =>
      activeTroop.cost[k] > 0 ? Math.floor(state.resources[k] / activeTroop.cost[k]) : 999
    );
    return Math.max(0, Math.min(200, ...limits));
  }, [activeTroop, state.resources]);

  const trainQty = Math.max(1, Math.min(trainCount, maxAffordableTrain || 1));
  const trainTotalCost: Resources = activeTroop
    ? {
        food: activeTroop.cost.food * trainQty,
        wood: activeTroop.cost.wood * trainQty,
        iron: activeTroop.cost.iron * trainQty,
        gold: activeTroop.cost.gold * trainQty,
      }
    : { food: 0, wood: 0, iron: 0, gold: 0 };

  const activeTrainJob = isMilitary
    ? state.trainQueues.find((q) => q.buildingId === buildingId)
    : undefined;

  const hasSpeedup =
    state.items.speed_10s > 0 || state.items.speed_30s > 0 || state.items.speed_2m > 0;

  const totalWounded = getTotalWounded(state);
  const healCost: Resources = useMemo(() => {
    return {
      food: Math.round(totalWounded * 10),
      wood: Math.round(totalWounded * 6),
      iron: Math.round(totalWounded * 3),
      gold: 0,
    };
  }, [totalWounded]);

  const todayStr = new Date(now).toISOString().slice(0, 10);
  const tributeClaimed = state.lastTributeDay === todayStr;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-black/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="royal-panel w-full max-w-2xl max-h-[88vh] rounded-2xl overflow-hidden flex flex-col animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#5a4326]/60 bg-[#17120d]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-16 h-16 rounded-xl bg-[#2a2016] border border-[#d4a64a]/70 flex items-center justify-center shrink-0 overflow-hidden p-0.5">
              {getBuildingArtForLevel(buildingId, bState.level) ? (
                <CutoutBuildingImg
                  src={getBuildingArtForLevel(buildingId, bState.level)!}
                  alt={def.name}
                  className="w-full h-full object-contain"
                  fallback={
                    <BuildingSprite
                      id={buildingId}
                      level={bState.level}
                      isUpgrading={isUpgradingThis}
                      className="w-14 h-14"
                    />
                  }
                />
              ) : (
                <BuildingSprite
                  id={buildingId}
                  level={bState.level}
                  isUpgrading={isUpgradingThis}
                  className="w-14 h-14"
                />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display font-bold text-2xl text-[#f7e7c4] truncate">
                  {def.name}
                </h2>
                <span className="text-xs font-semibold text-[#d4a64a] whitespace-nowrap tabular-nums">
                  المستوى {bState.level}
                </span>
                <span
                  className="px-2 py-0.5 rounded text-[10px] font-bold border whitespace-nowrap"
                  style={{
                    backgroundColor: 'rgba(18, 14, 10, 0.85)',
                    borderColor: evo.accentHex,
                    color: evo.accentHex,
                  }}
                >
                  {evo.eraName} · {evo.stageTitle}
                </span>
              </div>
              <p className="text-xs text-[#c2b08f] mt-0.5 line-clamp-1">{def.shortDesc}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg bg-[#281f17] border border-[#5a4326]/70 flex items-center justify-center text-[#c2b08f] hover:text-[#f3e7ce] hover:border-[#d4a64a] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {/* Architectural Evolution Preview (every upgrade Lv 1 -> 20 visibly evolves the building!) */}
          {!isMaxLevel && nextEvo && (() => {
            const currentArt = getBuildingArtForLevel(buildingId, bState.level);
            const nextLevelArt = getBuildingArtForLevel(buildingId, bState.level + 1);
            const hasDistinctNextArt = Boolean(
              currentArt && nextLevelArt && nextLevelArt !== currentArt
            );
            return (
              <div
                className="rounded-xl p-3 flex items-center justify-between gap-3 border"
                style={{
                  backgroundColor: 'rgba(17, 24, 34, 0.88)',
                  borderColor: `${nextEvo.accentHex}99`,
                }}
              >
                <div className="text-xs space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold" style={{ color: nextEvo.accentHex }}>
                      تطور الشكل عند المستوى {bState.level + 1} — {nextEvo.stageTitle}
                    </span>
                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#1a140e] border border-[#5a4326]/70 text-[#e7d6b3]">
                      {nextEvo.eraName}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#d6e4f5] leading-relaxed">
                    {nextEvo.visualPerk}
                    {hasDistinctNextArt ? ' — مع تغير التصميم المعماري بالكامل.' : '.'}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="w-12 h-12 rounded-lg bg-[#1d1610] border border-[#5a4326] overflow-hidden p-0.5">
                    {currentArt ? (
                      <CutoutBuildingImg
                        src={currentArt}
                        alt="الشكل الحالي"
                        className="w-full h-full object-contain opacity-85"
                        style={{ filter: evo.toneFilter }}
                      />
                    ) : (
                      <BuildingSprite
                        id={buildingId}
                        level={bState.level}
                        className="w-full h-full"
                      />
                    )}
                  </div>
                  <span className="font-bold text-xs" style={{ color: nextEvo.accentHex }}>
                    ←
                  </span>
                  <div
                    className="w-14 h-14 rounded-lg bg-[#1d1610] border-2 overflow-hidden p-0.5"
                    style={{
                      borderColor: nextEvo.accentHex,
                      boxShadow: `0 0 12px ${nextEvo.auraRgba}`,
                    }}
                  >
                    {nextLevelArt ? (
                      <CutoutBuildingImg
                        src={nextLevelArt}
                        alt="الشكل القادم"
                        className="w-full h-full object-contain"
                        style={{ filter: nextEvo.toneFilter }}
                      />
                    ) : (
                      <BuildingSprite
                        id={buildingId}
                        level={bState.level + 1}
                        className="w-full h-full"
                      />
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Upgrade Section */}
          <div className="rounded-xl bg-[#18120d] border border-[#5a4326]/55 p-4">
            <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
              <div className="flex items-center gap-2">
                <ArrowUpCircle className="w-4 h-4 text-[#f2cb72]" />
                <span className="text-sm font-bold text-[#f3e7ce]">
                  {isMaxLevel ? 'وصل المبنى لأعلى مستوى' : `ترقية إلى المستوى ${bState.level + 1}`}
                </span>
              </div>
              {!isMaxLevel && !isUpgradingThis && (
                <span className="flex items-center gap-1 text-xs text-[#c2b08f] tabular-nums">
                  <Clock className="w-3.5 h-3.5" />
                  {formatDuration(upgradeTimeSec * 1000)}
                </span>
              )}
            </div>

            {isUpgradingThis && state.upgradeQueue ? (
              <div className="space-y-3">
                <div className="h-2.5 rounded-full bg-[#120e0a] overflow-hidden border border-[#5a4326]/60">
                  <div
                    className="h-full bg-gradient-to-l from-[#f2cb72] to-[#b8842a] transition-all"
                    style={{
                      width: `${Math.min(
                        100,
                        ((now - state.upgradeQueue.startedAt) /
                          Math.max(1, state.upgradeQueue.endsAt - state.upgradeQueue.startedAt)) *
                          100
                      )}%`,
                    }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-semibold text-[#f2cb72] tabular-nums">
                    متبقي: {formatDuration(state.upgradeQueue.endsAt - now)}
                  </span>
                  <div className="flex items-center gap-2">
                    {isFreeFinishEligible(state, state.upgradeQueue.endsAt - now) ? (
                      <button
                        onClick={onFreeFinishUpgrade}
                        className="royal-btn-free px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        إنهاء مجاني!
                      </button>
                    ) : (
                      <>
                        {hasSpeedup && (
                          <button
                            onClick={() => onUseSpeedup('upgrade')}
                            className="royal-btn-secondary px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <Zap className="w-3.5 h-3.5 text-[#f2cb72]" />
                            تسريع بلفافة
                          </button>
                        )}
                        <button
                          onClick={onInstantFinishUpgrade}
                          disabled={
                            state.resources.gold < getInstantGoldCost(state.upgradeQueue.endsAt - now)
                          }
                          className="royal-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <ResourceGlyph type="gold" className="w-3.5 h-3.5" />
                          إنهاء فوري ({getInstantGoldCost(state.upgradeQueue.endsAt - now)})
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ) : !isMaxLevel ? (
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <CostRow cost={upgradeCost} have={state.resources} />
                <button
                  onClick={() => onUpgradeBuilding(buildingId)}
                  disabled={!affordableUpgrade || anyUpgradeBusy}
                  className="royal-btn-primary px-5 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  {anyUpgradeBusy ? 'البناء مشغول' : `ترقية إلى ${bState.level + 1}`}
                </button>
              </div>
            ) : null}
          </div>

          {/* Resource Producer Panel */}
          {def.kind === 'resource' && def.resourceProduced && (
            <div className="rounded-xl bg-[#18120d] border border-[#5a4326]/55 p-4 flex items-center justify-between gap-4 flex-wrap">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold text-[#f3e7ce]">
                  <ResourceGlyph type={def.resourceProduced} className="w-4 h-4" />
                  <span>إنتاج {RESOURCE_META[def.resourceProduced].name}</span>
                </div>
                <div className="text-xs text-[#c2b08f] tabular-nums">
                  المعدل: {formatNum(getResourceProductionPerHour(state, def.resourceProduced))} / ساعة
                  <span className="mx-2" aria-hidden="true">·</span>
                  جاهز للجمع: {formatNum(bState.uncollected ?? 0)}
                </div>
              </div>
              <button
                onClick={() => onHarvestResource(buildingId)}
                disabled={(bState.uncollected ?? 0) < 1}
                className="royal-btn-primary px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-3.5 h-3.5" />
                جمع الموارد
              </button>
            </div>
          )}

          {/* Military Training Panel */}
          {isMilitary && activeTroop && (
            <div className="space-y-4">
              {activeTrainJob && (
                <div className="rounded-xl bg-[#1a222b]/70 border border-[#3b82f6]/45 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#bfdbfe]">
                      جاري تدريب {activeTrainJob.count} × {TROOPS[activeTrainJob.troopId].name}
                    </span>
                    <span className="tabular-nums text-[#f2cb72]">
                      {formatDuration(activeTrainJob.endsAt - now)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#120e0a] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-l from-[#60a5fa] to-[#2563eb]"
                      style={{
                        width: `${Math.min(
                          100,
                          ((now - activeTrainJob.startedAt) /
                            Math.max(1, activeTrainJob.endsAt - activeTrainJob.startedAt)) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    {hasSpeedup && (
                      <button
                        onClick={() => onUseSpeedup('train', buildingId)}
                        className="royal-btn-secondary px-3 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Zap className="w-3 h-3 text-[#f2cb72]" />
                        تسريع
                      </button>
                    )}
                    <button
                      onClick={() =>
                        onInstantFinishTrain(buildingId as 'barracks' | 'stables' | 'archery' | 'siege')
                      }
                      disabled={state.resources.gold < getInstantGoldCost(activeTrainJob.endsAt - now)}
                      className="royal-btn-primary px-3 py-1 rounded text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      إنهاء فوري ({getInstantGoldCost(activeTrainJob.endsAt - now)})
                    </button>
                  </div>
                </div>
              )}

              {/* Compact tier filter for all 12 troop tiers */}
              <div className="flex items-center gap-1.5 p-1 bg-[#140f0a] rounded-lg border border-[#5a4326]/50">
                {(
                  [
                    ['all', 'الكل (1–12)'],
                    ['1-4', 'م1–4'],
                    ['5-8', 'م5–8'],
                    ['9-12', 'م9–12'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setTierFilter(key)}
                    className={`flex-1 py-1 px-2 rounded-md text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      tierFilter === key
                        ? 'bg-[#d4a64a] text-[#1c1308]'
                        : 'text-[#c2b08f] hover:text-[#f3e7ce]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Tier selector with painterly unit cards (12 tiers) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-64 overflow-y-auto pl-1">
                {filteredBuildingTroops.map((t) => {
                  const locked = bState.level < t.reqBuildingLevel;
                  const selected = activeTroop.id === t.id;
                  const unitArt = getTroopArtForTier(t.category, t.tier);
                  const tVis = getTroopVisualStyle(t.category, t.tier);
                  return (
                    <button
                      key={t.id}
                      onClick={() => setSelectedTroopId(t.id)}
                      style={
                        !locked
                          ? {
                              borderColor: selected ? '#f2cb72' : `${tVis.frameColor}77`,
                              boxShadow:
                                selected || tVis.hasGlow
                                  ? `0 0 14px ${tVis.auraRgba}`
                                  : undefined,
                            }
                          : undefined
                      }
                      className={`rounded-xl border text-right transition-all overflow-hidden cursor-pointer ${
                        selected
                          ? 'bg-[#2a2015]'
                          : 'bg-[#18120d] border-[#5a4326]/50 hover:border-[#d4a64a]/70'
                      } ${locked ? 'opacity-80' : ''}`}
                    >
                      <div className="relative h-24 overflow-hidden bg-[#120e0a]">
                        {!locked && tVis.hasSunHalo && (
                          <div
                            aria-hidden="true"
                            style={{
                              background: `radial-gradient(circle at 50% 35%, ${tVis.auraRgba} 0%, transparent 70%)`,
                            }}
                            className="pointer-events-none absolute inset-0"
                          />
                        )}
                        <img
                          src={unitArt}
                          alt={t.name}
                          referrerPolicy="no-referrer"
                          style={{
                            filter: locked
                              ? `${tVis.imgFilter} grayscale(0.42) brightness(0.86)`
                              : tVis.imgFilter,
                            transform: `scale(${tVis.scale})`,
                          }}
                          className="w-full h-full object-cover object-[50%_18%]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#18120d] via-transparent to-black/20" />
                        <span
                          style={{
                            backgroundColor: tVis.badgeBg,
                            borderColor: tVis.badgeBorder,
                            color: tVis.badgeText,
                          }}
                          className="absolute top-1 right-1 px-1.5 py-0.5 rounded border text-[10px] font-bold tabular-nums flex items-center gap-0.5"
                        >
                          {tVis.hasCrown && <Crown className="w-2.5 h-2.5" />}
                          م{t.tier}
                        </span>
                      </div>
                      <div className="p-2">
                        <div className="text-[11px] font-bold text-[#f3e7ce] truncate">{t.name}</div>
                        <div
                          style={{ color: locked ? '#b8a98a' : tVis.frameColor }}
                          className="text-[9px] truncate"
                        >
                          {tVis.weaponLabel}
                        </div>
                        <div className="mt-0.5 text-[10px] text-[#c2b08f] tabular-nums">
                          لديك: {formatNum(state.troops[t.id] || 0)}
                        </div>
                        {locked && (
                          <div className="mt-0.5 text-[10px] text-[#f87171]">
                            يتطلب م{t.reqBuildingLevel}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Selected troop details & training controls */}
              <div className="rounded-xl bg-[#18120d] border border-[#5a4326]/55 p-4 space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div
                      style={{
                        borderColor: getTroopVisualStyle(activeTroop.category, activeTroop.tier).frameColor,
                        boxShadow: `0 0 14px ${getTroopVisualStyle(activeTroop.category, activeTroop.tier).auraRgba}`,
                      }}
                      className="w-20 h-16 rounded-xl overflow-hidden border-2 shrink-0 bg-[#120e0a]"
                    >
                      <img
                        src={getTroopArtForTier(activeTroop.category, activeTroop.tier)}
                        alt={activeTroop.name}
                        referrerPolicy="no-referrer"
                        style={{
                          filter: getTroopVisualStyle(activeTroop.category, activeTroop.tier).imgFilter,
                        }}
                        className="w-full h-full object-cover object-[50%_18%]"
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="text-base font-bold text-[#f7e7c4]">{activeTroop.name}</h3>
                        <span
                          style={{
                            color: getTroopVisualStyle(activeTroop.category, activeTroop.tier).frameColor,
                          }}
                          className="text-[10px] font-bold"
                        >
                          {getTroopVisualStyle(activeTroop.category, activeTroop.tier).rankTitle}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#e7d6b3] mt-0.5">
                        <span>
                          السلاح:{' '}
                          <span className="font-semibold text-[#f2cb72]">
                            {getTroopVisualStyle(activeTroop.category, activeTroop.tier).weaponLabel}
                          </span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          الدرع:{' '}
                          <span className="font-semibold text-[#93c5fd]">
                            {getTroopVisualStyle(activeTroop.category, activeTroop.tier).armorLabel}
                          </span>
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#c2b08f] mt-1 tabular-nums">
                        <span>هجوم {activeTroop.attack}</span>
                        <span>·</span>
                      <span>دفاع {activeTroop.defense}</span>
                      <span>·</span>
                      <span>حمل {activeTroop.load}</span>
                      <span>·</span>
                        <span>سرعة {activeTroop.speed}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-[#d4a64a] font-semibold tabular-nums">
                    قوة الوحدة: {activeTroop.power}
                  </div>
                </div>

                {bState.level >= activeTroop.reqBuildingLevel ? (
                  <>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#c2b08f]">الكمية المطلوبة</span>
                        <span className="font-bold text-[#f2cb72] tabular-nums">{trainQty}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <input
                          type="range"
                          min={1}
                          max={Math.max(1, maxAffordableTrain || 1)}
                          value={trainQty}
                          onChange={(e) => setTrainCount(Number(e.target.value))}
                          className="flex-1 accent-[#d4a64a] cursor-pointer"
                        />
                        <button
                          onClick={() => setTrainCount(Math.max(1, maxAffordableTrain))}
                          className="royal-btn-secondary px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                        >
                          الحد الأقصى
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-4 flex-wrap pt-2 border-t border-[#5a4326]/40">
                      <div className="space-y-1">
                        <CostRow cost={trainTotalCost} have={state.resources} />
                        <div className="text-[11px] text-[#c2b08f] tabular-nums">
                          المدة: {formatDuration(activeTroop.trainTimeSec * trainQty * 1000)}
                        </div>
                      </div>
                      <button
                        onClick={() => onTrainTroop(activeTroop.id, trainQty)}
                        disabled={
                          Boolean(activeTrainJob) ||
                          maxAffordableTrain <= 0 ||
                          !canAfford(state.resources, trainTotalCost)
                        }
                        className="royal-btn-primary px-5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                      >
                        <Swords className="w-4 h-4" />
                        {activeTrainJob ? 'التدريب جارٍ' : `تدريب ${trainQty}`}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-[#f87171] font-semibold">
                    رقّ {def.name} إلى المستوى {activeTroop.reqBuildingLevel} لفتح تدريب هذه الفئة.
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Academy Research Panel */}
          {buildingId === 'academy' && (
            <div className="space-y-3">
              {state.researchQueue && (
                <div className="rounded-xl bg-[#1a222b]/70 border border-[#3b82f6]/45 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#bfdbfe]">
                      جاري بحث: {TECH_LIST.find((t) => t.id === state.researchQueue?.techId)?.name} (م
                      {state.researchQueue.targetLevel})
                    </span>
                    <span className="tabular-nums text-[#f2cb72]">
                      {formatDuration(state.researchQueue.endsAt - now)}
                    </span>
                  </div>
                  <div className="flex justify-end gap-2">
                    {isFreeFinishEligible(state, state.researchQueue.endsAt - now) ? (
                      <button
                        onClick={onFreeFinishResearch}
                        className="royal-btn-free px-3.5 py-1 rounded text-[11px] font-bold cursor-pointer"
                      >
                        إنهاء مجاني!
                      </button>
                    ) : (
                      <>
                        {hasSpeedup && (
                          <button
                            onClick={() => onUseSpeedup('research')}
                            className="royal-btn-secondary px-3 py-1 rounded text-[11px] font-semibold cursor-pointer"
                          >
                            تسريع
                          </button>
                        )}
                        <button
                          onClick={onInstantFinishResearch}
                          disabled={
                            state.resources.gold <
                            getInstantGoldCost(state.researchQueue.endsAt - now)
                          }
                          className="royal-btn-primary px-3 py-1 rounded text-[11px] font-bold cursor-pointer"
                        >
                          إنهاء فوري ({getInstantGoldCost(state.researchQueue.endsAt - now)})
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-1 p-1 bg-[#140f0a] rounded-lg border border-[#5a4326]/50">
                {(
                  [
                    ['military', 'الحرب'],
                    ['economy', 'الاقتصاد'],
                    ['defense', 'الدفاع'],
                  ] as [TechBranch, string][]
                ).map(([br, label]) => (
                  <button
                    key={br}
                    onClick={() => setTechBranch(br)}
                    className={`flex-1 py-1.5 px-3 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                      techBranch === br
                        ? 'bg-[#d4a64a] text-[#1c1308]'
                        : 'text-[#c2b08f] hover:text-[#f3e7ce]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="grid gap-2.5">
                {TECH_LIST.filter((t) => t.branch === techBranch).map((tech) => {
                  const lvl = state.techs[tech.id] || 0;
                  const cost = getTechUpgradeCost(tech.id, lvl);
                  const timeSec = getTechUpgradeTimeSec(tech.id, lvl, state.vipPoints || 0);
                  const locked = bState.level < tech.reqAcademyLevel;
                  const maxxed = lvl >= tech.maxLevel;
                  const canDo = !locked && !maxxed && !state.researchQueue && canAfford(state.resources, cost);

                  return (
                    <div
                      key={tech.id}
                      className="rounded-xl bg-[#18120d] border border-[#5a4326]/55 p-3.5 flex items-center justify-between gap-4 flex-wrap"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-center gap-2 text-sm font-bold text-[#f3e7ce]">
                          <span>{tech.name}</span>
                          <span className="text-xs text-[#d4a64a] tabular-nums">
                            {lvl}/{tech.maxLevel}
                          </span>
                        </div>
                        <div className="text-xs text-[#c2b08f]">{tech.bonusPerLevel}</div>
                        {!maxxed && <CostRow cost={cost} have={state.resources} />}
                        {locked && (
                          <div className="text-[11px] text-[#f87171]">
                            يتطلب أكاديمية مستوى {tech.reqAcademyLevel}
                          </div>
                        )}
                      </div>
                      <button
                        onClick={() => onStartResearch(tech.id)}
                        disabled={!canDo}
                        className="royal-btn-primary px-4 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                      >
                        {maxxed ? 'مكتمل' : `بحث (${formatDuration(timeSec * 1000)})`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Hospital Panel */}
          {buildingId === 'hospital' && (
            <div className="rounded-xl bg-[#18120d] border border-[#5a4326]/55 p-4 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="font-bold text-[#f3e7ce] flex items-center gap-2">
                  <HeartPulse className="w-4 h-4 text-[#f87171]" />
                  الجرحى في المستشفى
                </span>
                <span className="text-xs text-[#c2b08f] tabular-nums">
                  {formatNum(totalWounded)} / {formatNum(getHospitalCapacity(state))}
                </span>
              </div>

              {state.healQueue ? (
                <div className="space-y-2 pt-2">
                  <div className="flex items-center justify-between text-xs text-[#86efac]">
                    <span>جاري علاج المصابين...</span>
                    <span className="tabular-nums">{formatDuration(state.healQueue.endsAt - now)}</span>
                  </div>
                  <div className="flex justify-end gap-2">
                    {hasSpeedup && (
                      <button
                        onClick={() => onUseSpeedup('heal')}
                        className="royal-btn-secondary px-3 py-1 rounded text-[11px] font-semibold cursor-pointer"
                      >
                        تسريع
                      </button>
                    )}
                    <button
                      onClick={onInstantFinishHeal}
                      disabled={state.resources.gold < getInstantGoldCost(state.healQueue.endsAt - now)}
                      className="royal-btn-primary px-3 py-1 rounded text-[11px] font-bold cursor-pointer"
                    >
                      إنهاء فوري ({getInstantGoldCost(state.healQueue.endsAt - now)})
                    </button>
                  </div>
                </div>
              ) : totalWounded > 0 ? (
                <>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {TROOP_LIST.filter((t) => (state.wounded[t.id] || 0) > 0).map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#120e0a] border border-[#5a4326]/40"
                      >
                        <span>{t.name}</span>
                        <span className="text-[#fca5a5] font-bold tabular-nums">
                          {state.wounded[t.id]}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-3 flex-wrap pt-2 border-t border-[#5a4326]/40">
                    <CostRow cost={healCost} have={state.resources} />
                    <button
                      onClick={onHealAll}
                      disabled={!canAfford(state.resources, healCost)}
                      className="royal-btn-primary px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
                    >
                      علاج الكل
                    </button>
                  </div>
                </>
              ) : (
                <p className="text-xs text-[#c2b08f]">
                  لا يوجد جرحى حالياً. جميع جنودك جاهزون للمعركة.
                </p>
              )}
            </div>
          )}

          {/* Embassy / Alliance Panel */}
          {buildingId === 'embassy' && (
            <div className="rounded-xl bg-[#18120d] border border-[#5a4326]/55 p-4 space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <Shield className="w-5 h-5 text-[#f2cb72]" />
                  <div>
                    <div className="text-sm font-bold text-[#f7e7c4]">
                      تحالف {state.allianceName}
                    </div>
                    <div className="text-xs text-[#c2b08f]">
                      رتبتك: نائب السلطان · أعضاء نشطون: 42
                    </div>
                  </div>
                </div>
                <button
                  onClick={onClaimAllianceTribute}
                  disabled={tributeClaimed}
                  className="royal-btn-primary px-4 py-2 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                >
                  {tributeClaimed ? 'تم استلام العطية اليومية' : 'استلام عطية التحالف'}
                </button>
              </div>
              <p className="text-xs text-[#c2b08f] leading-relaxed">
                يمنحك التحالف عطية يومية من القمح والخشب والحديد والذهب تزداد كلما ارتفع مستوى سفارة التحالف.
              </p>
            </div>
          )}

          {/* Warehouse Panel */}
          {buildingId === 'warehouse' && (
            <div className="rounded-xl bg-[#18120d] border border-[#5a4326]/55 p-4 text-xs text-[#c2b08f] space-y-1.5">
              <div className="text-sm font-bold text-[#f3e7ce]">سعة الحماية الآمنة</div>
              <p className="tabular-nums">
                يحمي المخزن حالياً حتى{' '}
                <span className="text-[#f2cb72] font-bold">
                  {formatNum(bState.level * 12000)}
                </span>{' '}
                من كل مورد ضد الغارات المعادية.
              </p>
            </div>
          )}

          {/* Wall Defense Panel */}
          {buildingId === 'wall' && (
            <div className="rounded-xl bg-[#121c29] border border-[#2d6ca8]/65 p-4 text-xs text-[#dbeafe] space-y-1.5">
              <div className="text-sm font-bold text-[#f2cb72]">صلابة التحصينات الدفاعية</div>
              <p className="tabular-nums">
                يمنح السور الملكي حالياً مكافأة دفاع{' '}
                <span className="text-[#93c5fd] font-bold">+{bState.level * 7}%</span>{' '}
                ضد جميع الغارات المعادية ويقلل خسائر الحامية.
              </p>
            </div>
          )}

          {/* Watchtower Intelligence Panel */}
          {buildingId === 'watchtower' && (
            <div className="rounded-xl bg-[#121c29] border border-[#2d6ca8]/65 p-4 text-xs text-[#dbeafe] space-y-1.5">
              <div className="text-sm font-bold text-[#f2cb72]">مدى الرصد والإنذار المبكر</div>
              <p className="tabular-nums">
                يمنح برج المراقبة حالياً مكافأة دعم دفاعي{' '}
                <span className="text-[#93c5fd] font-bold">+{bState.level * 4}%</span>{' '}
                ويكشف تفاصيل الغزاة القادمين بدقة أعلى كلما ارتفع مستواه.
              </p>
            </div>
          )}

          {/* Citadel Overview Panel */}
          {buildingId === 'citadel' && (
            <div className="rounded-xl bg-[#18120d] border border-[#5a4326]/55 p-4 space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                <div className="p-2.5 rounded-lg bg-[#120e0a] border border-[#5a4326]/40">
                  <Users className="w-4 h-4 text-[#d4a64a] mx-auto mb-1" />
                  <div className="text-[11px] text-[#c2b08f]">حجم المسيرة</div>
                  <div className="text-sm font-bold text-[#f7e7c4] tabular-nums">
                    {formatNum(getMarchCapacity(state))}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#120e0a] border border-[#5a4326]/40">
                  <Swords className="w-4 h-4 text-[#fca5a5] mx-auto mb-1" />
                  <div className="text-[11px] text-[#c2b08f]">إجمالي الجيش</div>
                  <div className="text-sm font-bold text-[#f7e7c4] tabular-nums">
                    {formatNum(getTotalOwnedTroops(state))}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#120e0a] border border-[#5a4326]/40">
                  <Crown className="w-4 h-4 text-[#f2cb72] mx-auto mb-1" />
                  <div className="text-[11px] text-[#c2b08f]">الأمراء</div>
                  <div className="text-sm font-bold text-[#f7e7c4] tabular-nums">
                    {HERO_LIST.filter((h) => state.heroes[h.id].unlocked).length} / {HERO_LIST.length}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#120e0a] border border-[#5a4326]/40">
                  <Flame className="w-4 h-4 text-[#60a5fa] mx-auto mb-1" />
                  <div className="text-[11px] text-[#c2b08f]">الحملات المتاحة</div>
                  <div className="text-sm font-bold text-[#f7e7c4] tabular-nums">
                    {getMaxMarchSlots(state)} / {MAX_MARCH_SLOTS}
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 flex-wrap pt-1">
                <span className="text-[11px] text-[#c2b08f] leading-relaxed">
                  الأمراء: م2 حتشبسوت · م4 تحتمس · م6 إمحوتب · م9 نفرتاري · م12 رمسيس — والحملات حتى 6 عند القلعة م9.
                </span>
                <button
                  onClick={() => {
                    onClose();
                    onGoToWorld();
                  }}
                  className="royal-btn-secondary px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <Flame className="w-3.5 h-3.5 text-[#f2cb72]" />
                  خريطة المملكة
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
