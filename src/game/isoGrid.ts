import { BuildingId } from './types';

/**
 * Single source of truth for the Ancient Egyptian Royal Capital Isometric Grid.
 * Stage dimensions match the 16:9 panoramic backdrop (1376x768 upscaled to 1920x1080).
 */
export const WORLD_W = 1920;
export const WORLD_H = 1080;

/** Center of the hexagonal Nile lotus reflecting pool plaza (0..100%). */
export const ISO_ORIGIN_PCT = { x: 48.5, y: 41.0 };
export const ISO_TILE_W = 128;
export const ISO_TILE_H = 62; // Isometric projection ratio matching expanded backdrop

export type CityDistrict = 'core' | 'admin' | 'military' | 'economy' | 'defense';

export interface CityPlotDef {
  id: BuildingId;
  /** Logical isometric grid coordinates relative to the central lotus pool (0, 0). */
  grid: { col: number; row: number };
  /** Functional urban district zone. */
  district: CityDistrict;
  /** Exact calibrated foundation diamond center on the backdrop (percentage 0..100). */
  pos: { x: number; y: number };
  /** Visual anchor mode: 'sprite' mounts a cutout 3D isometric building; 'landmark' binds to built-in architecture. */
  mode: 'sprite' | 'landmark';
  /** Base rendered square size (px on the 1920x1080 stage) for tier 1 sprites. */
  baseSize: number;
  /** Percentage of sprite height where the geometric center of its stone diamond base sits. */
  anchorOffsetPct: number;
  /** Percentage of sprite height where the bottommost visible base vertex ends (for tight nameplate placement). */
  botPct?: number;
  /** Shadow footprint width & height (px) flush beneath the stone base. */
  shadow: { w: number; h: number };
  /** Explicit painter's z-index layer so front objects always occlude back objects accurately. */
  layerDepth: number;
  /** Optional warm color-matching CSS filter to unify sun direction & sandstone palette. */
  toneFilter?: string;
}

export const DISTRICT_LABELS: Record<CityDistrict, string> = {
  core: 'الحرم الملكي',
  admin: 'الحي الإداري والعلمي',
  military: 'الحي العسكري',
  economy: 'القطاع الاقتصادي والزراعي',
  defense: 'التحصينات والأسوار',
};

/**
 * Calibrated open-plaza plot map for `pharaoh_city_clean_v5_1797934576043.jpg` (16:9 -> 1920x1080):
 * - Zero empty plot boxes or raised square walls anywhere inside the city.
 * - Steep 35° isometric camera matching classic kingdom-builder layout.
 * - Built-in Royal Palace Terrace -> Citadel
 * - Built-in Front Pylon Gatehouse (above sphinx avenue) -> Royal Wall
 * - Built-in Front-Right Gate Corner Bastion -> Watchtower
 * - Every inner building centered cleanly on wide open smooth cream-limestone plazas
 *   separated by clean straight diagonal avenues, palm strips, and turquoise canals.
 */
