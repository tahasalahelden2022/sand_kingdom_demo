import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Crown,
  Eye,
  Flame,
  Gauge,
  MapPin,
  Minus,
  Navigation,
  Package,
  Plus,
  Radar,
  Shield,
  Swords,
  Undo2,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  ALLIANCE_TERRITORY,
  ASSETS,
  HERO_LIST,
  MAX_MARCH_SLOTS,
  RESOURCE_META,
  THRONE_CENTER,
  THRONE_SLOW_ZONE,
  TROOPS,
  TROOP_LIST,
  WORLD_ZONES,
  getCastleArtForLevel,
  getMonsterSpriteUrl,
  getResourceNodeArt,
  getTroopArtForTier,
} from '../game/config';
import {
  computeThroneSlowZoneImpact,
  formatDuration,
  formatNum,
  getArmyLoad,
  getCounterMultiplierForForces,
  getGatherDurationMs,
  getHomeCoords,
  getMarchCapacity,
  getMarchDurationMs,
  getMaxMarchSlots,
  getSpatialChunkId,
  getTotalTroopsInMap,
  getTroopForcePower,
  isInsideThroneSlowZone,
} from '../game/engine';
import { getHeroVisualStyle, getTroopVisualStyle } from '../game/characterVisuals';
import { GameState, HeroId, MapTile, MarchPurpose, TroopId } from '../game/types';
import { CutoutBuildingImg } from './CutoutBuildingImg';
import { ResourceGlyph } from './ResourceIcon';
import {
  MapCastleSprite,
  ResourceNodeSprite,
  ThronePalaceSprite,
  getCastleTierLabel,
} from './WorldMapSprites';

type MapFilter = 'ALL' | 'MONSTER' | 'BOSS' | 'RESOURCE' | 'CASTLE';
type PresetKind = 'POWER' | 'BALANCED' | 'FAST' | 'LOAD';

const MAP_W = 14400;
const MAP_H = 14400;

interface Camera {
  x: number;
  y: number;
  z: number;
}

/** Evaluates a point along an elevated quadratic Bezier arc in 0..1000 world space. */
function evalBezierArc(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  t: number
): { x: number; y: number; cx: number; cy: number; angleDeg: number } {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const dist = Math.hypot(dx, dy) || 1;
  const arcLift = Math.min(72, dist * 0.19);
  // Subtle perpendicular bend curving upward visually
  const nx = -dy / dist;
  const ny = dx / dist;
  const sign = ny < 0 ? 1 : -1;
  const cx = (x1 + x2) / 2 + nx * arcLift * sign;
  const cy = (y1 + y2) / 2 + ny * arcLift * sign - arcLift * 0.25;

  const u = 1 - t;
  const x = u * u * x1 + 2 * u * t * cx + t * t * x2;
  const y = u * u * y1 + 2 * u * t * cy + t * t * y2;
  // Derivative for heading angle
  const dxt = 2 * u * (cx - x1) + 2 * t * (x2 - cx);
  const dyt = 2 * u * (cy - y1) + 2 * t * (y2 - cy);
  const angleDeg = (Math.atan2(dyt, dxt) * 180) / Math.PI;
  return { x, y, cx, cy, angleDeg };
}

interface WorldMapViewProps {
  state: GameState;
  now: number;
  onDispatchMarch: (
    tile: MapTile,
    purpose: MarchPurpose,
    troops: Partial<Record<TroopId, number>>,
    heroId?: HeroId,
    isRally?: boolean
  ) => void;
  onSpeedupMarch: (marchId: string) => void;
  onRecallMarch: (marchId: string) => void;
  onScoutTile: (tile: MapTile) => void;
  onTeleportCity: (x: number, y: number) => void;
  onFocusCity: () => void;
}

