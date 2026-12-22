import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Castle,
  Crown,
  Flame,
  Handshake,
  Map as MapIcon,
  MessageSquare,
  Package,
  ScrollText,
  Settings,
  Shield,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AllianceView } from './components/AllianceView';
import { BuildingModal } from './components/BuildingModal';
import { ChatModal } from './components/ChatModal';
import { CityView } from './components/CityView';
import { DailyRewardsModal } from './components/DailyRewardsModal';
import { HeroesView } from './components/HeroesView';
import { BagView, QuestsView, ReportsView, ResearchView } from './components/PanelsModal';
import { ResourceGlyph } from './components/ResourceIcon';
import { RoyalWheelModal } from './components/RoyalWheelModal';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { VipModal } from './components/VipModal';
import { WorldMapView } from './components/WorldMapView';
import {
  ALLIANCE_CHAT_REPLIES,
  BUILDINGS,
  DAILY_LOGIN_REWARDS,
  GEAR_META,
  HERO_LIST,
  HEROES,
  ITEMS,
  PLAYER_TILE_POS,
  QUESTS,
  RESOURCE_META,
  TECHS,
  TECH_LIST,
  TROOPS,
  TROOP_LIST,
  WheelRewardDef,
} from './game/config';
import {
  addResources,
  canAfford,
  computeThroneSlowZoneImpact,
  createEnemyRaid,
  createInitialGameState,
  emptyResources,
  formatDuration,
  formatNum,
  getArmyLoad,
  getBuildingUpgradeCost,
  getBuildingUpgradeTimeSec,
  getGatherDurationMs,
  getHeroGearCost,
  getHomeCoords,
  getInstantGoldCost,
  getMarchDurationMs,
  getMaxMarchSlots,
  getPlayerPower,
  getResourceProductionPerHour,
  getScoutDurationMs,
  getTechUpgradeCost,
  getTechUpgradeTimeSec,
  getTotalWounded,
  getVipInfo,
  grantHeroXp,
  isFreeFinishEligible,
  loadGameState,
  resetSave,
  resolveBattle,
  resolveDefenseRaid,
  saveGameState,
  subtractResources,
} from './game/engine';
import { gameAudio } from './game/sound';
import {
  ActiveTab,
  BattleReport,
  BuildingId,
  GameState,
  HeroGear,
  HeroId,
  ItemId,
  MapTile,
  MarchPurpose,
  ResourceKey,
  ScreenMode,
  TechId,
  TroopId,
} from './game/types';

interface Toast {
  id: number;
  text: string;
  tone: 'gold' | 'green' | 'red';
}

