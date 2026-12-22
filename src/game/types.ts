export type ScreenMode = 'TITLE' | 'PLAYING';

export type ActiveTab = 'CITY' | 'WORLD' | 'HEROES' | 'RESEARCH' | 'ALLIANCE' | 'REPORTS' | 'QUESTS' | 'BAG';

export type ResourceKey = 'food' | 'wood' | 'iron' | 'gold';

export interface Resources {
  food: number;
  wood: number;
  iron: number;
  gold: number;
}

export type BuildingId =
  | 'citadel'
  | 'barracks'
  | 'stables'
  | 'archery'
  | 'siege'
  | 'academy'
  | 'hospital'
  | 'warehouse'
  | 'embassy'
  | 'farm'
  | 'sawmill'
  | 'iron_mine'
  | 'gold_mine'
  | 'wall'
  | 'watchtower';

export type TroopId =
  | 'infantry_t1'
  | 'infantry_t2'
  | 'infantry_t3'
  | 'infantry_t4'
  | 'infantry_t5'
  | 'infantry_t6'
  | 'infantry_t7'
  | 'infantry_t8'
  | 'infantry_t9'
  | 'infantry_t10'
  | 'infantry_t11'
  | 'infantry_t12'
  | 'cavalry_t1'
  | 'cavalry_t2'
  | 'cavalry_t3'
  | 'cavalry_t4'
  | 'cavalry_t5'
  | 'cavalry_t6'
  | 'cavalry_t7'
  | 'cavalry_t8'
  | 'cavalry_t9'
  | 'cavalry_t10'
  | 'cavalry_t11'
  | 'cavalry_t12'
  | 'archer_t1'
  | 'archer_t2'
  | 'archer_t3'
  | 'archer_t4'
  | 'archer_t5'
  | 'archer_t6'
  | 'archer_t7'
  | 'archer_t8'
  | 'archer_t9'
  | 'archer_t10'
  | 'archer_t11'
  | 'archer_t12'
  | 'siege_t1'
  | 'siege_t2'
  | 'siege_t3'
  | 'siege_t4'
  | 'siege_t5'
  | 'siege_t6'
  | 'siege_t7'
  | 'siege_t8'
  | 'siege_t9'
  | 'siege_t10'
  | 'siege_t11'
  | 'siege_t12';

export type TroopCategory = 'infantry' | 'cavalry' | 'archer' | 'siege';

export interface TroopDef {
  id: TroopId;
  category: TroopCategory;
  tier: number; // 1..12
  name: string;
  buildingId: 'barracks' | 'stables' | 'archery' | 'siege';
  reqBuildingLevel: number;
  attack: number;
  defense: number;
  hp: number;
  load: number;
  speed: number; // higher is faster
  power: number;
  trainTimeSec: number; // per unit
  cost: Resources;
}

export interface BuildingDef {
  id: BuildingId;
  name: string;
  shortDesc: string;
  kind: 'core' | 'military' | 'resource' | 'support';
  resourceProduced?: ResourceKey;
  maxLevel: number;
  baseCost: Resources;
  baseTimeSec: number;
  // Position on the panoramic citadel canvas (percentage)
  pos: { x: number; y: number };
  scale?: number;
}

export interface BuildingState {
  level: number;
  uncollected?: number; // for resource buildings
  lastHarvestAt?: number;
}

export interface UpgradeQueueItem {
  buildingId: BuildingId;
  targetLevel: number;
  startedAt: number;
  endsAt: number;
}

export interface TrainQueueItem {
  buildingId: 'barracks' | 'stables' | 'archery' | 'siege';
  troopId: TroopId;
  count: number;
  startedAt: number;
  endsAt: number;
}

export interface HealQueueItem {
  troops: Partial<Record<TroopId, number>>;
  startedAt: number;
  endsAt: number;
}

export type TechId =
  | 'econ_food'
  | 'econ_wood'
  | 'econ_gather'
  | 'mil_attack'
  | 'mil_defense'
  | 'mil_march'
  | 'def_hospital'
  | 'def_wall'
  | 'def_capacity';

export type TechBranch = 'economy' | 'military' | 'defense';

export interface TechDef {
  id: TechId;
  branch: TechBranch;
  name: string;
  desc: string;
  bonusPerLevel: string;
  maxLevel: number;
  reqAcademyLevel: number;
  baseCost: Resources;
  baseTimeSec: number;
}

export interface ResearchQueueItem {
  techId: TechId;
  targetLevel: number;
  startedAt: number;
  endsAt: number;
}

export type HeroId = 'tariq' | 'layla' | 'khalid' | 'youssef' | 'nefertari' | 'ramses';

export interface HeroDef {
  id: HeroId;
  name: string;
  title: string;
  specialty: TroopCategory;
  portrait: string;
  portraitFilter?: string;
  accentColor?: string;
  unlockCitadelLevel: number;
  baseAttackBonus: number; // %
  baseDefenseBonus: number; // %
  baseMarchBonus: number; // %
  baseLoadBonus: number; // %
  bio: string;
}

export interface HeroGear {
  weapon: number; // 1..10
  armor: number; // 1..10
  mount: number; // 1..10
}

export interface HeroState {
  unlocked: boolean;
  level: number;
  xp: number;
  stars: number; // 1..5
  skillPoints: number;
  atkPoints: number;
  defPoints: number;
  logPoints: number;
  gear?: HeroGear;
}

