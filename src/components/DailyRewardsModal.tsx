import { Calendar, CheckCircle2, Crown, Gift, X } from 'lucide-react';
import { ASSETS, DAILY_LOGIN_REWARDS, ITEMS } from '../game/config';
import { formatNum } from '../game/engine';
import { GameState, ResourceKey } from '../game/types';
import { ResourceGlyph } from './ResourceIcon';

interface DailyRewardsModalProps {
  state: GameState;
  now: number;
  onClose: () => void;
  onClaimDaily: () => void;
}

export function DailyRewardsModal({
  state,
  now,
  onClose,
  onClaimDaily,
}: DailyRewardsModalProps) {
  const todayStr = new Date(now).toISOString().slice(0, 10);
  const claimedToday = state.lastLoginClaimDay === todayStr;
  const currentDay = Math.max(1, Math.min(7, state.loginStreak || 1));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="royal-panel w-full max-w-2xl max-h-[90vh] rounded-2xl overflow-hidden flex flex-col animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative h-28 sm:h-32 overflow-hidden bg-[#17120d] shrink-0">
          <img
            src={ASSETS.royalBanner}
            alt="مكافآت الدخول اليومي"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1a130c] via-[#1a130c]/60 to-black/30" />
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="absolute top-3 left-3 w-9 h-9 rounded-lg bg-[#120e0a]/85 border border-[#d4a64a]/60 flex items-center justify-center text-[#f3e7ce] hover:border-[#f2cb72] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="absolute bottom-3 right-5 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#d4a64a]/20 border border-[#f2cb72] flex items-center justify-center text-[#f2cb72]">
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display font-bold text-2xl sm:text-3xl text-gold-gradient">
                مكافآت الدخول اليومي
              </h2>
              <div className="text-xs text-[#e7d6b3] tabular-nums">
                اليوم {currentDay} من 7 · سجل دخولك يومياً لتحصل على كنز السلطان!
              </div>
            </div>
          </div>
        </div>

        <div className="p-5 overflow-y-auto flex-1 space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {DAILY_LOGIN_REWARDS.map((r) => {
              const isPast = r.day < currentDay || (r.day === currentDay && claimedToday);
              const isToday = r.day === currentDay && !claimedToday;
              const isGrand = r.day === 7;
              return (
                <div
                  key={r.day}
                  className={`rounded-xl p-3 border flex flex-col gap-2 text-center transition-all ${
                    isGrand ? 'col-span-2 sm:col-span-2' : ''
                  } ${
                    isToday
                      ? 'bg-[#2e2214] border-[#f2cb72] shadow-[0_0_20px_rgba(242,203,114,0.28)]'
                      : isPast
                      ? 'bg-[#15110d] border-[#68d391]/40 opacity-75'
                      : 'bg-[#18120d] border-[#5a4326]/55'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#f2cb72] tabular-nums">اليوم {r.day}</span>
                    {isPast ? (
                      <CheckCircle2 className="w-4 h-4 text-[#68d391]" />
                    ) : isGrand ? (
                      <Crown className="w-4 h-4 text-[#f2cb72]" />
                    ) : (
                      <Gift className="w-3.5 h-3.5 text-[#d4a64a]" />
                    )}
                  </div>
                  <div className="text-xs font-bold text-[#f7e7c4]">{r.title}</div>

                  <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[11px] tabular-nums mt-auto pt-1">
                    {(['food', 'wood', 'iron', 'gold'] as ResourceKey[]).map((k) => {
                      const val = r.resources[k];
                      if (!val) return null;
                      return (
                        <span key={k} className="flex items-center gap-0.5 text-[#f3e7ce]">
                          <ResourceGlyph type={k} className="w-3 h-3" />
                          {formatNum(val)}
                        </span>
                      );
                    })}
                    {r.itemId && (
                      <span className="text-[#93c5fd] text-[10px]">
                        +{r.itemCount || 1} {ITEMS[r.itemId].name.split(' ')[0]}
                      </span>
                    )}
                    <span className="text-[#f2cb72] text-[10px]">+{r.vipPoints} VIP</span>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            disabled={claimedToday}
            onClick={onClaimDaily}
            className="royal-btn-primary w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Gift className="w-4 h-4" />
            {claimedToday
              ? 'تم استلام مكافأة اليوم — عد غداً!'
              : `استلام مكافأة اليوم ${currentDay}`}
          </button>
        </div>
      </div>
    </div>
  );
}
