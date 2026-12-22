import { useState } from 'react';
import { ASSETS } from '../game/config';
import { Crown, RotateCcw, Swords } from 'lucide-react';

interface TitleScreenProps {
  hasSave: boolean;
  savedSultanName?: string;
  onStartNew: (name: string) => void;
  onContinue: () => void;
}

export function TitleScreen({ hasSave, savedSultanName, onStartNew, onContinue }: TitleScreenProps) {
  const [name, setName] = useState(savedSultanName || 'السلطان طارق');
  const [showNewInput, setShowNewInput] = useState(!hasSave);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#120e0a] flex items-center justify-center">
      {/* Full-bleed epic key art */}
      <img
        src={ASSETS.titleHero}
        alt="قلعة عرش الرمال عند الغروب"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover object-center scale-[1.01]"
      />
      {/* Measured contrast scrim */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#120e0a]/95 via-[#120e0a]/55 to-[#120e0a]/45" />
      <div className="absolute inset-0 bg-gradient-to-r from-[#120e0a]/75 via-transparent to-[#120e0a]/75" />

      {/* Gentle atmospheric desert dust */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <span className="absolute top-[28%] left-[72%] w-1.5 h-1.5 rounded-full bg-[#f2cb72]/50 animate-dust" />
        <span className="absolute top-[52%] left-[44%] w-1 h-1 rounded-full bg-[#f2cb72]/40 animate-dust" style={{ animationDelay: '2.4s' }} />
        <span className="absolute top-[66%] left-[82%] w-1.5 h-1.5 rounded-full bg-[#f5e1a4]/40 animate-dust" style={{ animationDelay: '4.5s' }} />
      </div>

      {/* Centered regal crest & actions */}
      <div className="relative z-10 max-w-xl w-full px-6 text-center flex flex-col items-center">
        <div className="mb-4 w-16 h-16 rounded-full border border-[#5aa3e8]/65 bg-[#132944]/85 flex items-center justify-center shadow-[0_0_32px_rgba(45,108,168,0.45)]">
          <Crown className="w-8 h-8 text-[#f2cb72]" strokeWidth={1.8} />
        </div>

        <h1 className="font-display font-bold text-5xl sm:text-7xl tracking-wide text-gold-gradient drop-shadow-[0_4px_18px_rgba(0,0,0,0.85)] leading-tight">
          عرش الرمال
        </h1>

        <p className="mt-3 text-base sm:text-lg text-[#e7d6b3] max-w-md leading-relaxed drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]">
          شيّد قلعتك الحصينة، درّب جيوش المشاة والفرسان والرماة، ابحث التقنيات، وافتح العرش الأسطوري في قلب الصحراء.
        </p>

        {/* Ornamental hairline divider */}
        <div className="my-6 flex items-center justify-center gap-3 w-56">
          <div className="h-px flex-1 bg-gradient-to-l from-[#d4a64a]/70 to-transparent" />
          <Swords className="w-4 h-4 text-[#d4a64a]/80" />
          <div className="h-px flex-1 bg-gradient-to-r from-[#d4a64a]/70 to-transparent" />
        </div>

        <div className="w-full max-w-sm flex flex-col gap-3">
          {hasSave && !showNewInput ? (
            <>
              <button
                onClick={onContinue}
                className="royal-btn-primary w-full py-3.5 px-6 rounded-lg font-bold text-lg cursor-pointer whitespace-nowrap"
              >
                متابعة الحكم — {savedSultanName}
              </button>
              <button
                onClick={() => setShowNewInput(true)}
                className="royal-btn-secondary w-full py-2.5 px-5 rounded-lg text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4 text-[#d4a64a]" />
                بدء إمبراطورية جديدة
              </button>
            </>
          ) : (
            <div className="royal-panel p-4 rounded-xl flex flex-col gap-3 text-right">
              <label htmlFor="sultan-name" className="text-xs font-semibold text-[#d4a64a]">
                لقب السلطان
              </label>
              <input
                id="sultan-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={22}
                placeholder="أدخل اسمك..."
                className="w-full px-3.5 py-2.5 rounded-lg bg-[#120e0a] border border-[#5a4326] text-[#f3e7ce] text-sm focus:outline-none focus:border-[#f2cb72]"
              />
              <button
                onClick={() => onStartNew(name.trim() || 'السلطان طارق')}
                className="royal-btn-primary w-full py-3 px-6 rounded-lg font-bold text-base cursor-pointer whitespace-nowrap"
              >
                دخول القلعة
              </button>
              {hasSave && (
                <button
                  onClick={() => setShowNewInput(false)}
                  className="text-xs text-[#c2b08f] hover:text-[#f2cb72] py-1 cursor-pointer"
                >
                  إلغاء والعودة إلى الحفظ السابق
                </button>
              )}
            </div>
          )}
        </div>

        <div className="mt-7 flex items-center gap-3 text-xs text-[#c2b08f]/85">
          <span>بناء وتطوير</span>
          <span aria-hidden="true">·</span>
          <span>معارك فورية</span>
          <span aria-hidden="true">·</span>
          <span>حفظ تلقائي محلي</span>
        </div>
      </div>
    </div>
  );
}
