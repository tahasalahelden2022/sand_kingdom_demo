import { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { WHEEL_REWARDS, WheelRewardDef } from '../game/config';
import { ResourceGlyph } from './ResourceIcon';

interface RoyalWheelModalProps {
  gold: number;
  freeSpinAvailable: boolean;
  onClose: () => void;
  onCompleteSpin: (reward: WheelRewardDef, paidGold: number) => void;
}

const SPIN_COST_GOLD = 60;

export function RoyalWheelModal({
  gold,
  freeSpinAvailable,
  onClose,
  onCompleteSpin,
}: RoyalWheelModalProps) {
  const [spinning, setSpinning] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [lastReward, setLastReward] = useState<WheelRewardDef | null>(null);

  const count = WHEEL_REWARDS.length;
  const sliceDeg = 360 / count;

  const triggerSpin = () => {
    if (spinning) return;
    const paidGold = freeSpinAvailable ? 0 : SPIN_COST_GOLD;
    if (gold < paidGold) return;

    setSpinning(true);
    setLastReward(null);

    const winIdx = Math.floor(Math.random() * count);
    const winner = WHEEL_REWARDS[winIdx];
    // Align winning wedge center with the top pointer (0 deg / 12 o'clock)
    const targetMod = (360 - (winIdx * sliceDeg + sliceDeg / 2)) % 360;
    const extraSpins = 360 * 5;
    const currentMod = rotation % 360;
    const delta = extraSpins + ((targetMod - currentMod + 360) % 360);
    setRotation((prev) => prev + delta);

    window.setTimeout(() => {
      setSpinning(false);
      setLastReward(winner);
      onCompleteSpin(winner, paidGold);
    }, 3400);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={() => !spinning && onClose()}
    >
      <div
        className="royal-panel w-full max-w-md rounded-2xl overflow-hidden flex flex-col animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#5a4326]/60 bg-[#17120d]">
          <h2 className="font-display font-bold text-2xl text-gold-gradient flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#f2cb72]" />
            عجلة الحظ الملكية
          </h2>
          <button
            disabled={spinning}
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-lg bg-[#281f17] border border-[#5a4326]/70 flex items-center justify-center text-[#c2b08f] hover:text-[#f3e7ce] cursor-pointer disabled:opacity-40"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 flex flex-col items-center gap-5">
          {/* Wheel Stage */}
          <div className="relative w-64 h-64 flex items-center justify-center">
            {/* Pointer */}
            <div className="absolute -top-2 z-20 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-[#f2cb72] drop-shadow-[0_2px_6px_rgba(0,0,0,0.8)]" />

            <svg
              viewBox="0 0 200 200"
              className="w-full h-full rounded-full border-4 border-[#d4a64a] shadow-[0_0_28px_rgba(212,166,74,0.35)]"
              style={{
                transform: `rotate(${rotation}deg)`,
                transition: spinning ? 'transform 3.3s cubic-bezier(0.14, 0.85, 0.22, 1)' : 'none',
              }}
            >
              {WHEEL_REWARDS.map((r, i) => {
                const startAngle = (i * sliceDeg - 90) * (Math.PI / 180);
                const endAngle = ((i + 1) * sliceDeg - 90) * (Math.PI / 180);
                const x1 = 100 + 100 * Math.cos(startAngle);
                const y1 = 100 + 100 * Math.sin(startAngle);
                const x2 = 100 + 100 * Math.cos(endAngle);
                const y2 = 100 + 100 * Math.sin(endAngle);
                const midDeg = i * sliceDeg + sliceDeg / 2 - 90;
                const midRad = midDeg * (Math.PI / 180);
                const tx = 100 + 62 * Math.cos(midRad);
                const ty = 100 + 62 * Math.sin(midRad);

                return (
                  <g key={r.id}>
                    <path
                      d={`M 100 100 L ${x1} ${y1} A 100 100 0 0 1 ${x2} ${y2} Z`}
                      fill={r.color}
                      stroke="#d4a64a"
                      strokeWidth="1.2"
                    />
                    <text
                      x={tx}
                      y={ty}
                      fill="#fef3c7"
                      fontSize="9.5"
                      fontWeight="700"
                      textAnchor="middle"
                      dominantBaseline="middle"
                      transform={`rotate(${midDeg + 90} ${tx} ${ty})`}
                    >
                      {r.label}
                    </text>
                  </g>
                );
              })}
              <circle cx="100" cy="100" r="18" fill="#1d1610" stroke="#f2cb72" strokeWidth="2.5" />
            </svg>
          </div>

          {lastReward ? (
            <div className="px-4 py-2 rounded-lg bg-[#122b1e] border border-[#68d391] text-xs font-bold text-[#d1fae5]">
              مبارك! ربحت: {lastReward.label}
            </div>
          ) : (
            <div className="text-xs text-[#c2b08f] text-center">
              {freeSpinAvailable
                ? 'لديك لفة مجانية يومية متاحة الآن!'
                : 'جرّب حظك للفوز بالذهب أو لفائف التسريع أو درع السلام.'}
            </div>
          )}

          <button
            disabled={spinning || (!freeSpinAvailable && gold < SPIN_COST_GOLD)}
            onClick={triggerSpin}
            className="royal-btn-primary w-full py-3 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
          >
            {spinning ? (
              'جاري التدوير...'
            ) : freeSpinAvailable ? (
              'أدر العجلة مجاناً'
            ) : (
              <>
                <span>أدر العجلة</span>
                <span className="mx-1">·</span>
                <ResourceGlyph type="gold" className="w-4 h-4" />
                <span className="tabular-nums">{SPIN_COST_GOLD}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
