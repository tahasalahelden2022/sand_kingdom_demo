import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  BookOpen,
  Calendar,
  Clock,
  Coins,
  Compass,
  Crown,
  Eye,
  FastForward,
  Grid2x2,
  Hammer,
  Handshake,
  HeartPulse,
  Map as MapIcon,
  Minus,
  Package,
  Plus,
  Shield,
  Sparkles,
  Swords,
  Users,
  X,
} from 'lucide-react';
import {
  ASSETS,
  BUILDINGS,
  BUILDING_LIST,
  RESOURCE_META,
  getBuildingArtForLevel,
  getBuildingTier,
} from '../game/config';
import { getBuildingEvolution } from '../game/buildingEvolution';
import {
  CITY_PLOTS,
  DISTRICT_LABELS,
  ISO_ORIGIN_PCT,
  ISO_TILE_H,
  ISO_TILE_W,
  WORLD_H,
  WORLD_W,
  worldPctToScreenPx,
} from '../game/isoGrid';
import {
  canAfford,
  formatDuration,
  formatNum,
  getBuildingUpgradeCost,
  getBuildingUpgradeTimeSec,
  getInstantGoldCost,
  getTotalOwnedTroops,
  getTotalWounded,
  getVipInfo,
  isFreeFinishEligible,
} from '../game/engine';
import { BuildingId, GameState, ResourceKey } from '../game/types';
import { BuildingSprite } from './BuildingSprites';
import { CityLifeGroundLayer, CityLifeSkyLayer } from './CityLifeOverlay';
import { CutoutBuildingImg } from './CutoutBuildingImg';
import { ResourceGlyph } from './ResourceIcon';

interface Camera {
  x: number;
  y: number;
  z: number;
}

interface CityViewProps {
  state: GameState;
  now: number;
  dailyAvailable: boolean;
  vipChestAvailable: boolean;
  freeSpinAvailable: boolean;
  allianceBadge: number;
  focusTarget?: { id: BuildingId; nonce: number } | null;
  onSelectBuilding: (id: BuildingId) => void;
  onUpgradeBuilding: (id: BuildingId) => void;
  onFreeFinishUpgrade: () => void;
  onInstantFinishUpgrade: () => void;
  onUseSpeedup: (target: 'upgrade' | 'research' | 'heal' | 'train', buildingId?: string) => void;
  onHarvestResource: (id: BuildingId) => void;
  onHarvestAll: () => void;
  onQuickHeal: () => void;
  onQuickTrain: (buildingId: 'barracks' | 'stables' | 'archery' | 'siege') => void;
  onQuickResearch: () => void;
  onInstantFinishHeal: () => void;
  onInstantFinishTrain: (buildingId: 'barracks' | 'stables' | 'archery' | 'siege') => void;
  onFreeFinishResearch: () => void;
  onInstantFinishResearch: () => void;
  onOpenVip: () => void;
  onOpenDaily: () => void;
  onOpenWheel: () => void;
  onOpenHeroes: () => void;
  onOpenAlliance: () => void;
  onOpenResearch: () => void;
  onOpenWorld: () => void;
  onOpenShieldBag: () => void;
}