export function WorldMapView({
  state,
  now,
  onDispatchMarch,
  onSpeedupMarch,
  onRecallMarch,
  onScoutTile,
  onTeleportCity,
  onFocusCity,
}: WorldMapViewProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const miniBoxRef = useRef<HTMLDivElement>(null);

  const camRef = useRef<Camera>({ x: -320, y: -240, z: 1 });
  const targetCamRef = useRef<Camera | null>(null);
  const velRef = useRef({ vx: 0, vy: 0 });
  const sizeRef = useRef({ w: 1280, h: 720, minZ: 0.72, maxZ: 1.75 });

  const pointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const dragStartRef = useRef<{
    x: number;
    y: number;
    camX: number;
    camY: number;
    lastX: number;
    lastY: number;
    lastT: number;
    moved: boolean;
  } | null>(null);
  const pinchStartRef = useRef<{
    dist: number;
    z: number;
    midX: number;
    midY: number;
    camX: number;
    camY: number;
  } | null>(null);
  const suppressClickRef = useRef(false);
  const [isDragging, setIsDragging] = useState(false);

  const [selectedTile, setSelectedTile] = useState<MapTile | null>(null);
  const [quickTile, setQuickTile] = useState<MapTile | null>(null);
  const [highlightedTileId, setHighlightedTileId] = useState<string | null>(null);
  const [filter, setFilter] = useState<MapFilter>('ALL');
  const [teleportMode, setTeleportMode] = useState(false);
  const [selectedHero, setSelectedHero] = useState<HeroId | undefined>(
    HERO_LIST.find(
      (h) => state.heroes[h.id].unlocked && !state.marches.some((m) => m.heroId === h.id)
    )?.id
  );
  const [draftTroops, setDraftTroops] = useState<Partial<Record<TroopId, number>>>({});
  const [activePreset, setActivePreset] = useState<PresetKind>('POWER');
  const [jumpX, setJumpX] = useState('500');
  const [jumpY, setJumpY] = useState('500');
  const camCenterRef = useRef<HTMLSpanElement>(null);
  const [camBounds, setCamBounds] = useState({ minX: 0, maxX: 1000, minY: 0, maxY: 1000, z: 0.4 });
  const lastCullUpdateRef = useRef(0);

  const homeCoords = getHomeCoords(state);
  const marchCap = getMarchCapacity(state);
  const maxMarchSlots = getMaxMarchSlots(state);
  const combatMarchCount = state.marches.filter((m) => m.purpose !== 'SCOUT').length;
  const activeScoutCount = state.marches.length - combatMarchCount;
  const marchesFull = combatMarchCount >= maxMarchSlots;

  const clampCamera = useCallback((x: number, y: number, z: number): Camera => {
    const { w, h, minZ, maxZ } = sizeRef.current;
    const cz = Math.max(minZ, Math.min(maxZ, z));
    const minX = Math.min(0, w - MAP_W * cz);
    const minY = Math.min(0, h - MAP_H * cz);
    return {
      x: Math.max(minX, Math.min(0, x)),
      y: Math.max(minY, Math.min(0, y)),
      z: cz,
    };
  }, []);

  const applyCamera = useCallback((cam: Camera) => {
    camRef.current = cam;
    if (stageRef.current) {
      stageRef.current.style.transform = `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.z})`;
    }
    if (miniBoxRef.current) {
      const { w, h } = sizeRef.current;
      const leftPct = Math.max(0, Math.min(100, (-cam.x / (MAP_W * cam.z)) * 100));
      const topPct = Math.max(0, Math.min(100, (-cam.y / (MAP_H * cam.z)) * 100));
      const widthPct = Math.min(100 - leftPct, (w / (MAP_W * cam.z)) * 100);
      const heightPct = Math.min(100 - topPct, (h / (MAP_H * cam.z)) * 100);
      miniBoxRef.current.style.left = `${leftPct}%`;
      miniBoxRef.current.style.top = `${topPct}%`;
      miniBoxRef.current.style.width = `${widthPct}%`;
      miniBoxRef.current.style.height = `${heightPct}%`;
      if (camCenterRef.current) {
        const cx = Math.max(0, Math.min(1000, Math.round(((-cam.x + w / 2) / (MAP_W * cam.z)) * 1000)));
        const cy = Math.max(0, Math.min(1000, Math.round(((-cam.y + h / 2) / (MAP_H * cam.z)) * 1000)));
        camCenterRef.current.textContent = `X: ${cx}  ·  Y: ${cy}`;
      }
      const tNow = performance.now();
      if (tNow - lastCullUpdateRef.current > 90) {
        lastCullUpdateRef.current = tNow;
        setCamBounds({
          minX: ((-cam.x) / (MAP_W * cam.z)) * 1000 - 110,
          maxX: ((-cam.x + w) / (MAP_W * cam.z)) * 1000 + 110,
          minY: ((-cam.y) / (MAP_H * cam.z)) * 1000 - 110,
          maxY: ((-cam.y + h) / (MAP_H * cam.z)) * 1000 + 110,
          z: cam.z,
        });
      }
    }
  }, []);

  const glideToWorld = useCallback(
    (wx: number, wy: number, desiredZoom?: number) => {
      const { w, h, minZ, maxZ } = sizeRef.current;
      const z = Math.max(
        minZ,
        Math.min(maxZ, desiredZoom ?? Math.max(camRef.current.z, minZ * 1.15))
      );
      const px = (wx / 1000) * MAP_W;
      const py = (wy / 1000) * MAP_H;
      velRef.current = { vx: 0, vy: 0 };
      targetCamRef.current = clampCamera(w / 2 - px * z, h / 2 - py * z, z);
    },
    [clampCamera]
  );

  // Measure viewport & center smoothly on the Legendary Throne centerpiece
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateSize = (centerIfInit: boolean) => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(320, rect.width);
      const h = Math.max(240, rect.height);
      const minZ = Math.max(w / MAP_W, h / MAP_H) * 1.01;
      const maxZ = 1.4;
      sizeRef.current = { w, h, minZ, maxZ };

      if (centerIfInit) {
        // Frame the colossal Royal Pyramids Throne majestically on the massive 14400x14400 kingdom
        const startZ = Math.min(maxZ, Math.max(minZ * 2.6, 0.36));
        const px = (THRONE_CENTER.x / 1000) * MAP_W;
        const py = (THRONE_CENTER.y / 1000) * MAP_H;
        applyCamera(clampCamera(w / 2 - px * startZ, h / 2 - py * startZ, startZ));
      } else {
        applyCamera(clampCamera(camRef.current.x, camRef.current.y, camRef.current.z));
      }
    };

    updateSize(true);
    const ro = new ResizeObserver(() => updateSize(false));
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applyCamera, clampCamera]);

  // Smooth inertia + glide + keyboard pan (WASD/Arrows + Escape)
  useEffect(() => {
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedTile(null);
        setQuickTile(null);
        setTeleportMode(false);
        return;
      }
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', 'W', 'A', 'S', 'D'].includes(
          e.key
        )
      ) {
        keys.add(e.key.toLowerCase());
        targetCamRef.current = null;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let raf = 0;
    const loop = () => {
      const cur = camRef.current;
      let kx = 0;
      let ky = 0;
      if (keys.has('arrowleft') || keys.has('a')) kx += 13;
      if (keys.has('arrowright') || keys.has('d')) kx -= 13;
      if (keys.has('arrowup') || keys.has('w')) ky += 13;
      if (keys.has('arrowdown') || keys.has('s')) ky -= 13;
      if (kx !== 0 || ky !== 0) {
        applyCamera(clampCamera(cur.x + kx, cur.y + ky, cur.z));
      }

      const tgt = targetCamRef.current;
      if (tgt) {
        const dx = tgt.x - cur.x;
        const dy = tgt.y - cur.y;
        const dz = tgt.z - cur.z;
        if (Math.abs(dx) < 0.6 && Math.abs(dy) < 0.6 && Math.abs(dz) < 0.002) {
          applyCamera(tgt);
          targetCamRef.current = null;
        } else {
          applyCamera(clampCamera(cur.x + dx * 0.14, cur.y + dy * 0.14, cur.z + dz * 0.14));
        }
      } else if (!dragStartRef.current && !pinchStartRef.current) {
        const { vx, vy } = velRef.current;
        if (Math.abs(vx) > 0.25 || Math.abs(vy) > 0.25) {
          applyCamera(clampCamera(cur.x + vx, cur.y + vy, cur.z));
          velRef.current = { vx: vx * 0.9, vy: vy * 0.9 };
        }
      }

      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [applyCamera, clampCamera]);

  // Cursor-centered mouse wheel zoom
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetCamRef.current = null;
      velRef.current = { vx: 0, vy: 0 };
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const cur = camRef.current;
      const factor = e.deltaY < 0 ? 1.11 : 0.9;
      const nextZ = Math.max(sizeRef.current.minZ, Math.min(sizeRef.current.maxZ, cur.z * factor));
      const wx = (mx - cur.x) / cur.z;
      const wy = (my - cur.y) / cur.z;
      applyCamera(clampCamera(mx - wx * nextZ, my - wy * nextZ, nextZ));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [applyCamera, clampCamera]);

  // Temporary pulse beacon clear
  useEffect(() => {
    if (!highlightedTileId) return;
    const t = window.setTimeout(() => setHighlightedTileId(null), 2600);
    return () => window.clearTimeout(t);
  }, [highlightedTileId]);

  const busyHeroIds = useMemo(
    () => new Set(state.marches.map((m) => m.heroId).filter(Boolean) as HeroId[]),
    [state.marches]
  );

  const buildPresetTroops = useCallback(
    (preset: PresetKind): Partial<Record<TroopId, number>> => {
      const next: Partial<Record<TroopId, number>> = {};
      let remaining = marchCap;

      if (preset === 'BALANCED') {
        const categories: ('infantry' | 'cavalry' | 'archer' | 'siege')[] = [
          'infantry',
          'cavalry',
          'archer',
          'siege',
        ];
        const sharePerCat = Math.floor(marchCap / 4);
        for (const cat of categories) {
          let quota = sharePerCat;
          const catUnits = TROOP_LIST.filter((t) => t.category === cat).sort(
            (a, b) => b.tier - a.tier
          );
          for (const u of catUnits) {
            const avail = state.troops[u.id] || 0;
            if (avail <= 0 || quota <= 0 || remaining <= 0) continue;
            const take = Math.min(avail, quota, remaining);
            next[u.id] = take;
            quota -= take;
            remaining -= take;
          }
        }
        // Top off unused capacity with strongest remaining
        const rest = [...TROOP_LIST].sort((a, b) => b.power - a.power);
        for (const u of rest) {
          const avail = (state.troops[u.id] || 0) - (next[u.id] || 0);
          if (avail <= 0 || remaining <= 0) continue;
          const take = Math.min(avail, remaining);
          next[u.id] = (next[u.id] || 0) + take;
          remaining -= take;
        }
        return next;
      }

      const sorted = [...TROOP_LIST].sort((a, b) => {
        if (preset === 'FAST') return b.speed - a.speed || b.tier - a.tier;
        if (preset === 'LOAD') return b.load - a.load || b.tier - a.tier;
        return b.tier - a.tier || b.power - a.power;
      });
      for (const t of sorted) {
        const avail = state.troops[t.id] || 0;
        if (avail <= 0 || remaining <= 0) continue;
        const take = Math.min(avail, remaining);
        next[t.id] = take;
        remaining -= take;
      }
      return next;
    },
    [marchCap, state.troops]
  );

  const openTileDetails = (tile: MapTile) => {
    setQuickTile(null);
    setSelectedTile(tile);
    const freeHero = HERO_LIST.find(
      (h) => state.heroes[h.id].unlocked && !busyHeroIds.has(h.id)
    )?.id;
    setSelectedHero(freeHero);

    const defaultPreset: PresetKind = tile.type === 'RESOURCE' ? 'LOAD' : 'POWER';
    setActivePreset(defaultPreset);
    setDraftTroops(buildPresetTroops(defaultPreset));
  };

  const handleTileClick = (tile: MapTile) => {
    if (suppressClickRef.current || teleportMode) return;
    if (tile.type === 'PLAYER') {
      onFocusCity();
      return;
    }
    setQuickTile(tile);
    glideToWorld(tile.x, tile.y, Math.max(camRef.current.z, sizeRef.current.minZ * 1.65, 0.55));
  };

  const handleQuickDispatch = (tile: MapTile, purpose: MarchPurpose, isRally = false) => {
    const preset: PresetKind = purpose === 'GATHER' ? 'LOAD' : 'POWER';
    const troops = buildPresetTroops(preset);
    const total = getTotalTroopsInMap(troops);
    if (total <= 0 || marchesFull) {
      openTileDetails(tile);
      return;
    }
    const freeHero = HERO_LIST.find(
      (h) => state.heroes[h.id].unlocked && !busyHeroIds.has(h.id)
    )?.id;
    onDispatchMarch(tile, purpose, troops, freeHero, isRally);
    setQuickTile(null);
  };

  const applyPreset = (preset: PresetKind) => {
    setActivePreset(preset);
    setDraftTroops(buildPresetTroops(preset));
  };

  const jumpToTile = (tile: MapTile | undefined) => {
    if (!tile) return;
    setFilter('ALL');
    setHighlightedTileId(tile.id);
    glideToWorld(tile.x, tile.y, Math.max(sizeRef.current.minZ * 1.24, 1.05));
  };

  const findNearest = (type: 'MONSTER' | 'BOSS' | 'RESOURCE' | 'THRONE') => {
    const candidates = state.mapTiles.filter((t) => {
      if (type === 'THRONE') return t.type === 'THRONE';
      if (type === 'BOSS') return t.type === 'MONSTER' && Boolean(t.isBoss) && !t.defeated;
      if (type === 'MONSTER') return t.type === 'MONSTER' && !t.defeated;
      return t.type === 'RESOURCE' && (t.resourceRemaining ?? 0) > 0;
    });
    if (candidates.length === 0) return undefined;
    candidates.sort(
      (a, b) =>
        Math.hypot(a.x - homeCoords.x, a.y - homeCoords.y) -
        Math.hypot(b.x - homeCoords.x, b.y - homeCoords.y)
    );
    return candidates[0];
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-hud-control="true"]')) return;
    targetCamRef.current = null;
    velRef.current = { vx: 0, vy: 0 };
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 1) {
      suppressClickRef.current = false;
      dragStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        camX: camRef.current.x,
        camY: camRef.current.y,
        lastX: e.clientX,
        lastY: e.clientY,
        lastT: performance.now(),
        moved: false,
      };
    } else if (pointersRef.current.size === 2) {
      const pts = Array.from(pointersRef.current.values()) as { x: number; y: number }[];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const rect = viewportRef.current!.getBoundingClientRect();
      pinchStartRef.current = {
        dist: Math.max(10, dist),
        z: camRef.current.z,
        midX: (pts[0].x + pts[1].x) / 2 - rect.left,
        midY: (pts[0].y + pts[1].y) / 2 - rect.top,
        camX: camRef.current.x,
        camY: camRef.current.y,
      };
      dragStartRef.current = null;
      suppressClickRef.current = true;
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2 && pinchStartRef.current && viewportRef.current) {
      const pts = Array.from(pointersRef.current.values()) as { x: number; y: number }[];
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const p = pinchStartRef.current;
      const nextZ = Math.max(
        sizeRef.current.minZ,
        Math.min(sizeRef.current.maxZ, p.z * (dist / p.dist))
      );
      const wx = (p.midX - p.camX) / p.z;
      const wy = (p.midY - p.camY) / p.z;
      applyCamera(clampCamera(p.midX - wx * nextZ, p.midY - wy * nextZ, nextZ));
      return;
    }

    const d = dragStartRef.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) > 7) {
      d.moved = true;
      suppressClickRef.current = true;
      setIsDragging(true);
    }
    if (d.moved) {
      const tNow = performance.now();
      const dt = Math.max(8, tNow - d.lastT);
      velRef.current = {
        vx: ((e.clientX - d.lastX) / dt) * 16,
        vy: ((e.clientY - d.lastY) / dt) * 16,
      };
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      d.lastT = tNow;
      applyCamera(clampCamera(d.camX + dx, d.camY + dy, camRef.current.z));
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchStartRef.current = null;
    if (pointersRef.current.size === 0) {
      dragStartRef.current = null;
      setIsDragging(false);
    }
  };

  const zoomStep = (multiplier: number) => {
    const { w, h, minZ, maxZ } = sizeRef.current;
    const cur = camRef.current;
    const nextZ = Math.max(minZ, Math.min(maxZ, cur.z * multiplier));
    const cx = w / 2;
    const cy = h / 2;
    const wx = (cx - cur.x) / cur.z;
    const wy = (cy - cur.y) / cur.z;
    targetCamRef.current = clampCamera(cx - wx * nextZ, cy - wy * nextZ, nextZ);
  };

  const draftTotal = getTotalTroopsInMap(draftTroops);
  const draftPower = getTroopForcePower(draftTroops);
  const draftLoad = getArmyLoad(draftTroops, state, selectedHero);
  const estDurationMs = selectedTile
    ? getMarchDurationMs(
        draftTroops,
        homeCoords.x,
        homeCoords.y,
        selectedTile.x,
        selectedTile.y,
        state,
        selectedHero
      )
    : 0;
  const estGatherMs =
    selectedTile && selectedTile.type === 'RESOURCE' && selectedTile.resourceType
      ? getGatherDurationMs(
          Math.min(draftLoad, Math.max(0, selectedTile.resourceRemaining ?? 0)),
          selectedTile.resourceType,
          selectedTile.level,
          state,
          selectedHero
        )
      : 0;

  const setTroopQty = (id: TroopId, qty: number) => {
    const avail = state.troops[id] || 0;
    const others = draftTotal - (draftTroops[id] || 0);
    const capped = Math.max(0, Math.min(avail, Math.max(0, marchCap - others), qty));
    setDraftTroops((prev) => ({ ...prev, [id]: capped }));
  };

  const visibleTiles = state.mapTiles.filter((tile) => {
    if (tile.defeated && tile.type === 'MONSTER') return false;
    if (tile.type !== 'PLAYER' && tile.type !== 'THRONE') {
      if (filter === 'BOSS' && !(tile.type === 'MONSTER' && Boolean(tile.isBoss))) return false;
      if (filter === 'CASTLE' && tile.type !== 'ENEMY_CASTLE') return false;
      if (filter !== 'ALL' && filter !== 'BOSS' && filter !== 'CASTLE' && tile.type !== filter)
        return false;
      // Viewport culling keeps 120+ (and future multiplayer thousands of) tiles at smooth 60 FPS
      if (
        tile.x < camBounds.minX ||
        tile.x > camBounds.maxX ||
        tile.y < camBounds.minY ||
        tile.y > camBounds.maxY
      ) {
        return false;
      }
    }
    return true;
  });

  const powerRatio =
    selectedTile && selectedTile.power ? draftPower / Math.max(1, selectedTile.power) : 1;

  const selectedIsScouted =
    selectedTile !== null && state.scoutedTileIds.includes(selectedTile.id);
  const counterMult =
    selectedTile?.garrison && draftTotal > 0 && (selectedIsScouted || selectedTile.type === 'MONSTER')
      ? getCounterMultiplierForForces(draftTroops, selectedTile.garrison)
      : null;

  const selectedDistKm = selectedTile
    ? Math.max(1, Math.round(Math.hypot(selectedTile.x - homeCoords.x, selectedTile.y - homeCoords.y) / 10))
    : 0;

  const selectedSlowInfo = selectedTile
    ? computeThroneSlowZoneImpact(homeCoords.x, homeCoords.y, selectedTile.x, selectedTile.y)
    : { entersSlowZone: false, fractionInside: 0, penaltyMult: 1 };

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      style={{ touchAction: 'none' }}
      className={`relative w-full h-full overflow-hidden bg-[#22190e] select-none ${
        teleportMode
          ? 'cursor-crosshair'
          : isDragging
          ? 'cursor-grabbing'
          : 'cursor-grab'
      }`}
    >
      {/* Massive Pannable & Zoomable Desert Kingdom Stage */}
      <div
        ref={stageRef}
        style={{
          width: `${MAP_W}px`,
          height: `${MAP_H}px`,
          transformOrigin: '0 0',
          willChange: 'transform',
        }}
        className="absolute top-0 left-0"
      >
        {/* Crisp seamless repeating Ancient Egyptian desert dune ground texture across 14400x14400 */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage: `url(${ASSETS.desertTile})`,
            backgroundRepeat: 'repeat',
            backgroundSize: '860px 860px',
          }}
        />
        {/* Soft sunlit macro depth & warm desert border vignette */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,228,150,0.12)_0%,transparent_44%,rgba(26,16,8,0.28)_100%)]" />

        {/* Subtle Desert Kingdom Chunk Grid (10x10 multiplayer sectors across 14400x14400) */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.14]"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(212,166,74,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(212,166,74,0.45) 1px, transparent 1px)',
            backgroundSize: '1440px 1440px',
          }}
        />

        {/* Living Desert Dust Motes */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className="absolute top-[18%] left-[28%] w-2.5 h-2.5 rounded-full bg-[#fff1be]/45 animate-dust" />
          <span
            className="absolute top-[52%] left-[74%] w-2 h-2 rounded-full bg-[#f2cb72]/40 animate-dust"
            style={{ animationDelay: '3.2s' }}
          />
          <span
            className="absolute top-[74%] left-[44%] w-2 h-2 rounded-full bg-[#ffe8a3]/35 animate-dust"
            style={{ animationDelay: '5.8s' }}
          />
        </div>

        {/* True-aspect Circular Forbidden Zone & Concentric Royal Rings (never stretched into ovals!) */}
        {(() => {
          const pxPerUnitX = MAP_W / 1000;
          const slowDia = THRONE_SLOW_ZONE.radius * 2 * pxPerUnitX;
          const innerDia = WORLD_ZONES[0].radius * 2 * pxPerUnitX;
          const midDia = WORLD_ZONES[1].radius * 2 * pxPerUnitX;
          const outerDia = WORLD_ZONES[2].radius * 2 * pxPerUnitX;
          const allyDia = ALLIANCE_TERRITORY.radius * 2 * pxPerUnitX;
          return (
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {/* Outer & Middle Concentric Progression Rings */}
              <div
                style={{
                  left: `${THRONE_CENTER.x / 10}%`,
                  top: `${THRONE_CENTER.y / 10}%`,
                  width: `${outerDia}px`,
                  height: `${outerDia}px`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-[#c2954e]/35"
              />
              <div
                style={{
                  left: `${THRONE_CENTER.x / 10}%`,
                  top: `${THRONE_CENTER.y / 10}%`,
                  width: `${midDia}px`,
                  height: `${midDia}px`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-[#d4a64a]/52"
              />
              <div
                style={{
                  left: `${THRONE_CENTER.x / 10}%`,
                  top: `${THRONE_CENTER.y / 10}%`,
                  width: `${innerDia}px`,
                  height: `${innerDia}px`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-dashed border-[#f7d98e]/65"
              />

              {/* Darkened Forbidden Zone (subtle atmospheric shadow preserving desert dunes & gold aura) */}
              <div
                style={{
                  left: `${THRONE_CENTER.x / 10}%`,
                  top: `${THRONE_CENTER.y / 10}%`,
                  width: `${slowDia}px`,
                  height: `${slowDia}px`,
                  background:
                    'radial-gradient(circle, rgba(255,212,110,0.22) 0%, rgba(44,24,10,0.24) 42%, rgba(28,14,8,0.34) 84%, rgba(76,30,18,0.16) 95%, transparent 100%)',
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full"
              />
              <div
                style={{
                  left: `${THRONE_CENTER.x / 10}%`,
                  top: `${THRONE_CENTER.y / 10}%`,
                  width: `${slowDia}px`,
                  height: `${slowDia}px`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-dashed border-[#d97706]/80 shadow-[0_0_50px_rgba(180,83,9,0.32),inset_0_0_80px_rgba(24,12,6,0.38)] animate-throne-slow-ring"
              />

              {/* Subtle Sacred Lapis Lazuli Alliance Territory Ring (tightened around player citadel) */}
              <div
                style={{
                  left: `${homeCoords.x / 10}%`,
                  top: `${homeCoords.y / 10}%`,
                  width: `${allyDia}px`,
                  height: `${allyDia}px`,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#2d6ca8]/[0.04] border-2 border-dashed border-[#5aa3e8]/60 shadow-[inset_0_0_24px_rgba(45,108,168,0.12)]"
              />
            </div>
          );
        })()}

        {/* SVG Curved Bezier March & Scout Paths (in true pixel space so strokes stay sleek and proportional!) */}
        <svg
          viewBox={`0 0 ${MAP_W} ${MAP_H}`}
          className="pointer-events-none absolute inset-0 w-full h-full"
        >
          {state.marches.map((m) => {
            const isScout = m.purpose === 'SCOUT';
            const color = isScout
              ? '#22d3ee'
              : m.purpose === 'GATHER'
              ? '#34d399'
              : m.status === 'RETURNING'
              ? '#f2cb72'
              : m.isRally
              ? '#60a5fa'
              : '#ef4444';
            const glowColor = isScout
              ? '#0891b2'
              : m.purpose === 'GATHER'
              ? '#059669'
              : m.status === 'RETURNING'
              ? '#b45309'
              : m.isRally
              ? '#1d4ed8'
              : '#991b1b';
            const x1 = m.status === 'RETURNING' ? m.targetX : m.startX;
            const y1 = m.status === 'RETURNING' ? m.targetY : m.startY;
            const x2 = m.status === 'RETURNING' ? m.startX : m.targetX;
            const y2 = m.status === 'RETURNING' ? m.startY : m.targetY;
            const sx = MAP_W / 1000;
            const sy = MAP_H / 1000;
            const { cx, cy } = evalBezierArc(x1, y1, x2, y2, 0.5);
            const d = `M ${x1 * sx} ${y1 * sy} Q ${cx * sx} ${cy * sy} ${x2 * sx} ${y2 * sy}`;
            const dash = isScout
              ? '30 14 8 14'
              : m.purpose === 'GATHER'
              ? '20 14'
              : m.isRally
              ? '34 14'
              : '26 14';
            return (
              <g key={m.id}>
                {/* Subtle desert contact shadow under route */}
                <path
                  d={d}
                  fill="none"
                  stroke="rgba(12,8,4,0.34)"
                  strokeWidth={m.isRally ? 18 : isScout ? 12 : 14}
                  strokeLinecap="round"
                  transform="translate(0,6)"
                />
                {/* Soft atmospheric trail glow */}
                <path
                  d={d}
                  fill="none"
                  stroke={glowColor}
                  strokeWidth={m.isRally ? 14 : isScout ? 10 : 11}
                  strokeOpacity={isScout ? '0.28' : '0.22'}
                  strokeLinecap="round"
                />
                {/* Crisp slender animated dashed route core */}
                <path
                  d={d}
                  fill="none"
                  stroke={color}
                  strokeWidth={m.isRally ? 7 : isScout ? 5 : 6}
                  strokeDasharray={dash}
                  strokeOpacity="0.95"
                  strokeLinecap="round"
                  className="animate-march-line"
                />
                {/* Target beacon reticle scaled proportionally */}
                {m.status === 'MARCHING' && (
                  <g>
                    {isScout ? (
                      <g transform={`translate(${m.targetX * sx}, ${m.targetY * sy})`}>
                        <circle r="92" fill="#06b6d4" fillOpacity="0.09" />
                        <circle
                          r="78"
                          fill="none"
                          stroke="#67e8f9"
                          strokeWidth="4"
                          strokeDasharray="18 14"
                          strokeOpacity="0.88"
                          className="animate-scout-spin"
                        />
                        <circle
                          r="46"
                          fill="none"
                          stroke="#22d3ee"
                          strokeWidth="5"
                          strokeOpacity="0.95"
                        />
                        <path
                          d="M -92 -48 L -92 -92 L -48 -92 M 48 -92 L 92 -92 L 92 -48 M 92 48 L 92 92 L 48 92 M -48 92 L -92 92 L -92 48"
                          fill="none"
                          stroke="#a5f3fc"
                          strokeWidth="5"
                          strokeLinecap="round"
                        />
                        <g className="animate-scout-spin">
                          <path
                            d="M 0 0 L 0 -78 A 78 78 0 0 1 55 -55 Z"
                            fill="#22d3ee"
                            fillOpacity="0.24"
                          />
                        </g>
                      </g>
                    ) : (
                      <circle
                        cx={m.targetX * sx}
                        cy={m.targetY * sy}
                        r="68"
                        fill="none"
                        stroke={color}
                        strokeWidth="5.5"
                        strokeDasharray={m.purpose === 'GATHER' ? '16 12' : undefined}
                        strokeOpacity="0.88"
                      />
                    )}
                  </g>
                )}
              </g>
            );
          })}

          {/* Incoming Enemy Raid Curved Arc */}
          {state.incomingRaid && (() => {
            const sx = MAP_W / 1000;
            const sy = MAP_H / 1000;
            const { cx, cy } = evalBezierArc(
              state.incomingRaid.fromX,
              state.incomingRaid.fromY,
              homeCoords.x,
              homeCoords.y,
              0.5
            );
            const d = `M ${state.incomingRaid.fromX * sx} ${state.incomingRaid.fromY * sy} Q ${cx * sx} ${cy * sy} ${homeCoords.x * sx} ${homeCoords.y * sy}`;
            return (
              <g>
                <path d={d} fill="none" stroke="#ff4444" strokeWidth="16" strokeOpacity="0.24" />
                <path
                  d={d}
                  fill="none"
                  stroke="#ff5252"
                  strokeWidth="7"
                  strokeDasharray="24 14"
                  strokeOpacity="0.96"
                  strokeLinecap="round"
                  className="animate-march-line"
                />
              </g>
            );
          })()}
        </svg>

        {/* Concentric Progression Zone Banners aligned precisely on the true circular ring rims */}
        {(() => {
          const pxPerUnitX = MAP_W / 1000;
          const cxPx = (THRONE_CENTER.x / 1000) * MAP_W;
          const cyPx = (THRONE_CENTER.y / 1000) * MAP_H;
          const allyCxPx = (homeCoords.x / 1000) * MAP_W;
          const allyCyPx = (homeCoords.y / 1000) * MAP_H;
          return (
            <>
              <div
                style={{
                  left: `${cxPx}px`,
                  top: `${cyPx - WORLD_ZONES[0].radius * pxPerUnitX}px`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-3.5 py-1 rounded-full bg-[#241608]/92 border border-[#f7d98e]/85 text-[11px] font-bold text-[#fef08a] whitespace-nowrap shadow-[0_0_20px_rgba(242,203,114,0.35)]"
              >
                {WORLD_ZONES[0].label}
              </div>
              <div
                style={{
                  left: `${cxPx}px`,
                  top: `${cyPx + THRONE_SLOW_ZONE.radius * pxPerUnitX}px`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-3.5 py-1 rounded-full bg-[#2b110d]/92 border border-[#d97706]/85 text-[10.5px] font-bold text-[#fed7aa] whitespace-nowrap shadow-[0_0_18px_rgba(180,83,9,0.45)] flex items-center gap-1.5"
              >
                <Gauge className="w-3.5 h-3.5 text-[#fbbf24]" />
                <span>{THRONE_SLOW_ZONE.name} · تبطئ المسيرات ({THRONE_SLOW_ZONE.penaltyLabel})</span>
              </div>
              <div
                style={{
                  left: `${cxPx}px`,
                  top: `${cyPx - WORLD_ZONES[1].radius * pxPerUnitX}px`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-full bg-[#1a130b]/86 border border-[#d4a64a]/65 text-[10px] font-bold text-[#f3e7ce] whitespace-nowrap shadow-lg"
              >
                {WORLD_ZONES[1].label}
              </div>
              <div
                style={{
                  left: `${cxPx}px`,
                  top: `${cyPx - WORLD_ZONES[2].radius * pxPerUnitX}px`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-full bg-[#16100a]/80 border border-[#a17d45]/50 text-[10px] font-semibold text-[#e6d5b8] whitespace-nowrap shadow"
              >
                {WORLD_ZONES[2].label}
              </div>
              <div
                style={{
                  left: `${allyCxPx}px`,
                  top: `${allyCyPx + (ALLIANCE_TERRITORY.radius - 6) * pxPerUnitX}px`,
                }}
                className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 px-3 py-1 rounded-full bg-[#132944]/85 border border-[#5aa3e8]/75 text-[10px] font-bold text-[#dbeafe] whitespace-nowrap shadow-lg"
              >
                {ALLIANCE_TERRITORY.name} · {ALLIANCE_TERRITORY.bonusLabel}
              </div>
            </>
          );
        })()}

        {/* Clickable Teleport Destination Layer */}
        {teleportMode && (
          <div
            onClick={(e) => {
              if (suppressClickRef.current) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const tx = ((e.clientX - rect.left) / rect.width) * 1000;
              const ty = ((e.clientY - rect.top) / rect.height) * 1000;
              onTeleportCity(tx, ty);
              setTeleportMode(false);
              glideToWorld(tx, ty);
            }}
            className="absolute inset-0 z-25 cursor-crosshair bg-[#163254]/22"
          />
        )}

        {/* World Landmarks & Tiles */}
        {visibleTiles.map((tile) => {
          const isPlayer = tile.type === 'PLAYER';
          const isThrone = tile.type === 'THRONE';
          const isCastle = tile.type === 'ENEMY_CASTLE';
          const isMonster = tile.type === 'MONSTER';
          const isResource = tile.type === 'RESOURCE';

          const isCapturedThrone = isThrone && state.stats.throneCaptured;
          const isConqueredCastle = isCastle && tile.defeated;
          const isHighlighted = highlightedTileId === tile.id;
          const isScouted = state.scoutedTileIds.includes(tile.id);

          return (
            <div
              key={tile.id}
              style={{
                left: `${tile.x / 10}%`,
                top: `${tile.y / 10}%`,
                zIndex: isHighlighted ? 35 : isThrone ? 18 : isPlayer ? 16 : tile.isBoss ? 14 : 10,
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center group hover:!z-40"
            >
              {/* Radar Highlight Pulse Ring */}
              {isHighlighted && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-4 rounded-full border-4 border-[#f2cb72] animate-ping opacity-75"
                />
              )}

              {/* Grand Imperial Aura around the Legendary Throne centerpiece */}
              {isThrone && (
                <>
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-12 rounded-full bg-[radial-gradient(circle,rgba(255,228,132,0.44)_0%,rgba(212,166,74,0.16)_46%,transparent_72%)]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-5 rounded-full border-2 border-[#f7d98e]/60 animate-ping opacity-25"
                  />
                </>
              )}

              <button
                onClick={() => handleTileClick(tile)}
                className="relative flex items-center justify-center transition-transform duration-150 group-hover:scale-110 cursor-pointer focus:outline-none"
              >
                {isPlayer && (() => {
                  const pLevel = state.buildings.citadel.level;
                  const pSize =
                    pLevel >= 10
                      ? 'w-44 h-44'
                      : pLevel >= 7
                      ? 'w-40 h-40'
                      : pLevel >= 4
                      ? 'w-32 h-32'
                      : 'w-28 h-28';
                  const pArt = getCastleArtForLevel(pLevel);
                  return (
                    <div className={`relative flex items-center justify-center ${pSize}`}>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 w-[82%] h-7 rounded-full building-ground-shadow"
                      />
                      <CutoutBuildingImg
                        src={pArt}
                        alt="قلعتي"
                        maxDim={640}
                        className="relative w-full h-full object-contain drop-shadow-[0_12px_22px_rgba(37,99,235,0.45)]"
                        fallback={<MapCastleSprite level={pLevel} isPlayer className="w-full h-full" />}
                      />
                      <span className="absolute bottom-2 right-2 w-7 h-7 rotate-45 rounded-[4px] bg-[#140f0a]/95 border-2 border-[#60a5fa] flex items-center justify-center shadow-lg">
                        <span className="-rotate-45 text-[11px] font-black text-[#93c5fd] tabular-nums leading-none">
                          {pLevel}
                        </span>
                      </span>
                      {state.shieldEndsAt > now && (
                        <span
                          title="درع السلام نشط"
                          className="absolute -inset-2 rounded-full border-2 border-[#60a5fa]/75 bg-[#2d6ca8]/12 pointer-events-none"
                        />
                      )}
                    </div>
                  );
                })()}

                {isThrone && (
                  <div className="relative flex items-center justify-center w-[430px] h-[325px] sm:w-[490px] sm:h-[368px]">
                    {/* Radiant royal sun-capstone glow & monumental ground shadow */}
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-[4%] left-1/2 -translate-x-1/2 w-56 h-56 rounded-full bg-[radial-gradient(circle,rgba(255,228,120,0.46)_0%,rgba(242,175,64,0.16)_46%,transparent_72%)] animate-pulse"
                    />
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-[88%] h-20 rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(18,10,4,0.68)_0%,rgba(18,10,4,0.28)_55%,transparent_80%)]"
                    />
                    <CutoutBuildingImg
                      src={ASSETS.thronePyramids}
                      alt="العرش الأسطوري — الأهرامات الملكية"
                      maxDim={1024}
                      className={`relative w-full h-full object-contain drop-shadow-[0_18px_36px_rgba(24,12,4,0.62)] ${
                        isCapturedThrone ? 'brightness-110 saturate-110' : ''
                      }`}
                      fallback={
                        <ThronePalaceSprite captured={isCapturedThrone} className="w-64 h-64" />
                      }
                    />
                    <span className="absolute bottom-6 right-8 w-9 h-9 rotate-45 rounded-[5px] bg-[#140f0a]/95 border-2 border-[#fff0a8] flex items-center justify-center shadow-[0_6px_18px_rgba(0,0,0,0.75)]">
                      <span className="-rotate-45 text-[13px] font-black text-[#fef08a] tabular-nums leading-none">
                        {tile.level}
                      </span>
                    </span>
                  </div>
                )}

                {isCastle && (() => {
                  const cSize =
                    tile.level >= 8
                      ? 'w-40 h-40'
                      : tile.level >= 7
                      ? 'w-36 h-36'
                      : tile.level >= 4
                      ? 'w-32 h-32'
                      : 'w-26 h-26';
                  const cArt = getCastleArtForLevel(tile.level);
                  return (
                    <div className={`relative flex items-center justify-center ${cSize}`}>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 w-[80%] h-6 rounded-full building-ground-shadow"
                      />
                      <CutoutBuildingImg
                        src={cArt}
                        alt={tile.name}
                        maxDim={640}
                        className={`relative w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(24,12,4,0.52)] ${
                          isConqueredCastle ? 'opacity-78 saturate-60' : ''
                        }`}
                        fallback={
                          <MapCastleSprite
                            level={tile.level}
                            isConquered={isConqueredCastle}
                            className="w-full h-full"
                          />
                        }
                      />
                      {isScouted && !isConqueredCastle && (
                        <span className="absolute top-2 left-2 w-6 h-6 rounded-full bg-[#132944]/95 border border-[#5aa3e8] flex items-center justify-center text-[#93c5fd] shadow-lg">
                          <Eye className="w-3.5 h-3.5" />
                        </span>
                      )}
                      <span
                        className={`absolute bottom-1.5 right-1.5 w-6 h-6 rotate-45 rounded-[4px] bg-[#140f0a]/95 border-2 flex items-center justify-center shadow-lg ${
                          isConqueredCastle ? 'border-[#68d391]' : 'border-[#ef4444]'
                        }`}
                      >
                        <span
                          className={`-rotate-45 text-[10px] font-black tabular-nums leading-none ${
                            isConqueredCastle ? 'text-[#86efac]' : 'text-[#fecaca]'
                          }`}
                        >
                          {tile.level}
                        </span>
                      </span>
                    </div>
                  );
                })()}

                {isMonster && (() => {
                  const isBoss = Boolean(tile.isBoss);
                  const monsterUrl = getMonsterSpriteUrl(tile);
                  const delayStyle = { animationDelay: `${((tile.x + tile.y) % 24) * 0.1}s` };
                  return (
                    <div
                      className={`relative flex items-center justify-center ${
                        isBoss ? 'w-28 h-28' : 'w-24 h-24'
                      }`}
                    >
                      {isBoss && (
                        <>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute -inset-2 rounded-full bg-[radial-gradient(circle,rgba(239,68,68,0.34)_0%,rgba(245,158,11,0.14)_52%,transparent_72%)]"
                          />
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 w-24 h-6 rounded-full border border-[#f59e0b]/70 bg-[#ef4444]/15 shadow-[0_0_16px_rgba(239,68,68,0.4)]"
                          />
                        </>
                      )}
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute bottom-1 left-1/2 -translate-x-1/2 rounded-full building-ground-shadow ${
                          isBoss ? 'w-24 h-6' : 'w-16 h-4'
                        }`}
                      />
                      <div style={delayStyle} className="relative w-full h-full animate-float-slow">
                        <CutoutBuildingImg
                          src={monsterUrl}
                          alt={tile.name}
                          className={`w-full h-full object-contain ${
                            isBoss
                              ? 'drop-shadow-[0_10px_18px_rgba(120,28,18,0.5)] contrast-105'
                              : 'drop-shadow-[0_8px_10px_rgba(52,32,12,0.42)]'
                          }`}
                          fallback={
                            <img
                              src={ASSETS.monsterDesert}
                              alt={tile.name}
                              draggable={false}
                              referrerPolicy="no-referrer"
                              className="w-16 h-16 rounded-xl object-cover border-2 border-[#f59e0b] m-auto"
                            />
                          }
                        />
                      </div>
                      {isBoss && (
                        <span className="absolute -top-1 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-md bg-gradient-to-b from-[#991b1b] to-[#450a0a] border border-[#f59e0b] text-[9px] font-bold text-[#fde68a] flex items-center gap-0.5 shadow-lg whitespace-nowrap">
                          <Crown className="w-2.5 h-2.5 text-[#f2cb72]" />
                          زعيم
                        </span>
                      )}
                      <span
                        className={`absolute bottom-1 right-0.5 w-6 h-6 rotate-45 rounded-[4px] bg-[#140f0a]/95 border flex items-center justify-center shadow-lg ${
                          isBoss ? 'border-[#ef4444]' : 'border-[#d4a64a]'
                        }`}
                      >
                        <span
                          className={`-rotate-45 text-[10px] font-black tabular-nums leading-none ${
                            isBoss ? 'text-[#fecaca]' : 'text-[#fde68a]'
                          }`}
                        >
                          {tile.level}
                        </span>
                      </span>
                    </div>
                  );
                })()}

                {isResource && tile.resourceType && (() => {
                  const rSize = tile.level >= 5 ? 'w-32 h-32' : 'w-28 h-28';
                  const rArt = getResourceNodeArt(tile.resourceType);
                  return (
                    <div className={`relative ${rSize} flex items-center justify-center`}>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 w-[78%] h-6 rounded-full building-ground-shadow"
                      />
                      <CutoutBuildingImg
                        src={rArt}
                        alt={tile.name}
                        maxDim={512}
                        className="relative w-full h-full object-contain drop-shadow-[0_10px_18px_rgba(20,14,6,0.48)]"
                        fallback={
                          <ResourceNodeSprite
                            type={tile.resourceType}
                            level={tile.level}
                            className="w-24 h-24"
                          />
                        }
                      />
                      <span className="absolute top-2 left-2 w-6 h-6 rounded-full bg-[#120e0a]/92 border border-[#68d391] flex items-center justify-center shadow">
                        <ResourceGlyph type={tile.resourceType} className="w-3.5 h-3.5" />
                      </span>
                      <span className="absolute bottom-2 right-2 w-6 h-6 rotate-45 rounded-[4px] bg-[#140f0a]/95 border border-[#68d391] flex items-center justify-center shadow-lg">
                        <span className="-rotate-45 text-[10px] font-black text-[#86efac] tabular-nums leading-none">
                          {tile.level}
                        </span>
                      </span>
                    </div>
                  );
                })()}
              </button>

              <button
                onClick={() => handleTileClick(tile)}
                className={`mt-1 px-2 py-0.5 rounded-md bg-[#120e0a]/82 border text-[10px] font-bold whitespace-nowrap shadow-md cursor-pointer ${
                  isThrone
                    ? 'border-[#f2cb72] text-[#f2cb72]'
                    : isPlayer
                    ? 'border-[#5aa3e8] text-[#dbeafe]'
                    : isMonster && tile.isBoss
                    ? 'border-[#ef4444] text-[#fde68a]'
                    : isCastle
                    ? 'border-[#d4a64a]/80 text-[#fef3c7]'
                    : isResource
                    ? 'border-[#68d391]/75 text-[#dcfce7]'
                    : 'border-[#5a4326]/85 text-[#f3e7ce]'
                }`}
              >
                {tile.name}
                {isCapturedThrone
                  ? ' (مفتوح)'
                  : isConqueredCastle
                  ? ' (مهزومة)'
                  : isResource && tile.resourceRemaining !== undefined
                  ? ` · ${formatNum(tile.resourceRemaining)}`
                  : ''}
              </button>
            </div>
          );
        })}

        {/* Animated Directional Pharaonic Marching Army Formations, Supply Caravans & Winged-Eye Scouts */}
        {state.marches.map((m) => {
          const totalDur = Math.max(1, m.endsAt - m.startedAt);
          const prog =
            m.status === 'GATHERING'
              ? 1
              : Math.max(0, Math.min(1, (now - m.startedAt) / totalDur));
          const x1 = m.status === 'RETURNING' ? m.targetX : m.startX;
          const y1 = m.status === 'RETURNING' ? m.targetY : m.startY;
          const x2 = m.status === 'RETURNING' ? m.startX : m.targetX;
          const y2 = m.status === 'RETURNING' ? m.startY : m.targetY;
          const pt = evalBezierArc(x1, y1, x2, y2, prog);
          const facingLeft = Math.abs(pt.angleDeg) > 90;
          const isScout = m.purpose === 'SCOUT';
          const isGather = m.purpose === 'GATHER';
          const inSlowZone = m.status !== 'GATHERING' && isInsideThroneSlowZone(pt.x, pt.y);
          const troopTotal = Object.values(m.troops).reduce((s, c) => s + (c || 0), 0);

          const badgeBorder = inSlowZone
            ? 'border-[#fbbf24] text-[#fef3c7]'
            : isScout
            ? 'border-[#22d3ee] text-[#cffafe]'
            : isGather
            ? 'border-[#34d399] text-[#d1fae5]'
            : m.status === 'RETURNING'
            ? 'border-[#f2cb72] text-[#fef3c7]'
            : m.isRally
            ? 'border-[#60a5fa] text-[#dbeafe]'
            : 'border-[#f87171] text-[#fee2e2]';

          return (
            <div
              key={m.id}
              style={{ left: `${pt.x / 10}%`, top: `${pt.y / 10}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 z-22 pointer-events-none flex flex-col items-center"
            >
              {/* Expanding cyan reconnaissance ring on target path for active Scout */}
              {isScout && m.status === 'MARCHING' && (
                <span
                  aria-hidden="true"
                  className="absolute left-1/2 top-1/2 w-12 h-12 rounded-full border-2 border-[#22d3ee]/80 animate-radar-ping"
                />
              )}

              {/* Moving Formation Container */}
              <div className="relative flex items-center justify-center">
                {/* Trailing desert sand dust puffs */}
                {m.status !== 'GATHERING' && (
                  <div
                    style={{ transform: facingLeft ? 'scaleX(-1)' : undefined }}
                    className="absolute -left-3 bottom-0 pointer-events-none"
                  >
                    <span className={`block w-3 h-3 rounded-full blur-[2px] animate-dust-trail ${isScout ? 'bg-[#67e8f9]/65' : 'bg-[#f3d499]/75'}`} />
                    <span
                      style={{ animationDelay: '0.45s' }}
                      className={`block w-2.5 h-2.5 rounded-full blur-[2px] animate-dust-trail -mt-2 ${isScout ? 'bg-[#22d3ee]/50' : 'bg-[#e5be79]/65'}`}
                    />
                  </div>
                )}

                {/* Soft Ground Contact Shadow */}
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-14 h-4 rounded-[50%] bg-[#211509]/55 blur-[2px]" />

                {isScout ? (
                  /* ── Painted AAA Isometric Falcon-Scout Cavalry Sprite (faces RIGHT) ── */
                  <div className="relative w-28 h-20 flex items-center justify-center">
                    {m.status === 'MARCHING' && (
                      <div
                        style={{ transform: `rotate(${pt.angleDeg}deg)` }}
                        className="pointer-events-none absolute inset-0 flex items-center justify-center"
                      >
                        <div className="ml-20 w-16 h-10 [clip-path:polygon(0%_50%,100%_0%,100%_100%)] bg-gradient-to-r from-[#22d3ee]/40 to-transparent" />
                      </div>
                    )}
                    <div
                      style={{ transform: facingLeft ? 'scaleX(-1)' : undefined }}
                      className="relative w-28 h-20 flex items-center justify-center animate-march-stride"
                    >
                      <CutoutBuildingImg
                        src={ASSETS.marchScout}
                        alt="كشاف الاستطلاع"
                        maxDim={384}
                        className="w-full h-full object-contain drop-shadow-[0_6px_12px_rgba(8,145,178,0.55)]"
                      />
                    </div>
                  </div>
                ) : isGather ? (
                  /* ── Painted AAA Isometric Royal Supply Caravan Sprite (faces LEFT → flip when going RIGHT) ── */
                  <div
                    style={{ transform: facingLeft ? undefined : 'scaleX(-1)' }}
                    className="relative w-32 h-22 flex items-center justify-center animate-march-stride"
                  >
                    <CutoutBuildingImg
                      src={ASSETS.marchCaravan}
                      alt="قافلة الموارد"
                      maxDim={384}
                      className="w-full h-full object-contain drop-shadow-[0_8px_12px_rgba(20,14,6,0.52)]"
                    />
                  </div>
                ) : (
                  /* ── Painted AAA Isometric War Chariot & Spearmen Strike Army (faces LEFT → flip when going RIGHT) ── */
                  <div
                    style={{ transform: facingLeft ? undefined : 'scaleX(-1)' }}
                    className="relative w-32 h-24 flex items-center justify-center animate-march-stride"
                  >
                    <CutoutBuildingImg
                      src={ASSETS.marchAttack}
                      alt="مسيرة الجيش"
                      maxDim={384}
                      className={`w-full h-full object-contain ${
                        m.isRally
                          ? 'drop-shadow-[0_8px_14px_rgba(37,99,235,0.62)]'
                          : m.status === 'RETURNING'
                          ? 'drop-shadow-[0_8px_12px_rgba(180,83,9,0.55)]'
                          : 'drop-shadow-[0_8px_14px_rgba(185,28,28,0.58)]'
                      }`}
                    />
                  </div>
                )}
              </div>

              {/* Crisp Compact Status Plate underneath Army / Scout */}
              <span
                className={`mt-0.5 px-2 py-0.5 rounded bg-[#120d08]/94 border text-[9.5px] font-bold tabular-nums whitespace-nowrap shadow-xl flex items-center gap-1 ${badgeBorder}`}
              >
                {isScout ? (
                  <>
                    <Eye className="w-2.5 h-2.5 text-[#22d3ee]" />
                    <span>
                      {m.status === 'RETURNING' ? 'عودة بالاستخبارات' : 'تجسس واستطلاع'} ·{' '}
                      {formatDuration(m.endsAt - now)}
                    </span>
                  </>
                ) : isGather ? (
                  <>
                    <Package className="w-2.5 h-2.5 text-[#34d399]" />
                    <span>
                      {m.status === 'RETURNING'
                        ? 'عودة بالحمولة'
                        : m.status === 'GATHERING'
                        ? 'جارٍ التحميل'
                        : 'قافلة موارد'}{' '}
                      · {formatDuration(m.endsAt - now)}
                    </span>
                  </>
                ) : (
                  <>
                    {m.isRally ? (
                      <Users className="w-2.5 h-2.5 text-[#60a5fa]" />
                    ) : (
                      <Swords className="w-2.5 h-2.5" />
                    )}
                    <span>
                      {m.status === 'RETURNING'
                        ? `عودة (${formatNum(troopTotal)})`
                        : m.isRally
                        ? `حشد (${formatNum(troopTotal)})`
                        : formatNum(troopTotal)}{' '}
                      · {formatDuration(m.endsAt - now)}
                    </span>
                  </>
                )}
                {inSlowZone && (
                  <span className="px-1 py-0.2 rounded bg-[#78350f]/95 border border-[#fbbf24] text-[8.5px] font-black text-[#fde68a]">
                    تباطؤ
                  </span>
                )}
              </span>
            </div>
          );
        })}

        {/* Incoming Enemy Raid Hostile War-Band Formation */}
        {state.incomingRaid &&
          (() => {
            const r = state.incomingRaid;
            const prog = Math.max(
              0,
              Math.min(1, (now - r.startedAt) / Math.max(1, r.endsAt - r.startedAt))
            );
            const pt = evalBezierArc(r.fromX, r.fromY, homeCoords.x, homeCoords.y, prog);
            const facingLeft = Math.abs(pt.angleDeg) > 90;
            return (
              <div
                style={{ left: `${pt.x / 10}%`, top: `${pt.y / 10}%` }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-22 pointer-events-none flex flex-col items-center"
              >
                <span
                  aria-hidden="true"
                  className="absolute left-1/2 top-1/2 w-14 h-14 rounded-full border-2 border-[#ff5252]/75 animate-radar-ping"
                />
                <div
                  style={{ transform: facingLeft ? undefined : 'scaleX(-1)' }}
                  className="relative w-28 h-20 flex items-center justify-center animate-march-stride"
                >
                  <CutoutBuildingImg
                    src={ASSETS.marchAttack}
                    alt="غارة معادية"
                    maxDim={320}
                    className="w-full h-full object-contain hue-rotate-[-18deg] saturate-150 brightness-90 drop-shadow-[0_0_14px_rgba(255,60,60,0.75)]"
                  />
                </div>
                <span className="mt-0.5 px-2 py-0.5 rounded bg-[#4a0b0b]/95 border border-[#ff6b6b] text-[10px] font-bold text-[#fecaca] tabular-nums whitespace-nowrap shadow flex items-center gap-1">
                  <Flame className="w-3 h-3 text-[#fca5a5]" />
                  غارة · {formatDuration(r.endsAt - now)}
                </span>
              </div>
            );
          })()}
      </div>

      {/* Top-Center Interactive Filter & Quick Tactical Radar */}
      <div
        data-hud-control="true"
        className="absolute top-[64px] left-1/2 -translate-x-1/2 z-20 flex flex-wrap items-center justify-center gap-1.5 max-w-[calc(100vw-11rem)]"
      >
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#120e0a]/92 border border-[#5a4326]/80 backdrop-blur-sm shadow-lg">
          {(
            [
              ['ALL', 'الكل'],
              ['MONSTER', 'الوحوش'],
              ['BOSS', 'الزعماء'],
              ['RESOURCE', 'الموارد'],
              ['CASTLE', 'القلاع'],
            ] as [MapFilter, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setFilter(key)}
              className={`px-2.5 sm:px-3 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                filter === key
                  ? key === 'BOSS'
                    ? 'bg-[#b91c1c] text-[#fef2f2]'
                    : 'bg-[#d4a64a] text-[#1c1308]'
                  : key === 'BOSS'
                  ? 'text-[#fca5a5] hover:text-[#fef2f2]'
                  : 'text-[#e7d6b3] hover:text-[#f2cb72]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Instant Radar Jump Pills */}
        <div className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-[#101c2b]/90 border border-[#2d6ca8]/70 backdrop-blur-sm shadow-lg">
          <Radar className="w-3.5 h-3.5 text-[#93c5fd] mx-1" />
          <button
            onClick={() => jumpToTile(findNearest('MONSTER'))}
            className="px-2 py-1 rounded-lg text-[11px] font-bold text-[#fde68a] hover:bg-[#1e3552] cursor-pointer whitespace-nowrap"
          >
            أقرب وحش
          </button>
          <button
            onClick={() => jumpToTile(findNearest('BOSS'))}
            className="px-2 py-1 rounded-lg text-[11px] font-bold text-[#fca5a5] hover:bg-[#3b1515] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Flame className="w-3 h-3" />
            أقرب زعيم
          </button>
          <button
            onClick={() => jumpToTile(findNearest('RESOURCE'))}
            className="px-2 py-1 rounded-lg text-[11px] font-bold text-[#86efac] hover:bg-[#1e3552] cursor-pointer whitespace-nowrap"
          >
            أقرب واحة
          </button>
          <button
            onClick={() => jumpToTile(findNearest('THRONE'))}
            className="px-2 py-1 rounded-lg text-[11px] font-bold text-[#f2cb72] hover:bg-[#1e3552] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Crown className="w-3 h-3" />
            العرش
          </button>
        </div>
      </div>

      {/* Teleport Mode Active Banner */}
      {teleportMode && (
        <div
          data-hud-control="true"
          className="absolute top-[118px] left-1/2 -translate-x-1/2 z-30 px-4 py-2 rounded-xl bg-[#132944]/95 border border-[#5aa3e8] shadow-2xl flex items-center gap-3 text-xs font-bold text-[#eff6ff] animate-fade-in"
        >
          <MapPin className="w-4 h-4 text-[#93c5fd]" />
          <span>انقر على أي موقع على الخريطة لنقل قلعتك</span>
          <button
            onClick={() => setTeleportMode(false)}
            className="px-2 py-0.5 rounded bg-[#1d1610] border border-[#5a4326] text-[#f3e7ce] cursor-pointer"
          >
            إلغاء
          </button>
        </div>
      )}

      {/* Top-Right Map HUD: Coordinates + Center + Teleport + Zoom */}
      <div
        data-hud-control="true"
        className="absolute top-[64px] right-3 z-20 flex flex-col gap-1.5 items-end"
      >
        <button
          onClick={() =>
            glideToWorld(homeCoords.x, homeCoords.y, Math.max(sizeRef.current.minZ * 1.15, 0.92))
          }
          className="royal-btn-secondary px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-lg"
        >
          <Compass className="w-4 h-4 text-[#f2cb72]" />
          <span className="hidden sm:inline tabular-nums">
            قلعتي ({homeCoords.x},{homeCoords.y})
          </span>
        </button>

        <button
          onClick={() => setTeleportMode((v) => !v)}
          className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-lg border transition-colors ${
            teleportMode
              ? 'bg-[#1d4d82] border-[#93c5fd] text-white'
              : 'royal-btn-secondary text-[#93c5fd]'
          }`}
        >
          <MapPin className="w-4 h-4" />
          <span className="hidden sm:inline">
            {teleportMode ? 'إلغاء النقل' : `نقل القلعة (${state.items.teleport_scroll || 0})`}
          </span>
        </button>

        <div className="flex items-center gap-1">
          <button
            onClick={() => zoomStep(1.22)}
            aria-label="تكبير الخريطة"
            className="w-8 h-8 rounded-lg royal-btn-secondary flex items-center justify-center cursor-pointer shadow-lg"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={() => zoomStep(0.82)}
            aria-label="تصغير الخريطة"
            className="w-8 h-8 rounded-lg royal-btn-secondary flex items-center justify-center cursor-pointer shadow-lg"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Top-Left Active Marches Panel (tappable to follow army, supports up to 6 concurrent campaigns) */}
      <div
        data-hud-control="true"
        className="absolute top-[64px] left-3 z-20 w-64 max-w-[calc(100vw-2rem)] space-y-1.5"
      >
        <div
          className={`royal-panel px-2.5 py-1.5 rounded-xl flex items-center justify-between text-[11px] font-bold ${
            marchesFull ? 'border-[#f2cb72]/80 text-[#f2cb72]' : 'text-[#f3e7ce]'
          }`}
        >
          <span className="flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[#f2cb72]" />
            الحملات النشطة
          </span>
          <span className="tabular-nums text-[#f2cb72] flex items-center gap-1.5">
            <span>
              {combatMarchCount} / {maxMarchSlots}
            </span>
            {activeScoutCount > 0 && (
              <span className="text-[10px] text-[#38bdf8] flex items-center gap-0.5">
                <Eye className="w-3 h-3" />
                {activeScoutCount}
              </span>
            )}
          </span>
        </div>
        {state.marches.length > 0 && (
          <div className="space-y-1.5 max-h-[56vh] overflow-y-auto pl-1">
          {state.marches.map((m) => {
            const totalDur = Math.max(1, m.endsAt - m.startedAt);
            const barProg = Math.max(0, Math.min(1, (now - m.startedAt) / totalDur));
            const prog = m.status === 'GATHERING' ? 1 : barProg;
            const x1 = m.status === 'RETURNING' ? m.targetX : m.startX;
            const y1 = m.status === 'RETURNING' ? m.targetY : m.startY;
            const x2 = m.status === 'RETURNING' ? m.startX : m.targetX;
            const y2 = m.status === 'RETURNING' ? m.startY : m.targetY;
            const pt = evalBezierArc(x1, y1, x2, y2, prog);
            const isScout = m.purpose === 'SCOUT';

            return (
              <div
                key={m.id}
                onClick={() => glideToWorld(pt.x, pt.y)}
                className={`royal-panel p-2.5 rounded-xl flex items-center justify-between gap-2 text-xs cursor-pointer hover:border-[#f2cb72] transition-colors ${
                  isScout
                    ? 'border-[#38bdf8]/60 hover:border-[#38bdf8]'
                    : m.isRally
                    ? 'border-[#5aa3e8]/70'
                    : ''
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-[#f3e7ce] truncate flex items-center gap-1">
                    {isScout && <Eye className="w-3.5 h-3.5 text-[#38bdf8] shrink-0" />}
                    <span className="truncate">
                      {isScout
                        ? m.status === 'RETURNING'
                          ? `عودة الكشاف من ${m.targetName}`
                          : `تجسس على ${m.targetName}`
                        : m.status === 'RETURNING'
                        ? `عودة من ${m.targetName}`
                        : m.status === 'GATHERING'
                        ? `جمع في ${m.targetName}`
                        : m.isRally
                        ? `حشد على ${m.targetName}`
                        : `هجوم على ${m.targetName}`}
                    </span>
                  </div>
                  <div className="mt-1 h-1 rounded-full bg-[#2a2117] overflow-hidden">
                    <div
                      className={`h-full transition-[width] duration-300 ${
                        isScout
                          ? 'bg-[#38bdf8]'
                          : m.purpose === 'GATHER'
                          ? 'bg-[#68d391]'
                          : m.isRally
                          ? 'bg-[#5aa3e8]'
                          : 'bg-[#f2cb72]'
                      }`}
                      style={{ width: `${Math.round(barProg * 100)}%` }}
                    />
                  </div>
                  <div
                    className={`text-[11px] tabular-nums mt-0.5 flex items-center gap-1.5 flex-wrap ${
                      isScout ? 'text-[#7dd3fc]' : 'text-[#f2cb72]'
                    }`}
                  >
                    <span>متبقي: {formatDuration(m.endsAt - now)}</span>
                    {m.slowedByThroneZone && (
                      <span className="px-1.5 py-0.2 rounded bg-[#451a03]/90 border border-[#f59e0b]/75 text-[9.5px] font-bold text-[#fed7aa]">
                        بطء ×{(m.slowFactor ?? 1.8).toFixed(1)}
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {m.status === 'MARCHING' && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onRecallMarch(m.id);
                      }}
                      title="استدعاء المسيرة"
                      className="royal-btn-secondary px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Undo2 className="w-3 h-3 text-[#fca5a5]" />
                    </button>
                  )}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onSpeedupMarch(m.id);
                    }}
                    className="royal-btn-secondary px-2 py-1 rounded text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Zap className="w-3 h-3 text-[#f2cb72]" />
                    تسريع
                  </button>
                </div>
              </div>
            );
          })}
          </div>
        )}
      </div>

      {/* Interactive Kingdom Mini-Map + Live Coordinates & Multiplayer Sector Jump */}
      <div
        data-hud-control="true"
        className="hidden sm:flex flex-col gap-1.5 absolute bottom-[102px] left-3 z-20 w-44"
      >
        <div className="royal-panel h-44 rounded-xl overflow-hidden p-1.5 shadow-xl">
          <div
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const wx = ((e.clientX - rect.left) / rect.width) * 1000;
              const wy = ((e.clientY - rect.top) / rect.height) * 1000;
              glideToWorld(wx, wy);
            }}
            className="relative w-full h-full rounded-lg bg-[#382917] overflow-hidden border border-[#5a4326]/70 cursor-pointer"
          >
            <img
              src={ASSETS.desertTile}
              alt="خريطة مصغرة"
              draggable={false}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-70 pointer-events-none"
            />
            {state.mapTiles.map((tile) => {
              if (tile.defeated && tile.type === 'MONSTER') return null;
              const dotColor =
                tile.type === 'PLAYER'
                  ? 'bg-[#60a5fa] w-2.5 h-2.5 ring-1 ring-white z-10'
                  : tile.type === 'THRONE'
                  ? 'bg-[#f2cb72] w-3 h-3 ring-1 ring-[#fff8d6] z-10'
                  : tile.type === 'ENEMY_CASTLE'
                  ? 'bg-[#ef4444] w-1.5 h-1.5'
                  : tile.type === 'MONSTER'
                  ? tile.isBoss
                    ? 'bg-[#ff6b6b] w-2 h-2 ring-1 ring-[#f2cb72]'
                    : 'bg-[#f59e0b] w-1 h-1'
                  : 'bg-[#86efac] w-1 h-1';
              return (
                <span
                  key={tile.id}
                  style={{ left: `${tile.x / 10}%`, top: `${tile.y / 10}%` }}
                  className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${dotColor}`}
                />
              );
            })}
            {/* Live Camera Viewport Indicator */}
            <div
              ref={miniBoxRef}
              className="pointer-events-none absolute border border-[#f2cb72] bg-[#f2cb72]/14 rounded-[2px]"
            />
          </div>
        </div>
        {/* Live Coordinate Readout + Jump-to-Coord (X, Y) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const tx = Math.max(0, Math.min(1000, parseInt(jumpX, 10) || 500));
            const ty = Math.max(0, Math.min(1000, parseInt(jumpY, 10) || 500));
            glideToWorld(tx, ty, Math.max(camRef.current.z, 0.55));
          }}
          className="royal-panel px-2 py-1 rounded-lg flex items-center justify-between gap-1 text-[10px]"
        >
          <span ref={camCenterRef} className="font-bold text-[#f2cb72] tabular-nums whitespace-nowrap">
            X: 500 · Y: 500
          </span>
          <div className="flex items-center gap-0.5">
            <input
              type="number"
              min={0}
              max={1000}
              value={jumpX}
              onChange={(e) => setJumpX(e.target.value)}
              aria-label="إحداثي X"
              className="w-9 px-1 py-0.5 rounded bg-[#140e08] border border-[#6e542b] text-[#fef3c7] text-[9.5px] text-center tabular-nums"
            />
            <input
              type="number"
              min={0}
              max={1000}
              value={jumpY}
              onChange={(e) => setJumpY(e.target.value)}
              aria-label="إحداثي Y"
              className="w-9 px-1 py-0.5 rounded bg-[#140e08] border border-[#6e542b] text-[#fef3c7] text-[9.5px] text-center tabular-nums"
            />
            <button
              type="submit"
              title="الانتقال للإحداثيات"
              className="px-1.5 py-0.5 rounded bg-[#d4a64a] text-[#1a1208] font-black cursor-pointer hover:bg-[#f2cb72]"
            >
              اذهب
            </button>
          </div>
        </form>
      </div>

      {/* Radial Quick-Action Menu on Clicking Any World Landmark (Scout / Attack / Gather / Details) */}
      {quickTile && (() => {
        const isRes = quickTile.type === 'RESOURCE';
        const isScouted = state.scoutedTileIds.includes(quickTile.id);
        const distKm = Math.max(
          1,
          Math.round(Math.hypot(quickTile.x - homeCoords.x, quickTile.y - homeCoords.y) / 10)
        );
        const isDefeated =
          (quickTile.type === 'ENEMY_CASTLE' && Boolean(quickTile.defeated)) ||
          (quickTile.type === 'THRONE' && state.stats.throneCaptured);
        const canRally =
          (quickTile.type === 'ENEMY_CASTLE' || quickTile.type === 'THRONE') && !isDefeated;
        const quickSlow = computeThroneSlowZoneImpact(
          homeCoords.x,
          homeCoords.y,
          quickTile.x,
          quickTile.y
        );

        return (
          <div
            data-hud-control="true"
            className="fixed inset-0 z-35 flex items-center justify-center bg-black/25"
            onClick={() => setQuickTile(null)}
          >
            <div
              className="relative flex flex-col items-center animate-fade-in"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Target Info Header Pill */}
              <div className="mb-3 px-4 py-1.5 rounded-full bg-[#140e08]/95 border border-[#d4a64a] shadow-2xl flex items-center gap-2.5 text-xs whitespace-nowrap">
                <span className="font-display font-bold text-base text-[#fef3c7]">
                  {quickTile.name}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#281f17] border border-[#5a4326] text-[10px] font-bold text-[#f2cb72] tabular-nums">
                  م{quickTile.level}
                </span>
                <span className="text-[11px] text-[#c2b08f] tabular-nums">{distKm} كم</span>
                {quickTile.power && (
                  <span className="text-[11px] text-[#fca5a5] tabular-nums font-bold">
                    قوة {formatNum(quickTile.power)}
                  </span>
                )}
                {isRes && quickTile.resourceRemaining !== undefined && (
                  <span className="text-[11px] text-[#86efac] tabular-nums font-bold">
                    {formatNum(quickTile.resourceRemaining)}
                  </span>
                )}
                {quickSlow.entersSlowZone && (
                  <span className="text-[10px] text-[#fbbf24] font-bold">
                    ×{quickSlow.penaltyMult.toFixed(1)} بطء
                  </span>
                )}
                <button
                  onClick={() => setQuickTile(null)}
                  aria-label="إغلاق القائمة السريعة"
                  className="w-5 h-5 rounded-full bg-[#281f17] border border-[#5a4326] flex items-center justify-center text-[#c2b08f] hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>

              {/* Radial Action Medallions */}
              <div className="flex items-center justify-center gap-4 sm:gap-5">
                {isRes ? (
                  <>
                    <button
                      onClick={() => handleQuickDispatch(quickTile, 'GATHER', false)}
                      className="flex flex-col items-center gap-1.5 group cursor-pointer"
                    >
                      <span className="ros-radial-medallion ros-radial-medallion-emerald w-16 h-16 rounded-full flex items-center justify-center">
                        <Package className="w-7 h-7 text-[#ecfdf5]" />
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-[#120e0a]/92 border border-[#68d391]/70 text-xs font-bold text-[#d1fae5]">
                        جمع سريع
                      </span>
                    </button>

                    <button
                      onClick={() => openTileDetails(quickTile)}
                      className="flex flex-col items-center gap-1.5 group cursor-pointer"
                    >
                      <span className="ros-radial-medallion w-16 h-16 rounded-full flex items-center justify-center">
                        <Compass className="w-7 h-7 text-[#f7d98e]" />
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-[#120e0a]/92 border border-[#d4a64a]/70 text-xs font-bold text-[#fef3c7]">
                        تفاصيل
                      </span>
                    </button>
                  </>
                ) : (
                  <>
                    {/* Quick Scout */}
                    {quickTile.garrison && !isDefeated && (
                      <button
                        disabled={isScouted}
                        onClick={() => {
                          onScoutTile(quickTile);
                          setQuickTile(null);
                        }}
                        className="flex flex-col items-center gap-1.5 group cursor-pointer disabled:cursor-default"
                      >
                        <span
                          className={`ros-radial-medallion w-15 h-15 rounded-full flex items-center justify-center ${
                            isScouted
                              ? 'opacity-65'
                              : '!bg-[radial-gradient(circle_at_38%_24%,#0e7490_0%,#164e63_60%,#082f49_100%)] !border-[#67e8f9]'
                          }`}
                        >
                          <Eye className="w-6 h-6 text-[#cffafe]" />
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#120e0a]/92 border border-[#22d3ee]/70 text-[11px] font-bold text-[#cffafe] whitespace-nowrap">
                          {isScouted
                            ? 'مكشوف'
                            : quickTile.type === 'MONSTER'
                            ? 'استطلاع مجاني'
                            : 'استطلاع (25)'}
                        </span>
                      </button>
                    )}

                    {/* Quick Attack */}
                    {!isDefeated && (
                      <button
                        onClick={() => handleQuickDispatch(quickTile, 'ATTACK', false)}
                        className="flex flex-col items-center gap-1.5 group cursor-pointer -mt-2"
                      >
                        <span className="ros-radial-medallion ros-radial-medallion-ruby w-18 h-18 rounded-full flex items-center justify-center">
                          <Swords className="w-8 h-8 text-[#fef2f2]" />
                        </span>
                        <span className="px-3 py-0.5 rounded-md bg-[#450a0a]/95 border border-[#f87171] text-xs font-black text-[#fee2e2] whitespace-nowrap shadow-lg">
                          هجوم سريع
                        </span>
                      </button>
                    )}

                    {/* Quick Rally (for Castles & Throne) */}
                    {canRally && (
                      <button
                        onClick={() => handleQuickDispatch(quickTile, 'ATTACK', true)}
                        className="flex flex-col items-center gap-1.5 group cursor-pointer"
                      >
                        <span className="ros-radial-medallion w-15 h-15 rounded-full flex items-center justify-center !bg-[radial-gradient(circle_at_38%_24%,#1d4ed8_0%,#1e3a8a_60%,#0f172a_100%)] !border-[#93c5fd]">
                          <Users className="w-6 h-6 text-[#dbeafe]" />
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-[#120e0a]/92 border border-[#60a5fa]/70 text-[11px] font-bold text-[#dbeafe] whitespace-nowrap">
                          حشد التحالف
                        </span>
                      </button>
                    )}

                    {/* Full Organized Dispatch Details */}
                    <button
                      onClick={() => openTileDetails(quickTile)}
                      className="flex flex-col items-center gap-1.5 group cursor-pointer"
                    >
                      <span className="ros-radial-medallion w-15 h-15 rounded-full flex items-center justify-center">
                        <Compass className="w-6 h-6 text-[#f7d98e]" />
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-[#120e0a]/92 border border-[#d4a64a]/70 text-[11px] font-bold text-[#fef3c7] whitespace-nowrap">
                        تفاصيل
                      </span>
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Organized Dispatch Modal with Attack / Gather / Rally Buttons PINNED AT THE TOP (Zero Scrolling Needed!) */}
      {selectedTile && (() => {
        const isRes = selectedTile.type === 'RESOURCE';
        const isDefeated =
          (selectedTile.type === 'ENEMY_CASTLE' && Boolean(selectedTile.defeated)) ||
          (selectedTile.type === 'THRONE' && state.stats.throneCaptured);
        const canRally =
          (selectedTile.type === 'ENEMY_CASTLE' || selectedTile.type === 'THRONE') && !isDefeated;
        const availableTroopRows = TROOP_LIST.filter((t) => (state.troops[t.id] || 0) > 0).sort(
          (a, b) => b.tier - a.tier || a.category.localeCompare(b.category)
        );
        const scaleDraft = (ratio: number) => {
          if (ratio <= 0) {
            setDraftTroops({});
            return;
          }
          const base = buildPresetTroops(activePreset);
          const next: Partial<Record<TroopId, number>> = {};
          for (const [tid, qty] of Object.entries(base)) {
            const v = Math.floor((qty || 0) * ratio);
            if (v > 0) next[tid as TroopId] = v;
          }
          setDraftTroops(next);
        };

        return (
          <div
            data-hud-control="true"
            className="fixed inset-0 z-40 flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-[2px]"
            onClick={() => setSelectedTile(null)}
          >
            <div
              className="royal-panel w-full max-w-3xl max-h-[90vh] rounded-2xl overflow-hidden flex flex-col animate-fade-in"
              onClick={(e) => e.stopPropagation()}
            >
              {/* ── STICKY TOP HEADER WITH PRIMARY ACTION BUTTONS ALWAYS VISIBLE ── */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-[#5a4326]/70 bg-[#17120d] shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  {selectedTile.type === 'MONSTER' ? (
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 p-0.5 ${
                        selectedTile.isBoss
                          ? 'bg-[radial-gradient(circle,rgba(185,28,28,0.5)_0%,rgba(23,18,13,0.95)_82%)] border border-[#ef4444]'
                          : 'bg-[radial-gradient(circle,rgba(212,166,74,0.22)_0%,rgba(23,18,13,0.95)_82%)] border border-[#d4a64a]/75'
                      }`}
                    >
                      <CutoutBuildingImg
                        src={getMonsterSpriteUrl(selectedTile)}
                        alt={selectedTile.name}
                        maxDim={256}
                        className="w-full h-full object-contain drop-shadow-[0_4px_8px_rgba(0,0,0,0.7)]"
                      />
                    </div>
                  ) : selectedTile.type === 'THRONE' ? (
                    <div className="w-14 h-12 rounded-xl bg-[radial-gradient(circle,rgba(242,203,114,0.32)_0%,rgba(23,18,13,0.95)_82%)] border border-[#f7d98e] flex items-center justify-center shrink-0 p-0.5">
                      <CutoutBuildingImg
                        src={ASSETS.thronePyramids}
                        alt="الأهرامات الملكية"
                        maxDim={256}
                        className="w-full h-full object-contain"
                        fallback={<ThronePalaceSprite captured={state.stats.throneCaptured} className="w-10 h-10" />}
                      />
                    </div>
                  ) : selectedTile.type === 'ENEMY_CASTLE' ? (
                    <div className="w-12 h-12 rounded-xl bg-[radial-gradient(circle,rgba(212,166,74,0.24)_0%,rgba(23,18,13,0.95)_82%)] border border-[#d4a64a]/80 flex items-center justify-center shrink-0 p-0.5">
                      <CutoutBuildingImg
                        src={getCastleArtForLevel(selectedTile.level)}
                        alt={selectedTile.name}
                        maxDim={256}
                        className="w-full h-full object-contain"
                        fallback={
                          <MapCastleSprite
                            level={selectedTile.level}
                            isConquered={selectedTile.defeated}
                            className="w-10 h-10"
                          />
                        }
                      />
                    </div>
                  ) : selectedTile.resourceType ? (
                    <div className="w-12 h-12 rounded-xl bg-[radial-gradient(circle,rgba(52,211,153,0.22)_0%,rgba(23,18,13,0.95)_82%)] border border-[#68d391]/75 flex items-center justify-center shrink-0 p-0.5">
                      <CutoutBuildingImg
                        src={getResourceNodeArt(selectedTile.resourceType)}
                        alt={selectedTile.name}
                        maxDim={256}
                        className="w-full h-full object-contain"
                        fallback={
                          <ResourceNodeSprite
                            type={selectedTile.resourceType}
                            level={selectedTile.level}
                            className="w-10 h-10"
                          />
                        }
                      />
                    </div>
                  ) : null}

                  <div className="min-w-0">
                    <h2 className="font-display font-bold text-xl text-[#f7e7c4] truncate leading-tight">
                      {selectedTile.name}
                    </h2>
                    <div className="text-[11px] text-[#c2b08f] tabular-nums truncate">
                      م{selectedTile.level}
                      {selectedTile.type === 'ENEMY_CASTLE'
                        ? ` · ${getCastleTierLabel(selectedTile.level)}`
                        : ''}
                      {` · ${selectedDistKm} كم`}
                      {` · قطاع ${getSpatialChunkId(selectedTile.x, selectedTile.y)}`}
                      {selectedTile.power ? ` · القوة ${formatNum(selectedTile.power)}` : ''}
                    </div>
                  </div>
                </div>

                {/* PRIMARY LAUNCH ACTIONS PINNED AT THE TOP */}
                <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                  {selectedTile.garrison && !selectedIsScouted && !isDefeated && (
                    <button
                      onClick={() => onScoutTile(selectedTile)}
                      className="royal-btn-secondary px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer border-[#38bdf8]/70 text-[#cffafe]"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#38bdf8]" />
                      <span>استطلاع</span>
                      <span className="text-[#f2cb72] text-[10px]">
                        {selectedTile.type === 'MONSTER' ? 'مجاني' : '25'}
                      </span>
                    </button>
                  )}

                  {canRally && (
                    <button
                      disabled={draftTotal <= 0 || marchesFull}
                      onClick={() => {
                        onDispatchMarch(selectedTile, 'ATTACK', draftTroops, selectedHero, true);
                        setSelectedTile(null);
                      }}
                      className="px-3.5 py-2 rounded-lg bg-[#1c4b82] hover:bg-[#2560a3] border border-[#93c5fd] text-[#eff6ff] text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap disabled:opacity-45 disabled:cursor-not-allowed"
                    >
                      <Users className="w-4 h-4" />
                      حشد
                    </button>
                  )}

                  <button
                    disabled={draftTotal <= 0 || marchesFull || isDefeated}
                    onClick={() => {
                      onDispatchMarch(
                        selectedTile,
                        isRes ? 'GATHER' : 'ATTACK',
                        draftTroops,
                        selectedHero,
                        false
                      );
                      setSelectedTile(null);
                    }}
                    className={`${
                      isRes ? 'royal-btn-primary' : 'royal-btn-danger'
                    } px-5 py-2 rounded-lg text-xs font-black flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-lg`}
                  >
                    {isRes ? (
                      <>
                        <Navigation className="w-4 h-4" />
                        إرسال للجمع
                      </>
                    ) : (
                      <>
                        <Flame className="w-4 h-4" />
                        شن الهجوم
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => setSelectedTile(null)}
                    aria-label="إغلاق"
                    className="w-9 h-9 rounded-lg bg-[#281f17] border border-[#5a4326]/70 flex items-center justify-center text-[#c2b08f] hover:text-[#f3e7ce] cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* ── COMPACT LIVE TACTICAL TELEMETRY STRIP (ABOVE THE FOLD) ── */}
              <div className="px-4 py-2.5 bg-[#120d08] border-b border-[#5a4326]/50 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                <div className="flex flex-wrap items-center gap-3 tabular-nums">
                  <span className="text-[#f3e7ce]">
                    الجيش: <strong className="text-[#f2cb72]">{formatNum(draftTotal)}/{formatNum(marchCap)}</strong>
                  </span>
                  <span className="text-[#f3e7ce]">
                    القوة: <strong className="text-[#f2cb72]">{formatNum(draftPower)}</strong>
                  </span>
                  <span className="text-[#f3e7ce]">
                    الحمل: <strong className="text-[#86efac]">{formatNum(draftLoad)}</strong>
                  </span>
                  <span className="text-[#c2b08f]">
                    الوصول: <strong className="text-[#fde68a]">{formatDuration(estDurationMs)}</strong>
                  </span>
                  {estGatherMs > 0 && (
                    <span className="px-2 py-0.5 rounded bg-[#102e20]/90 border border-[#34d399]/75 text-[10.5px] font-bold text-[#a7f3d0]">
                      مدة الجمع: {formatDuration(estGatherMs)}
                    </span>
                  )}
                  {selectedSlowInfo.entersSlowZone && (
                    <span className="px-2 py-0.5 rounded bg-[#451a03]/90 border border-[#f59e0b]/80 text-[10.5px] font-bold text-[#fed7aa] flex items-center gap-1">
                      <Gauge className="w-3 h-3 text-[#fbbf24]" />
                      أبطأ ×{selectedSlowInfo.penaltyMult.toFixed(1)}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {marchesFull && (
                    <span className="text-[11px] font-bold text-[#f87171] tabular-nums">
                      الحملات ممتلئة ({maxMarchSlots}/{MAX_MARCH_SLOTS})
                    </span>
                  )}
                  {counterMult !== null && (
                    <span
                      className={`px-2 py-0.5 rounded text-[10.5px] font-bold tabular-nums ${
                        counterMult > 1.03
                          ? 'bg-[#163626] text-[#86efac]'
                          : counterMult < 0.97
                          ? 'bg-[#451311] text-[#fca5a5]'
                          : 'bg-[#2a2117] text-[#e7d6b3]'
                      }`}
                    >
                      {counterMult > 1.03
                        ? `تفوق +${Math.round((counterMult - 1) * 100)}%`
                        : counterMult < 0.97
                        ? `مضاد ${Math.round((counterMult - 1) * 100)}%`
                        : 'متوازن'}
                    </span>
                  )}
                  {selectedTile.power && (
                    <span
                      className={`px-2 py-0.5 rounded text-[10.5px] font-bold border ${
                        powerRatio >= 1.25
                          ? 'bg-[#122b1e] border-[#68d391]/60 text-[#68d391]'
                          : powerRatio >= 0.85
                          ? 'bg-[#2c2110] border-[#f2cb72]/60 text-[#f2cb72]'
                          : 'bg-[#381412] border-[#f87171]/60 text-[#f87171]'
                      }`}
                    >
                      {powerRatio >= 1.25
                        ? 'تفوق ساحق'
                        : powerRatio >= 0.85
                        ? 'متكافئة'
                        : 'مخاطرة عالية'}
                    </span>
                  )}
                </div>
              </div>

              {/* ── ORGANIZED 2-COLUMN BODY (COMPACT, EASY TO SCAN) ── */}
              <div className="p-4 overflow-y-auto flex-1 grid grid-cols-1 md:grid-cols-[1.2fr_1fr] gap-4">
                {/* Column 1: Army Composition & Presets */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#d4a64a]">تشكيل الجيش</span>
                    <div className="flex items-center gap-1">
                      {(
                        [
                          [1, 'الكل'],
                          [0.5, '50%'],
                          [0, 'تصفير'],
                        ] as const
                      ).map(([ratio, label]) => (
                        <button
                          key={label}
                          onClick={() => scaleDraft(ratio)}
                          className="px-2 py-0.5 rounded bg-[#231b12] border border-[#5a4326]/65 text-[10px] font-bold text-[#e7d6b3] hover:border-[#f2cb72] cursor-pointer"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Formation Preset Pills */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {(
                      [
                        ['POWER', 'أقصى قوة', Swords],
                        ['BALANCED', 'متوازن', Shield],
                        ['FAST', 'سريع', Gauge],
                        ['LOAD', 'حمولة', Package],
                      ] as const
                    ).map(([key, label, Icon]) => (
                      <button
                        key={key}
                        onClick={() => applyPreset(key)}
                        className={`py-1.5 px-1.5 rounded-lg border text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                          activePreset === key
                            ? 'bg-[#d4a64a]/22 border-[#f2cb72] text-[#f7e7c4]'
                            : 'bg-[#18120d] border-[#5a4326]/50 text-[#c2b08f] hover:text-[#f3e7ce]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1.5 max-h-[260px] overflow-y-auto pl-1">
                    {availableTroopRows.map((t) => {
                      const avail = state.troops[t.id] || 0;
                      const chosen = draftTroops[t.id] || 0;
                      const tVis = getTroopVisualStyle(t.category, t.tier);
                      return (
                        <div
                          key={t.id}
                          className="flex items-center gap-2 p-1.5 rounded-lg bg-[#18120d] border border-[#5a4326]/45 text-xs"
                        >
                          <img
                            src={getTroopArtForTier(t.category, t.tier)}
                            alt={t.name}
                            referrerPolicy="no-referrer"
                            style={{
                              filter: tVis.imgFilter,
                              borderColor: tVis.frameColor,
                            }}
                            className="w-8 h-8 rounded-lg object-cover object-[50%_18%] border shrink-0"
                          />
                          <div className="w-24 sm:w-28 shrink-0">
                            <div className="flex items-center gap-1 min-w-0">
                              <span
                                style={{
                                  backgroundColor: tVis.badgeBg,
                                  borderColor: tVis.badgeBorder,
                                  color: tVis.badgeText,
                                }}
                                className="px-1 rounded border text-[8.5px] font-bold tabular-nums shrink-0"
                              >
                                م{t.tier}
                              </span>
                              <span className="font-bold text-[#f3e7ce] text-[11px] truncate">
                                {t.name}
                              </span>
                            </div>
                            <div className="text-[9.5px] text-[#c2b08f] tabular-nums">
                              متاح: {formatNum(avail)}
                            </div>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={avail}
                            value={chosen}
                            onChange={(e) => setTroopQty(t.id, Number(e.target.value))}
                            className="flex-1 accent-[#d4a64a] cursor-pointer"
                          />
                          <span className="w-9 text-left font-bold text-[#f2cb72] text-[11px] tabular-nums">
                            {chosen}
                          </span>
                        </div>
                      );
                    })}
                    {availableTroopRows.length === 0 && (
                      <div className="text-xs text-[#f87171] py-6 text-center rounded-lg bg-[#18120d] border border-[#5a4326]/40">
                        لا يوجد جنود متاحون في القلعة حالياً. درّب المزيد من الثكنة أو الإسطبل.
                      </div>
                    )}
                  </div>
                </div>

                {/* Column 2: Hero Selector + Loot / Recon Intel */}
                <div className="space-y-3">
                  {/* Compact Hero Grid */}
                  <div className="space-y-1.5">
                    <div className="text-xs font-bold text-[#d4a64a]">اختيار القائد (الأمير)</div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {HERO_LIST.map((h) => {
                        const hs = state.heroes[h.id];
                        const busy = busyHeroIds.has(h.id);
                        const disabled = !hs.unlocked || busy;
                        const active = selectedHero === h.id && !disabled;
                        const hVis = getHeroVisualStyle(
                          hs.level,
                          hs.stars,
                          hs.atkPoints,
                          hs.defPoints,
                          hs.logPoints,
                          h.accentColor
                        );
                        return (
                          <button
                            key={h.id}
                            disabled={disabled}
                            onClick={() => setSelectedHero(active ? undefined : h.id)}
                            style={
                              active
                                ? {
                                    borderColor: hVis.frameColor,
                                    boxShadow: hVis.glowShadow,
                                  }
                                : undefined
                            }
                            className={`p-1.5 rounded-xl border flex flex-col items-center gap-1 text-center transition-colors cursor-pointer ${
                              active ? 'bg-[#2e2317]' : 'bg-[#18120d] border-[#5a4326]/50'
                            } ${disabled ? 'opacity-45 cursor-not-allowed' : ''}`}
                          >
                            <img
                              src={h.portrait}
                              alt={h.name}
                              referrerPolicy="no-referrer"
                              style={
                                hs.unlocked
                                  ? {
                                      filter: hVis.imgFilter,
                                      borderColor: hVis.frameColor,
                                    }
                                  : undefined
                              }
                              className="w-10 h-10 rounded-full object-cover object-top border-2 border-[#d4a64a]/60"
                            />
                            <div className="text-[10px] font-bold text-[#f3e7ce] truncate w-full">
                              {h.name}
                            </div>
                            <div className="text-[9px] text-[#c2b08f] tabular-nums">
                              {!hs.unlocked ? `قلعة م${h.unlockCitadelLevel}` : busy ? 'في مهمة' : `م${hs.level}`}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Resource Availability or Loot + Scout Intel */}
                  {isRes && selectedTile.resourceType ? (
                    <div className="rounded-xl bg-[#18120d] border border-[#34d399]/45 p-3 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-bold text-[#86efac]">
                        <ResourceGlyph type={selectedTile.resourceType} className="w-4 h-4" />
                        متوفر من {RESOURCE_META[selectedTile.resourceType].name}
                      </span>
                      <span className="tabular-nums font-bold text-[#f3e7ce]">
                        {formatNum(selectedTile.resourceRemaining ?? 0)}
                      </span>
                    </div>
                  ) : selectedTile.loot ? (
                    <div className="space-y-2">
                      <div className="rounded-xl bg-[#18120d] border border-[#5a4326]/55 p-3 space-y-1.5">
                        <div className="text-[11px] font-bold text-[#d4a64a]">غنائم الانتصار</div>
                        <div className="grid grid-cols-2 gap-1.5 text-[11px] tabular-nums">
                          {(['food', 'wood', 'iron', 'gold'] as const).map((k) => (
                            <span key={k} className="flex items-center gap-1.5 text-[#f3e7ce]">
                              <ResourceGlyph type={k} className="w-3.5 h-3.5" />
                              {formatNum(selectedTile.loot![k])}
                            </span>
                          ))}
                        </div>
                      </div>

                      {selectedTile.garrison && (
                        <div className="rounded-xl bg-[#121c29]/85 border border-[#2d6ca8]/65 p-3 space-y-1.5">
                          <div className="text-[11px] font-bold text-[#93c5fd] flex items-center gap-1.5">
                            <Eye className="w-3.5 h-3.5" />
                            استخبارات الكشافة
                          </div>
                          {selectedIsScouted ? (
                            <div className="flex flex-wrap gap-1.5 text-[10.5px] text-[#e7d6b3] tabular-nums">
                              {Object.entries(selectedTile.garrison).map(([tid, cnt]) => (
                                <span
                                  key={tid}
                                  className="px-2 py-0.5 rounded bg-[#0c141d] border border-[#2d6ca8]/45"
                                >
                                  {TROOPS[tid as TroopId].name}: {cnt}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <p className="text-[10.5px] text-[#bfd7f2]">
                              اضغط زر «استطلاع» بالأعلى لكشف تشكيلة الحامية وتفعيل مثلث التفوق.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
