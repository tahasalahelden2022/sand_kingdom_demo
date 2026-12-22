import { CheckCircle2, Crown, Gift, Shield, Swords, Wind, X, Zap } from 'lucide-react';
import { ASSETS, VIP_LEVELS } from '../game/config';
import { formatNum, getNextVipDef, getVipInfo } from '../game/engine';
import { GameState } from '../game/types';
import { ResourceGlyph } from './ResourceIcon';

interface VipModalProps {
  state: GameState;
  now: number;
  onClose: () => void;
  onClaimVipChest: () => void;
  onBuyVipPoints: (points: number, goldCost: number) => void;
}

export function VipModal({
  state,
  now,
  onClose,
  onClaimVipChest,
  onBuyVipPoints,
}: VipModalProps) {
  const vip = getVipInfo(state.vipPoints || 0);
  const nextVip = getNextVipDef(vip.level);
  const todayStr = new Date(now).toISOString().slice(0, 10);
  const chestClaimed = state.vipChestClaimedDay === todayStr;

  const progressPct = nextVip
    ? Math.max(
        0,
        Math.min(
          100,
          ((state.vipPoints - vip.pointsRequired) /
            Math.max(1, nextVip.pointsRequired - vip.pointsRequired)) *
            100
        )
      )
    : 100;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="royal-panel w-full max-w-2xl max-h-[90vh] rounded-2xl overflow-hidden flex flex-col animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Opulent Palace Banner Header */}
        <div className="relative h-36 sm:h-40 overflow-hidden bg-[#17120d] shrink-0">
          <img
            src={ASSETS.royalBanner}
            alt="مجلس السلطان الملكي"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1a130c] via-[#1a130c]/55 to-black/35" />
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="absolute top-3 left-3 w-9 h-9 rounded-lg bg-[#120e0a]/85 border border-[#d4a64a]/60 flex items-center justify-center text-[#f3e7ce] hover:border-[#f2cb72] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="absolute bottom-3 right-4 left-4 flex items-end justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-[#f2cb72] via-[#c78f2e] to-[#7a5010] border-2 border-[#fff0b8] flex flex-col items-center justify-center text-[#1c1308] shadow-[0_0_24px_rgba(242,203,114,0.45)]">
                <Crown className="w-5 h-5" />
                <span className="text-xs font-black leading-none tabular-nums">VIP {vip.level}</span>
              </div>
              <div>
                <h2 className="font-display font-bold text-2xl sm:text-3xl text-gold-gradient drop-shadow">
                  مجلس الـ VIP الملكي
                </h2>
                <div className="text-xs text-[#e7d6b3] tabular-nums">
                  نقاطك: {formatNum(state.vipPoints)}
                  {nextVip ? ` / ${formatNum(nextVip.pointsRequired)} للمستوى التالي` : ' (أعلى رتبة)'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          {/* Progress Bar + Daily Chest */}
          <div className="rounded-xl bg-[#18120d] border border-[#5a4326]/65 p-4 space-y-3">
            <div className="h-2.5 rounded-full bg-[#100c08] overflow-hidden border border-[#5a4326]/60">
              <div
                className="h-full bg-gradient-to-l from-[#fff0b8] via-[#e5b755] to-[#a97828] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-xs text-[#f3e7ce]">
                <Gift className="w-4 h-4 text-[#f2cb72]" />
                <span>هدية VIP اليومية:</span>
                <span className="font-bold text-[#f2cb72] tabular-nums">
                  +{vip.dailyGold} ذهب ولفافة تسريع
                </span>
              </div>
              <button
                disabled={chestClaimed}
                onClick={onClaimVipChest}
                className="royal-btn-primary px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                {chestClaimed ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    تم الاستلام اليوم
                  </>
                ) : (
                  'استلام هدية اليوم'
                )}
              </button>
            </div>
          </div>

          {/* Active Perks Grid */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-bold text-[#f7e7c4]">مزاياك النشطة حالياً (VIP {vip.level})</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center text-xs tabular-nums">
              <div className="p-3 rounded-xl bg-[#18120d] border border-[#5a4326]/55">
                <Zap className="w-4 h-4 text-[#68d391] mx-auto mb-1" />
                <div className="font-bold text-[#86efac] text-base">{vip.freeFinishSec}ث</div>
                <div className="text-[10px] text-[#c2b08f]">إنهاء بناء مجاني</div>
              </div>
              <div className="p-3 rounded-xl bg-[#18120d] border border-[#5a4326]/55">
                <Crown className="w-4 h-4 text-[#f2cb72] mx-auto mb-1" />
                <div className="font-bold text-[#f7e7c4] text-base">+{vip.buildSpeedPct}%</div>
                <div className="text-[10px] text-[#c2b08f]">سرعة البناء والبحث</div>
              </div>
              <div className="p-3 rounded-xl bg-[#18120d] border border-[#5a4326]/55">
                <Wind className="w-4 h-4 text-[#93c5fd] mx-auto mb-1" />
                <div className="font-bold text-[#bfdbfe] text-base">+{vip.marchSpeedPct}%</div>
                <div className="text-[10px] text-[#c2b08f]">سرعة المسيرة</div>
              </div>
              <div className="p-3 rounded-xl bg-[#18120d] border border-[#5a4326]/55">
                <Swords className="w-4 h-4 text-[#fca5a5] mx-auto mb-1" />
                <div className="font-bold text-[#fecaca] text-base">+{vip.atkDefPct}%</div>
                <div className="text-[10px] text-[#c2b08f]">هجوم ودفاع الجيش</div>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#c2b08f] pt-0.5">
              <Shield className="w-3.5 h-3.5 text-[#68d391]" />
              <span>زيادة إنتاج جميع الموارد في القلعة بنسبة +{vip.resourcePct}%</span>
            </div>
          </div>

          {/* Upgrade VIP Points using Gold */}
          {nextVip && (
            <div className="rounded-xl bg-[#18120d] border border-[#5a4326]/65 p-4 space-y-3">
              <div className="text-xs font-bold text-[#d4a64a]">تعزيز نقاط VIP بالذهب</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  disabled={state.resources.gold < 80}
                  onClick={() => onBuyVipPoints(100, 80)}
                  className="royal-btn-secondary p-3 rounded-xl flex items-center justify-between text-xs cursor-pointer disabled:opacity-45"
                >
                  <span className="font-bold text-[#f7e7c4]">+100 نقطة VIP</span>
                  <span className="flex items-center gap-1 text-[#f2cb72] font-bold tabular-nums">
                    <ResourceGlyph type="gold" className="w-3.5 h-3.5" /> 80
                  </span>
                </button>
                <button
                  disabled={state.resources.gold < 210}
                  onClick={() => onBuyVipPoints(300, 210)}
                  className="royal-btn-primary p-3 rounded-xl flex items-center justify-between text-xs font-bold cursor-pointer"
                >
                  <span>+300 نقطة VIP (عرض ملكي)</span>
                  <span className="flex items-center gap-1 tabular-nums">
                    <ResourceGlyph type="gold" className="w-3.5 h-3.5" /> 210
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Tier Preview Strip */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-[#d4a64a]">مقارنة مستويات الـ VIP</h3>
            <div className="overflow-x-auto rounded-xl border border-[#5a4326]/50">
              <table className="w-full text-right text-[11px] tabular-nums">
                <thead className="bg-[#140f0a] text-[#d4a64a]">
                  <tr>
                    <th className="py-2 px-2.5">الرتبة</th>
                    <th className="py-2 px-2.5">مجاني</th>
                    <th className="py-2 px-2.5">البناء</th>
                    <th className="py-2 px-2.5">الموارد</th>
                    <th className="py-2 px-2.5">الجيش</th>
                    <th className="py-2 px-2.5">ذهب/يوم</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#5a4326]/30">
                  {VIP_LEVELS.map((row) => (
                    <tr
                      key={row.level}
                      className={
                        row.level === vip.level
                          ? 'bg-[#d4a64a]/16 text-[#fef3c7] font-bold'
                          : 'text-[#c2b08f]'
                      }
                    >
                      <td className="py-1.5 px-2.5">VIP {row.level}</td>
                      <td className="py-1.5 px-2.5 text-[#86efac]">{row.freeFinishSec}ث</td>
                      <td className="py-1.5 px-2.5">+{row.buildSpeedPct}%</td>
                      <td className="py-1.5 px-2.5">+{row.resourcePct}%</td>
                      <td className="py-1.5 px-2.5">+{row.atkDefPct}%</td>
                      <td className="py-1.5 px-2.5 text-[#f2cb72]">{row.dailyGold}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