export function CityView({
  state,
  now,
  dailyAvailable,
  vipChestAvailable,
  freeSpinAvailable,
  allianceBadge,
  focusTarget,
  onSelectBuilding,
  onUpgradeBuilding,
  onFreeFinishUpgrade,
  onInstantFinishUpgrade,
  onUseSpeedup,
  onHarvestResource,
  onHarvestAll,
  onQuickHeal,
  onQuickTrain,
  onQuickResearch,
  onInstantFinishHeal,
  onInstantFinishTrain,
  onFreeFinishResearch,
  onInstantFinishResearch,
  onOpenVip,
  onOpenDaily,
  onOpenWheel,
  onOpenHeroes,
  onOpenAlliance,
  onOpenResearch,
  onOpenWorld,
  onOpenShieldBag,
}: CityViewProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const camRef = useRef<Camera>({ x: -160, y: -90, z: 0.72 });
  const targetCamRef = useRef<Camera | null>(null);
  const velRef = useRef({ vx: 0, vy: 0 });
  const sizeRef = useRef({ w: 1280, h: 720, minZ: 0.68, maxZ: 1.85 });

  // World-anchored contextual building selection popover
  const [inspectedId, setInspectedId] = useState<BuildingId | null>(null);
  const [showIsoGrid, setShowIsoGrid] = useState(false);
  const [camSnapshot, setCamSnapshot] = useState<Camera>({ x: -160, y: -90, z: 0.72 });
  const lastFocusNonceRef = useRef<number | null>(null);
  // Celebratory golden burst whenever a building levels up
  const prevLevelsRef = useRef<Partial<Record<BuildingId, number>>>({});
  const [levelBurst, setLevelBurst] = useState<Partial<Record<BuildingId, number>>>({});

  useEffect(() => {
    const changed: BuildingId[] = [];
    for (const def of BUILDING_LIST) {
      const cur = state.buildings[def.id].level;
      const prev = prevLevelsRef.current[def.id];
      if (prev !== undefined && cur > prev) {
        changed.push(def.id);
      }
      prevLevelsRef.current[def.id] = cur;
    }
    if (changed.length === 0) return;
    const stamp = Date.now();
    setLevelBurst((old) => {
      const next = { ...old };
      changed.forEach((id) => {
        next[id] = stamp;
      });
      return next;
    });
    const timer = window.setTimeout(() => {
      setLevelBurst((old) => {
        const next = { ...old };
        changed.forEach((id) => {
          if (next[id] === stamp) delete next[id];
        });
        return next;
      });
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [state.buildings]);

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

  const clampCamera = useCallback((x: number, y: number, z: number): Camera => {
    const { w, h, minZ, maxZ } = sizeRef.current;
    const cz = Math.max(minZ, Math.min(maxZ, z));
    const safeTop = 58;
    const safeBottom = 94;
    const scaledW = WORLD_W * cz;
    const scaledH = WORLD_H * cz;
    const padX = Math.min(120, Math.round(w * 0.08));
    let cx = x;
    if (scaledW <= w - 24) {
      cx = (w - scaledW) / 2;
    } else {
      cx = Math.max(w - scaledW - padX, Math.min(padX, x));
    }
    let cy = y;
    const usableH = h - safeTop - safeBottom;
    if (scaledH <= usableH) {
      cy = safeTop + (usableH - scaledH) / 2;
    } else {
      cy = Math.max(h - safeBottom - scaledH - 24, Math.min(safeTop + 18, y));
    }
    return { x: cx, y: cy, z: cz };
  }, []);

  const applyCamera = useCallback((cam: Camera) => {
    const prev = camRef.current;
    camRef.current = cam;
    if (stageRef.current) {
      stageRef.current.style.transform = `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.z})`;
    }
    if (
      Math.abs(prev.x - cam.x) > 0.35 ||
      Math.abs(prev.y - cam.y) > 0.35 ||
      Math.abs(prev.z - cam.z) > 0.002
    ) {
      setCamSnapshot(cam);
    }
  }, []);

  /** Computes optimal full-city framing so top mines, full wall, sphinx avenue, river, docks, and farm all fit comfortably between HUD bars. */
  const getSafeFitCamera = useCallback(
    (w: number, h: number, minZ: number, maxZ: number): Camera => {
      const safeTop = 58;
      const safeBottom = 94;
      const usableH = Math.max(200, h - safeTop - safeBottom);
      const fitZ = Math.max(minZ, Math.min(maxZ, Math.min(w / WORLD_W, usableH / WORLD_H) * 0.99));
      const safeCenterY = safeTop + usableH / 2;
      const wx = 0.50 * WORLD_W;
      const wy = 0.50 * WORLD_H;
      return clampCamera(w / 2 - wx * fitZ, safeCenterY - wy * fitZ, fitZ);
    },
    [clampCamera]
  );

  const glideToWorldPercent = useCallback(
    (px: number, py: number, desiredZoom?: number) => {
      const { w, h, minZ, maxZ } = sizeRef.current;
      const safeTop = 60;
      const safeBottom = 96;
      const safeCenterY = safeTop + (h - safeTop - safeBottom) / 2;
      const z = Math.max(minZ, Math.min(maxZ, desiredZoom ?? Math.max(camRef.current.z, minZ * 1.12)));
      const wx = (px / 100) * WORLD_W;
      const wy = (py / 100) * WORLD_H;
      velRef.current = { vx: 0, vy: 0 };
      targetCamRef.current = clampCamera(w / 2 - wx * z, safeCenterY - wy * z, z);
    },
    [clampCamera]
  );

  // Measure viewport & initialize camera centered inside the HUD-free safe area
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const updateSize = (centerIfInit: boolean) => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(320, rect.width);
      const h = Math.max(240, rect.height);
      const usableH = Math.max(200, h - 152);
      // Allow zooming out far enough to view the entire expanded capital with zero clipping behind HUD bars
      const minZ = Math.max(0.42, Math.min(w / WORLD_W, usableH / WORLD_H) * 0.92);
      const maxZ = Math.max(minZ * 2.8, 1.85);
      sizeRef.current = { w, h, minZ, maxZ };

      if (centerIfInit) {
        const initCam = getSafeFitCamera(w, h, minZ, maxZ);
        applyCamera(initCam);
        setCamSnapshot(initCam);
      } else {
        const clamped = clampCamera(camRef.current.x, camRef.current.y, camRef.current.z);
        applyCamera(clamped);
        setCamSnapshot(clamped);
      }
    };

    updateSize(true);
    const ro = new ResizeObserver(() => updateSize(false));
    ro.observe(el);
    return () => ro.disconnect();
  }, [applyCamera, clampCamera, getSafeFitCamera]);

  // Smooth camera glide when requested externally (e.g., clicking active queue strip)
  useEffect(() => {
    if (!focusTarget || lastFocusNonceRef.current === focusTarget.nonce) return;
    lastFocusNonceRef.current = focusTarget.nonce;
    const def = BUILDINGS[focusTarget.id];
    if (!def) return;
    setInspectedId(focusTarget.id);
    glideToWorldPercent(def.pos.x, def.pos.y, Math.max(sizeRef.current.minZ * 1.15, 0.96));
  }, [focusTarget, glideToWorldPercent]);

  // Animation loop: momentum inertia + smooth glide + WASD/Arrow keys
  useEffect(() => {
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'Escape') {
        setInspectedId(null);
        return;
      }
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
      if (keys.has('arrowleft') || keys.has('a')) kx += 12;
      if (keys.has('arrowright') || keys.has('d')) kx -= 12;
      if (keys.has('arrowup') || keys.has('w')) ky += 12;
      if (keys.has('arrowdown') || keys.has('s')) ky -= 12;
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
          const next = clampCamera(cur.x + vx, cur.y + vy, cur.z);
          applyCamera(next);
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

  const handleBuildingClick = (id: BuildingId) => {
    if (suppressClickRef.current) return;
    if (inspectedId === id) {
      setInspectedId(null);
      onSelectBuilding(id);
      return;
    }
    setInspectedId(id);
  };

  const totalUncollected = (['farm', 'sawmill', 'iron_mine', 'gold_mine'] as BuildingId[]).reduce(
    (sum, id) => sum + Math.floor(state.buildings[id].uncollected ?? 0),
    0
  );
  const totalWounded = getTotalWounded(state);
  const totalArmy = getTotalOwnedTroops(state);
  const vip = getVipInfo(state.vipPoints || 0);
  const shieldActive = state.shieldEndsAt > now;

  // Compute screen anchor for the Revenge-of-Sultans style Circular Radial Action Menu
  const inspectedDef = inspectedId ? BUILDINGS[inspectedId] : null;
  const inspectedPlot = inspectedId ? CITY_PLOTS[inspectedId] : null;
  const inspectedState = inspectedId ? state.buildings[inspectedId] : null;
  const popoverCoords = (() => {
    if (!inspectedPlot) return null;
    const screen = worldPctToScreenPx(inspectedPlot.pos.x, inspectedPlot.pos.y, camSnapshot);
    const { w, h } = sizeRef.current;
    const menuHalfW = 148;
    const anchorX = Math.max(menuHalfW + 12, Math.min(w - menuHalfW - 12, screen.x));
    // Flip arc upward when building sits near the bottom HUD bar
    const flipUp = screen.y > h - 220;
    const anchorY = Math.max(145, Math.min(h - 148, screen.y));
    return { left: anchorX, top: anchorY, width: 296, anchorX: screen.x, anchorY: screen.y, flipUp };
  })();

  const hasSpeedup =
    state.items.speed_10s > 0 || state.items.speed_30s > 0 || state.items.speed_2m > 0;

  return (
    <div
      ref={viewportRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerUp}
      onClick={(e) => {
        if (suppressClickRef.current) return;
        if (
          !(e.target as HTMLElement).closest('[data-building-node="true"]') &&
          !(e.target as HTMLElement).closest('[data-hud-control="true"]')
        ) {
          setInspectedId(null);
        }
      }}
      style={{ touchAction: 'none' }}
      className={`relative w-full h-full overflow-hidden bg-[#2e2315] select-none ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Seamless warm sandstone extended desert backdrop so zooming out shows ZERO black bars */}
      <img
        src={ASSETS.cityBg}
        alt=""
        aria-hidden="true"
        draggable={false}
        referrerPolicy="no-referrer"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover scale-110 blur-2xl brightness-[0.82] saturate-[0.9]"
      />
      <div className="pointer-events-none absolute inset-0 bg-[#1e150c]/30" />

      {/* Massive Pannable & Zoomable Pharaonic Isometric Stage */}
      <div
        ref={stageRef}
        style={{
          width: `${WORLD_W}px`,
          height: `${WORLD_H}px`,
          transformOrigin: '0 0',
          willChange: 'transform',
        }}
        className="absolute top-0 left-0 shadow-[0_0_90px_rgba(24,16,8,0.55)]"
      >
        {/* High-detail Realistic Ancient Egyptian Royal Capital Backdrop */}
        <img
          src={ASSETS.cityBg}
          alt="عرش الرمال — العاصمة الفرعونية الملكية"
          draggable={false}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />

        {/* Unified warm golden-hour sunlight wash from upper-right + gentle edge framing */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_78%_8%,rgba(255,232,168,0.22)_0%,transparent_54%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_60%,rgba(18,12,6,0.34)_100%)]" />

        {/* Subtle animated turquoise shimmer on the central Nile lotus reflecting pool */}
        <div
          aria-hidden="true"
          style={{ left: `${ISO_ORIGIN_PCT.x}%`, top: `${ISO_ORIGIN_PCT.y}%` }}
          className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 w-[198px] h-[96px] rounded-[50%] bg-[radial-gradient(ellipse_at_center,rgba(124,226,236,0.24)_0%,rgba(45,175,189,0.09)_54%,transparent_76%)] animate-brazier"
        />

        {/* Living Citadel: walking Egyptians, Nile felucca boat & shimmering canal glints */}
        <CityLifeGroundLayer />

        {/* Subtle animated sunlight motes drifting over the Nile reflecting pool */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <span className="absolute top-[20%] left-[28%] w-2 h-2 rounded-full bg-[#fff1be]/55 animate-dust" />
          <span
            className="absolute top-[34%] left-[56%] w-2 h-2 rounded-full bg-[#7ce2ec]/40 animate-dust"
            style={{ animationDelay: '2.5s' }}
          />
          <span
            className="absolute top-[52%] left-[72%] w-1.5 h-1.5 rounded-full bg-[#f2cb72]/50 animate-dust"
            style={{ animationDelay: '5s' }}
          />
        </div>

        {/* Living Citadel Sky Layer: soaring Nile ibis flocks, circling falcons & brazier smoke wisps */}
        <CityLifeSkyLayer />

        {/* Optional Isometric Grid Overlay for verifying mathematical alignment */}
        {showIsoGrid && (
          <svg
            viewBox={`0 0 ${WORLD_W} ${WORLD_H}`}
            className="pointer-events-none absolute inset-0 w-full h-full z-[5]"
          >
            {Array.from({ length: 13 }).map((_, i) => {
              const offset = i - 6;
              const ox = (ISO_ORIGIN_PCT.x / 100) * WORLD_W;
              const oy = (ISO_ORIGIN_PCT.y / 100) * WORLD_H;
              const p1x = ox + (offset - -6) * (ISO_TILE_W / 2);
              const p1y = oy + (offset + -6) * (ISO_TILE_H / 2);
              const p2x = ox + (offset - 6) * (ISO_TILE_W / 2);
              const p2y = oy + (offset + 6) * (ISO_TILE_H / 2);
              const q1x = ox + (-6 - offset) * (ISO_TILE_W / 2);
              const q1y = oy + (-6 + offset) * (ISO_TILE_H / 2);
              const q2x = ox + (6 - offset) * (ISO_TILE_W / 2);
              const q2y = oy + (6 + offset) * (ISO_TILE_H / 2);
              return (
                <g key={i} stroke="rgba(242,203,114,0.38)" strokeWidth="1.2">
                  <line x1={p1x} y1={p1y} x2={p2x} y2={p2y} />
                  <line x1={q1x} y1={q1y} x2={q2x} y2={q2y} />
                </g>
              );
            })}
            {BUILDING_LIST.map((def) => {
              const p = CITY_PLOTS[def.id];
              const cx = (p.pos.x / 100) * WORLD_W;
              const cy = (p.pos.y / 100) * WORLD_H;
              return (
                <g key={def.id}>
                  <polygon
                    points={`${cx},${cy - 28} ${cx + 56},${cy} ${cx},${cy + 28} ${cx - 56},${cy}`}
                    fill="rgba(242,203,114,0.12)"
                    stroke="#f2cb72"
                    strokeWidth="1.5"
                    strokeDasharray="4 3"
                  />
                  <circle cx={cx} cy={cy} r="4" fill="#34d399" />
                </g>
              );
            })}
          </svg>
        )}

        {/* Monumental Hand-Painted & Calibrated Pharaonic Isometric Buildings */}
        {BUILDING_LIST.map((def) => {
          const plot = CITY_PLOTS[def.id];
          const bState = state.buildings[def.id];
          const tier = getBuildingTier(bState.level);
          const isoArt = getBuildingArtForLevel(def.id, bState.level);
          const isSelected = inspectedId === def.id;

          const isUpgrading = state.upgradeQueue?.buildingId === def.id;
          const trainJob = state.trainQueues.find((q) => q.buildingId === def.id);
          const isResearching = def.id === 'academy' && state.researchQueue !== null;
          const isHealing = def.id === 'hospital' && state.healQueue !== null;
          const activeJob = isUpgrading
            ? state.upgradeQueue
            : trainJob
            ? trainJob
            : isResearching
            ? state.researchQueue
            : isHealing
            ? state.healQueue
            : null;

          const progressPct = activeJob
            ? Math.max(
                0,
                Math.min(
                  100,
                  ((now - activeJob.startedAt) /
                    Math.max(1, activeJob.endsAt - activeJob.startedAt)) *
                    100
                )
              )
            : 0;
          const remainingMs = activeJob ? Math.max(0, activeJob.endsAt - now) : 0;
          const canFreeFinish =
            Boolean(isUpgrading || isResearching) &&
            remainingMs > 0 &&
            isFreeFinishEligible(state, remainingMs);

          const uncollected = def.resourceProduced ? Math.floor(bState.uncollected ?? 0) : 0;
          const readyToHarvest = def.resourceProduced && uncollected >= 20;
          const needsHealAlert = def.id === 'hospital' && totalWounded > 0 && !isHealing;

          const evo = getBuildingEvolution(def.id, bState.level);
          const isBursting = Boolean(levelBurst[def.id]);
          // Subtle capped growth (max +8% at Lv 20) so buildings never spill across stone roads
          const renderedSize = Math.round(plot.baseSize * evo.scaleFactor);

          // ── Landmark 1: Built-In Elevated Royal Pharaoh Palace Terrace (Citadel) ──
          if (def.id === 'citadel' && plot.mode === 'landmark') {
            return (
              <div
                key={def.id}
                data-building-node="true"
                style={{
                  left: `${plot.pos.x}%`,
                  top: `${plot.pos.y}%`,
                  width: '360px',
                  height: '205px',
                  zIndex: isSelected ? 160 : plot.layerDepth,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 group"
              >
                <button
                  onClick={() => handleBuildingClick(def.id)}
                  title="القلعة الملكية — قصر الفرعون وحرم الحكم"
                  className="relative w-full h-full flex items-end justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f2cb72] rounded-2xl"
                >
                  {/* Animated glowing braziers flanking the twin temple pylons */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-[112px] top-[46px] w-5 h-5 rounded-full blur-[6px] animate-brazier ${
                      tier === 3
                        ? 'bg-[#ffe27a]/90'
                        : tier === 2
                        ? 'bg-[#60a5fa]/70'
                        : 'bg-[#f59e0b]/60'
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute right-[122px] top-[68px] w-5 h-5 rounded-full blur-[6px] animate-brazier ${
                      tier === 3
                        ? 'bg-[#ffe27a]/90'
                        : tier === 2
                        ? 'bg-[#60a5fa]/70'
                        : 'bg-[#f59e0b]/60'
                    }`}
                    style={{ animationDelay: '0.7s' }}
                  />
                  {/* Selection / Hover ambient sun glow */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-10 top-6 bottom-6 rounded-3xl transition-opacity duration-200 ${
                      isSelected
                        ? 'opacity-100 bg-[radial-gradient(ellipse_at_center,rgba(242,203,114,0.28)_0%,transparent_70%)] ring-2 ring-[#f2cb72]/70'
                        : 'opacity-0 group-hover:opacity-100 bg-[radial-gradient(ellipse_at_center,rgba(242,203,114,0.20)_0%,transparent_70%)]'
                    }`}
                  />

                  {/* Crisp Royal Palace Nameplate mounted at the head of the central grand staircase */}
                  <span
                    className={`relative mb-3 px-4 py-1.5 rounded-xl bg-[#130d07]/92 border-[1.5px] flex items-center gap-2 shadow-2xl transition-transform duration-150 group-hover:scale-105 ${
                      isSelected
                        ? 'border-[#fff0a8] shadow-[0_0_20px_rgba(242,203,114,0.5)]'
                        : canFreeFinish
                        ? 'border-[#68d391]'
                        : isUpgrading
                        ? 'border-[#f2cb72]'
                        : tier === 3
                        ? 'border-[#f7d98e]'
                        : 'border-[#d4a64a]'
                    }`}
                  >
                    <Crown className="w-4 h-4 text-[#f2cb72] shrink-0" />
                    <span className="text-xs font-bold text-[#fef3c7] whitespace-nowrap">
                      {activeJob ? (
                        <span className="tabular-nums">
                          {def.name} · {canFreeFinish ? 'مجاني!' : formatDuration(remainingMs)}
                        </span>
                      ) : (
                        def.name
                      )}
                    </span>
                    <span
                      className={`min-w-[26px] h-5 px-1.5 rounded border text-[11px] font-black flex items-center justify-center gap-0.5 tabular-nums ${
                        tier === 3
                          ? 'bg-[#2a1d08] border-[#f7d98e] text-[#fff0a8]'
                          : tier === 2
                          ? 'bg-[#12263f] border-[#5aa3e8] text-[#dbeafe]'
                          : 'bg-[#1d140c] border-[#d4a64a] text-[#f2cb72]'
                      }`}
                    >
                      {bState.level}
                    </span>
                  </span>
                </button>
              </div>
            );
          }

          // ── Landmark 2: Built-In Front Pharaonic Pylon Gatehouse (Wall) ──
          if (def.id === 'wall' && plot.mode === 'landmark') {
            return (
              <div
                key={def.id}
                data-building-node="true"
                style={{
                  left: `${plot.pos.x}%`,
                  top: `${plot.pos.y}%`,
                  width: '240px',
                  height: '120px',
                  zIndex: isSelected ? 160 : plot.layerDepth,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 group"
              >
                <button
                  onClick={() => handleBuildingClick(def.id)}
                  title="السور الملكي — البوابة الصرحية الرئيسية"
                  className="relative w-full h-full flex items-end justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f2cb72] rounded-xl"
                >
                  {/* Animated flanking gatehouse braziers */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute left-[38px] top-[14px] w-4 h-4 rounded-full blur-[4px] animate-brazier ${
                      tier === 3
                        ? 'bg-[#ffd76a]'
                        : tier === 2
                        ? 'bg-[#60a5fa]'
                        : 'bg-[#f59e0b]'
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute right-[38px] top-[28px] w-4 h-4 rounded-full blur-[4px] animate-brazier ${
                      tier === 3
                        ? 'bg-[#ffd76a]'
                        : tier === 2
                        ? 'bg-[#60a5fa]'
                        : 'bg-[#f59e0b]'
                    }`}
                    style={{ animationDelay: '0.9s' }}
                  />
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-4 inset-y-2 rounded-2xl ring-2 ring-[#f2cb72]/75 bg-[#f2cb72]/10"
                    />
                  )}
                  <span
                    className={`relative mb-1 px-3 py-1.5 rounded-xl bg-[#130d07]/92 border-[1.5px] flex items-center gap-2 shadow-2xl transition-transform duration-150 group-hover:scale-105 ${
                      isSelected
                        ? 'border-[#fff0a8] shadow-[0_0_18px_rgba(242,203,114,0.45)]'
                        : isUpgrading
                        ? 'border-[#f2cb72]'
                        : tier === 3
                        ? 'border-[#f7d98e]'
                        : tier === 2
                        ? 'border-[#5aa3e8]'
                        : 'border-[#d4a64a]'
                    }`}
                  >
                    <Shield className="w-3.5 h-3.5 text-[#f2cb72] shrink-0" />
                    <span className="text-[11px] font-bold text-[#fef3c7] whitespace-nowrap">
                      {activeJob ? (
                        <span className="tabular-nums">
                          {def.name} · {canFreeFinish ? 'مجاني!' : formatDuration(remainingMs)}
                        </span>
                      ) : (
                        def.name
                      )}
                    </span>
                    <span
                      className={`min-w-[22px] h-[18px] px-1 rounded border text-[10px] font-black flex items-center justify-center tabular-nums ${
                        tier === 3
                          ? 'bg-[#2a1d08] border-[#f7d98e] text-[#fff0a8]'
                          : tier === 2
                          ? 'bg-[#12263f] border-[#5aa3e8] text-[#dbeafe]'
                          : 'bg-[#1c140d] border-[#d4a64a] text-[#f2cb72]'
                      }`}
                    >
                      {bState.level}
                    </span>
                  </span>
                </button>
              </div>
            );
          }

          // ── Landmark 3: Watchtower Integrated Directly Into the Front-Right Fortress Wall Bastion ──
          if (def.id === 'watchtower' && plot.mode === 'landmark') {
            return (
              <div
                key={def.id}
                data-building-node="true"
                style={{
                  left: `${plot.pos.x}%`,
                  top: `${plot.pos.y}%`,
                  width: '86px',
                  height: '72px',
                  zIndex: isSelected ? 160 : plot.layerDepth,
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 group"
              >
                <button
                  onClick={() => handleBuildingClick(def.id)}
                  title="برج المراقبة — مدمج في ركن السور الملكي"
                  className="relative w-full h-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f2cb72] rounded-xl"
                >
                  {/* Animated beacon brazier locked strictly at DEAD CENTER (63.75%, 67.5%) of the crenellated rooftop parapet */}
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: evo.flameColor }}
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-5 h-5 rounded-full blur-[5px] opacity-95 animate-brazier"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-[#fff9db] shadow-[0_0_8px_#fff3a1] animate-brazier"
                  />
                  {/* Selection / hover ring framed tightly around the bastion parapet */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-2 inset-y-2 rounded-xl transition-opacity duration-200 ${
                      isSelected
                        ? 'opacity-100 ring-2 ring-[#f2cb72]/85 bg-[#f2cb72]/14'
                        : 'opacity-0 group-hover:opacity-100 ring-1 ring-[#f2cb72]/55 bg-[#f2cb72]/08'
                    }`}
                  />
                  {/* Nameplate tucked cleanly below the rooftop parapet so the fire never collides with text */}
                  <span
                    style={{ borderColor: isSelected ? '#fff0a8' : evo.accentHex }}
                    className={`absolute left-1/2 -translate-x-1/2 top-[calc(100%-6px)] px-2.5 py-1 rounded-lg bg-[#130d07]/92 border-[1.5px] flex items-center gap-1.5 shadow-2xl transition-transform duration-150 group-hover:scale-105 whitespace-nowrap ${
                      isSelected
                        ? 'shadow-[0_0_16px_rgba(242,203,114,0.45)]'
                        : canFreeFinish
                        ? '!border-[#68d391]'
                        : isUpgrading
                        ? '!border-[#f2cb72]'
                        : ''
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5 shrink-0" style={{ color: evo.accentHex }} />
                    <span className="text-[11px] font-bold text-[#fef3c7] leading-none">
                      {activeJob ? (
                        <span className="tabular-nums">
                          {def.name} · {canFreeFinish ? 'مجاني!' : formatDuration(remainingMs)}
                        </span>
                      ) : (
                        def.name
                      )}
                    </span>
                    <span
                      style={{ borderColor: evo.accentHex, color: evo.accentHex }}
                      className="min-w-[20px] h-[18px] px-1 rounded border text-[10px] font-black bg-[#1c140d] flex items-center justify-center tabular-nums leading-none"
                    >
                      {bState.level}
                    </span>
                  </span>
                </button>
              </div>
            );
          }

          // ── Isometric 3D Cutout Buildings snapped flush to calibrated diamond plot anchors ──
          const tierVisualClass =
            tier === 3
              ? 'drop-shadow-[0_12px_20px_rgba(242,203,114,0.34)]'
              : tier === 2
              ? 'drop-shadow-[0_10px_18px_rgba(20,30,46,0.42)]'
              : 'drop-shadow-[0_10px_16px_rgba(0,0,0,0.42)]';

          return (
            <div
              key={def.id}
              data-building-node="true"
              style={{
                left: `${plot.pos.x}%`,
                top: `${plot.pos.y}%`,
                width: `${renderedSize}px`,
                height: `${renderedSize}px`,
                transform: `translate(-50%, -${plot.anchorOffsetPct}%)`,
                zIndex: isSelected ? 160 : plot.layerDepth,
              }}
              className="absolute group hover:!z-[150]"
            >
              <button
                onClick={() => handleBuildingClick(def.id)}
                className="relative w-full h-full flex items-center justify-center transition-transform duration-150 group-hover:scale-[1.04] group-hover:-translate-y-0.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#f2cb72] rounded-xl"
              >
                {/* Floating Resource Harvest Bubble */}
                {readyToHarvest && def.resourceProduced && (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (suppressClickRef.current) return;
                      onHarvestResource(def.id);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.stopPropagation();
                        e.preventDefault();
                        onHarvestResource(def.id);
                      }
                    }}
                    title={`جمع ${RESOURCE_META[def.resourceProduced].name}`}
                    className="absolute left-1/2 -translate-x-1/2 bottom-[calc(100%-8px)] px-2.5 py-1 rounded-full bg-[#16100a]/95 border-[1.5px] border-[#f2cb72] shadow-xl flex items-center gap-1.5 text-xs font-bold text-[#fef3c7] cursor-pointer animate-float-slow hover:scale-105 transition-transform whitespace-nowrap z-20"
                  >
                    <ResourceGlyph type={def.resourceProduced} className="w-3.5 h-3.5" />
                    <span className="tabular-nums">{formatNum(uncollected)}</span>
                  </span>
                )}

                {/* Unified isometric ground contact shadow cast lower-left (sun from upper-right) */}
                <span
                  aria-hidden="true"
                  style={{
                    width: `${plot.shadow.w}px`,
                    height: `${plot.shadow.h}px`,
                    top: `${plot.anchorOffsetPct}%`,
                  }}
                  className="pointer-events-none absolute left-[48%] -translate-x-1/2 -translate-y-1/2 rounded-[50%] building-ground-shadow"
                />

                {/* Selection / Level-Evolution Stepped Aura & Rotating Seal Ring */}
                {(isSelected || evo.hasCornerPedestals) && (
                  <span
                    aria-hidden="true"
                    style={{
                      width: `${plot.shadow.w + (evo.hasSolarHalo ? 18 : 10)}px`,
                      height: `${plot.shadow.h + (evo.hasSolarHalo ? 12 : 8)}px`,
                      top: `${plot.anchorOffsetPct}%`,
                      borderColor: isSelected
                        ? '#fff0a8'
                        : evo.hasSolarHalo
                        ? evo.accentHex
                        : `${evo.accentHex}55`,
                      background: `radial-gradient(ellipse at center, ${
                        isSelected ? 'rgba(242,203,114,0.34)' : evo.auraRgba
                      } 0%, transparent 72%)`,
                    }}
                    className={`pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[50%] transition-all ${
                      isSelected ? 'border-2' : evo.hasSolarHalo ? 'border' : ''
                    } ${evo.hasRotatingSeal ? 'border-dashed' : ''}`}
                  />
                )}

                {/* Celebratory upgrade level-up burst halo */}
                {isBursting && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle_at_center,rgba(255,244,180,0.72)_0%,rgba(242,203,114,0.28)_45%,transparent_72%)] animate-ping z-20"
                  />
                )}

                {/* Lv 3+: Twin fluttering architectural standards flanking the building */}
                {evo.hasBanners && (
                  <>
                    <span
                      aria-hidden="true"
                      style={{
                        backgroundColor: evo.bannerPrimary,
                        borderColor: evo.bannerTrim,
                        top: `${Math.max(12, plot.anchorOffsetPct - 24)}%`,
                      }}
                      className="pointer-events-none absolute left-[12%] w-1.5 h-5 rounded-b-sm border shadow-md z-[3]"
                    />
                    <span
                      aria-hidden="true"
                      style={{
                        backgroundColor: evo.bannerPrimary,
                        borderColor: evo.bannerTrim,
                        top: `${Math.max(12, plot.anchorOffsetPct - 24)}%`,
                      }}
                      className="pointer-events-none absolute right-[12%] w-1.5 h-5 rounded-b-sm border shadow-md z-[3]"
                    />
                  </>
                )}

                {/* Lv 6+: Twin miniature gilded obelisks flanking the facade */}
                {evo.hasMiniObelisks && (
                  <>
                    <span
                      aria-hidden="true"
                      style={{
                        top: `${Math.max(20, plot.anchorOffsetPct - 18)}%`,
                        background: `linear-gradient(180deg, #fff5b8 0%, ${evo.accentHex} 45%, #7c5218 100%)`,
                      }}
                      className="pointer-events-none absolute left-[8%] w-[4px] h-6 [clip-path:polygon(50%_0%,100%_22%,85%_100%,15%_100%,0%_22%)] shadow z-[4]"
                    />
                    <span
                      aria-hidden="true"
                      style={{
                        top: `${Math.max(20, plot.anchorOffsetPct - 18)}%`,
                        background: `linear-gradient(180deg, #fff5b8 0%, ${evo.accentHex} 45%, #7c5218 100%)`,
                      }}
                      className="pointer-events-none absolute right-[8%] w-[4px] h-6 [clip-path:polygon(50%_0%,100%_22%,85%_100%,15%_100%,0%_22%)] shadow z-[4]"
                    />
                  </>
                )}

                {/* Seamless Transparent Cutout Isometric 3D Sprite with Level-by-Level Tone Evolution */}
                {isoArt ? (
                  <div
                    className="relative w-full h-full pointer-events-none"
                    style={{ filter: evo.toneFilter }}
                  >
                    <CutoutBuildingImg
                      src={isoArt}
                      alt={def.name}
                      className={`w-full h-full object-contain transition-transform ${tierVisualClass} ${
                        isUpgrading ? 'brightness-90' : ''
                      }`}
                      fallback={
                        <BuildingSprite
                          id={def.id}
                          level={bState.level}
                          isUpgrading={isUpgrading}
                          className="w-28 h-28"
                        />
                      }
                    />
                  </div>
                ) : (
                  <BuildingSprite
                    id={def.id}
                    level={bState.level}
                    isUpgrading={isUpgrading}
                    className={`relative w-full h-full ${tierVisualClass}`}
                  />
                )}

                {/* Lv 4+: Animated Corner Braziers (bronze -> turquoise celestial fire -> golden sun fire) */}
                {evo.hasCornerBraziers && (
                  <>
                    <span
                      aria-hidden="true"
                      style={{
                        backgroundColor: evo.flameColor,
                        top: `${Math.max(24, plot.anchorOffsetPct - 6)}%`,
                      }}
                      className="pointer-events-none absolute left-[16%] w-2.5 h-2.5 rounded-full blur-[2px] animate-brazier z-[6]"
                    />
                    <span
                      aria-hidden="true"
                      style={{
                        backgroundColor: evo.flameColor,
                        top: `${Math.max(24, plot.anchorOffsetPct - 6)}%`,
                        animationDelay: '0.6s',
                      }}
                      className="pointer-events-none absolute right-[16%] w-2.5 h-2.5 rounded-full blur-[2px] animate-brazier z-[6]"
                    />
                  </>
                )}

                {/* Lv 5+: Roof Solar Crest / Lv 9+: Winged Sun Arc / Lv 18+: Solar Crown */}
                {evo.hasRoofCrest && (
                  <span
                    aria-hidden="true"
                    style={{
                      top: '6%',
                      backgroundColor: evo.accentHex,
                      boxShadow: `0 0 ${evo.hasSolarCrown ? 14 : 7}px ${evo.accentHex}`,
                    }}
                    className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rounded-full z-[6] ${
                      evo.hasSolarCrown
                        ? 'w-4 h-4 border-2 border-[#fff8cc] animate-brazier'
                        : evo.hasWingedSunArc
                        ? 'w-3 h-3 border border-[#fff8cc]'
                        : 'w-2 h-2'
                    }`}
                  />
                )}
                {evo.hasWingedSunArc && (
                  <span
                    aria-hidden="true"
                    style={{ borderColor: evo.accentHex }}
                    className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-[3%] w-9 h-3.5 border-t-2 rounded-t-full opacity-90 z-[5]"
                  />
                )}

                {/* Upgrading Badge */}
                {isUpgrading && (
                  <span
                    className={`absolute top-2 left-2 px-2 h-6 rounded-full border-[1.5px] flex items-center gap-1 shadow-xl text-[10px] font-bold ${
                      canFreeFinish
                        ? 'bg-[#1c7c44] border-[#86efac] text-white'
                        : 'bg-[#1d1610]/95 border-[#f2cb72] text-[#f2cb72]'
                    }`}
                  >
                    <Hammer className="w-3 h-3" />
                    {canFreeFinish ? 'مجاني' : 'ترقية'}
                  </span>
                )}

                {/* Wounded count badge on Hospital */}
                {needsHealAlert && (
                  <span className="absolute top-2 left-2 min-w-[24px] h-6 px-1.5 rounded-full bg-[#b8322b] border-[1.5px] border-[#fca5a5] text-[11px] font-bold text-white flex items-center justify-center tabular-nums shadow-lg">
                    {formatNum(totalWounded)}
                  </span>
                )}
              </button>

              {/* Single Unified Non-Overlapping Nameplate + Evolution Era Accent & Level Badge */}
              <button
                onClick={() => handleBuildingClick(def.id)}
                style={{
                  top: `${Math.min(98, (plot.botPct ?? 90) - 2)}%`,
                  borderColor: isSelected ? '#fff0a8' : canFreeFinish ? '#68d391' : isUpgrading ? '#f2cb72' : evo.era >= 2 ? `${evo.accentHex}cc` : undefined,
                }}
                className={`absolute left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-lg bg-[#130d07]/92 border flex items-center gap-1 text-[10px] font-bold transition-colors whitespace-nowrap shadow-xl cursor-pointer z-10 ${
                  isSelected
                    ? 'text-[#fff0a8] shadow-[0_0_14px_rgba(242,203,114,0.45)]'
                    : canFreeFinish
                    ? 'text-[#86efac]'
                    : isUpgrading
                    ? 'text-[#f2cb72]'
                    : trainJob || isResearching || isHealing
                    ? 'border-[#60a5fa] text-[#bfdbfe]'
                    : 'border-[#7c5c32]/90 text-[#f7e7c4] group-hover:border-[#f2cb72] group-hover:text-[#f2cb72]'
                }`}
              >
                <span className="leading-none">
                  {activeJob ? (
                    <span className="tabular-nums">
                      {def.name} · {canFreeFinish ? 'مجاني!' : formatDuration(remainingMs)}
                    </span>
                  ) : (
                    def.name
                  )}
                </span>
                <span
                  style={{ borderColor: evo.accentHex, color: evo.accentHex }}
                  className="min-w-[18px] h-[16px] px-1 rounded border text-[9.5px] font-black bg-[#1d140c] flex items-center justify-center gap-0.5 tabular-nums leading-none"
                >
                  {evo.chevronCount >= 2 && <Crown className="w-2.5 h-2.5 shrink-0" />}
                  {bState.level}
                </span>
              </button>
              {activeJob && (
                <div
                  style={{ top: `calc(${Math.min(98, (plot.botPct ?? 90) - 2)}% + 24px)` }}
                  className="pointer-events-none absolute left-1/2 -translate-x-1/2 h-1.5 w-20 rounded-full bg-[#1a130b] border border-[#5a4326]/70 overflow-hidden z-10"
                >
                  <div
                    className={`h-full ${
                      canFreeFinish
                        ? 'bg-[#68d391]'
                        : isUpgrading
                        ? 'bg-[#f2cb72]'
                        : 'bg-[#60a5fa]'
                    }`}
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Authentic Classic Revenge-of-Sultans Circular Radial Action Arc on Building Click */}
      {inspectedId && inspectedDef && inspectedState && inspectedPlot && popoverCoords && (() => {
        const upgradeCost = getBuildingUpgradeCost(inspectedId, inspectedState.level);
        const upgradeTimeSec = getBuildingUpgradeTimeSec(
          inspectedId,
          inspectedState.level,
          state.vipPoints || 0
        );
        const isUpgradingThis = state.upgradeQueue?.buildingId === inspectedId;
        const anyUpgradeBusy = state.upgradeQueue !== null;
        const isMaxLevel = inspectedState.level >= inspectedDef.maxLevel;
        const canAffordUpgrade = canAfford(state.resources, upgradeCost);
        const remMs =
          isUpgradingThis && state.upgradeQueue ? Math.max(0, state.upgradeQueue.endsAt - now) : 0;
        const freeNow = isUpgradingThis && isFreeFinishEligible(state, remMs);
        const instantGoldCost = isUpgradingThis ? getInstantGoldCost(remMs) : 0;
        const uncollectedAmt = inspectedDef.resourceProduced
          ? Math.floor(inspectedState.uncollected ?? 0)
          : 0;
        const isTrainingBuilding =
          inspectedId === 'barracks' ||
          inspectedId === 'stables' ||
          inspectedId === 'archery' ||
          inspectedId === 'siege';
        const activeTrain = state.trainQueues.find((q) => q.buildingId === inspectedId);
        const activeResearch = inspectedId === 'academy' ? state.researchQueue : null;
        const activeHeal = inspectedId === 'hospital' ? state.healQueue : null;
        const activeWork = state.upgradeQueue?.buildingId === inspectedId
          ? state.upgradeQueue
          : activeTrain || activeResearch || activeHeal || null;
        const workRemMs = activeWork ? Math.max(0, activeWork.endsAt - now) : 0;
        const workPct = activeWork
          ? Math.max(
              0,
              Math.min(
                100,
                ((now - activeWork.startedAt) /
                  Math.max(1, activeWork.endsAt - activeWork.startedAt)) *
                  100
              )
            )
          : 0;

        type RadialBtn = {
          key: string;
          label: string;
          subBadge?: string;
          badgeColor?: string;
          tone: 'bronze' | 'emerald' | 'gold' | 'ruby';
          disabled?: boolean;
          icon: React.ReactNode;
          onClick: () => void;
        };

        const buttons: RadialBtn[] = [];

        // 1. Always show classic Details (! التفاصيل)
        buttons.push({
          key: 'details',
          label: 'التفاصيل',
          tone: 'bronze',
          icon: <AlertCircle className="w-6 h-6 text-[#ffe08a]" />,
          onClick: () => {
            const id = inspectedId;
            setInspectedId(null);
            onSelectBuilding(id);
          },
        });

        // 2. Upgrade / Free Finish / Speedup / Instant Gold (matching RoS twin-arrow + coin medallions)
        if (isUpgradingThis) {
          if (freeNow) {
            buttons.push({
              key: 'free',
              label: 'مجاني!',
              tone: 'emerald',
              icon: <Sparkles className="w-6 h-6 text-[#ecfdf5]" />,
              onClick: onFreeFinishUpgrade,
            });
          } else {
            buttons.push({
              key: 'speedup_item',
              label: 'تسريع',
              tone: 'bronze',
              disabled: !hasSpeedup,
              icon: <FastForward className="w-6 h-6 text-[#f2cb72]" />,
              onClick: () => onUseSpeedup('upgrade'),
            });
            buttons.push({
              key: 'speedup_gold',
              label: 'إنهاء',
              subBadge: formatNum(instantGoldCost),
              tone: 'gold',
              disabled: state.resources.gold < instantGoldCost,
              icon: <Coins className="w-5 h-5 text-[#fff6cc]" />,
              onClick: onInstantFinishUpgrade,
            });
          }
        } else if (!isMaxLevel) {
          buttons.push({
            key: 'upgrade',
            label: anyUpgradeBusy ? 'مشغول' : 'ترقية',
            tone: canAffordUpgrade && !anyUpgradeBusy ? 'emerald' : 'bronze',
            disabled: !canAffordUpgrade || anyUpgradeBusy,
            icon: <ArrowUp className="w-6 h-6 text-[#fef3c7]" />,
            onClick: () => onUpgradeBuilding(inspectedId),
          });
        }

        // 3. Primary Contextual Action matching the Building
        if (isTrainingBuilding) {
          const trainBuildingId = inspectedId as 'barracks' | 'stables' | 'archery' | 'siege';
          buttons.push({
            key: 'train',
            label: activeTrain ? (hasSpeedup ? 'تسريع تدريب' : 'إنهاء تدريب') : 'تدريب تلقائي',
            subBadge: activeTrain ? formatDuration(Math.max(0, activeTrain.endsAt - now)) : '×10',
            tone: activeTrain ? 'gold' : 'emerald',
            icon: activeTrain ? (
              <FastForward className="w-6 h-6 text-[#fff5cc]" />
            ) : (
              <Swords className="w-6 h-6 text-[#ecfdf5]" />
            ),
            onClick: () => {
              if (activeTrain) {
                if (hasSpeedup) {
                  onUseSpeedup('train', trainBuildingId);
                } else {
                  onInstantFinishTrain(trainBuildingId);
                }
              } else {
                onQuickTrain(trainBuildingId);
              }
            },
          });
          buttons.push({
            key: 'heroes',
            label: 'الأمراء',
            tone: 'bronze',
            icon: <Users className="w-5 h-5 text-[#f7d98e]" />,
            onClick: () => {
              setInspectedId(null);
              onOpenHeroes();
            },
          });
        } else if (inspectedId === 'academy') {
          const activeResearch = state.researchQueue;
          const freeResearchNow =
            activeResearch !== null &&
            isFreeFinishEligible(state, Math.max(0, activeResearch.endsAt - now));
          buttons.push({
            key: 'research',
            label: activeResearch
              ? freeResearchNow
                ? 'مجاني!'
                : hasSpeedup
                ? 'تسريع بحث'
                : 'إنهاء بحث'
              : 'بحث تلقائي',
            subBadge: activeResearch
              ? formatDuration(Math.max(0, activeResearch.endsAt - now))
              : undefined,
            tone: activeResearch ? (freeResearchNow ? 'emerald' : 'gold') : 'emerald',
            icon: activeResearch ? (
              freeResearchNow ? (
                <Sparkles className="w-6 h-6 text-[#ecfdf5]" />
              ) : (
                <FastForward className="w-6 h-6 text-[#fff5cc]" />
              )
            ) : (
              <BookOpen className="w-6 h-6 text-[#ecfdf5]" />
            ),
            onClick: () => {
              if (activeResearch) {
                if (freeResearchNow) {
                  onFreeFinishResearch();
                } else if (hasSpeedup) {
                  onUseSpeedup('research');
                } else {
                  onInstantFinishResearch();
                }
              } else {
                onQuickResearch();
              }
            },
          });
        } else if (inspectedId === 'hospital') {
          buttons.push({
            key: 'heal',
            label: activeHeal ? (hasSpeedup ? 'تسريع علاج' : 'إنهاء علاج') : 'علاج الكل',
            subBadge: totalWounded > 0 && !activeHeal ? formatNum(totalWounded) : undefined,
            badgeColor: 'bg-[#c93b33] border-[#fca5a5] text-white',
            tone: activeHeal ? 'gold' : totalWounded > 0 ? 'ruby' : 'bronze',
            disabled: !activeHeal && totalWounded <= 0,
            icon: activeHeal ? (
              <FastForward className="w-6 h-6 text-[#fff5cc]" />
            ) : (
              <HeartPulse className="w-6 h-6 text-[#fecaca]" />
            ),
            onClick: () => {
              if (activeHeal) {
                if (hasSpeedup) {
                  onUseSpeedup('heal');
                } else {
                  onInstantFinishHeal();
                }
              } else {
                onQuickHeal();
              }
            },
          });
        } else if (inspectedDef.resourceProduced) {
          buttons.push({
            key: 'harvest',
            label: 'جمع',
            subBadge: uncollectedAmt > 0 ? formatNum(uncollectedAmt) : undefined,
            tone: uncollectedAmt >= 20 ? 'gold' : 'bronze',
            disabled: uncollectedAmt <= 0,
            icon: <ResourceGlyph type={inspectedDef.resourceProduced} className="w-6 h-6" />,
            onClick: () => onHarvestResource(inspectedId),
          });
        } else if (inspectedId === 'embassy') {
          buttons.push({
            key: 'alliance',
            label: 'التحالف',
            tone: 'bronze',
            icon: <Handshake className="w-6 h-6 text-[#6ee7b7]" />,
            onClick: () => {
              setInspectedId(null);
              onOpenAlliance();
            },
          });
        } else if (inspectedId === 'citadel' || inspectedId === 'watchtower') {
          buttons.push({
            key: 'world',
            label: 'الخريطة',
            tone: 'bronze',
            icon: <MapIcon className="w-6 h-6 text-[#f2cb72]" />,
            onClick: () => {
              setInspectedId(null);
              onOpenWorld();
            },
          });
        } else if (inspectedId === 'wall') {
          buttons.push({
            key: 'defense',
            label: 'الدفاع',
            tone: 'bronze',
            icon: <Shield className="w-6 h-6 text-[#93c5fd]" />,
            onClick: () => {
              setInspectedId(null);
              onOpenShieldBag();
            },
          });
        } else if (inspectedId === 'warehouse') {
          buttons.push({
            key: 'bag',
            label: 'الحقيبة',
            tone: 'bronze',
            icon: <Package className="w-6 h-6 text-[#f7d98e]" />,
            onClick: () => {
              setInspectedId(null);
              onOpenShieldBag();
            },
          });
        }

        // Compute smooth semicircle arc offsets around the building anchor
        const count = buttons.length;
        const radius = count >= 4 ? 104 : 88;
        const startDeg = popoverCoords.flipUp ? -148 : 148;
        const endDeg = popoverCoords.flipUp ? -32 : 32;
        const dirSign = popoverCoords.flipUp ? -1 : 1;

        return (
          <div
            data-hud-control="true"
            style={{
              left: `${popoverCoords.left}px`,
              top: `${popoverCoords.top}px`,
            }}
            className="pointer-events-none absolute z-30 w-0 h-0"
          >
            {/* Central Ornate Title & Live Timer Ribbon (exact RoS dark bronze nameplate) */}
            <div
              style={{ top: popoverCoords.flipUp ? '10px' : '-46px' }}
              className="pointer-events-auto absolute left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 whitespace-nowrap"
            >
              <div className="px-3.5 py-1 rounded-md bg-gradient-to-b from-[#2b1f12]/96 to-[#120c07]/96 border-[1.5px] border-[#d4a64a] shadow-[0_6px_18px_rgba(0,0,0,0.85)] flex items-center gap-2">
                <span className="font-display font-bold text-sm text-[#fef3c7]">
                  {inspectedDef.name}
                </span>
                <span className="text-[11px] font-black text-[#f2cb72] tabular-nums">
                  م{inspectedState.level}
                </span>
                <span className="text-[10px] text-[#c2b08f]">
                  · {DISTRICT_LABELS[inspectedPlot.district]}
                </span>
                <button
                  onClick={() => setInspectedId(null)}
                  aria-label="إغلاق"
                  className="mr-0.5 w-4 h-4 rounded-full bg-[#3a2a18] border border-[#b58939]/70 flex items-center justify-center text-[#f2cb72] hover:bg-[#523b21] cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
              {activeWork && (
                <div className="w-40 flex flex-col items-center gap-0.5">
                  <div className="w-full h-2.5 rounded-sm bg-[#0f0b07] border border-[#9f7b3b] overflow-hidden shadow">
                    <div
                      className="h-full bg-gradient-to-l from-[#34d399] to-[#16794d]"
                      style={{ width: `${workPct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-[#fef3c7] bg-[#120c07]/90 px-2 py-0.5 rounded tabular-nums shadow">
                    {isUpgradingThis ? 'جاري الترقية · ' : ''}
                    {formatDuration(workRemMs)}
                  </span>
                </div>
              )}
            </div>

            {/* Fanning Arc of Ornate Circular Dark-Bronze/Gold Medallions */}
            {buttons.map((btn, idx) => {
              const t = count === 1 ? 0.5 : idx / (count - 1);
              const deg = startDeg + (endDeg - startDeg) * t;
              const rad = (deg * Math.PI) / 180;
              const bx = Math.cos(rad) * radius;
              const by = Math.sin(rad) * (radius * 0.72) + dirSign * 14;
              const toneClass =
                btn.tone === 'emerald'
                  ? 'ros-radial-medallion-emerald'
                  : btn.tone === 'gold'
                  ? 'ros-radial-medallion-gold'
                  : btn.tone === 'ruby'
                  ? 'ros-radial-medallion-ruby'
                  : 'ros-radial-medallion';

              return (
                <div
                  key={btn.key}
                  style={{
                    left: `${bx}px`,
                    top: `${by}px`,
                  }}
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 animate-fade-in"
                >
                  <button
                    onClick={btn.onClick}
                    disabled={btn.disabled}
                    className={`relative w-14 h-14 rounded-full flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#fff0a8] ${toneClass}`}
                  >
                    {btn.icon}
                    {btn.subBadge && (
                      <span
                        className={`absolute -top-1.5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded-full border text-[9px] font-black leading-none tabular-nums shadow-lg whitespace-nowrap ${
                          btn.badgeColor ||
                          'bg-[#17110a] border-[#f2cb72] text-[#fff0a8]'
                        }`}
                      >
                        {btn.subBadge}
                      </span>
                    )}
                  </button>
                  <span className="px-2 py-0.5 rounded bg-[#100b06]/92 border border-[#7d5f2f]/80 text-[10px] font-bold text-[#fef3c7] shadow-md whitespace-nowrap">
                    {btn.label}
                  </span>
                </div>
              );
            })}

            {/* Sleek Compact Upgrade Cost Strip tucked beneath/above the arc */}
            {!isUpgradingThis && !isMaxLevel && (
              <div
                style={{ top: popoverCoords.flipUp ? '-138px' : '118px' }}
                className="pointer-events-auto absolute left-1/2 -translate-x-1/2 px-3 py-1 rounded-md bg-[#120d08]/94 border border-[#8a6a35]/80 shadow-xl flex items-center gap-2.5 whitespace-nowrap text-[10px]"
              >
                <span className="flex items-center gap-1 text-[#e7d6b3] tabular-nums">
                  <Clock className="w-3 h-3 text-[#d4a64a]" />
                  {formatDuration(upgradeTimeSec * 1000)}
                </span>
                <span className="text-[#5a4326]" aria-hidden="true">|</span>
                {(['food', 'wood', 'iron', 'gold'] as ResourceKey[]).map((k) => {
                  if (upgradeCost[k] <= 0) return null;
                  const ok = state.resources[k] >= upgradeCost[k];
                  return (
                    <span
                      key={k}
                      className={`flex items-center gap-0.5 font-bold tabular-nums ${
                        ok ? 'text-[#f3e7ce]' : 'text-[#f87171]'
                      }`}
                    >
                      <ResourceGlyph type={k} className="w-3 h-3" />
                      {formatNum(upgradeCost[k])}
                    </span>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}

      {/* Left Floating Quick-Action Rail — Ornate Circular Bronze/Gold Medallions matching classic RoS */}
      <div
        data-hud-control="true"
        className="absolute top-[66px] left-2.5 z-20 flex flex-col gap-2"
      >
        <button
          onClick={onOpenVip}
          className="ros-quick-btn relative w-11 h-11 rounded-full flex flex-col items-center justify-center text-[#f2cb72] cursor-pointer"
          title="مجلس VIP والمزايا"
        >
          <Crown className="w-4 h-4" />
          <span className="text-[8.5px] font-black leading-none mt-0.5 tabular-nums">
            V{vip.level}
          </span>
          {vipChestAvailable && (
            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#c93b33] border border-[#fde68a]" />
          )}
        </button>

        <button
          onClick={onOpenDaily}
          className="ros-quick-btn relative w-11 h-11 rounded-full flex flex-col items-center justify-center text-[#f7d98e] cursor-pointer"
          title="مكافآت الدخول اليومي"
        >
          <Calendar className="w-4 h-4" />
          <span className="text-[8.5px] font-bold leading-none mt-0.5">يومي</span>
          {dailyAvailable && (
            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#c93b33] border border-[#fde68a]" />
          )}
        </button>

        <button
          onClick={onOpenWheel}
          className="ros-quick-btn relative w-11 h-11 rounded-full flex flex-col items-center justify-center text-[#fbbf24] cursor-pointer"
          title="الأحداث وعجلة الحظ الملكية"
        >
          <Sparkles className="w-4 h-4" />
          <span className="text-[8.5px] font-bold leading-none mt-0.5">أحداث</span>
          {freeSpinAvailable && (
            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 rounded-full bg-[#c93b33] border border-[#fde68a]" />
          )}
        </button>

        <button
          onClick={onOpenAlliance}
          className="ros-quick-btn relative w-11 h-11 rounded-full flex flex-col items-center justify-center text-[#6ee7b7] cursor-pointer"
          title="تحالف أسود الشرق"
        >
          <Handshake className="w-4 h-4" />
          <span className="text-[8.5px] font-bold leading-none mt-0.5">تحالف</span>
          {allianceBadge > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#c93b33] border border-[#fde68a] text-[9px] font-bold text-white flex items-center justify-center tabular-nums">
              {allianceBadge}
            </span>
          )}
        </button>

        <button
          onClick={onOpenHeroes}
          className="ros-quick-btn relative w-11 h-11 rounded-full flex flex-col items-center justify-center text-[#fca5a5] cursor-pointer"
          title={`الجيش والأمراء (${formatNum(totalArmy)})`}
        >
          <Swords className="w-4 h-4" />
          <span className="text-[8px] font-bold leading-none mt-0.5 tabular-nums">
            {formatNum(totalArmy)}
          </span>
        </button>

        <button
          onClick={onOpenShieldBag}
          className="ros-quick-btn relative w-11 h-11 rounded-full flex flex-col items-center justify-center text-[#93c5fd] cursor-pointer"
          title={shieldActive ? 'درع السلام نشط' : 'الحقيبة وتفعيل درع السلام'}
        >
          <Shield className="w-4 h-4" />
          <span className="text-[8.5px] font-bold leading-none mt-0.5">
            {shieldActive ? 'محمي' : 'الدرع'}
          </span>
        </button>
      </div>

      {/* Right-side Camera Controls: Grid Toggle + Recenter + Zoom + Harvest All */}
      <div
        data-hud-control="true"
        className="absolute top-[66px] right-2.5 z-20 flex flex-col items-end gap-2"
      >
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowIsoGrid((v) => !v)}
            aria-label="إظهار أو إخفاء الشبكة الهندسية"
            title="عرض شبكة البناء الهندسية"
            className={`w-8 h-8 rounded-full flex items-center justify-center cursor-pointer shadow-lg border-2 transition-all ${
              showIsoGrid
                ? 'bg-[#e4b857] text-[#1c1308] border-[#fff0a8]'
                : 'ros-quick-btn text-[#d4a64a]'
            }`}
          >
            <Grid2x2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              const { w, h, minZ, maxZ } = sizeRef.current;
              targetCamRef.current = getSafeFitCamera(w, h, minZ, maxZ);
            }}
            aria-label="تمركز الكاميرا على العاصمة"
            title="إظهار المدينة كاملة"
            className="w-8 h-8 rounded-full ros-quick-btn flex items-center justify-center cursor-pointer text-[#f2cb72]"
          >
            <Compass className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => zoomStep(1.22)}
            aria-label="تكبير المدينة"
            className="w-8 h-8 rounded-full ros-quick-btn flex items-center justify-center cursor-pointer text-[#f7e7c4]"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => zoomStep(0.82)}
            aria-label="تصغير المدينة"
            className="w-8 h-8 rounded-full ros-quick-btn flex items-center justify-center cursor-pointer text-[#f7e7c4]"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
        </div>

        {totalUncollected >= 40 && (
          <button
            onClick={onHarvestAll}
            className="ros-emerald-gold-btn px-3 py-1.5 rounded-md text-[11px] font-black text-[#ecfdf5] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-xl animate-fade-in"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#fde68a]" />
            <span>جمع الكل ({formatNum(totalUncollected)})</span>
          </button>
        )}
      </div>
    </div>
  );
}
