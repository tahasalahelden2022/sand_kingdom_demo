import { useState } from 'react';
import { Crown, Flame, RotateCcw, Shield, Volume2, VolumeX, X } from 'lucide-react';
import { GameState } from '../game/types';

interface SettingsModalProps {
  state: GameState;
  onClose: () => void;
  onRenameSultan: (name: string) => void;
  onToggleMute: () => void;
  onTriggerTestRaid: () => void;
  onResetGame: () => void;
}

export function SettingsModal({
  state,
  onClose,
  onRenameSultan,
  onToggleMute,
  onTriggerTestRaid,
  onResetGame,
}: SettingsModalProps) {
  const [nameInput, setNameInput] = useState(state.sultanName);
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="royal-panel w-full max-w-md rounded-2xl overflow-hidden animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#5a4326]/60 bg-[#17120d]">
          <h2 className="font-display font-bold text-2xl text-gold-gradient flex items-center gap-2">
            <Crown className="w-5 h-5 text-[#f2cb72]" />
            مجلس السلطان والإعدادات
          </h2>
          <button
            onClick={onClose}
            aria-label="إغلاق"
            className="w-8 h-8 rounded-lg bg-[#281f17] border border-[#5a4326]/70 flex items-center justify-center text-[#c2b08f] hover:text-[#f3e7ce] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5 text-xs">
          {/* Rename Sultan */}
          <div className="space-y-2">
            <label htmlFor="rename-sultan" className="font-bold text-[#d4a64a] block">
              لقب السلطان
            </label>
            <div className="flex items-center gap-2">
              <input
                id="rename-sultan"
                type="text"
                maxLength={22}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="flex-1 px-3 py-2 rounded-lg bg-[#120e0a] border border-[#5a4326] text-[#f3e7ce] focus:outline-none focus:border-[#f2cb72]"
              />
              <button
                onClick={() => {
                  const trimmed = nameInput.trim();
                  if (trimmed) onRenameSultan(trimmed);
                }}
                className="royal-btn-primary px-4 py-2 rounded-lg font-bold cursor-pointer whitespace-nowrap"
              >
                حفظ
              </button>
            </div>
          </div>

          {/* Sound Toggle */}
          <div className="flex items-center justify-between p-3 rounded-xl bg-[#18120d] border border-[#5a4326]/50">
            <span className="font-bold text-[#f3e7ce] flex items-center gap-2">
              {state.muted ? <VolumeX className="w-4 h-4 text-[#f87171]" /> : <Volume2 className="w-4 h-4 text-[#68d391]" />}
              المؤثرات الصوتية
            </span>
            <button
              onClick={onToggleMute}
              className="royal-btn-secondary px-3 py-1.5 rounded-lg font-semibold cursor-pointer"
            >
              {state.muted ? 'تشغيل' : 'كتم'}
            </button>
          </div>

          {/* Test Wall Defense Raid */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#18120d] border border-[#5a4326]/50">
            <div>
              <div className="font-bold text-[#f3e7ce] flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-[#fca5a5]" />
                اختبار دفاع السور
              </div>
              <div className="text-[11px] text-[#c2b08f] mt-0.5">
                استدعاء غارة معادية لاختبار قوة دفاع قلعتك.
              </div>
            </div>
            <button
              disabled={Boolean(state.incomingRaid)}
              onClick={() => {
                onTriggerTestRaid();
                onClose();
              }}
              className="royal-btn-danger px-3 py-1.5 rounded-lg font-bold flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-45"
            >
              <Flame className="w-3.5 h-3.5" />
              {state.incomingRaid ? 'غارة قادمة' : 'استدعاء غارة'}
            </button>
          </div>

          {/* Safe Reset Empire */}
          <div className="pt-3 border-t border-[#5a4326]/50 flex items-center justify-between gap-3">
            <span className="text-[#c2b08f]">
              {confirmReset ? 'هل أنت متأكد من حذف الحفظ وبدء حكم جديد؟' : 'إعادة تعيين الإمبراطورية'}
            </span>
            {confirmReset ? (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setConfirmReset(false)}
                  className="royal-btn-secondary px-3 py-1.5 rounded-lg font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  onClick={() => {
                    onResetGame();
                    onClose();
                  }}
                  className="royal-btn-danger px-3 py-1.5 rounded-lg font-bold cursor-pointer"
                >
                  تأكيد
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmReset(true)}
                className="royal-btn-secondary px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1.5 text-[#fca5a5] cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                بدء من جديد
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
