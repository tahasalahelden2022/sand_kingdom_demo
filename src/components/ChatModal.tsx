import { useEffect, useRef, useState } from 'react';
import { Globe, Handshake, Send, X } from 'lucide-react';
import { GameState } from '../game/types';

interface ChatModalProps {
  state: GameState;
  onClose: () => void;
  onSendMessage: (channel: 'kingdom' | 'alliance', text: string) => void;
}

const QUICK_PHRASES = [
  'أهلاً بإخوة التحالف!',
  'هل هناك وحوش قريبة؟',
  'استعدوا لحرب العرش!',
  'مطلوب دعم ومساندة.',
];

export function ChatModal({ state, onClose, onSendMessage }: ChatModalProps) {
  const [channel, setChannel] = useState<'alliance' | 'kingdom'>('alliance');
  const [draft, setDraft] = useState('');
  const endRef = useRef<HTMLDivElement>(null);

  const messages = (state.chatMessages || []).filter((m) => m.channel === channel);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, channel]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = draft.trim();
    if (!text) return;
    onSendMessage(channel, text);
    setDraft('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-6 bg-black/65 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="royal-panel w-full sm:max-w-lg h-[78vh] sm:h-[540px] rounded-t-2xl sm:rounded-2xl overflow-hidden flex flex-col animate-fade-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header & Channel Switcher */}
        <div className="px-4 py-3 border-b border-[#5a4326]/70 bg-[#17120d] flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 p-1 bg-[#120e0a] rounded-xl border border-[#5a4326]/60">
            <button
              onClick={() => setChannel('alliance')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                channel === 'alliance'
                  ? 'bg-[#d4a64a] text-[#1c1308]'
                  : 'text-[#c2b08f] hover:text-[#f3e7ce]'
              }`}
            >
              <Handshake className="w-3.5 h-3.5" />
              التحالف
            </button>
            <button
              onClick={() => setChannel('kingdom')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                channel === 'kingdom'
                  ? 'bg-[#d4a64a] text-[#1c1308]'
                  : 'text-[#c2b08f] hover:text-[#f3e7ce]'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              المملكة
            </button>
          </div>
          <button
            onClick={onClose}
            aria-label="إغلاق الدردشة"
            className="w-8 h-8 rounded-lg bg-[#281f17] border border-[#5a4326]/70 flex items-center justify-center text-[#c2b08f] hover:text-[#f3e7ce] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[radial-gradient(circle_at_top,#1f1810_0%,#120e0a_90%)]">
          {messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.isPlayer ? 'items-start' : 'items-end'}`}
            >
              <div className="flex items-center gap-2 text-[10px] mb-1 px-1">
                <span className={m.isPlayer ? 'font-bold text-[#f2cb72]' : 'font-bold text-[#e7d6b3]'}>
                  {m.sender}
                </span>
                {m.role && <span className="text-[#c2b08f]/75">{m.role}</span>}
                <span className="text-[#8a7a5f] tabular-nums">
                  {new Date(m.timestamp).toLocaleTimeString('ar-EG', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <div
                className={`max-w-[85%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed border ${
                  m.isPlayer
                    ? 'bg-[#2d2113] border-[#d4a64a]/65 text-[#fef3c7] rounded-tr-sm'
                    : 'bg-[#1a1510] border-[#5a4326]/65 text-[#f3e7ce] rounded-tl-sm'
                }`}
              >
                {m.text}
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </div>

        {/* Quick Tactical Chips */}
        <div className="px-3 pt-2 pb-1 bg-[#16110c] border-t border-[#5a4326]/40 flex items-center gap-1.5 overflow-x-auto">
          {QUICK_PHRASES.map((phrase) => (
            <button
              key={phrase}
              onClick={() => onSendMessage(channel, phrase)}
              className="px-2.5 py-1 rounded-lg bg-[#231b13] border border-[#5a4326]/60 text-[11px] text-[#e7d6b3] hover:border-[#f2cb72] hover:text-[#f2cb72] whitespace-nowrap shrink-0 cursor-pointer"
            >
              {phrase}
            </button>
          ))}
        </div>

        {/* Input Composer */}
        <form
          onSubmit={handleSubmit}
          className="p-3 bg-[#17120d] border-t border-[#5a4326]/60 flex items-center gap-2"
        >
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={140}
            placeholder={
              channel === 'alliance'
                ? `اكتب رسالة إلى تحالف ${state.allianceName}...`
                : 'اكتب رسالة إلى قادة المملكة...'
            }
            className="flex-1 px-3.5 py-2 rounded-xl bg-[#100c08] border border-[#5a4326]/80 text-xs text-[#f3e7ce] focus:outline-none focus:border-[#f2cb72]"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            aria-label="إرسال"
            className="royal-btn-primary px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1 cursor-pointer shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">إرسال</span>
          </button>
        </form>
      </div>
    </div>
  );
}