export default function App() {
  const [savedSnapshot] = useState<GameState | null>(() => loadGameState());
  const [screen, setScreen] = useState<ScreenMode>('TITLE');
  const [gameState, setGameState] = useState<GameState>(
    () => savedSnapshot ?? createInitialGameState()
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('CITY');
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingId | null>(null);
  const [showWheel, setShowWheel] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showVip, setShowVip] = useState(false);
  const [showDaily, setShowDaily] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [focusTarget, setFocusTarget] = useState<{ id: BuildingId; nonce: number } | null>(null);
  const [now, setNow] = useState<number>(() => Date.now());
  const [toasts, setToasts] = useState<Toast[]>([]);
  const toastSeq = useRef(1);

  const pushToast = useCallback((text: string, tone: Toast['tone'] = 'gold') => {
    const id = toastSeq.current++;
    setToasts((prev) => [...prev.slice(-2), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  // Sync audio mute
  useEffect(() => {
    gameAudio.muted = gameState.muted;
  }, [gameState.muted]);

  // Save periodically and on state change (throttled)
  const saveTimerRef = useRef<number | null>(null);
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      saveGameState(gameState);
    }, 450);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [gameState, screen]);

  // Save reliably when closing or refreshing tab
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const onUnload = () => saveGameState(gameState);
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [gameState, screen]);

  // Real-time game tick loop (250ms)
  useEffect(() => {
    if (screen !== 'PLAYING') return;
    const interval = window.setInterval(() => {
      const tickNow = Date.now();
      setNow(tickNow);

      setGameState((prev) => {
        let changed = false;
        const next: GameState = structuredClone(prev);

        // 1. Passive resource production into uncollected pools (0.25s tick)
        const dtSec = 0.25;
        (['farm', 'sawmill', 'iron_mine', 'gold_mine'] as BuildingId[]).forEach((bId) => {
          const resKey = BUILDINGS[bId].resourceProduced!;
          const perHr = getResourceProductionPerHour(next, resKey);
          const cap = perHr * 3;
          const cur = next.buildings[bId].uncollected ?? 0;
          if (cur < cap) {
            next.buildings[bId].uncollected = Math.min(cap, cur + (perHr / 3600) * dtSec);
            changed = true;
          }
        });

        // 2. Building upgrade completion
        if (next.upgradeQueue && tickNow >= next.upgradeQueue.endsAt) {
          const { buildingId, targetLevel } = next.upgradeQueue;
          next.buildings[buildingId].level = targetLevel;
          if (buildingId === 'citadel') {
            const pTile = next.mapTiles.find((t) => t.id === 'player_citadel');
            if (pTile) pTile.level = targetLevel;
            // Check hero unlocks!
            HERO_LIST.forEach((h) => {
              if (!next.heroes[h.id].unlocked && targetLevel >= h.unlockCitadelLevel) {
                next.heroes[h.id].unlocked = true;
                next.heroes[h.id].skillPoints = Math.max(1, next.heroes[h.id].skillPoints);
                pushToast(`انضم إليك قائد جديد: ${h.name}!`, 'green');
              }
            });
          }
          next.upgradeQueue = null;
          next.vipPoints = (next.vipPoints || 0) + 12;
          gameAudio.complete();
          pushToast(`اكتملت ترقية ${BUILDINGS[buildingId].name} إلى المستوى ${targetLevel} (+12 VIP)`, 'gold');
          changed = true;
        }

        // 3. Troop training completion
        if (next.trainQueues.length > 0) {
          const remaining = [];
          for (const job of next.trainQueues) {
            if (tickNow >= job.endsAt) {
              next.troops[job.troopId] = (next.troops[job.troopId] || 0) + job.count;
              next.stats.troopsTrained += job.count;
              gameAudio.complete();
              pushToast(`تم تدريب ${job.count} × ${TROOPS[job.troopId].name}`, 'green');
              changed = true;
            } else {
              remaining.push(job);
            }
          }
          next.trainQueues = remaining;
        }

        // 4. Tech research completion
        if (next.researchQueue && tickNow >= next.researchQueue.endsAt) {
          const { techId, targetLevel } = next.researchQueue;
          next.techs[techId] = targetLevel;
          next.researchQueue = null;
          gameAudio.complete();
          pushToast(`اكتمل بحث ${TECHS[techId].name} (المستوى ${targetLevel})`, 'gold');
          changed = true;
        }

        // 5. Hospital healing completion
        if (next.healQueue && tickNow >= next.healQueue.endsAt) {
          for (const [tid, cnt] of Object.entries(next.healQueue.troops)) {
            const k = tid as TroopId;
            next.troops[k] = (next.troops[k] || 0) + (cnt ?? 0);
          }
          next.healQueue = null;
          gameAudio.complete();
          pushToast('تعافى جميع الجرحى وعادوا إلى صفوف الجيش!', 'green');
          changed = true;
        }

        // 6. World map marches
        if (next.marches.length > 0) {
          const activeMarches = [];
          for (const m of next.marches) {
            if (tickNow < m.endsAt) {
              activeMarches.push(m);
              continue;
            }
            changed = true;
            const tile = next.mapTiles.find((t) => t.id === m.targetTileId);

            if (m.status === 'MARCHING') {
              if (m.purpose === 'SCOUT') {
                if (tile && !next.scoutedTileIds.includes(tile.id)) {
                  next.scoutedTileIds = [...next.scoutedTileIds, tile.id];
                }
                const targetName = tile?.name || m.targetName;
                const garrison = tile?.garrison || {};
                const scoutReport: BattleReport = {
                  id: `scout_${tickNow}_${Math.random().toString(36).slice(2, 6)}`,
                  timestamp: tickNow,
                  title: `تقرير تجسس: ${targetName}`,
                  targetName,
                  targetType: 'SCOUT',
                  victory: true,
                  read: false,
                  attackerInitial: {},
                  attackerLost: {},
                  attackerWounded: {},
                  defenderInitial: garrison,
                  defenderLost: {},
                  loot: emptyResources(),
                  xpGained: 0,
                  powerDelta: 0,
                  summary: `رصد كشافك تفاصيل حامية ${targetName} بنجاح وتم كشفها على الخريطة.`,
                };
                next.reports.unshift(scoutReport);
                gameAudio.complete();
                pushToast(`اكتمل التجسس على ${targetName}! عاد الكشاف بالتقرير.`, 'green');
                activeMarches.push({
                  ...m,
                  status: 'RETURNING' as const,
                  startedAt: tickNow,
                  endsAt: tickNow + Math.max(2200, Math.round(m.durationMs * 0.85)),
                });
              } else if (m.purpose === 'GATHER' && tile && tile.type === 'RESOURCE' && tile.resourceType) {
                const cap = getArmyLoad(m.troops, next, m.heroId);
                const avail = Math.max(0, tile.resourceRemaining ?? 0);
                const gatherAmt = Math.min(cap, avail);
                const gatherDur = getGatherDurationMs(
                  gatherAmt,
                  tile.resourceType,
                  tile.level,
                  next,
                  m.heroId
                );
                pushToast(
                  `وصلت القافلة إلى ${tile.name} وبدأت الجمع (${formatDuration(gatherDur)})`,
                  'green'
                );
                activeMarches.push({
                  ...m,
                  status: 'GATHERING' as const,
                  startedAt: tickNow,
                  endsAt: tickNow + gatherDur,
                });
              } else if (tile) {
                // Resolve deterministic server-style battle (aggregate alliance rally forces if rally)
                const combatTroops: Partial<Record<TroopId, number>> = { ...m.troops };
                if (m.isRally && m.rallyAllies && m.rallyAllies.length > 0) {
                  const rallyInfBonus = Math.round(
                    m.rallyAllies.reduce((sum, a) => sum + a.troopCount * 0.45, 0)
                  );
                  const rallyCavBonus = Math.round(
                    m.rallyAllies.reduce((sum, a) => sum + a.troopCount * 0.35, 0)
                  );
                  const rallyArcBonus = Math.round(
                    m.rallyAllies.reduce((sum, a) => sum + a.troopCount * 0.2, 0)
                  );
                  combatTroops.infantry_t2 = (combatTroops.infantry_t2 || 0) + rallyInfBonus;
                  combatTroops.cavalry_t2 = (combatTroops.cavalry_t2 || 0) + rallyCavBonus;
                  combatTroops.archer_t2 = (combatTroops.archer_t2 || 0) + rallyArcBonus;
                }
                const res = resolveBattle(next, tile, combatTroops, m.heroId, m.combatSeed);
                // Add wounded to hospital
                for (const [tid, cnt] of Object.entries(res.woundedTroops)) {
                  const k = tid as TroopId;
                  next.wounded[k] = (next.wounded[k] || 0) + (cnt ?? 0);
                }
                // Hero XP
                if (m.heroId) {
                  const lvl = grantHeroXp(next, m.heroId, res.report.xpGained);
                  if (lvl.leveledUp) {
                    pushToast(
                      `ارتقى ${HEROES[m.heroId].name} إلى المستوى ${lvl.newLevel}!`,
                      'gold'
                    );
                  }
                }
                next.reports.unshift(res.report);
                if (res.victory) {
                  next.stats.battlesWon += 1;
                  next.allianceChests = (next.allianceChests || 0) + 1;
                  next.vipPoints = (next.vipPoints || 0) + 18;
                  gameAudio.victory();
                  pushToast(`انتصار في ${tile.name}! (+صندوق تحالف · +18 VIP)`, 'green');
                  if (tile.type === 'MONSTER') {
                    next.stats.monstersDefeated += 1;
                    tile.defeated = true;
                    tile.respawnAt = tickNow + 1000 * 60 * 3;
                  } else if (tile.type === 'ENEMY_CASTLE') {
                    next.stats.castlesConquered += 1;
                    tile.defeated = true;
                  } else if (tile.type === 'THRONE') {
                    next.stats.throneCaptured = true;
                    next.stats.castlesConquered += 1;
                    tile.defeated = true;
                  }
                } else {
                  next.stats.battlesLost += 1;
                  gameAudio.defeat();
                  pushToast(`تراجع جيشك أمام ${tile.name}. راجع تقرير المعركة.`, 'red');
                }

                // If survivors remain, return home; else march ends
                const anyAlive = Object.values(res.survivingTroops).some((c) => (c ?? 0) > 0);
                if (anyAlive) {
                  activeMarches.push({
                    ...m,
                    troops: res.survivingTroops,
                    loot: res.loot,
                    status: 'RETURNING' as const,
                    startedAt: tickNow,
                    endsAt: tickNow + m.durationMs,
                  });
                }
              }
            } else if (m.status === 'GATHERING') {
              let loot = emptyResources();
              if (tile && tile.type === 'RESOURCE' && tile.resourceType) {
                const cap = getArmyLoad(m.troops, next, m.heroId);
                const avail = tile.resourceRemaining ?? 0;
                const taken = Math.max(0, Math.min(avail, cap));
                tile.resourceRemaining = Math.max(0, avail - taken);
                loot[tile.resourceType] = taken;
                next.stats.resourcesGathered += taken;

                const gatherReport: BattleReport = {
                  id: `rep_${tickNow}_${Math.random().toString(36).slice(2, 6)}`,
                  timestamp: tickNow,
                  title: `جمع موارد من ${tile.name}`,
                  targetName: tile.name,
                  targetType: 'GATHER',
                  victory: true,
                  read: false,
                  heroId: m.heroId,
                  attackerInitial: {},
                  attackerLost: {},
                  attackerWounded: {},
                  defenderInitial: {},
                  defenderLost: {},
                  loot,
                  xpGained: 15,
                  powerDelta: 0,
                  summary: `أتمّت قافلتك جمع ${formatNum(taken)} من ${RESOURCE_META[tile.resourceType].name}.`,
                };
                next.reports.unshift(gatherReport);
                if (m.heroId) grantHeroXp(next, m.heroId, 15);
              }
              activeMarches.push({
                ...m,
                loot,
                status: 'RETURNING' as const,
                startedAt: tickNow,
                endsAt: tickNow + m.durationMs,
              });
            } else if (m.status === 'RETURNING') {
              if (m.purpose === 'SCOUT') {
                pushToast(`عاد الكشاف سالماً من ${m.targetName}`, 'gold');
              } else {
                // Return troops and deposit loot
                for (const [tid, cnt] of Object.entries(m.troops)) {
                  const k = tid as TroopId;
                  next.troops[k] = (next.troops[k] || 0) + (cnt ?? 0);
                }
                next.resources = addResources(next.resources, m.loot);
                const totalLoot = m.loot.food + m.loot.wood + m.loot.iron + m.loot.gold;
                if (totalLoot > 0) {
                  gameAudio.coin();
                  pushToast(`عاد الجيش إلى القلعة محملاً بـ ${formatNum(totalLoot)} من الغنائم`, 'gold');
                } else {
                  pushToast('عاد الجيش إلى القلعة', 'gold');
                }
              }
            }
          }
          next.marches = activeMarches.slice(0, 12);
        }

        // 7. Respawn defeated monsters gently
        next.mapTiles.forEach((tile) => {
          if (tile.type === 'MONSTER' && tile.defeated && tile.respawnAt && tickNow >= tile.respawnAt) {
            tile.defeated = false;
            tile.respawnAt = undefined;
            changed = true;
          }
        });

        // 8. Incoming Enemy Raid handling (only when Peace Shield is down)
        if (next.incomingRaid) {
          if (next.shieldEndsAt > tickNow) {
            next.incomingRaid = null;
            pushToast('ردع درع السلام الغارة المعادية!', 'green');
            changed = true;
          } else if (tickNow >= next.incomingRaid.endsAt) {
            const raid = next.incomingRaid;
            next.incomingRaid = null;
            next.nextRaidCheckAt = tickNow + 1000 * 60 * 4.5;
            const defense = resolveDefenseRaid(next, raid);
            next.reports.unshift(defense.report);
            if (defense.defended) {
              gameAudio.victory();
              pushToast(`نجحت في صدّ ${raid.attackerName}!`, 'green');
            } else {
              gameAudio.defeat();
              pushToast(`تضرر سور القلعة أمام ${raid.attackerName}. راجع التقرير.`, 'red');
            }
            changed = true;
          }
        } else if (tickNow > next.shieldEndsAt && tickNow >= (next.nextRaidCheckAt || 0)) {
          next.incomingRaid = createEnemyRaid(next, tickNow);
          next.nextRaidCheckAt = tickNow + 1000 * 60 * 4;
          gameAudio.march();
          pushToast(`تحذير! ${next.incomingRaid.attackerName} تتجه نحو قلعتك!`, 'red');
          changed = true;
        }

        // Cap reports list at 40
        if (next.reports.length > 40) next.reports = next.reports.slice(0, 40);

        return changed ? next : prev;
      });
    }, 250);

    return () => window.clearInterval(interval);
  }, [screen, pushToast]);

  const playerPower = useMemo(() => getPlayerPower(gameState), [gameState]);
  const unreadReports = useMemo(
    () => gameState.reports.filter((r) => !r.read).length,
    [gameState.reports]
  );
  const claimableQuests = useMemo(
    () =>
      QUESTS.filter((q) => {
        if (gameState.claimedQuests.includes(q.id)) return false;
        const p = q.check(gameState);
        return p.current >= p.target;
      }).length,
    [gameState]
  );
  const freeSkillPoints = useMemo(
    () =>
      HERO_LIST.reduce(
        (sum, h) => sum + (gameState.heroes[h.id].unlocked ? gameState.heroes[h.id].skillPoints : 0),
        0
      ),
    [gameState.heroes]
  );

  const todayStr = new Date(now).toISOString().slice(0, 10);
  const freeSpinAvailable = gameState.lastFreeSpinDay !== todayStr;
  const vipInfo = getVipInfo(gameState.vipPoints || 0);
  const vipChestAvailable = gameState.vipChestClaimedDay !== todayStr;
  const dailyAvailable = gameState.lastLoginClaimDay !== todayStr;
  const allianceBadge =
    (gameState.allianceChests || 0) +
    (gameState.upgradeQueue && !gameState.helpUsedForUpgrade ? 1 : 0) +
    (gameState.researchQueue && !gameState.helpUsedForResearch ? 1 : 0);

  const latestChatMsg =
    gameState.chatMessages && gameState.chatMessages.length > 0
      ? gameState.chatMessages[gameState.chatMessages.length - 1]
      : null;

  const shieldRemainingMs = Math.max(0, gameState.shieldEndsAt - now);

  // Actions
  const handleStartNew = (name: string) => {
    gameAudio.march();
    const fresh = createInitialGameState(name);
    setGameState(fresh);
    saveGameState(fresh);
    setActiveTab('CITY');
    setSelectedBuilding(null);
    setScreen('PLAYING');
  };

  const handleContinue = () => {
    gameAudio.click();
    setScreen('PLAYING');
  };

  const handleHarvestResource = (id: BuildingId) => {
    const resKey = BUILDINGS[id].resourceProduced;
    if (!resKey) return;
    setGameState((prev) => {
      const amount = Math.floor(prev.buildings[id].uncollected ?? 0);
      if (amount <= 0) return prev;
      gameAudio.coin();
      pushToast(`تم جمع +${formatNum(amount)} ${RESOURCE_META[resKey].name}`, 'green');
      return {
        ...prev,
        resources: { ...prev.resources, [resKey]: prev.resources[resKey] + amount },
        buildings: {
          ...prev.buildings,
          [id]: { ...prev.buildings[id], uncollected: 0, lastHarvestAt: Date.now() },
        },
      };
    });
  };

  const handleHarvestAll = () => {
    setGameState((prev) => {
      let gained = 0;
      const next: GameState = structuredClone(prev);
      (['farm', 'sawmill', 'iron_mine', 'gold_mine'] as BuildingId[]).forEach((bId) => {
        const resKey = BUILDINGS[bId].resourceProduced!;
        const amt = Math.floor(next.buildings[bId].uncollected ?? 0);
        if (amt > 0) {
          next.resources[resKey] += amt;
          next.buildings[bId].uncollected = 0;
          gained += amt;
        }
      });
      if (gained > 0) {
        gameAudio.coin();
        pushToast(`تم جمع جميع الموارد (+${formatNum(gained)})`, 'green');
      }
      return next;
    });
  };

  const handleUpgradeBuilding = (id: BuildingId) => {
    setGameState((prev) => {
      if (prev.upgradeQueue) return prev;
      const curLvl = prev.buildings[id].level;
      if (curLvl >= BUILDINGS[id].maxLevel) return prev;
      const cost = getBuildingUpgradeCost(id, curLvl);
      if (!canAfford(prev.resources, cost)) return prev;
      const tNow = Date.now();
      const durMs = getBuildingUpgradeTimeSec(id, curLvl, prev.vipPoints || 0) * 1000;
      gameAudio.build();
      return {
        ...prev,
        resources: subtractResources(prev.resources, cost),
        helpUsedForUpgrade: false,
        upgradeQueue: {
          buildingId: id,
          targetLevel: curLvl + 1,
          startedAt: tNow,
          endsAt: tNow + durMs,
        },
      };
    });
  };

  const handleInstantFinishUpgrade = () => {
    setGameState((prev) => {
      if (!prev.upgradeQueue) return prev;
      const costGold = getInstantGoldCost(prev.upgradeQueue.endsAt - Date.now());
      if (prev.resources.gold < costGold) return prev;
      gameAudio.complete();
      return {
        ...prev,
        resources: { ...prev.resources, gold: prev.resources.gold - costGold },
        upgradeQueue: { ...prev.upgradeQueue, endsAt: Date.now() - 1 },
      };
    });
  };

  const handleFreeFinishUpgrade = () => {
    setGameState((prev) => {
      if (!prev.upgradeQueue) return prev;
      if (!isFreeFinishEligible(prev, prev.upgradeQueue.endsAt - Date.now())) return prev;
      gameAudio.complete();
      return {
        ...prev,
        upgradeQueue: { ...prev.upgradeQueue, endsAt: Date.now() - 1 },
      };
    });
  };

  const handleTrainTroop = (troopId: TroopId, count: number) => {
    setGameState((prev) => {
      const tDef = TROOPS[troopId];
      if (prev.trainQueues.some((q) => q.buildingId === tDef.buildingId)) return prev;
      const cost = {
        food: tDef.cost.food * count,
        wood: tDef.cost.wood * count,
        iron: tDef.cost.iron * count,
        gold: tDef.cost.gold * count,
      };
      if (!canAfford(prev.resources, cost)) return prev;
      const tNow = Date.now();
      const durMs = Math.max(2000, Math.round(tDef.trainTimeSec * count * 1000));
      gameAudio.build();
      return {
        ...prev,
        resources: subtractResources(prev.resources, cost),
        trainQueues: [
          ...prev.trainQueues,
          {
            buildingId: tDef.buildingId,
            troopId,
            count,
            startedAt: tNow,
            endsAt: tNow + durMs,
          },
        ],
      };
    });
  };

  const handleInstantFinishTrain = (buildingId: 'barracks' | 'stables' | 'archery' | 'siege') => {
    setGameState((prev) => {
      const job = prev.trainQueues.find((q) => q.buildingId === buildingId);
      if (!job) return prev;
      const costGold = getInstantGoldCost(job.endsAt - Date.now());
      if (prev.resources.gold < costGold) return prev;
      gameAudio.complete();
      return {
        ...prev,
        resources: { ...prev.resources, gold: prev.resources.gold - costGold },
        trainQueues: prev.trainQueues.map((q) =>
          q.buildingId === buildingId ? { ...q, endsAt: Date.now() - 1 } : q
        ),
      };
    });
  };

  const handleStartResearch = (techId: TechId) => {
    setGameState((prev) => {
      if (prev.researchQueue) return prev;
      const curLvl = prev.techs[techId] || 0;
      const tDef = TECHS[techId];
      if (curLvl >= tDef.maxLevel) return prev;
      const cost = getTechUpgradeCost(techId, curLvl);
      if (!canAfford(prev.resources, cost)) return prev;
      const tNow = Date.now();
      const durMs = getTechUpgradeTimeSec(techId, curLvl, prev.vipPoints || 0) * 1000;
      gameAudio.build();
      return {
        ...prev,
        resources: subtractResources(prev.resources, cost),
        helpUsedForResearch: false,
        researchQueue: {
          techId,
          targetLevel: curLvl + 1,
          startedAt: tNow,
          endsAt: tNow + durMs,
        },
      };
    });
  };

  const handleInstantFinishResearch = () => {
    setGameState((prev) => {
      if (!prev.researchQueue) return prev;
      const costGold = getInstantGoldCost(prev.researchQueue.endsAt - Date.now());
      if (prev.resources.gold < costGold) return prev;
      gameAudio.complete();
      return {
        ...prev,
        resources: { ...prev.resources, gold: prev.resources.gold - costGold },
        researchQueue: { ...prev.researchQueue, endsAt: Date.now() - 1 },
      };
    });
  };

  const handleFreeFinishResearch = () => {
    setGameState((prev) => {
      if (!prev.researchQueue) return prev;
      if (!isFreeFinishEligible(prev, prev.researchQueue.endsAt - Date.now())) return prev;
      gameAudio.complete();
      return {
        ...prev,
        researchQueue: { ...prev.researchQueue, endsAt: Date.now() - 1 },
      };
    });
  };

  const handleHealAll = () => {
    setGameState((prev) => {
      if (prev.healQueue) return prev;
      const total = getTotalWounded(prev);
      if (total <= 0) return prev;
      const cost = {
        food: Math.round(total * 10),
        wood: Math.round(total * 6),
        iron: Math.round(total * 3),
        gold: 0,
      };
      if (!canAfford(prev.resources, cost)) return prev;
      const tNow = Date.now();
      const durMs = Math.max(3000, Math.round(total * 120));
      const troopsToHeal: Partial<Record<TroopId, number>> = {};
      const emptyW = { ...prev.wounded };
      TROOP_LIST.forEach((t) => {
        if ((prev.wounded[t.id] || 0) > 0) {
          troopsToHeal[t.id] = prev.wounded[t.id];
          emptyW[t.id] = 0;
        }
      });
      gameAudio.build();
      return {
        ...prev,
        resources: subtractResources(prev.resources, cost),
        wounded: emptyW,
        healQueue: {
          troops: troopsToHeal,
          startedAt: tNow,
          endsAt: tNow + durMs,
        },
      };
    });
  };

  const handleInstantFinishHeal = () => {
    setGameState((prev) => {
      if (!prev.healQueue) return prev;
      const costGold = getInstantGoldCost(prev.healQueue.endsAt - Date.now());
      if (prev.resources.gold < costGold) return prev;
      gameAudio.complete();
      return {
        ...prev,
        resources: { ...prev.resources, gold: prev.resources.gold - costGold },
        healQueue: { ...prev.healQueue, endsAt: Date.now() - 1 },
      };
    });
  };

  // Direct Radial-Menu Quick Actions (execute immediately without opening the building modal)
  const handleQuickHeal = () => {
    const total = getTotalWounded(gameState);
    if (gameState.healQueue) {
      pushToast('يوجد علاج جارٍ بالفعل في المستشفى.', 'gold');
      return;
    }
    if (total <= 0) {
      pushToast('لا يوجد جرحى في المستشفى حالياً.', 'gold');
      return;
    }
    const cost = {
      food: Math.round(total * 10),
      wood: Math.round(total * 6),
      iron: Math.round(total * 3),
      gold: 0,
    };
    if (!canAfford(gameState.resources, cost)) {
      pushToast('مواردك لا تكفي لبدء علاج الجرحى الآن.', 'red');
      return;
    }
    handleHealAll();
    pushToast(`بدأ علاج ${formatNum(total)} جريح فوراً!`, 'green');
  };

  const handleQuickTrain = (buildingId: 'barracks' | 'stables' | 'archery' | 'siege') => {
    if (gameState.trainQueues.some((q) => q.buildingId === buildingId)) {
      pushToast('يوجد تدريب جارٍ بالفعل في هذا المبنى.', 'gold');
      return;
    }
    const bLvl = gameState.buildings[buildingId].level;
    const unlocked = TROOP_LIST.filter(
      (t) => t.buildingId === buildingId && t.reqBuildingLevel <= bLvl
    ).sort((a, b) => b.tier - a.tier);
    if (unlocked.length === 0) {
      pushToast('لا توجد وحدة متاحة للتدريب حالياً.', 'red');
      return;
    }
    const best = unlocked[0];
    const maxAffordable = Math.min(
      10,
      best.cost.food > 0 ? Math.floor(gameState.resources.food / best.cost.food) : 10,
      best.cost.wood > 0 ? Math.floor(gameState.resources.wood / best.cost.wood) : 10,
      best.cost.iron > 0 ? Math.floor(gameState.resources.iron / best.cost.iron) : 10,
      best.cost.gold > 0 ? Math.floor(gameState.resources.gold / best.cost.gold) : 10
    );
    if (maxAffordable <= 0) {
      pushToast(`الموارد غير كافية لتدريب ${best.name}.`, 'red');
      return;
    }
    handleTrainTroop(best.id, maxAffordable);
    pushToast(`بدأ تدريب ${maxAffordable} من ${best.name} تلقائياً!`, 'green');
  };

  const handleQuickResearch = () => {
    if (gameState.researchQueue) {
      pushToast('يوجد بحث علمي جارٍ بالفعل في الأكاديمية.', 'gold');
      return;
    }
    const acLvl = gameState.buildings.academy.level;
    const candidates = TECH_LIST.filter((t) => {
      const cur = gameState.techs[t.id] || 0;
      return cur < t.maxLevel && t.reqAcademyLevel <= acLvl;
    });
    const pick = candidates.find((t) =>
      canAfford(gameState.resources, getTechUpgradeCost(t.id, gameState.techs[t.id] || 0))
    );
    if (!pick) {
      pushToast(
        candidates.length === 0
          ? 'تم إنجاز جميع الأبحاث المتاحة لهذا المستوى!'
          : 'الموارد غير كافية لبدء البحث التالي.',
        candidates.length === 0 ? 'gold' : 'red'
      );
      return;
    }
    handleStartResearch(pick.id);
    pushToast(`بدأ بحث «${pick.name}» تلقائياً!`, 'green');
  };

  const handleClaimAllianceTribute = () => {
    const today = new Date().toISOString().slice(0, 10);
    setGameState((prev) => {
      if (prev.lastTributeDay === today) return prev;
      const lvl = prev.buildings.embassy.level;
      const bonus = {
        food: 500 + lvl * 250,
        wood: 500 + lvl * 250,
        iron: 300 + lvl * 150,
        gold: 60 + lvl * 25,
      };
      gameAudio.coin();
      pushToast(`تم استلام عطية تحالف ${prev.allianceName}!`, 'green');
      return {
        ...prev,
        lastTributeDay: today,
        resources: addResources(prev.resources, bonus),
      };
    });
  };

  const handleUseSpeedup = (
    target: 'upgrade' | 'research' | 'heal' | 'train',
    buildingId?: string
  ) => {
    setGameState((prev) => {
      const order: ItemId[] = ['speed_10s', 'speed_30s', 'speed_2m'];
      const chosen = order.find((id) => (prev.items[id] || 0) > 0);
      if (!chosen) {
        pushToast('لا توجد لفائف تسريع في حقيبتك.', 'red');
        return prev;
      }
      const reduceMs = ITEMS[chosen].value * 1000;
      const next: GameState = structuredClone(prev);
      next.items[chosen] -= 1;
      if (target === 'upgrade' && next.upgradeQueue) {
        next.upgradeQueue.endsAt -= reduceMs;
      } else if (target === 'research' && next.researchQueue) {
        next.researchQueue.endsAt -= reduceMs;
      } else if (target === 'heal' && next.healQueue) {
        next.healQueue.endsAt -= reduceMs;
      } else if (target === 'train' && buildingId) {
        next.trainQueues = next.trainQueues.map((q) =>
          q.buildingId === buildingId ? { ...q, endsAt: q.endsAt - reduceMs } : q
        );
      }
      gameAudio.click();
      pushToast(`تم استخدام ${ITEMS[chosen].name}`, 'gold');
      return next;
    });
  };

  const handleDispatchMarch = (
    tile: MapTile,
    purpose: MarchPurpose,
    troops: Partial<Record<TroopId, number>>,
    heroId?: HeroId,
    isRally = false
  ) => {
    setGameState((prev) => {
      const next: GameState = structuredClone(prev);
      const maxSlots = getMaxMarchSlots(next);
      const combatCount = next.marches.filter((m) => m.purpose !== 'SCOUT').length;
      if (combatCount >= maxSlots) {
        pushToast(`وصلت للحد الأقصى للحملات النشطة (${maxSlots}/6). رقّ القلعة أو انتظر عودة إحدى الحملات.`, 'red');
        return prev;
      }
      let total = 0;
      for (const [id, cnt] of Object.entries(troops)) {
        const k = id as TroopId;
        const n = Math.min(next.troops[k] || 0, cnt ?? 0);
        if (n > 0) {
          next.troops[k] -= n;
          troops[k] = n;
          total += n;
        }
      }
      if (total <= 0) return prev;
      const tNow = Date.now();
      const home = getHomeCoords(next);
      const slowInfo = computeThroneSlowZoneImpact(home.x, home.y, tile.x, tile.y);
      const durMs = getMarchDurationMs(
        troops,
        home.x,
        home.y,
        tile.x,
        tile.y,
        next,
        heroId
      );
      const rallyAllies =
        isRally && purpose === 'ATTACK'
          ? [
              { name: 'الأمير سيف الدين', troopCount: 42, power: 420 },
              { name: 'الفارسة نورة', troopCount: 28, power: 280 },
            ]
          : undefined;
      const combatSeed = (tNow ^ Math.floor(tile.x * 197 + tile.y * 521)) >>> 0;
      next.marches.push({
        id: `m_${tNow}_${Math.random().toString(36).slice(2, 5)}`,
        purpose,
        targetTileId: tile.id,
        targetName: tile.name,
        targetX: tile.x,
        targetY: tile.y,
        startX: home.x,
        startY: home.y,
        heroId,
        troops,
        loot: emptyResources(),
        status: 'MARCHING',
        startedAt: tNow,
        endsAt: tNow + durMs,
        durationMs: isRally ? Math.round(durMs * 1.12) : durMs,
        isRally,
        rallyAllies,
        combatSeed,
        slowedByThroneZone: slowInfo.entersSlowZone,
        slowFactor: slowInfo.entersSlowZone ? Number(slowInfo.penaltyMult.toFixed(2)) : undefined,
      });
      gameAudio.march();
      const slowNote = slowInfo.entersSlowZone
        ? ` (تباطؤ الأرض المحظورة ×${slowInfo.penaltyMult.toFixed(1)})`
        : '';
      pushToast(
        (purpose === 'GATHER'
          ? `انطلقت قافلة الجمع نحو ${tile.name}`
          : isRally
          ? `انطلق حشد التحالف نحو ${tile.name} بدعم 70 جندي من الإخوة!`
          : `انطلق الجيش لمهاجمة ${tile.name}!`) + slowNote,
        'gold'
      );
      return next;
    });
  };

  const handleTeleportCity = (x: number, y: number) => {
    const cx = Math.max(55, Math.min(945, Math.round(x)));
    const cy = Math.max(65, Math.min(935, Math.round(y)));
    setGameState((prev) => {
      if ((prev.items.teleport_scroll || 0) <= 0) {
        pushToast('تحتاج إلى لفافة النقل الملكي من المتجر.', 'red');
        return prev;
      }
      const next: GameState = structuredClone(prev);
      next.items.teleport_scroll -= 1;
      next.cityCoords = { x: cx, y: cy };
      next.mapTiles = next.mapTiles.map((t) =>
        t.type === 'PLAYER' ? { ...t, x: cx, y: cy } : t
      );
      gameAudio.complete();
      pushToast(`تم نقل قلعتك إلى الإحداثيات (${cx}, ${cy})!`, 'green');
      return next;
    });
  };

  const handleSpeedupMarch = (marchId: string) => {
    setGameState((prev) => {
      const m = prev.marches.find((x) => x.id === marchId);
      if (!m) return prev;
      const order: ItemId[] = ['speed_10s', 'speed_30s', 'speed_2m'];
      const chosen = order.find((id) => (prev.items[id] || 0) > 0);
      if (chosen) {
        gameAudio.click();
        pushToast(`تم تسريع المسيرة بـ ${ITEMS[chosen].name}`, 'gold');
        return {
          ...prev,
          items: { ...prev.items, [chosen]: prev.items[chosen] - 1 },
          marches: prev.marches.map((x) =>
            x.id === marchId ? { ...x, endsAt: x.endsAt - ITEMS[chosen].value * 1000 } : x
          ),
        };
      }
      if (prev.resources.gold >= 10) {
        gameAudio.click();
        return {
          ...prev,
          resources: { ...prev.resources, gold: prev.resources.gold - 10 },
          marches: prev.marches.map((x) =>
            x.id === marchId ? { ...x, endsAt: Date.now() - 1 } : x
          ),
        };
      }
      pushToast('تحتاج إلى لفافة تسريع أو 10 ذهب.', 'red');
      return prev;
    });
  };

  const handleUpgradeHeroSkill = (
    heroId: HeroId,
    stat: 'atkPoints' | 'defPoints' | 'logPoints'
  ) => {
    setGameState((prev) => {
      const hs = prev.heroes[heroId];
      if (!hs.unlocked || hs.skillPoints <= 0) return prev;
      gameAudio.click();
      return {
        ...prev,
        heroes: {
          ...prev.heroes,
          [heroId]: {
            ...hs,
            skillPoints: hs.skillPoints - 1,
            [stat]: hs[stat] + 1,
          },
        },
      };
    });
  };

  const handlePromoteHeroStar = (heroId: HeroId) => {
    setGameState((prev) => {
      const hs = prev.heroes[heroId];
      if (!hs.unlocked || hs.stars >= 5) return prev;
      const cost = hs.stars * 180;
      if (prev.resources.gold < cost) return prev;
      gameAudio.victory();
      pushToast(`ارتقى ${HEROES[heroId].name} إلى ${hs.stars + 1} نجوم!`, 'gold');
      return {
        ...prev,
        resources: { ...prev.resources, gold: prev.resources.gold - cost },
        heroes: {
          ...prev.heroes,
          [heroId]: { ...hs, stars: hs.stars + 1 },
        },
      };
    });
  };

  const handleUpgradeGear = (heroId: HeroId, slot: keyof HeroGear) => {
    setGameState((prev) => {
      const hs = prev.heroes[heroId];
      if (!hs.unlocked) return prev;
      const curGear: HeroGear = hs.gear ?? { weapon: 1, armor: 1, mount: 1 };
      const curLvl = curGear[slot];
      if (curLvl >= 10) return prev;
      const cost = getHeroGearCost(slot, curLvl);
      if (!canAfford(prev.resources, cost)) return prev;
      gameAudio.build();
      pushToast(`تم تطوير ${GEAR_META[slot].name} إلى المستوى ${curLvl + 1}`, 'gold');
      return {
        ...prev,
        resources: subtractResources(prev.resources, cost),
        heroes: {
          ...prev.heroes,
          [heroId]: {
            ...hs,
            gear: { ...curGear, [slot]: curLvl + 1 },
          },
        },
      };
    });
  };

  const handleRecallMarch = (marchId: string) => {
    setGameState((prev) => {
      const m = prev.marches.find((x) => x.id === marchId);
      if (!m || m.status !== 'MARCHING') return prev;
      const tNow = Date.now();
      const elapsed = Math.max(1500, tNow - m.startedAt);
      gameAudio.click();
      pushToast(`تم استدعاء المسيرة العائدة من ${m.targetName}`, 'gold');
      return {
        ...prev,
        marches: prev.marches.map((x) =>
          x.id === marchId
            ? {
                ...x,
                status: 'RETURNING',
                startedAt: tNow,
                endsAt: tNow + elapsed,
              }
            : x
        ),
      };
    });
  };

  const handleScoutTile = (tile: MapTile) => {
    setGameState((prev) => {
      if (prev.scoutedTileIds.includes(tile.id)) return prev;
      if (prev.marches.some((m) => m.purpose === 'SCOUT' && m.targetTileId === tile.id)) {
        pushToast(`الكشاف في طريقه بالفعل نحو ${tile.name}!`, 'gold');
        return prev;
      }
      const cost = tile.type === 'MONSTER' ? 0 : 25;
      if (prev.resources.gold < cost) {
        pushToast('تحتاج 25 ذهباً لإرسال الكشافة.', 'red');
        return prev;
      }
      const tNow = Date.now();
      const home = getHomeCoords(prev);
      const slowInfo = computeThroneSlowZoneImpact(home.x, home.y, tile.x, tile.y);
      const scoutDurMs = getScoutDurationMs(home.x, home.y, tile.x, tile.y);
      gameAudio.march();
      pushToast(
        slowInfo.entersSlowZone
          ? `انطلق كشاف التجسس نحو ${tile.name} (تباطؤ الأرض المحظورة ×${slowInfo.penaltyMult.toFixed(1)})`
          : `انطلق كشاف التجسس نحو ${tile.name}!`,
        'gold'
      );
      return {
        ...prev,
        resources: { ...prev.resources, gold: prev.resources.gold - cost },
        marches: [
          ...prev.marches,
          {
            id: `sc_${tNow}_${Math.random().toString(36).slice(2, 5)}`,
            purpose: 'SCOUT',
            targetTileId: tile.id,
            targetName: tile.name,
            targetX: tile.x,
            targetY: tile.y,
            startX: home.x,
            startY: home.y,
            troops: {},
            loot: emptyResources(),
            status: 'MARCHING',
            startedAt: tNow,
            endsAt: tNow + scoutDurMs,
            durationMs: scoutDurMs,
            slowedByThroneZone: slowInfo.entersSlowZone,
            slowFactor: slowInfo.entersSlowZone ? Number(slowInfo.penaltyMult.toFixed(2)) : undefined,
          },
        ],
      };
    });
  };

  const handleRequestAllianceHelp = (target: 'upgrade' | 'research') => {
    setGameState((prev) => {
      const tNow = Date.now();
      if (target === 'upgrade' && prev.upgradeQueue && !prev.helpUsedForUpgrade) {
        const rem = Math.max(0, prev.upgradeQueue.endsAt - tNow);
        gameAudio.complete();
        pushToast('ساعدك إخوة التحالف وقلصوا وقت الترقية 35%!', 'green');
        return {
          ...prev,
          helpUsedForUpgrade: true,
          upgradeQueue: { ...prev.upgradeQueue, endsAt: tNow + rem * 0.65 },
        };
      }
      if (target === 'research' && prev.researchQueue && !prev.helpUsedForResearch) {
        const rem = Math.max(0, prev.researchQueue.endsAt - tNow);
        gameAudio.complete();
        pushToast('ساعدك إخوة التحالف وقلصوا وقت البحث 35%!', 'green');
        return {
          ...prev,
          helpUsedForResearch: true,
          researchQueue: { ...prev.researchQueue, endsAt: tNow + rem * 0.65 },
        };
      }
      return prev;
    });
  };

  const handleOpenAllianceChest = () => {
    setGameState((prev) => {
      if ((prev.allianceChests || 0) <= 0) return prev;
      const reward = {
        food: 500 + Math.floor(Math.random() * 600),
        wood: 450 + Math.floor(Math.random() * 550),
        iron: 250 + Math.floor(Math.random() * 350),
        gold: 50 + Math.floor(Math.random() * 90),
      };
      gameAudio.coin();
      pushToast(`غنائم الصندوق: +${reward.gold} ذهب وموارد متنوعة ولفافة تسريع!`, 'green');
      return {
        ...prev,
        allianceChests: prev.allianceChests - 1,
        resources: addResources(prev.resources, reward),
        items: { ...prev.items, speed_30s: (prev.items.speed_30s || 0) + 1 },
      };
    });
  };

  const handleCompleteWheelSpin = (reward: WheelRewardDef, paidGold: number) => {
    const today = new Date().toISOString().slice(0, 10);
    setGameState((prev) => {
      const next: GameState = structuredClone(prev);
      if (paidGold > 0) next.resources.gold = Math.max(0, next.resources.gold - paidGold);
      else next.lastFreeSpinDay = today;

      if (reward.kind === 'item' && reward.itemId) {
        next.items[reward.itemId] = (next.items[reward.itemId] || 0) + reward.amount;
      } else if (reward.kind !== 'item') {
        next.resources[reward.kind] += reward.amount;
      }
      gameAudio.victory();
      pushToast(`ربحت من عجلة الحظ: ${reward.label}!`, 'green');
      return next;
    });
  };

  const handleRenameSultan = (name: string) => {
    setGameState((prev) => ({ ...prev, sultanName: name }));
    pushToast(`تم تغيير لقبك إلى: ${name}`, 'gold');
  };

  const handleTriggerTestRaid = () => {
    setGameState((prev) => {
      if (prev.incomingRaid) return prev;
      const tNow = Date.now();
      const raid = createEnemyRaid(prev, tNow);
      gameAudio.march();
      pushToast(`تحذير! ${raid.attackerName} قادمة نحو أسوارك!`, 'red');
      return { ...prev, shieldEndsAt: tNow - 1, incomingRaid: raid };
    });
  };

  const handleResetGame = () => {
    resetSave();
    const fresh = createInitialGameState('السلطان طارق');
    setGameState(fresh);
    saveGameState(fresh);
    setActiveTab('CITY');
    setSelectedBuilding(null);
    pushToast('تم بدء إمبراطورية جديدة.', 'gold');
  };

  const handleClaimQuest = (questId: string) => {
    const q = QUESTS.find((item) => item.id === questId);
    if (!q) return;
    setGameState((prev) => {
      if (prev.claimedQuests.includes(questId)) return prev;
      const p = q.check(prev);
      if (p.current < p.target) return prev;
      const next: GameState = structuredClone(prev);
      next.claimedQuests.push(questId);
      next.resources = addResources(next.resources, q.rewardResources);
      if (q.rewardItems) {
        for (const [id, cnt] of Object.entries(q.rewardItems)) {
          next.items[id as ItemId] = (next.items[id as ItemId] || 0) + (cnt ?? 0);
        }
      }
      if (q.rewardXp) {
        grantHeroXp(next, 'tariq', q.rewardXp);
      }
      gameAudio.coin();
      pushToast(`تم استلام مكافأة مهمة: ${q.title}`, 'green');
      return next;
    });
  };

  const handleUseItem = (id: ItemId) => {
    const item = ITEMS[id];
    setGameState((prev) => {
      if ((prev.items[id] || 0) <= 0) return prev;
      const next: GameState = structuredClone(prev);
      if (item.kind === 'resource' && item.resourceKey) {
        next.items[id] -= 1;
        next.resources[item.resourceKey] += item.value;
        gameAudio.coin();
        pushToast(`تم فتح ${item.name}`, 'green');
        return next;
      }
      if (item.kind === 'shield') {
        next.items[id] -= 1;
        next.shieldEndsAt = Math.max(Date.now(), next.shieldEndsAt) + item.value * 1000;
        gameAudio.complete();
        pushToast('تم تفعيل درع السلام لمدة 10 دقائق!', 'green');
        return next;
      }
      if (item.kind === 'speedup') {
        const ms = item.value * 1000;
        if (next.upgradeQueue) next.upgradeQueue.endsAt -= ms;
        else if (next.researchQueue) next.researchQueue.endsAt -= ms;
        else if (next.trainQueues.length > 0) next.trainQueues[0].endsAt -= ms;
        else if (next.healQueue) next.healQueue.endsAt -= ms;
        else if (next.marches.length > 0) next.marches[0].endsAt -= ms;
        else {
          pushToast('لا يوجد بناء أو تدريب أو مسيرة نشطة حالياً.', 'red');
          return prev;
        }
        next.items[id] -= 1;
        gameAudio.click();
        pushToast(`تم استخدام ${item.name}`, 'gold');
        return next;
      }
      if (item.kind === 'teleport') {
        setActiveTab('WORLD');
        pushToast('اختر زر "نقل القلعة" على الخريطة ثم انقر على الموقع الجديد.', 'gold');
        return prev;
      }
      return prev;
    });
  };

  const handleBuyItem = (id: ItemId) => {
    const item = ITEMS[id];
    if (item.goldPrice <= 0) return;
    setGameState((prev) => {
      if (prev.resources.gold < item.goldPrice) return prev;
      gameAudio.coin();
      pushToast(`تم شراء ${item.name}`, 'gold');
      return {
        ...prev,
        resources: { ...prev.resources, gold: prev.resources.gold - item.goldPrice },
        items: { ...prev.items, [id]: (prev.items[id] || 0) + 1 },
      };
    });
  };

  const handleMarkReportsRead = () => {
    setGameState((prev) => ({
      ...prev,
      reports: prev.reports.map((r) => ({ ...r, read: true })),
    }));
  };

  const handleClaimVipChest = () => {
    const today = new Date().toISOString().slice(0, 10);
    setGameState((prev) => {
      if (prev.vipChestClaimedDay === today) return prev;
      const vip = getVipInfo(prev.vipPoints || 0);
      gameAudio.coin();
      pushToast(`تم استلام هدية VIP ${vip.level}: +${vip.dailyGold} ذهب ولفافة تسريع!`, 'green');
      return {
        ...prev,
        vipChestClaimedDay: today,
        resources: { ...prev.resources, gold: prev.resources.gold + vip.dailyGold },
        items: { ...prev.items, speed_30s: (prev.items.speed_30s || 0) + 1 },
      };
    });
  };

  const handleBuyVipPoints = (points: number, goldCost: number) => {
    setGameState((prev) => {
      if (prev.resources.gold < goldCost) return prev;
      const prevLvl = getVipInfo(prev.vipPoints || 0).level;
      const nextPoints = (prev.vipPoints || 0) + points;
      const nextLvl = getVipInfo(nextPoints).level;
      gameAudio.victory();
      pushToast(
        nextLvl > prevLvl
          ? `مبارك! ارتقيت إلى رتبة VIP ${nextLvl}!`
          : `تمت إضافة +${points} نقطة إلى رصيد VIP`,
        'gold'
      );
      return {
        ...prev,
        resources: { ...prev.resources, gold: prev.resources.gold - goldCost },
        vipPoints: nextPoints,
      };
    });
  };

  const handleClaimDailyReward = () => {
    const today = new Date().toISOString().slice(0, 10);
    setGameState((prev) => {
      if (prev.lastLoginClaimDay === today) return prev;
      const day = Math.max(1, Math.min(7, prev.loginStreak || 1));
      const def = DAILY_LOGIN_REWARDS.find((r) => r.day === day) || DAILY_LOGIN_REWARDS[0];
      const next: GameState = structuredClone(prev);
      next.lastLoginClaimDay = today;
      next.loginStreak = day >= 7 ? 1 : day + 1;
      next.resources = addResources(next.resources, def.resources);
      next.vipPoints = (next.vipPoints || 0) + def.vipPoints;
      if (def.itemId) {
        next.items[def.itemId] = (next.items[def.itemId] || 0) + (def.itemCount || 1);
      }
      gameAudio.coin();
      pushToast(`تم استلام مكافأة اليوم ${day}: ${def.title} (+${def.vipPoints} VIP)!`, 'green');
      return next;
    });
  };

  const handleSendChatMessage = (channel: 'kingdom' | 'alliance', text: string) => {
    const tNow = Date.now();
    setGameState((prev) => {
      const nextMsgs = [
        ...(prev.chatMessages || []).slice(-38),
        {
          id: `msg_${tNow}_${Math.random().toString(36).slice(2, 5)}`,
          channel,
          sender: prev.sultanName,
          role: 'نائب السلطان',
          text,
          timestamp: tNow,
          isPlayer: true,
        },
      ];
      return { ...prev, chatMessages: nextMsgs };
    });
    gameAudio.click();

    // Realistic commander reply after a brief pause
    const reply = ALLIANCE_CHAT_REPLIES[Math.floor(Math.random() * ALLIANCE_CHAT_REPLIES.length)];
    window.setTimeout(() => {
      const rNow = Date.now();
      setGameState((prev) => ({
        ...prev,
        chatMessages: [
          ...(prev.chatMessages || []).slice(-38),
          {
            id: `rep_${rNow}_${Math.random().toString(36).slice(2, 5)}`,
            channel,
            sender: reply.sender,
            role: reply.role,
            text: reply.text,
            timestamp: rNow,
          },
        ],
      }));
    }, 1100);
  };

  if (screen === 'TITLE') {
    return (
      <TitleScreen
        hasSave={Boolean(savedSnapshot)}
        savedSultanName={savedSnapshot?.sultanName}
        onStartNew={handleStartNew}
        onContinue={handleContinue}
      />
    );
  }

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#120e0a] flex flex-col">
      {/* Top Ornate Metallic/Emerald/Gold Resource & Power Bar (Classic RoS HUD) */}
      <header className="absolute top-0 inset-x-0 z-30 h-14 px-2 sm:px-4 ros-hud-bar flex items-center justify-between gap-2">
        {/* Right (RTL Start): Sultan Portrait with Level Badge + VIP Plaque */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('HEROES')}
            className="relative w-11 h-11 rounded-md border-2 border-[#e0b24f] bg-[#16100a] shrink-0 cursor-pointer shadow-[0_3px_12px_rgba(0,0,0,0.85)] overflow-visible"
            title="عرض الأمراء والجيش"
          >
            <img
              src={HEROES.tariq.portrait}
              alt={gameState.sultanName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top rounded-[4px]"
            />
            <span className="absolute -bottom-1.5 -left-1.5 min-w-[20px] h-[18px] px-1 rounded-full bg-gradient-to-b from-[#332719] to-[#120c07] border border-[#e0b24f] text-[9px] font-black text-[#fef3c7] flex items-center justify-center tabular-nums shadow">
              {gameState.buildings.citadel.level}
            </span>
          </button>

          <div className="hidden sm:flex flex-col items-start leading-tight gap-0.5">
            <button
              onClick={() => setShowVip(true)}
              className="px-2 py-0.5 rounded-sm bg-gradient-to-b from-[#f4cf72] via-[#cc9935] to-[#875e18] border border-[#fff2b8]/80 text-[#1b1105] text-[9.5px] font-black leading-none cursor-pointer hover:brightness-110 tabular-nums shadow"
            >
              VIP {vipInfo.level}
            </button>
            <span className="text-[10.5px] font-bold text-[#f3e7ce] truncate max-w-[96px]">
              {gameState.sultanName}
            </span>
          </div>
          <button
            onClick={() => setShowVip(true)}
            className="sm:hidden px-1.5 py-0.5 rounded-sm bg-gradient-to-b from-[#f4cf72] to-[#9f7120] border border-[#fff2b8]/80 text-[#1b1105] text-[9.5px] font-black leading-none cursor-pointer tabular-nums"
          >
            V{vipInfo.level}
          </button>
        </div>

        {/* Center: Unboxed Live Resources flanking the Ornate Total Power Crest */}
        <div className="flex items-center justify-center gap-2 sm:gap-4 min-w-0 flex-1 overflow-x-auto py-0.5">
          <button
            onClick={() => setActiveTab('BAG')}
            title={`القمح: +${formatNum(getResourceProductionPerHour(gameState, 'food'))} / ساعة`}
            className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#f7ebd2] hover:text-[#ffe08a] shrink-0 cursor-pointer transition-colors"
          >
            <ResourceGlyph type="food" className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">{formatNum(gameState.resources.food)}</span>
          </button>

          <button
            onClick={() => setActiveTab('BAG')}
            title={`الخشب: +${formatNum(getResourceProductionPerHour(gameState, 'wood'))} / ساعة`}
            className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#f7ebd2] hover:text-[#ffe08a] shrink-0 cursor-pointer transition-colors"
          >
            <ResourceGlyph type="wood" className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">{formatNum(gameState.resources.wood)}</span>
          </button>

          {/* Iconic Center Power Crest */}
          <button
            onClick={() => setActiveTab('HEROES')}
            title="إجمالي القوة العسكرية والمملكية"
            className="relative px-3.5 sm:px-5 py-1 rounded-b-xl rounded-t-sm ros-power-crest flex items-center justify-center gap-1.5 shrink-0 cursor-pointer hover:brightness-110 transition-all"
          >
            <span
              aria-hidden="true"
              className="w-2 h-2 rotate-45 bg-gradient-to-br from-[#6ee7b7] to-[#0f766e] border border-[#fff0a8] shrink-0"
            />
            <span className="text-xs sm:text-sm font-black text-[#fef3c7] tracking-wide tabular-nums">
              {formatNum(playerPower)}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('BAG')}
            title={`الحديد: +${formatNum(getResourceProductionPerHour(gameState, 'iron'))} / ساعة`}
            className="flex items-center gap-1 text-[11px] sm:text-xs font-bold text-[#f7ebd2] hover:text-[#ffe08a] shrink-0 cursor-pointer transition-colors"
          >
            <ResourceGlyph type="iron" className="w-4 h-4 shrink-0" />
            <span className="tabular-nums">{formatNum(gameState.resources.iron)}</span>
          </button>
        </div>

        {/* Left (RTL End): Emerald Gold Treasury Button + Compact Circular Bronze Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => setActiveTab('BAG')}
            title="خزينة الذهب الملكية"
            className="ros-emerald-gold-btn relative pl-3 pr-2.5 h-9 rounded-md flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <ResourceGlyph type="gold" className="w-4 h-4 drop-shadow shrink-0" />
            <span className="text-xs sm:text-[13px] font-black text-[#ecfdf5] tabular-nums drop-shadow">
              {formatNum(gameState.resources.gold)}
            </span>
          </button>

          {shieldRemainingMs > 0 && (
            <div
              title="درع السلام نشط"
              className="hidden lg:flex items-center gap-1 px-2 h-8 rounded-full bg-[#13293d] border border-[#60a5fa]/70 text-[10px] font-bold text-[#bfdbfe] tabular-nums"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>{formatDuration(shieldRemainingMs)}</span>
            </div>
          )}

          <button
            onClick={() => {
              gameAudio.click();
              setActiveTab('REPORTS');
            }}
            aria-label="الإشعارات والتقارير"
            title="الإشعارات والتقارير"
            className="relative w-8 h-8 rounded-full ros-quick-btn flex items-center justify-center text-[#f2cb72] cursor-pointer hidden sm:flex"
          >
            <ScrollText className="w-3.5 h-3.5" />
            {unreadReports > 0 && (
              <span className="absolute -top-1 -left-1 min-w-[15px] h-4 px-1 rounded-full bg-[#b8322b] border border-[#fde68a] text-[8.5px] font-bold text-white flex items-center justify-center tabular-nums">
                {unreadReports > 99 ? '99' : unreadReports}
              </span>
            )}
          </button>
          <button
            onClick={() => setGameState((prev) => ({ ...prev, muted: !prev.muted }))}
            aria-label={gameState.muted ? 'تشغيل الصوت' : 'كتم الصوت'}
            className="w-8 h-8 rounded-full ros-quick-btn flex items-center justify-center text-[#f2cb72] cursor-pointer"
          >
            {gameState.muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => setShowSettings(true)}
            aria-label="الإعدادات"
            className="w-8 h-8 rounded-full ros-quick-btn flex items-center justify-center text-[#f2cb72] cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Incoming Enemy Raid Warning Banner (compact, tucked unobtrusively beneath top bar) */}
      {gameState.incomingRaid && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-30 mt-1.5 px-3.5 py-1.5 rounded-full bg-[#4d100d]/94 border border-[#ff6b6b] flex items-center justify-center gap-2.5 text-[11px] text-[#fee2e2] shadow-2xl whitespace-nowrap max-w-[94vw]">
          <span className="flex items-center gap-1 font-bold truncate">
            <Flame className="w-3.5 h-3.5 text-[#fca5a5] shrink-0" />
            {gameState.incomingRaid.attackerName}
          </span>
          <span className="tabular-nums font-bold text-[#fef08a] shrink-0">
            {formatDuration(gameState.incomingRaid.endsAt - now)}
          </span>
          <button
            onClick={() => {
              if (gameState.items.shield_10m > 0) handleUseItem('shield_10m');
              else setActiveTab('BAG');
            }}
            className="px-2 py-0.5 rounded-full bg-[#f2cb72] text-[#1c1308] text-[10px] font-black cursor-pointer shrink-0"
          >
            {gameState.items.shield_10m > 0 ? 'درع السلام' : 'شراء درع'}
          </button>
        </div>
      )}

      {/* Main Active View */}
      <main className="relative flex-1 w-full h-full overflow-hidden">
        {activeTab === 'CITY' && (
          <CityView
            state={gameState}
            now={now}
            dailyAvailable={dailyAvailable}
            vipChestAvailable={vipChestAvailable}
            freeSpinAvailable={freeSpinAvailable}
            allianceBadge={allianceBadge}
            focusTarget={focusTarget}
            onSelectBuilding={(id) => {
              gameAudio.click();
              setSelectedBuilding(id);
            }}
            onUpgradeBuilding={handleUpgradeBuilding}
            onFreeFinishUpgrade={handleFreeFinishUpgrade}
            onInstantFinishUpgrade={handleInstantFinishUpgrade}
            onUseSpeedup={handleUseSpeedup}
            onHarvestResource={handleHarvestResource}
            onHarvestAll={handleHarvestAll}
            onQuickHeal={handleQuickHeal}
            onQuickTrain={handleQuickTrain}
            onQuickResearch={handleQuickResearch}
            onInstantFinishHeal={handleInstantFinishHeal}
            onInstantFinishTrain={handleInstantFinishTrain}
            onFreeFinishResearch={handleFreeFinishResearch}
            onInstantFinishResearch={handleInstantFinishResearch}
            onOpenVip={() => setShowVip(true)}
            onOpenDaily={() => setShowDaily(true)}
            onOpenWheel={() => setShowWheel(true)}
            onOpenHeroes={() => setActiveTab('HEROES')}
            onOpenAlliance={() => setActiveTab('ALLIANCE')}
            onOpenResearch={() => setActiveTab('RESEARCH')}
            onOpenWorld={() => setActiveTab('WORLD')}
            onOpenShieldBag={() => {
              if (gameState.items.shield_10m > 0 && shieldRemainingMs <= 0) {
                handleUseItem('shield_10m');
              } else {
                setActiveTab('BAG');
              }
            }}
          />
        )}
        {activeTab === 'WORLD' && (
          <WorldMapView
            state={gameState}
            now={now}
            onDispatchMarch={handleDispatchMarch}
            onSpeedupMarch={handleSpeedupMarch}
            onRecallMarch={handleRecallMarch}
            onScoutTile={handleScoutTile}
            onTeleportCity={handleTeleportCity}
            onFocusCity={() => setActiveTab('CITY')}
          />
        )}
        {activeTab === 'HEROES' && (
          <HeroesView
            state={gameState}
            onUpgradeSkill={handleUpgradeHeroSkill}
            onPromoteHeroStar={handlePromoteHeroStar}
            onUpgradeGear={handleUpgradeGear}
          />
        )}
        {activeTab === 'RESEARCH' && (
          <ResearchView
            state={gameState}
            now={now}
            onStartResearch={handleStartResearch}
            onInstantFinishResearch={handleInstantFinishResearch}
            onFreeFinishResearch={handleFreeFinishResearch}
            onUseSpeedup={handleUseSpeedup}
          />
        )}
        {activeTab === 'ALLIANCE' && (
          <AllianceView
            state={gameState}
            now={now}
            onClaimTribute={handleClaimAllianceTribute}
            onOpenChest={handleOpenAllianceChest}
            onRequestHelp={handleRequestAllianceHelp}
          />
        )}
        {activeTab === 'QUESTS' && (
          <QuestsView state={gameState} onClaimQuest={handleClaimQuest} />
        )}
        {activeTab === 'REPORTS' && (
          <ReportsView state={gameState} onMarkAllRead={handleMarkReportsRead} />
        )}
        {activeTab === 'BAG' && (
          <BagView
            state={gameState}
            freeSpinAvailable={freeSpinAvailable}
            onUseItem={handleUseItem}
            onBuyItem={handleBuyItem}
            onOpenWheel={() => setShowWheel(true)}
          />
        )}
      </main>

      {/* Compact Active Queue Strip on City View */}
      {activeTab === 'CITY' &&
        (gameState.upgradeQueue || gameState.researchQueue || gameState.trainQueues.length > 0) && (
          <div className="absolute bottom-[102px] right-3 z-20 flex flex-col gap-1.5 pointer-events-auto">
            {gameState.upgradeQueue && (() => {
              const rem = gameState.upgradeQueue.endsAt - now;
              const free = isFreeFinishEligible(gameState, rem);
              return (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => {
                      const id = gameState.upgradeQueue!.buildingId;
                      gameAudio.click();
                      setFocusTarget({ id, nonce: Date.now() });
                      setSelectedBuilding(id);
                    }}
                    className="px-2.5 py-1 rounded bg-[#140e09]/92 border border-[#b58939] text-[10.5px] font-bold text-[#f2cb72] flex items-center gap-2 cursor-pointer shadow-lg"
                  >
                    <span>ترقية {BUILDINGS[gameState.upgradeQueue.buildingId].name}</span>
                    <span className="tabular-nums text-[#34d399]">{formatDuration(rem)}</span>
                  </button>
                  {free ? (
                    <button
                      onClick={handleFreeFinishUpgrade}
                      className="royal-btn-free px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      مجاني!
                    </button>
                  ) : !gameState.helpUsedForUpgrade ? (
                    <button
                      onClick={() => handleRequestAllianceHelp('upgrade')}
                      className="px-2 py-1 rounded bg-[#163626] border border-[#68d391] text-[10px] font-bold text-[#d1fae5] cursor-pointer whitespace-nowrap"
                    >
                      مساعدة
                    </button>
                  ) : null}
                </div>
              );
            })()}
            {gameState.researchQueue && (() => {
              const rem = gameState.researchQueue.endsAt - now;
              const free = isFreeFinishEligible(gameState, rem);
              return (
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setActiveTab('RESEARCH')}
                    className="px-2.5 py-1 rounded bg-[#140e09]/92 border border-[#5aa3e8] text-[10.5px] font-bold text-[#93c5fd] flex items-center gap-2 cursor-pointer shadow-lg"
                  >
                    <span>بحث {TECHS[gameState.researchQueue.techId].name}</span>
                    <span className="tabular-nums text-[#f3e7ce]">{formatDuration(rem)}</span>
                  </button>
                  {free ? (
                    <button
                      onClick={handleFreeFinishResearch}
                      className="royal-btn-free px-2.5 py-1 rounded text-[10px] font-bold cursor-pointer whitespace-nowrap"
                    >
                      مجاني!
                    </button>
                  ) : !gameState.helpUsedForResearch ? (
                    <button
                      onClick={() => handleRequestAllianceHelp('research')}
                      className="px-2 py-1 rounded bg-[#163626] border border-[#68d391] text-[10px] font-bold text-[#d1fae5] cursor-pointer whitespace-nowrap"
                    >
                      مساعدة
                    </button>
                  ) : null}
                </div>
              );
            })()}
            {gameState.trainQueues.slice(0, 2).map((q) => (
              <button
                key={q.buildingId}
                onClick={() => {
                  gameAudio.click();
                  setFocusTarget({ id: q.buildingId, nonce: Date.now() });
                  setSelectedBuilding(q.buildingId);
                }}
                className="px-2.5 py-1 rounded bg-[#140e09]/92 border border-[#b58939]/85 text-[10.5px] font-bold text-[#fca5a5] flex items-center gap-2 cursor-pointer self-start shadow-lg"
              >
                <span>تدريب {TROOPS[q.troopId].name} ({q.count})</span>
                <span className="tabular-nums text-[#f3e7ce]">
                  {formatDuration(q.endsAt - now)}
                </span>
              </button>
            ))}
          </div>
        )}

      {/* Authentic RoS One-Line Kingdom/Alliance Chat Ticker */}
      <button
        onClick={() => setShowChat(true)}
        className="absolute bottom-[64px] inset-x-0 z-25 h-7 px-3 sm:px-5 bg-gradient-to-r from-[#0d0906]/95 via-[#18120c]/92 to-[#0d0906]/95 border-t border-[#9c7634]/75 flex items-center gap-2 text-[11px] text-[#e7d6b3] hover:bg-[#1f170f]/96 transition-colors cursor-pointer"
      >
        <MessageSquare className="w-3.5 h-3.5 text-[#f2cb72] shrink-0" />
        <span className="font-bold text-[#f2cb72] shrink-0">
          {latestChatMsg?.channel === 'kingdom' ? 'المملكة' : 'التحالف'}:
        </span>
        <span className="truncate text-right flex-1">
          {latestChatMsg ? (
            <>
              <strong className="text-[#fff3cc]">{latestChatMsg.sender}:</strong>{' '}
              {latestChatMsg.text}
            </>
          ) : (
            'انقر لفتح دردشة التحالف والمملكة...'
          )}
        </span>
      </button>

      {/* Toast Notifications */}
      <div className="pointer-events-none fixed top-16 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center gap-2 w-full max-w-sm px-4">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-2 rounded-lg text-xs font-bold shadow-xl border animate-fade-in text-center ${
              t.tone === 'green'
                ? 'bg-[#122b1e]/95 border-[#68d391] text-[#d1fae5]'
                : t.tone === 'red'
                ? 'bg-[#331412]/95 border-[#f87171] text-[#fee2e2]'
                : 'bg-[#1d1610]/95 border-[#f2cb72] text-[#fef3c7]'
            }`}
          >
            {t.text}
          </div>
        ))}
      </div>

      {/* Bottom Ornate Navigation Dock — Classic RoS Symmetric 3 - [ARCH] - 3 */}
      <nav className="absolute bottom-0 inset-x-0 z-30 h-16 px-1 sm:px-4 ros-bottom-bar flex items-center justify-around gap-0.5 sm:gap-1.5">
        {(
          [
            { id: 'HEROES', label: 'الأمراء', icon: Users, badge: freeSkillPoints },
            { id: 'RESEARCH', label: 'التقنيات', icon: BookOpen, badge: 0 },
            { id: 'ALLIANCE', label: 'التحالف', icon: Handshake, badge: allianceBadge },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                gameAudio.click();
                setActiveTab(item.id);
              }}
              className={`relative flex-1 min-w-[44px] max-w-[100px] h-12 rounded-lg flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                active
                  ? 'bg-[#d4a64a]/22 text-[#ffe89e] border border-[#e0b24f]/75 shadow-[inset_0_1px_0_rgba(255,240,180,0.3)]'
                  : 'text-[#d2bc93] hover:text-[#fff0bd]'
              }`}
            >
              <Icon className="w-4 h-4 sm:w-5 sm:h-5 drop-shadow" />
              <span className="text-[9px] sm:text-[10.5px] font-bold whitespace-nowrap">
                {item.label}
              </span>
              {item.badge > 0 && (
                <span className="absolute top-0.5 left-1 min-w-[15px] h-4 px-1 rounded-full bg-[#b8322b] border border-[#fde68a] text-[9px] font-bold text-white flex items-center justify-center tabular-nums shadow">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Raised Sculpted Centerpiece Arch Toggle Button (City <-> World Map, matching RoS reference) */}
        <button
          onClick={() => {
            gameAudio.click();
            setActiveTab(activeTab === 'WORLD' ? 'CITY' : 'WORLD');
          }}
          title={activeTab === 'WORLD' ? 'العودة إلى العاصمة' : 'فتح خريطة المملكة'}
          className="relative -mt-4 w-[76px] sm:w-[92px] h-[68px] rounded-t-[26px] rounded-b-lg ros-arch-btn flex flex-col items-center justify-center gap-0.5 shrink-0 cursor-pointer"
        >
          {activeTab === 'WORLD' ? (
            <Castle className="w-6 h-6 text-[#fff0a8] drop-shadow" />
          ) : (
            <MapIcon className="w-6 h-6 text-[#fff0a8] drop-shadow" />
          )}
          <span className="text-[10px] sm:text-[11px] font-black text-[#fef3c7] whitespace-nowrap">
            {activeTab === 'WORLD' ? 'القلعة' : 'الخريطة'}
          </span>
          {activeTab !== 'WORLD' && gameState.marches.length > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#c93b33] border border-[#fde68a] text-[9.5px] font-black text-white flex items-center justify-center tabular-nums shadow">
              {gameState.marches.length}
            </span>
          )}
        </button>

        {(
          [
            { id: 'QUESTS', label: 'المهام', icon: Trophy, badge: claimableQuests },
            { id: 'REPORTS', label: 'التقارير', icon: ScrollText, badge: unreadReports },
            { id: 'BAG', label: 'الحقيبة', icon: Package, badge: freeSpinAvailable ? 1 : 0 },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                gameAudio.click();
                setActiveTab(item.id);
              }}
              className={`relative flex-1 min-w-[44px] max-w-[100px] h-12 rounded-lg flex flex-col items-center justify-center gap-0.5 transition-all cursor-pointer ${
                active
                  ? 'bg-[#d4a64a]/22 text-[#ffe89e] border border-[#e0b24f]/75 shadow-[inset_0_1px_0_rgba(255,240,180,0.3)]'
                  : 'text-[#d2bc93] hover:text-[#fff0bd]'
              }`}
            >
              <Icon className="w-4 h-4 sm:w-5 sm:h-5 drop-shadow" />
              <span className="text-[9px] sm:text-[10.5px] font-bold whitespace-nowrap">
                {item.label}
              </span>
              {item.badge > 0 && (
                <span className="absolute top-0.5 left-1 min-w-[15px] h-4 px-1 rounded-full bg-[#b8322b] border border-[#fde68a] text-[9px] font-bold text-white flex items-center justify-center tabular-nums shadow">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Royal Fortune Wheel Modal */}
      {showWheel && (
        <RoyalWheelModal
          gold={gameState.resources.gold}
          freeSpinAvailable={freeSpinAvailable}
          onClose={() => setShowWheel(false)}
          onCompleteSpin={handleCompleteWheelSpin}
        />
      )}

      {/* Settings & Sultan Profile Modal */}
      {showSettings && (
        <SettingsModal
          state={gameState}
          onClose={() => setShowSettings(false)}
          onRenameSultan={handleRenameSultan}
          onToggleMute={() => setGameState((prev) => ({ ...prev, muted: !prev.muted }))}
          onTriggerTestRaid={handleTriggerTestRaid}
          onResetGame={handleResetGame}
        />
      )}

      {/* VIP Sanctuary Modal */}
      {showVip && (
        <VipModal
          state={gameState}
          now={now}
          onClose={() => setShowVip(false)}
          onClaimVipChest={handleClaimVipChest}
          onBuyVipPoints={handleBuyVipPoints}
        />
      )}

      {/* 7-Day Daily Login Rewards Modal */}
      {showDaily && (
        <DailyRewardsModal
          state={gameState}
          now={now}
          onClose={() => setShowDaily(false)}
          onClaimDaily={handleClaimDailyReward}
        />
      )}

      {/* Kingdom & Alliance Chat Modal */}
      {showChat && (
        <ChatModal
          state={gameState}
          onClose={() => setShowChat(false)}
          onSendMessage={handleSendChatMessage}
        />
      )}

      {/* Building Action Modal */}
      {selectedBuilding && (
        <BuildingModal
          buildingId={selectedBuilding}
          state={gameState}
          now={now}
          onClose={() => setSelectedBuilding(null)}
          onUpgradeBuilding={handleUpgradeBuilding}
          onInstantFinishUpgrade={handleInstantFinishUpgrade}
          onTrainTroop={handleTrainTroop}
          onInstantFinishTrain={handleInstantFinishTrain}
          onStartResearch={handleStartResearch}
          onInstantFinishResearch={handleInstantFinishResearch}
          onHealAll={handleHealAll}
          onInstantFinishHeal={handleInstantFinishHeal}
          onHarvestResource={handleHarvestResource}
          onClaimAllianceTribute={handleClaimAllianceTribute}
          onGoToWorld={() => setActiveTab('WORLD')}
          onUseSpeedup={handleUseSpeedup}
          onFreeFinishUpgrade={handleFreeFinishUpgrade}
          onFreeFinishResearch={handleFreeFinishResearch}
        />
      )}

      {/* Grand Victory Modal when Sultan's Throne is Captured */}
      {gameState.stats.throneCaptured && !gameState.victoryShown && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="royal-panel max-w-md w-full rounded-2xl p-6 text-center space-y-4 animate-fade-in">
            <div className="w-16 h-16 rounded-full bg-[#d4a64a]/20 border-2 border-[#f2cb72] flex items-center justify-center mx-auto">
              <Crown className="w-9 h-9 text-[#f2cb72]" />
            </div>
            <h2 className="font-display font-bold text-4xl text-gold-gradient">
              تتويج سيد السلاطين!
            </h2>
            <p className="text-sm text-[#e7d6b3] leading-relaxed">
              مبارك لك يا {gameState.sultanName}! لقد سقط العرش الأسطوري تحت راية تحالف{' '}
              {gameState.allianceName} وأصبحت حاكم المملكة بلا منازع.
            </p>
            <div className="flex items-center justify-center gap-4 text-xs text-[#f2cb72] tabular-nums py-2 border-y border-[#5a4326]/50">
              <span>الانتصارات: {gameState.stats.battlesWon}</span>
              <span>·</span>
              <span>القوة: {formatNum(playerPower)}</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setGameState((prev) => ({ ...prev, victoryShown: true }))}
                className="royal-btn-primary flex-1 py-2.5 rounded-lg text-sm font-bold cursor-pointer"
              >
                متابعة الحكم
              </button>
              <button
                onClick={() => handleStartNew(gameState.sultanName)}
                className="royal-btn-secondary flex-1 py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
              >
                إمبراطورية جديدة
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