export const CITY_PLOTS: Record<BuildingId, CityPlotDef> = {
  citadel: {
    id: 'citadel',
    grid: { col: 0, row: -3.6 },
    district: 'core',
    pos: { x: 62.8, y: 22.0 },
    mode: 'landmark',
    baseSize: 280,
    anchorOffsetPct: 50,
    shadow: { w: 280, h: 64 },
    layerDepth: 20,
  },
  gold_mine: {
    id: 'gold_mine',
    grid: { col: -6.5, row: -3 },
    district: 'economy',
    pos: { x: 9.5, y: 20.5 },
    mode: 'sprite',
    baseSize: 102,
    anchorOffsetPct: 74,
    botPct: 96,
    shadow: { w: 88, h: 24 },
    layerDepth: 15,
    toneFilter: 'brightness(1.04) contrast(1.02) saturate(0.96)',
  },
  iron_mine: {
    id: 'iron_mine',
    grid: { col: 5.5, row: -3 },
    district: 'economy',
    pos: { x: 89.6, y: 22.0 },
    mode: 'sprite',
    baseSize: 102,
    anchorOffsetPct: 71,
    botPct: 90,
    shadow: { w: 86, h: 24 },
    layerDepth: 17,
    toneFilter: 'brightness(1.04) contrast(1.02) saturate(0.94)',
  },
  embassy: {
    id: 'embassy',
    grid: { col: -3, row: -1.8 },
    district: 'admin',
    pos: { x: 36.0, y: 34.2 },
    mode: 'sprite',
    baseSize: 102,
    anchorOffsetPct: 69,
    botPct: 90,
    shadow: { w: 86, h: 22 },
    layerDepth: 32,
    toneFilter: 'brightness(1.05) contrast(1.02) saturate(0.96)',
  },
  hospital: {
    id: 'hospital',
    grid: { col: -4, row: -0.4 },
    district: 'admin',
    pos: { x: 27.0, y: 34.5 },
    mode: 'sprite',
    baseSize: 104,
    anchorOffsetPct: 68,
    botPct: 90,
    shadow: { w: 88, h: 22 },
    layerDepth: 33,
    toneFilter: 'brightness(1.05) contrast(1.01) saturate(0.95)',
  },
  academy: {
    id: 'academy',
    grid: { col: 1.8, row: 0.4 },
    district: 'admin',
    pos: { x: 78.2, y: 42.2 },
    mode: 'sprite',
    baseSize: 110,
    anchorOffsetPct: 75,
    botPct: 95,
    shadow: { w: 94, h: 24 },
    layerDepth: 42,
    toneFilter: 'brightness(1.05) contrast(1.03) saturate(0.97)',
  },
  warehouse: {
    id: 'warehouse',
    grid: { col: 4, row: -0.4 },
    district: 'economy',
    pos: { x: 88.0, y: 49.0 },
    mode: 'sprite',
    baseSize: 106,
    anchorOffsetPct: 73,
    botPct: 93,
    shadow: { w: 88, h: 22 },
    layerDepth: 49,
    toneFilter: 'brightness(1.05) contrast(1.02) saturate(0.95)',
  },
  barracks: {
    id: 'barracks',
    grid: { col: -4.2, row: 1.2 },
    district: 'military',
    pos: { x: 13.2, y: 48.0 },
    mode: 'sprite',
    baseSize: 112,
    anchorOffsetPct: 67,
    botPct: 88,
    shadow: { w: 94, h: 24 },
    layerDepth: 48,
    toneFilter: 'brightness(1.05) contrast(1.02) saturate(0.96)',
  },
  siege: {
    id: 'siege',
    grid: { col: -2, row: 1.8 },
    district: 'military',
    pos: { x: 21.5, y: 53.5 },
    mode: 'sprite',
    baseSize: 104,
    anchorOffsetPct: 74,
    botPct: 95,
    shadow: { w: 86, h: 22 },
    layerDepth: 54,
    toneFilter: 'brightness(1.05) contrast(1.02) saturate(0.96)',
  },
  archery: {
    id: 'archery',
    grid: { col: 1.4, row: 2.6 },
    district: 'military',
    pos: { x: 61.8, y: 57.6 },
    mode: 'sprite',
    baseSize: 106,
    anchorOffsetPct: 70,
    botPct: 91,
    shadow: { w: 88, h: 22 },
    layerDepth: 58,
    toneFilter: 'brightness(1.05) contrast(1.02) saturate(0.96)',
  },
  stables: {
    id: 'stables',
    grid: { col: 3.1, row: 3.3 },
    district: 'military',
    pos: { x: 75.2, y: 67.5 },
    mode: 'sprite',
    baseSize: 112,
    anchorOffsetPct: 68,
    botPct: 89,
    shadow: { w: 92, h: 24 },
    layerDepth: 67,
    toneFilter: 'brightness(1.05) contrast(1.02) saturate(0.96)',
  },
  wall: {
    id: 'wall',
    grid: { col: -1.6, row: 4.5 },
    district: 'defense',
    pos: { x: 49.3, y: 66.5 },
    mode: 'landmark',
    baseSize: 280,
    anchorOffsetPct: 50,
    shadow: { w: 260, h: 44 },
    layerDepth: 68,
  },
  watchtower: {
    id: 'watchtower',
    grid: { col: 4.2, row: 4.8 },
    district: 'defense',
    // Exact center of the crenellated corner bastion rooftop parapet
    pos: { x: 63.75, y: 67.5 },
    mode: 'landmark',
    baseSize: 120,
    anchorOffsetPct: 50,
    shadow: { w: 90, h: 24 },
    layerDepth: 72,
  },
  sawmill: {
    id: 'sawmill',
    grid: { col: 2.2, row: 6.4 },
    district: 'economy',
    pos: { x: 93.2, y: 72.2 },
    mode: 'sprite',
    baseSize: 102,
    anchorOffsetPct: 68,
    botPct: 89,
    shadow: { w: 86, h: 22 },
    layerDepth: 74,
    toneFilter: 'brightness(1.04) contrast(1.02)',
  },
  farm: {
    id: 'farm',
    grid: { col: -6.5, row: 4.6 },
    district: 'economy',
    pos: { x: 8.8, y: 93.8 },
    mode: 'sprite',
    baseSize: 110,
    anchorOffsetPct: 71,
    botPct: 92,
    shadow: { w: 92, h: 24 },
    layerDepth: 94,
    toneFilter: 'brightness(1.04) saturate(1.02)',
  },
};

/** Converts logical isometric grid coordinates (col, row) to stage pixel coordinates. */
export function isoToWorldPx(col: number, row: number): { x: number; y: number } {
  const ox = (ISO_ORIGIN_PCT.x / 100) * WORLD_W;
  const oy = (ISO_ORIGIN_PCT.y / 100) * WORLD_H;
  return {
    x: ox + (col - row) * (ISO_TILE_W / 2),
    y: oy + (col + row) * (ISO_TILE_H / 2),
  };
}

/** Projects a stage percentage point (0..100%) to viewport screen coordinates (px). */
export function worldPctToScreenPx(
  px: number,
  py: number,
  cam: { x: number; y: number; z: number }
): { x: number; y: number } {
  return {
    x: cam.x + (px / 100) * WORLD_W * cam.z,
    y: cam.y + (py / 100) * WORLD_H * cam.z,
  };
}
