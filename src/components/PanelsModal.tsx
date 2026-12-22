import { useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Package,
  ScrollText,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { HEROES, ITEMS, ITEM_LIST, QUESTS, TECH_LIST, TROOPS } from '../game/config';
import {
  canAfford,
  formatDuration,
  formatNum,
  getInstantGoldCost,
  getTechUpgradeCost,
  getTechUpgradeTimeSec,
  getTotalTroopsInMap,
  isFreeFinishEligible,
} from '../game/engine';
import { GameState, ItemId, TechBranch, TechId } from '../game/types';
import { ResourceGlyph } from './ResourceIcon';

interface ResearchViewProps {
  state: GameState;
  now: number;
  onStartResearch: (techId: TechId) => void;
  onInstantFinishResearch: () => void;
  onFreeFinishResearch: () => void;
  onUseSpeedup: (target: 'upgrade' | 'research' | 'heal' | 'train') => void;
}

export function ResearchView({
  state,
  now,
  onStartResearch,
  onInstantFinishResearch,
  onFreeFinishResearch,
  onUseSpeedup,
}: ResearchViewProps) {
  const [branch, setBranch] = useState<TechBranch>('military');
  const academyLvl = state.buildings.academy.level;
  const hasSpeedup =
    state.items.speed_10s > 0 || state.items.speed_30s > 0 || state.items.speed_2m > 0;

  return (
    <div className="w-full h-full overflow-y-auto pt-20 pb-24 px-4 sm:px-8 bg-[radial-gradient(circle_at_top,#1f232c_0%,#120e0a_70%)]">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-end justify-between gap-4 flex-wrap border-b border-[#5a4326]/50 pb-4">
          <div>
            <h1 className="font-display font-bold text-3xl text-gold-gradient flex items-center gap-2.5">
              <BookOpen className="w-7 h-7 text-[#f2cb72]" />
              أكاديمية التقنيات
            </h1>
            <p className="text-sm text-[#c2b08f] mt-1">
              مستوى الأكاديمية الحالي: {academyLvl} · طوّر العلوم لمضاعفة قوة اقتصادك وجيشك.
            </p>
          </div>
        </div>

        {state.researchQueue && (
          <div className="royal-panel rounded-xl p-4 flex items-center justify-between gap-4 flex-wrap">
            <div className="space-y-1">
              <div className="text-sm font-bold text-[#bfdbfe]">
                بحث نشط: {TECH_LIST.find((t) => t.id === state.researchQueue?.techId)?.name} (المستوى{' '}
                {state.researchQueue.targetLevel})
              </div>
              <div className="text-xs text-[#f2cb72] tabular-nums">
                متبقي: {formatDuration(state.researchQueue.endsAt - now)}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isFreeFinishEligible(state, state.researchQueue.endsAt - now) ? (
                <button
                  onClick={onFreeFinishResearch}
                  className="royal-btn-free px-4 py-2 rounded-lg text-xs font-bold cursor-pointer"
                >
                  إنهاء مجاني!
                </button>
              ) : (
                <>
                  {hasSpeedup && (
                    <button
                      onClick={() => onUseSpeedup('research')}
                      className="royal-btn-secondary px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Zap className="w-3.5 h-3.5 text-[#f2cb72]" />
                      تسريع
                    </button>
                  )}
                  <button
                    onClick={onInstantFinishResearch}
                    disabled={
                      state.resources.gold < getInstantGoldCost(state.researchQueue.endsAt - now)
                    }
                    className="royal-btn-primary px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    إنهاء فوري ({getInstantGoldCost(state.researchQueue.endsAt - now)})
                  </button>
                </>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center gap-1 p-1 bg-[#17120d] rounded-xl border border-[#5a4326]/60 max-w-md">
          {(
            [
              ['military', 'علوم الحرب'],
              ['economy', 'علوم الاقتصاد'],
              ['defense', 'علوم الدفاع'],
            ] as [TechBranch, string][]
          ).map(([br, label]) => (
            <button
              key={br}
              onClick={() => setBranch(br)}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                branch === br
                  ? 'bg-[#d4a64a] text-[#1c1308]'
                  : 'text-[#c2b08f] hover:text-[#f3e7ce]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {TECH_LIST.filter((t) => t.branch === branch).map((tech) => {
            const lvl = state.techs[tech.id] || 0;
            const cost = getTechUpgradeCost(tech.id, lvl);
            const timeSec = getTechUpgradeTimeSec(tech.id, lvl, state.vipPoints || 0);
            const locked = academyLvl < tech.reqAcademyLevel;
            const maxxed = lvl >= tech.maxLevel;
            const canDo = !locked && !maxxed && !state.researchQueue && canAfford(state.resources, cost);

            return (
              <div key={tech.id} className="royal-panel rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#f7e7c4]">{tech.name}</h3>
                    <div className="text-xs text-[#d4a64a] mt-0.5">{tech.bonusPerLevel}</div>
                  </div>
                  <span className="text-xs font-bold text-[#c2b08f] tabular-nums">
                    {lvl}/{tech.maxLevel}
                  </span>
                </div>
                <p className="text-xs text-[#c2b08f] leading-relaxed">{tech.desc}</p>
                {!maxxed && (
                  <div className="flex flex-wrap gap-3 text-xs tabular-nums">
                    {(['food', 'wood', 'iron', 'gold'] as const).map((k) => (
                      <span
                        key={k}
                        className={`flex items-center gap-1 ${
                          state.resources[k] >= cost[k] ? 'text-[#f3e7ce]' : 'text-[#f87171]'
                        }`}
                      >
                        <ResourceGlyph type={k} className="w-3.5 h-3.5" />
                        {formatNum(cost[k])}
                      </span>
                    ))}
                  </div>
                )}
                <div className="mt-auto pt-2 flex items-center justify-between gap-2 border-t border-[#5a4326]/40">
                  <span className="text-[11px] text-[#c2b08f] tabular-nums">
                    {locked
                      ? `يتطلب أكاديمية م${tech.reqAcademyLevel}`
                      : maxxed
                      ? 'تم الإتقان الكامل'
                      : `الزمن: ${formatDuration(timeSec * 1000)}`}
                  </span>
                  <button
                    onClick={() => onStartResearch(tech.id)}
                    disabled={!canDo}
                    className="royal-btn-primary px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    {maxxed ? 'مكتمل' : 'بدء البحث'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface QuestsViewProps {
  state: GameState;
  onClaimQuest: (questId: string) => void;
}

export function QuestsView({ state, onClaimQuest }: QuestsViewProps) {
  return (
    <div className="w-full h-full overflow-y-auto pt-20 pb-24 px-4 sm:px-8 bg-[radial-gradient(circle_at_top,#2a2113_0%,#120e0a_70%)]">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="border-b border-[#5a4326]/50 pb-4">
          <h1 className="font-display font-bold text-3xl text-gold-gradient flex items-center gap-2.5">
            <Trophy className="w-7 h-7 text-[#f2cb72]" />
            مهام السلطان
          </h1>
          <p className="text-sm text-[#c2b08f] mt-1">
            أنجز المهام لتسريع توسع قلعتك وكسب الذهب ولفائف التسريع.
          </p>
        </div>

        <div className="space-y-3">
          {QUESTS.map((q) => {
            const prog = q.check(state);
            const done = prog.current >= prog.target;
            const claimed = state.claimedQuests.includes(q.id);
            const pct = Math.min(100, (prog.current / Math.max(1, prog.target)) * 100);

            return (
              <div
                key={q.id}
                className={`royal-panel rounded-xl p-4 flex items-center justify-between gap-4 flex-wrap ${
                  claimed ? 'opacity-60' : ''
                }`}
              >
                <div className="flex-1 min-w-[220px] space-y-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-base text-[#f7e7c4]">{q.title}</span>
                    <span className="text-[11px] text-[#d4a64a]">
                      {q.category === 'main' ? 'رئيسية' : 'يومية'}
                    </span>
                  </div>
                  <p className="text-xs text-[#c2b08f]">{q.desc}</p>
                  <div className="flex items-center gap-3">
                    <div className="flex-1 max-w-xs h-2 rounded-full bg-[#120e0a] overflow-hidden border border-[#5a4326]/50">
                      <div
                        className={`h-full ${done ? 'bg-[#68d391]' : 'bg-[#d4a64a]'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-bold text-[#f3e7ce] tabular-nums">
                      {formatNum(Math.min(prog.current, prog.target))} / {formatNum(prog.target)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#d4a64a] tabular-nums">
                    <span>المكافأة:</span>
                    {(['food', 'wood', 'iron', 'gold'] as const).map((k) =>
                      q.rewardResources[k] > 0 ? (
                        <span key={k} className="flex items-center gap-1 text-[#f3e7ce]">
                          <ResourceGlyph type={k} className="w-3 h-3" />
                          {formatNum(q.rewardResources[k])}
                        </span>
                      ) : null
                    )}
                    {q.rewardItems &&
                      Object.entries(q.rewardItems).map(([id, cnt]) => (
                        <span key={id} className="text-[#93c5fd]">
                          + {cnt} {ITEMS[id as ItemId].name}
                        </span>
                      ))}
                  </div>
                </div>

                <div className="shrink-0">
                  {claimed ? (
                    <span className="flex items-center gap-1 text-xs font-bold text-[#68d391]">
                      <CheckCircle2 className="w-4 h-4" />
                      تم الاستلام
                    </span>
                  ) : (
                    <button
                      disabled={!done}
                      onClick={() => onClaimQuest(q.id)}
                      className="royal-btn-primary px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      استلام الجائزة
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface ReportsViewProps {
  state: GameState;
  onMarkAllRead: () => void;
}

export function ReportsView({ state, onMarkAllRead }: ReportsViewProps) {
  return (
    <div className="w-full h-full overflow-y-auto pt-20 pb-24 px-4 sm:px-8 bg-[radial-gradient(circle_at_top,#2a1914_0%,#120e0a_70%)]">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-end justify-between gap-4 flex-wrap border-b border-[#5a4326]/50 pb-4">
          <div>
            <h1 className="font-display font-bold text-3xl text-gold-gradient flex items-center gap-2.5">
              <ScrollText className="w-7 h-7 text-[#f2cb72]" />
              تقارير المعارك والجمع
            </h1>
            <p className="text-sm text-[#c2b08f] mt-1">
              سجل مفصل لجميع حملاتك العسكرية وخسائر الأعداء والغنائم.
            </p>
          </div>
          {state.reports.some((r) => !r.read) && (
            <button
              onClick={onMarkAllRead}
              className="royal-btn-secondary px-3.5 py-2 rounded-lg text-xs font-bold cursor-pointer"
            >
              تحديد الكل كمقروء
            </button>
          )}
        </div>

        {state.reports.length === 0 ? (
          <div className="royal-panel rounded-2xl p-10 text-center space-y-2">
            <ScrollText className="w-10 h-10 text-[#5a4326] mx-auto" />
            <div className="text-base font-bold text-[#f3e7ce]">لا توجد تقارير بعد</div>
            <p className="text-xs text-[#c2b08f]">
              افتح خريطة المملكة وأرسل جيشك لمهاجمة الوحوش أو جمع الموارد لتظهر تقاريرك هنا.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {state.reports.map((rep) => {
              const totalAtk = getTotalTroopsInMap(rep.attackerInitial);
              const totalLost = getTotalTroopsInMap(rep.attackerLost);
              const totalWounded = getTotalTroopsInMap(rep.attackerWounded);
              const totalDef = getTotalTroopsInMap(rep.defenderInitial);
              const totalDefLost = getTotalTroopsInMap(rep.defenderLost);
              const heroName = rep.heroId ? HEROES[rep.heroId].name : null;

              return (
                <div key={rep.id} className="royal-panel rounded-2xl p-4 sm:p-5 space-y-3">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-sm font-bold ${
                            rep.targetType === 'SCOUT'
                              ? 'text-[#38bdf8]'
                              : rep.victory
                              ? 'text-[#68d391]'
                              : 'text-[#f87171]'
                          }`}
                        >
                          {rep.targetType === 'SCOUT'
                            ? 'تقرير تجسس'
                            : rep.targetType === 'GATHER'
                            ? 'تقرير جمع'
                            : rep.victory
                            ? 'نصر مبين'
                            : 'هزيمة'}
                        </span>
                        <span className="text-[#5a4326]" aria-hidden="true">
                          ·
                        </span>
                        <h3 className="text-base font-bold text-[#f7e7c4]">{rep.title}</h3>
                      </div>
                      <p className="text-xs text-[#c2b08f] mt-1">{rep.summary}</p>
                    </div>
                    <span className="text-[11px] text-[#c2b08f] tabular-nums">
                      {new Date(rep.timestamp).toLocaleTimeString('ar-EG', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  {rep.targetType === 'SCOUT' ? (
                    <div className="p-3 rounded-xl bg-[#0e1820]/80 border border-[#38bdf8]/40 text-xs space-y-1.5 tabular-nums">
                      <div className="font-bold text-[#7dd3fc]">
                        معلومات الحامية ({rep.targetName})
                      </div>
                      {totalDef > 0 ? (
                        <>
                          <div className="text-[#e0f2fe]">إجمالي القوات: {formatNum(totalDef)}</div>
                          <div className="text-[#bae6fd] flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                            {Object.entries(rep.defenderInitial).map(([tid, cnt]) => (
                              <span key={tid}>
                                {TROOPS[tid as keyof typeof TROOPS].name}: {cnt}
                              </span>
                            ))}
                          </div>
                        </>
                      ) : (
                        <div className="text-[#bae6fd]">لا توجد حامية عسكرية ظاهرة في الموقع.</div>
                      )}
                    </div>
                  ) : (
                    rep.targetType !== 'GATHER' && (
                      <div className="grid grid-cols-2 gap-3 text-xs tabular-nums">
                        <div className="p-3 rounded-xl bg-[#140f0a] border border-[#5a4326]/40 space-y-1">
                          <div className="font-bold text-[#f2cb72]">
                            جيشك {heroName ? `(${heroName})` : ''}
                          </div>
                          <div className="text-[#f3e7ce]">المرسل: {formatNum(totalAtk)}</div>
                          <div className="text-[#fca5a5]">الجرحى: {formatNum(totalWounded)}</div>
                          <div className="text-[#ef4444]">الخسائر: {formatNum(totalLost)}</div>
                        </div>
                        <div className="p-3 rounded-xl bg-[#140f0a] border border-[#5a4326]/40 space-y-1">
                          <div className="font-bold text-[#fca5a5]">العدو ({rep.targetName})</div>
                          <div className="text-[#f3e7ce]">الحامية: {formatNum(totalDef)}</div>
                          <div className="text-[#86efac]">قتلى العدو: {formatNum(totalDefLost)}</div>
                          <div className="text-[#d4a64a]">خبرة القائد: +{rep.xpGained}</div>
                        </div>
                      </div>
                    )
                  )}

                  {rep.targetType !== 'GATHER' &&
                    rep.targetType !== 'SCOUT' &&
                    Object.keys(rep.attackerInitial).length > 0 && (
                      <div className="text-[11px] text-[#c2b08f] flex flex-wrap gap-x-3 gap-y-1">
                        {Object.entries(rep.attackerInitial).map(([tid, cnt]) => (
                          <span key={tid} className="tabular-nums">
                            {TROOPS[tid as keyof typeof TROOPS].name}: {cnt}
                          </span>
                        ))}
                      </div>
                    )}

                  {rep.targetType !== 'SCOUT' && (
                    <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#5a4326]/40 text-xs tabular-nums">
                      <span className="text-[#d4a64a] font-bold">الغنائم:</span>
                      {(['food', 'wood', 'iron', 'gold'] as const).map((k) =>
                        rep.loot[k] > 0 ? (
                          <span key={k} className="flex items-center gap-1 text-[#f3e7ce]">
                            <ResourceGlyph type={k} className="w-3.5 h-3.5" />
                            +{formatNum(rep.loot[k])}
                          </span>
                        ) : null
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

interface BagViewProps {
  state: GameState;
  freeSpinAvailable: boolean;
  onUseItem: (id: ItemId) => void;
  onBuyItem: (id: ItemId) => void;
  onOpenWheel: () => void;
}

export function BagView({
  state,
  freeSpinAvailable,
  onUseItem,
  onBuyItem,
  onOpenWheel,
}: BagViewProps) {
  return (
    <div className="w-full h-full overflow-y-auto pt-20 pb-24 px-4 sm:px-8 bg-[radial-gradient(circle_at_top,#2a2117_0%,#120e0a_70%)]">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-end justify-between gap-4 flex-wrap border-b border-[#5a4326]/50 pb-4">
          <div>
            <h1 className="font-display font-bold text-3xl text-gold-gradient flex items-center gap-2.5">
              <Package className="w-7 h-7 text-[#f2cb72]" />
              الحقيبة ومتجر السلطان
            </h1>
            <p className="text-sm text-[#c2b08f] mt-1">
              استخدم لفائف التسريع وحزم الموارد ودرع السلام أو اقتنِها بالذهب.
            </p>
          </div>
          <button
            onClick={onOpenWheel}
            className="royal-btn-primary px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            <span>{freeSpinAvailable ? 'عجلة الحظ (لفة مجانية!)' : 'عجلة الحظ الملكية'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {ITEM_LIST.map((item) => {
            const count = state.items[item.id] || 0;
            return (
              <div key={item.id} className="royal-panel rounded-2xl p-4 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-[#18120d] border border-[#d4a64a]/60 flex items-center justify-center text-[#f2cb72] shrink-0">
                      {item.kind === 'speedup' ? (
                        <Zap className="w-5 h-5" />
                      ) : item.kind === 'shield' ? (
                        <Shield className="w-5 h-5 text-[#93c5fd]" />
                      ) : (
                        <ResourceGlyph type={item.resourceKey || 'gold'} className="w-5 h-5" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-[#f7e7c4]">{item.name}</h3>
                      <div className="text-[11px] text-[#d4a64a] tabular-nums">
                        المملوك: {count}
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-[#c2b08f] leading-relaxed">{item.desc}</p>
                <div className="mt-auto pt-2 flex items-center justify-end gap-2 border-t border-[#5a4326]/40">
                  {item.goldPrice > 0 && (
                    <button
                      disabled={state.resources.gold < item.goldPrice}
                      onClick={() => onBuyItem(item.id)}
                      className="royal-btn-secondary px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer tabular-nums"
                    >
                      شراء
                      <ResourceGlyph type="gold" className="w-3.5 h-3.5" />
                      {item.goldPrice}
                    </button>
                  )}
                  <button
                    disabled={count <= 0}
                    onClick={() => onUseItem(item.id)}
                    className="royal-btn-primary px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer"
                  >
                    استخدام
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
