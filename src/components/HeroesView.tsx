import { useState } from 'react';
import { Award, Crown, Shield, Sparkles, Star, Swords, Wind } from 'lucide-react';
import {
  GEAR_META,
  HERO_LIST,
  TROOP_CATEGORY_ART,
  TROOP_CATEGORY_NAMES,
  TROOP_LIST,
  getTroopArtForTier,
} from '../game/config';
import { getHeroVisualStyle, getTroopVisualStyle } from '../game/characterVisuals';
import {
  canAfford,
  formatNum,
  getHeroBonuses,
  getHeroGearCost,
  getHeroXpRequired,
  getTotalOwnedTroops,
} from '../game/engine';
import { GameState, HeroGear, HeroId, TroopCategory } from '../game/types';
import { ResourceGlyph } from './ResourceIcon';

interface HeroesViewProps {
  state: GameState;
  onUpgradeSkill: (heroId: HeroId, stat: 'atkPoints' | 'defPoints' | 'logPoints') => void;
  onPromoteHeroStar: (heroId: HeroId) => void;
  onUpgradeGear: (heroId: HeroId, slot: keyof HeroGear) => void;
}

export function HeroesView({
  state,
  onUpgradeSkill,
  onPromoteHeroStar,
  onUpgradeGear,
}: HeroesViewProps) {
  const totalArmy = getTotalOwnedTroops(state);
  const [galleryCat, setGalleryCat] = useState<TroopCategory>('infantry');

  const categorySummary = (['infantry', 'cavalry', 'archer', 'siege'] as TroopCategory[]).map(
    (cat) => {
      const units = TROOP_LIST.filter((t) => t.category === cat).sort((a, b) => a.tier - b.tier);
      const ready = units.reduce((sum, t) => sum + (state.troops[t.id] || 0), 0);
      const wounded = units.reduce((sum, t) => sum + (state.wounded[t.id] || 0), 0);
      const power = units.reduce((sum, t) => sum + (state.troops[t.id] || 0) * t.power, 0);
      const highestOwned = [...units].reverse().find((t) => (state.troops[t.id] || 0) > 0) ?? units[0];
      return {
        cat,
        ready,
        wounded,
        power,
        highestOwned,
        art: getTroopArtForTier(cat, highestOwned.tier),
      };
    }
  );

  return (
    <div className="w-full h-full overflow-y-auto pt-20 pb-24 px-4 sm:px-8 bg-[radial-gradient(circle_at_top,#2a1f14_0%,#120e0a_70%)]">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-end justify-between gap-4 flex-wrap border-b border-[#5a4326]/50 pb-4">
          <div>
            <h1 className="font-display font-bold text-3xl text-gold-gradient">الأمراء والجيش</h1>
            <p className="text-sm text-[#c2b08f] mt-1">
              قوِّ أمراء إمبراطوريتك بنقاط المهارة والعتاد ورفع النجوم، وتعرّف على تشكيلة قواتك.
            </p>
          </div>
          <div className="text-sm text-[#f3e7ce] tabular-nums">
            إجمالي الجيش: <span className="font-bold text-[#f2cb72]">{formatNum(totalArmy)}</span>
          </div>
        </div>

        {/* Heroes Cards Grid (6 Princes) */}
        <div className="flex items-center justify-between text-xs text-[#d4a64a]">
          <span>
            الأمراء المفتوحون:{' '}
            <span className="font-bold tabular-nums">
              {HERO_LIST.filter((h) => state.heroes[h.id].unlocked).length} / {HERO_LIST.length}
            </span>
          </span>
          <span className="text-[#c2b08f]">
            تُفتح جميع الأدوار بالتدريج مع ترقية القلعة حتى المستوى 12
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 items-stretch">
          {HERO_LIST.map((def) => {
            const hs = state.heroes[def.id];
            const bonus = getHeroBonuses(state, def.id);
            const xpReq = getHeroXpRequired(hs.level);
            const xpPct = Math.min(100, (hs.xp / Math.max(1, xpReq)) * 100);
            const starCost = hs.stars * 180;
            const busy = state.marches.some((m) => m.heroId === def.id);
            const hVis = getHeroVisualStyle(
              hs.level,
              hs.stars,
              hs.atkPoints,
              hs.defPoints,
              hs.logPoints,
              def.accentColor
            );

            return (
              <div
                key={def.id}
                style={
                  hs.unlocked
                    ? {
                        borderColor: hVis.frameColor,
                        boxShadow: hVis.glowShadow,
                      }
                    : undefined
                }
                className={`royal-panel rounded-2xl overflow-hidden flex flex-col border transition-all ${
                  !hs.unlocked ? 'opacity-75' : ''
                }`}
              >
                {/* Ornate Pharaonic Portrait Frame (adapts to level, stars, and dominant skill) */}
                <div className="relative h-64 overflow-hidden bg-[#17120d]">
                  {hs.unlocked && hVis.hasSolarHalo && (
                    <div
                      aria-hidden="true"
                      style={{
                        background: `radial-gradient(circle at 50% 26%, ${hVis.dominantColor}42 0%, transparent 62%)`,
                      }}
                      className="pointer-events-none absolute inset-0"
                    />
                  )}
                  <img
                    src={def.portrait}
                    alt={def.name}
                    referrerPolicy="no-referrer"
                    style={
                      hs.unlocked
                        ? { filter: hVis.imgFilter }
                        : undefined
                    }
                    className={`w-full h-full object-cover object-top transition-transform duration-300 hover:scale-105 ${
                      !hs.unlocked ? 'grayscale' : ''
                    } ${hs.unlocked && hVis.hasWingedAura ? 'scale-[1.03]' : ''}`}
                  />
                  {hs.unlocked && (
                    <div
                      aria-hidden="true"
                      style={{ background: hVis.overlayGradient }}
                      className="pointer-events-none absolute inset-0"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#1a140e] via-transparent to-black/35" />

                  {/* Specialty Unit Emblem */}
                  <div
                    title={`يتخصص في قيادة ${TROOP_CATEGORY_NAMES[def.specialty]}`}
                    className="absolute top-3 right-3 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#120e0a]/90 border border-[#d4a64a]/75"
                  >
                    <img
                      src={TROOP_CATEGORY_ART[def.specialty]}
                      alt={TROOP_CATEGORY_NAMES[def.specialty]}
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded object-cover object-top"
                    />
                    <span className="text-[11px] font-bold text-[#f2cb72]">
                      {TROOP_CATEGORY_NAMES[def.specialty]}
                    </span>
                  </div>

                  {/* Level & Dominant Skill Badge */}
                  {hs.unlocked && (
                    <div className="absolute top-3 left-3 flex flex-col items-start gap-1">
                      <span
                        style={{ borderColor: hVis.frameColor, color: hVis.frameColor }}
                        className="px-2 py-0.5 rounded bg-[#120e0a]/90 border text-[11px] font-bold tabular-nums flex items-center gap-1"
                      >
                        {hVis.hasRoyalCrest && <Crown className="w-3 h-3" />}
                        م{hs.level}
                      </span>
                      <span
                        style={{
                          borderColor: `${hVis.dominantColor}aa`,
                          color: hVis.dominantColor,
                        }}
                        className="px-1.5 py-0.5 rounded bg-[#120e0a]/90 border text-[9px] font-bold flex items-center gap-1"
                      >
                        <Sparkles className="w-2.5 h-2.5" />
                        {hVis.dominantLabel}
                      </span>
                    </div>
                  )}

                  <div className="absolute bottom-3 right-3 left-3 flex items-end justify-between gap-2">
                    <div>
                      <h2 className="font-display font-bold text-2xl text-[#fef3c7] drop-shadow">
                        {def.name}
                      </h2>
                      <div className="text-xs text-[#d4a64a]">
                        {def.title}
                        {hs.unlocked ? ` · ${hVis.rankTitle}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-0.5">
                      {Array.from({ length: 5 }).map((_, idx) => (
                        <Star
                          key={idx}
                          className={`w-3.5 h-3.5 ${
                            idx < hs.stars ? 'text-[#f2cb72] fill-[#f2cb72]' : 'text-[#5a4326]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Details */}
                <div className="p-4 flex-1 flex flex-col gap-3.5">
                  <div className="flex items-center justify-between text-xs text-[#c2b08f]">
                    <span>+12% قوة مع {TROOP_CATEGORY_NAMES[def.specialty]}</span>
                    {hs.unlocked ? (
                      <span className={`font-bold ${busy ? 'text-[#93c5fd]' : 'text-[#86efac]'}`}>
                        {busy ? 'في مهمة' : 'جاهز للقيادة'}
                      </span>
                    ) : (
                      <span className="text-[#f87171]">يتطلب قلعة م{def.unlockCitadelLevel}</span>
                    )}
                  </div>

                  {hs.unlocked && (
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#c2b08f] tabular-nums">
                        <span>الخبرة</span>
                        <span>
                          {hs.xp} / {xpReq}
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#120e0a] overflow-hidden border border-[#5a4326]/50">
                        <div
                          className="h-full bg-gradient-to-l from-[#f2cb72] to-[#b8842a]"
                          style={{ width: `${xpPct}%` }}
                        />
                      </div>
                    </div>
                  )}

                  <p className="text-xs text-[#c2b08f] leading-relaxed">{def.bio}</p>

                  {/* Stats */}
                  <div className="grid grid-cols-3 gap-2 pt-1 text-center text-xs tabular-nums">
                    <div className="p-2 rounded-lg bg-[#140f0a] border border-[#5a4326]/40">
                      <Swords className="w-3.5 h-3.5 text-[#fca5a5] mx-auto mb-1" />
                      <div className="text-[#f3e7ce] font-bold">+{Math.round(bonus.atk)}%</div>
                      <div className="text-[10px] text-[#c2b08f]">هجوم</div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#140f0a] border border-[#5a4326]/40">
                      <Shield className="w-3.5 h-3.5 text-[#93c5fd] mx-auto mb-1" />
                      <div className="text-[#f3e7ce] font-bold">+{Math.round(bonus.def)}%</div>
                      <div className="text-[10px] text-[#c2b08f]">دفاع</div>
                    </div>
                    <div className="p-2 rounded-lg bg-[#140f0a] border border-[#5a4326]/40">
                      <Wind className="w-3.5 h-3.5 text-[#86efac] mx-auto mb-1" />
                      <div className="text-[#f3e7ce] font-bold">+{Math.round(bonus.march)}%</div>
                      <div className="text-[10px] text-[#c2b08f]">سرعة</div>
                    </div>
                  </div>

                  {/* Skill point & Gear upgrades */}
                  {hs.unlocked && (
                    <div className="mt-auto space-y-2.5 pt-2 border-t border-[#5a4326]/40">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[#d4a64a] font-semibold flex items-center gap-1">
                          <Award className="w-3.5 h-3.5" />
                          نقاط المهارة المتاحة
                        </span>
                        <span className="font-bold text-[#f7e7c4] tabular-nums">
                          {hs.skillPoints}
                        </span>
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        <button
                          disabled={hs.skillPoints <= 0}
                          onClick={() => onUpgradeSkill(def.id, 'atkPoints')}
                          className="royal-btn-secondary py-1.5 rounded text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          + هجوم
                        </button>
                        <button
                          disabled={hs.skillPoints <= 0}
                          onClick={() => onUpgradeSkill(def.id, 'defPoints')}
                          className="royal-btn-secondary py-1.5 rounded text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          + دفاع
                        </button>
                        <button
                          disabled={hs.skillPoints <= 0}
                          onClick={() => onUpgradeSkill(def.id, 'logPoints')}
                          className="royal-btn-secondary py-1.5 rounded text-[11px] font-semibold disabled:opacity-40 cursor-pointer"
                        >
                          + سرعة
                        </button>
                      </div>

                      {hs.stars < 5 && (
                        <button
                          disabled={state.resources.gold < starCost}
                          onClick={() => onPromoteHeroStar(def.id)}
                          className="royal-btn-primary w-full py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>ترقية نجمة</span>
                          <span className="mx-1">·</span>
                          <ResourceGlyph type="gold" className="w-3.5 h-3.5" />
                          <span className="tabular-nums">{starCost}</span>
                        </button>
                      )}

                      {/* Rich Hero Gear Slots */}
                      <div className="pt-2 border-t border-[#5a4326]/35 space-y-2">
                        <div className="text-[11px] font-bold text-[#d4a64a]">العتاد الفرعوني (حديد وذهب)</div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['weapon', 'armor', 'mount'] as (keyof HeroGear)[]).map((slot) => {
                            const gearLvl = hs.gear?.[slot] ?? 1;
                            const gCost = getHeroGearCost(slot, gearLvl);
                            const canUp = gearLvl < 10 && canAfford(state.resources, gCost);
                            return (
                              <button
                                key={slot}
                                disabled={!canUp}
                                onClick={() => onUpgradeGear(def.id, slot)}
                                className="p-2 rounded-lg bg-[#140f0a] border border-[#5a4326]/55 hover:border-[#f2cb72] text-[10px] flex flex-col items-center gap-0.5 cursor-pointer disabled:opacity-45"
                              >
                                <span className="font-bold text-[#f3e7ce] truncate w-full text-center">
                                  {GEAR_META[slot].name.split(' ')[0]}
                                </span>
                                <span className="text-[#f2cb72] font-bold tabular-nums">م{gearLvl}</span>
                                <span className="text-[9px] text-[#86efac]">
                                  {GEAR_META[slot].bonusLabel}
                                </span>
                                <span className="text-[9px] text-[#c2b08f] tabular-nums">
                                  {gearLvl >= 10 ? 'أقصى' : `${gCost.iron}ح/${gCost.gold}ذ`}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Visual Army Corps Showcase & Counter Triangle */}
        <div className="space-y-4">
          <div className="flex items-end justify-between gap-3 flex-wrap">
            <h2 className="font-display font-bold text-2xl text-[#f7e7c4]">
              فيالق الجيش ومثلث التفوق
            </h2>
            <div className="text-xs text-[#d4a64a]">
              المشاة يهزمون الفرسان · الفرسان يهزمون الرماة · الرماة يهزمون المشاة · الحصار يدمر الأسوار
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {categorySummary.map((item) => {
              const tVis = getTroopVisualStyle(item.cat, item.highestOwned.tier);
              return (
                <button
                  type="button"
                  key={item.cat}
                  onClick={() => setGalleryCat(item.cat)}
                  style={{
                    borderColor: galleryCat === item.cat ? tVis.frameColor : undefined,
                    boxShadow: galleryCat === item.cat ? `0 0 18px ${tVis.auraRgba}` : undefined,
                  }}
                  className="royal-panel rounded-2xl overflow-hidden flex flex-col text-right border transition-all cursor-pointer"
                >
                  <div className="relative h-32 bg-[#120e0a] overflow-hidden">
                    <img
                      src={item.art}
                      alt={TROOP_CATEGORY_NAMES[item.cat]}
                      referrerPolicy="no-referrer"
                      style={{ filter: tVis.imgFilter }}
                      className="w-full h-full object-cover object-top"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#1a140e] via-transparent to-black/25" />
                    <span
                      style={{
                        backgroundColor: tVis.badgeBg,
                        borderColor: tVis.badgeBorder,
                        color: tVis.badgeText,
                      }}
                      className="absolute top-2 right-2 px-1.5 py-0.5 rounded border text-[10px] font-bold tabular-nums"
                    >
                      أعلى: م{item.highestOwned.tier}
                    </span>
                    <div className="absolute bottom-2 right-3 text-base font-display font-bold text-[#fef3c7] drop-shadow">
                      {TROOP_CATEGORY_NAMES[item.cat]}
                    </div>
                  </div>
                  <div className="p-3 text-xs space-y-1 tabular-nums w-full">
                    <div className="text-[10px] text-[#d4a64a] truncate">
                      {item.highestOwned.name}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#c2b08f]">جاهز بالقلعة</span>
                      <span className="font-bold text-[#86efac]">{formatNum(item.ready)}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[#c2b08f]">قوة الفيلق</span>
                      <span className="font-bold text-[#f2cb72]">{formatNum(item.power)}</span>
                    </div>
                    {item.wounded > 0 && (
                      <div className="flex items-center justify-between">
                        <span className="text-[#fca5a5]">جرحى</span>
                        <span className="font-bold text-[#fca5a5]">{formatNum(item.wounded)}</span>
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* 12-Tier Pharaonic Soldier Evolution Gallery */}
          <div className="royal-panel rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h3 className="font-display font-bold text-lg text-[#f7e7c4]">
                رتب ومظاهر {TROOP_CATEGORY_NAMES[galleryCat]} (م1 – م12)
              </h3>
              <div className="flex items-center gap-1.5 flex-wrap">
                {(['infantry', 'cavalry', 'archer', 'siege'] as TroopCategory[]).map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setGalleryCat(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      galleryCat === cat
                        ? 'bg-[#d4a64a] border-[#f2cb72] text-[#1c1308]'
                        : 'bg-[#140f0a] border-[#5a4326]/55 text-[#c2b08f] hover:text-[#f3e7ce]'
                    }`}
                  >
                    {TROOP_CATEGORY_NAMES[cat]}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
              {TROOP_LIST.filter((t) => t.category === galleryCat)
                .sort((a, b) => a.tier - b.tier)
                .map((t) => {
                  const tVis = getTroopVisualStyle(t.category, t.tier);
                  const owned = state.troops[t.id] || 0;
                  return (
                    <div
                      key={t.id}
                      style={{
                        borderColor: `${tVis.frameColor}aa`,
                        boxShadow: tVis.hasGlow ? `0 0 12px ${tVis.auraRgba}` : undefined,
                      }}
                      className="rounded-xl bg-[#140f0a] border overflow-hidden flex flex-col"
                    >
                      <div className="relative h-24 overflow-hidden bg-[#0e0a07]">
                        {tVis.hasSunHalo && (
                          <div
                            aria-hidden="true"
                            style={{
                              background: `radial-gradient(circle at 50% 35%, ${tVis.auraRgba} 0%, transparent 70%)`,
                            }}
                            className="pointer-events-none absolute inset-0"
                          />
                        )}
                        <img
                          src={getTroopArtForTier(t.category, t.tier)}
                          alt={t.name}
                          referrerPolicy="no-referrer"
                          style={{
                            filter: tVis.imgFilter,
                            transform: `scale(${tVis.scale})`,
                          }}
                          className="w-full h-full object-cover object-[50%_18%]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#140f0a] via-transparent to-black/25" />
                        <span
                          style={{
                            backgroundColor: tVis.badgeBg,
                            borderColor: tVis.badgeBorder,
                            color: tVis.badgeText,
                          }}
                          className="absolute top-1 right-1 px-1.5 py-0.5 rounded border text-[9px] font-bold tabular-nums flex items-center gap-0.5"
                        >
                          {tVis.hasCrown && <Crown className="w-2.5 h-2.5" />}
                          م{t.tier}
                        </span>
                      </div>
                      <div className="p-2 space-y-0.5 text-[10px]">
                        <div className="font-bold text-[#f3e7ce] truncate">{t.name}</div>
                        <div style={{ color: tVis.frameColor }} className="text-[9px] truncate">
                          {tVis.weaponLabel}
                        </div>
                        <div className="text-[9px] text-[#93c5fd] truncate">{tVis.armorLabel}</div>
                        <div className="text-[#c2b08f] tabular-nums">
                          قوة {t.power} · لديك {formatNum(owned)}
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
