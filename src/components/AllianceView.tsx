import { Gift, Handshake, Shield, Sparkles, Trophy, Users } from 'lucide-react';
import { ALLIANCE_MEMBERS, BUILDINGS, TECHS } from '../game/config';
import { formatDuration, formatNum, getPlayerPower } from '../game/engine';
import { GameState } from '../game/types';

interface AllianceViewProps {
  state: GameState;
  now: number;
  onClaimTribute: () => void;
  onOpenChest: () => void;
  onRequestHelp: (target: 'upgrade' | 'research') => void;
}

export function AllianceView({
  state,
  now,
  onClaimTribute,
  onOpenChest,
  onRequestHelp,
}: AllianceViewProps) {
  const playerPower = getPlayerPower(state);
  const todayStr = new Date(now).toISOString().slice(0, 10);
  const tributeClaimed = state.lastTributeDay === todayStr;

  const roster = [
    ...ALLIANCE_MEMBERS,
    {
      id: 'player',
      name: `${state.sultanName} (أنت)`,
      role: 'نائب السلطان' as const,
      citadelLevel: state.buildings.citadel.level,
      power: playerPower,
      status: 'متصل الآن' as const,
    },
  ].sort((a, b) => b.power - a.power);

  const canHelpUpgrade = state.upgradeQueue !== null && !state.helpUsedForUpgrade;
  const canHelpResearch = state.researchQueue !== null && !state.helpUsedForResearch;

  return (
    <div className="w-full h-full overflow-y-auto pt-20 pb-24 px-4 sm:px-8 bg-[radial-gradient(circle_at_top,#1e2a24_0%,#120e0a_70%)]">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Alliance Banner Header */}
        <div className="royal-panel rounded-2xl p-5 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-[#1a2b22] border-2 border-[#d4a64a] flex items-center justify-center text-[#f2cb72] shrink-0">
              <Shield className="w-8 h-8" />
            </div>
            <div>
              <h1 className="font-display font-bold text-3xl text-gold-gradient">
                تحالف {state.allianceName}
              </h1>
              <div className="text-xs text-[#c2b08f] mt-1 tabular-nums">
                رتبتك: نائب السلطان · مستوى السفارة: {state.buildings.embassy.level} · إجمالي قوة التحالف:{' '}
                {formatNum(roster.reduce((sum, m) => sum + m.power, 0))}
              </div>
            </div>
          </div>

          <button
            onClick={onClaimTribute}
            disabled={tributeClaimed}
            className="royal-btn-primary px-5 py-2.5 rounded-lg text-xs font-bold flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4" />
            {tributeClaimed ? 'تم استلام العطية اليومية' : 'استلام عطية التحالف اليومية'}
          </button>
        </div>

        {/* Help & Chests Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Alliance Help */}
          <div className="royal-panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-base font-bold text-[#f7e7c4]">
              <Handshake className="w-5 h-5 text-[#68d391]" />
              <span>مساعدة الإخوة</span>
            </div>
            <p className="text-xs text-[#c2b08f] leading-relaxed">
              اطلب مساعدة أعضاء التحالف لتقليص مدة البناء أو البحث النشط بنسبة 35% فوراً!
            </p>
            <div className="space-y-2 pt-1">
              {state.upgradeQueue ? (
                <div className="p-3 rounded-xl bg-[#140f0a] border border-[#5a4326]/50 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-[#f3e7ce]">
                      ترقية {BUILDINGS[state.upgradeQueue.buildingId].name}
                    </div>
                    <div className="text-[#f2cb72] tabular-nums">
                      متبقي: {formatDuration(state.upgradeQueue.endsAt - now)}
                    </div>
                  </div>
                  <button
                    disabled={!canHelpUpgrade}
                    onClick={() => onRequestHelp('upgrade')}
                    className="royal-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    {canHelpUpgrade ? 'طلب مساعدة' : 'تمت المساعدة'}
                  </button>
                </div>
              ) : null}

              {state.researchQueue ? (
                <div className="p-3 rounded-xl bg-[#140f0a] border border-[#5a4326]/50 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-[#f3e7ce]">
                      بحث {TECHS[state.researchQueue.techId].name}
                    </div>
                    <div className="text-[#93c5fd] tabular-nums">
                      متبقي: {formatDuration(state.researchQueue.endsAt - now)}
                    </div>
                  </div>
                  <button
                    disabled={!canHelpResearch}
                    onClick={() => onRequestHelp('research')}
                    className="royal-btn-primary px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    {canHelpResearch ? 'طلب مساعدة' : 'تمت المساعدة'}
                  </button>
                </div>
              ) : null}

              {!state.upgradeQueue && !state.researchQueue && (
                <div className="text-xs text-[#c2b08f] py-2">
                  ابدأ ترقية مبنى أو بحث تقنية لطلب مساعدة التحالف.
                </div>
              )}
            </div>
          </div>

          {/* Alliance Gift Chests */}
          <div className="royal-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-base font-bold text-[#f7e7c4]">
                  <Gift className="w-5 h-5 text-[#f2cb72]" />
                  <span>صناديق غنائم التحالف</span>
                </span>
                <span className="text-sm font-bold text-[#f2cb72] tabular-nums">
                  {state.allianceChests} متاح
                </span>
              </div>
              <p className="text-xs text-[#c2b08f] leading-relaxed">
                يكسب تحالفك صندوق غنائم جديداً في كل مرة تقضي فيها على وحش صحراوي أو تسقط قلعة معادية. الصناديق تحتوي على الذهب والموارد ولفائف التسريع.
              </p>
            </div>
            <button
              disabled={state.allianceChests <= 0}
              onClick={onOpenChest}
              className="royal-btn-primary w-full py-2.5 rounded-lg text-xs font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Gift className="w-4 h-4" />
              {state.allianceChests > 0 ? 'فتح صندوق غنائم الآن' : 'لا توجد صناديق حالياً'}
            </button>
          </div>
        </div>

        {/* Alliance Leaderboard Roster */}
        <div className="royal-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-2xl text-[#f7e7c4] flex items-center gap-2">
              <Users className="w-5 h-5 text-[#d4a64a]" />
              أعضاء التحالف والترتيب
            </h2>
            <span className="text-xs text-[#c2b08f] tabular-nums">{roster.length} قادة</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="text-[#d4a64a] border-b border-[#5a4326]/50">
                  <th className="pb-2.5 font-semibold">الترتيب</th>
                  <th className="pb-2.5 font-semibold">القائد</th>
                  <th className="pb-2.5 font-semibold">الرتبة</th>
                  <th className="pb-2.5 font-semibold">القلعة</th>
                  <th className="pb-2.5 font-semibold">القوة</th>
                  <th className="pb-2.5 font-semibold">النشاط</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#5a4326]/30">
                {roster.map((m, idx) => {
                  const isMe = m.id === 'player';
                  return (
                    <tr
                      key={m.id}
                      className={isMe ? 'bg-[#d4a64a]/10 text-[#fef3c7] font-bold' : 'text-[#e7d6b3]'}
                    >
                      <td className="py-2.5 tabular-nums">
                        {idx === 0 ? (
                          <span className="inline-flex items-center gap-1 text-[#f2cb72]">
                            <Trophy className="w-3.5 h-3.5" /> 1
                          </span>
                        ) : (
                          idx + 1
                        )}
                      </td>
                      <td className="py-2.5">{m.name}</td>
                      <td className="py-2.5 text-[#c2b08f]">{m.role}</td>
                      <td className="py-2.5 tabular-nums">م{m.citadelLevel}</td>
                      <td className="py-2.5 tabular-nums text-[#f2cb72]">{formatNum(m.power)}</td>
                      <td className="py-2.5 text-[#86efac]">{m.status}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