export interface IncomingRaid {
  id: string;
  attackerName: string;
  fromTileId: string;
  fromX: number;
  fromY: number;
  troops: Partial<Record<TroopId, number>>;
  power: number;
  startedAt: number;
  endsAt: number;
}

export interface AllianceMember {
  id: string;
  name: string;
  role: 'قائد التحالف' | 'نائب السلطان' | 'قائد حرب' | 'فارس';
  citadelLevel: number;
  power: number;
  status: 'متصل الآن' | 'نشط منذ ساعة' | 'نشط اليوم';
}

export type MapTileType = 'PLAYER' | 'MONSTER' | 'RESOURCE' | 'ENEMY_CASTLE' | 'THRONE';

export interface MapTile {
  id: string;
  type: MapTileType;
  name: string;
  level: number;
  x: number; // 0..1000 world coord
  y: number; // 0..1000 world coord
  resourceType?: ResourceKey;
  resourceRemaining?: number;
  garrison?: Partial<Record<TroopId, number>>;
  loot?: Resources;
  xpReward?: number;
  defeated?: boolean;
  respawnAt?: number;
  power?: number;
  ownerName?: string;
  spriteKind?: 'scorpion' | 'raider' | 'golem' | 'ifrit' | 'mummy' | 'anubis';
  isBoss?: boolean;
}

export type MarchStatus = 'MARCHING' | 'GATHERING' | 'RETURNING';

export type MarchPurpose = 'ATTACK' | 'GATHER' | 'SCOUT';

export interface March {
  id: string;
  purpose: MarchPurpose;
  targetTileId: string;
  targetName: string;
  targetX: number;
  targetY: number;
  startX: number;
  startY: number;
  heroId?: HeroId;
  troops: Partial<Record<TroopId, number>>;
  loot: Resources;
  status: MarchStatus;
  startedAt: number;
  endsAt: number;
  durationMs: number;
  isRally?: boolean;
  rallyAllies?: { name: string; troopCount: number; power: number }[];
  combatSeed?: number;
  slowedByThroneZone?: boolean;
  slowFactor?: number;
}

export interface BattleReport {
  id: string;
  timestamp: number;
  title: string;
  targetName: string;
  targetType: MapTileType | 'GATHER' | 'RAID' | 'SCOUT';
  victory: boolean;
  read: boolean;
  heroId?: HeroId;
  attackerInitial: Partial<Record<TroopId, number>>;
  attackerLost: Partial<Record<TroopId, number>>;
  attackerWounded: Partial<Record<TroopId, number>>;
  defenderInitial: Partial<Record<TroopId, number>>;
  defenderLost: Partial<Record<TroopId, number>>;
  loot: Resources;
  xpGained: number;
  powerDelta: number;
  summary: string;
}

export type ItemId =
  | 'speed_10s'
  | 'speed_30s'
  | 'speed_2m'
  | 'pack_food'
  | 'pack_wood'
  | 'pack_iron'
  | 'pack_gold'
  | 'shield_10m'
  | 'teleport_scroll';

export interface ItemDef {
  id: ItemId;
  name: string;
  desc: string;
  kind: 'speedup' | 'resource' | 'shield' | 'teleport';
  value: number;
  resourceKey?: ResourceKey;
  goldPrice: number;
}

export interface QuestDef {
  id: string;
  title: string;
  desc: string;
  category: 'main' | 'daily';
  rewardResources: Resources;
  rewardItems?: Partial<Record<ItemId, number>>;
  rewardXp?: number;
  check: (state: GameState) => { current: number; target: number };
}

export interface GameStats {
  monstersDefeated: number;
  castlesConquered: number;
  resourcesGathered: number;
  troopsTrained: number;
  battlesWon: number;
  battlesLost: number;
  throneCaptured: boolean;
}

export interface ChatMessage {
  id: string;
  channel: 'kingdom' | 'alliance';
  sender: string;
  role?: string;
  text: string;
  timestamp: number;
  isPlayer?: boolean;
}

export interface GameState {
  version: number;
  sultanName: string;
  allianceName: string;
  lastTributeDay: string;
  muted: boolean;
  createdAt: number;
  lastSavedAt: number;
  shieldEndsAt: number;
  resources: Resources;
  buildings: Record<BuildingId, BuildingState>;
  troops: Record<TroopId, number>;
  wounded: Record<TroopId, number>;
  techs: Record<TechId, number>;
  heroes: Record<HeroId, HeroState>;
  items: Record<ItemId, number>;
  upgradeQueue: UpgradeQueueItem | null;
  trainQueues: TrainQueueItem[];
  researchQueue: ResearchQueueItem | null;
  healQueue: HealQueueItem | null;
  mapTiles: MapTile[];
  marches: March[];
  reports: BattleReport[];
  claimedQuests: string[];
  scoutedTileIds: string[];
  helpUsedForUpgrade: boolean;
  helpUsedForResearch: boolean;
  allianceChests: number;
  lastFreeSpinDay: string;
  incomingRaid: IncomingRaid | null;
  nextRaidCheckAt: number;
  stats: GameStats;
  victoryShown: boolean;
  vipPoints: number;
  vipChestClaimedDay: string;
  loginStreak: number;
  lastLoginClaimDay: string;
  chatMessages: ChatMessage[];
  cityCoords?: { x: number; y: number };
}
