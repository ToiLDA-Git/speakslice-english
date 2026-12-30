import { useState } from 'react';
import { Send, Mic, Sparkles, RotateCcw } from 'lucide-react';
import { ROLEPLAY_SCENARIOS } from '../data/roleplay';
import { useAppState } from '../state/AppState';
import { AudioPlayButton } from '../components/AudioPlayButton';
import { getSpeechRecognitionCtor } from '../lib/speech';

interface ChatMessage {
  role: 'ai' | 'user';
  text: string;
  vi?: string;
  upgradeTo?: string;
  tip?: string;
}

export function SpeakPage() {
  const { state, addXp } = useAppState();
  const vi = state.settings.uiLang === 'vi';

  const [scenarioIdx, setScenarioIdx] = useState(0);
  const scenario = ROLEPLAY_SCENARIOS[scenarioIdx];

  const makeInitialMessages = (idx: number): ChatMessage[] => [
    {
      role: 'ai',
      text: ROLEPLAY_SCENARIOS[idx].openingLine,
      vi: ROLEPLAY_SCENARIOS[idx].openingVi,
    },
  ];

  const [messages, setMessages] = useState<ChatMessage[]>(() => makeInitialMessages(0));
  const [input, setInput] = useState('');
  const [stepCursor, setStepCursor] = useState(0);
  const [listening, setListening] = useState(false);

  const selectScenario = (idx: number) => {
    setScenarioIdx(idx);
    setMessages(makeInitialMessages(idx));
    setStepCursor(0);
    setInput('');
  };

  const sendMessage = (textRaw: string) => {
    const text = textRaw.trim();
    if (!text) return;

    const lower = text.toLowerCase();
    const step =
      scenario.steps.find((s, i) => i >= stepCursor && s.keywords.some((k) => lower.includes(k))) ??
      scenario.steps.find((s) => s.keywords.some((k) => lower.includes(k)));

    const aiMsg: ChatMessage = step
      ? {
          role: 'ai',
          text: step.reply,
          vi: step.replyVi,
          upgradeTo: step.upgradeTo,
          tip: vi ? step.tipVi : step.tipEn,
        }
      : {
          role: 'ai',
          text: scenario.fallbackReply,
          vi: scenario.fallbackVi,
          tip: vi ? scenario.fallbackTipVi : scenario.fallbackTipEn,
        };

    setMessages((prev) => [...prev, { role: 'user', text }, aiMsg]);
    setStepCursor((c) => Math.min(c + 1, scenario.steps.length - 1));
    setInput('');
    addXp(5);
  };

  const handleVoiceInput = () => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = state.settings.accent;
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (e) => {
      const t = e.results?.[0]?.[0]?.transcript ?? '';
      setInput(t);
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            {vi ? 'Phòng thu AI Roleplay' : 'AI Roleplay Booth'}
          </h1>
          <p className="text-sm text-[#A1A9B8] mt-1.5">
            {vi
              ? 'Trò chuyện miễn phí không giới hạn lượt, kèm gợi ý cách nói tự nhiên hơn sau mỗi câu.'
              : 'Unlimited free roleplay practice with instant phrasing upgrades.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => selectScenario(scenarioIdx)}
          className="min-h-10 px-4 rounded-full border border-[var(--border-hairline)] bg-[#171A21] text-xs font-semibold text-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#20242E] self-start"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          {vi ? 'Bắt đầu lại' : 'Reset chat'}
        </button>
      </div>

      {/* Scenario Switcher */}
      <div className="flex flex-wrap gap-2">
        {ROLEPLAY_SCENARIOS.map((sc, idx) => (
          <button
            key={sc.id}
            type="button"
            onClick={() => selectScenario(idx)}
            className={`px-4 py-2.5 rounded-2xl border text-left cursor-pointer transition-colors ${
              idx === scenarioIdx
                ? 'bg-[#FF5C38] text-[#0F1115] border-[#FF5C38]'
                : 'bg-[#171A21] text-[#F8FAFC] border-[var(--border-hairline)] hover:bg-[#20242E]'
            }`}
          >
            <div className={`text-[10px] font-bold ${idx === scenarioIdx ? 'text-[#0F1115]/75' : 'text-[#FF8B70]'}`}>
              {sc.level}
            </div>
            <div className="text-xs font-bold mt-0.5">{vi ? sc.titleVi : sc.titleEn}</div>
          </button>
        ))}
      </div>

      {/* Studio Console Chat */}
      <div className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 bg-[#12151B] border-b border-[var(--border-hairline)] text-xs text-[#A1A9B8]">
          <strong className="text-white">{vi ? 'Mục tiêu:' : 'Goal:'}</strong> {vi ? scenario.goalVi : scenario.goalEn}
        </div>

        <div aria-live="polite" className="p-5 space-y-4 min-h-[320px] max-h-[460px] overflow-y-auto">
          {messages.map((m, i) => (
            <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm space-y-1.5 ${
                  m.role === 'user'
                    ? 'bg-[#FF5C38] text-[#0F1115] font-semibold'
                    : 'bg-[#20242E] text-[#F8FAFC]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="leading-relaxed">{m.text}</span>
                  {m.role === 'ai' && <AudioPlayButton text={m.text} variant="ghost" />}
                </div>
                {m.vi && state.settings.showViTranslation && (
                  <div className="text-xs text-[#A1A9B8]">{m.vi}</div>
                )}
              </div>

              {(m.upgradeTo || m.tip) && (
                <div className="mt-2 max-w-[85%] rounded-xl bg-[#FBBF24]/10 border border-[#FBBF24]/25 px-3.5 py-2.5 text-xs text-[#FDE68A] space-y-1">
                  {m.upgradeTo && (
                    <div className="flex items-center gap-1.5 font-semibold text-[#FBBF24]">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {vi ? 'Cách nói bản xứ: ' : 'Native upgrade: '}“{m.upgradeTo}”
                      </span>
                    </div>
                  )}
                  {m.tip && <div className="text-[#FDE68A]/85">{m.tip}</div>}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Suggested Quick Replies */}
        <div className="px-5 py-3 border-t border-[var(--border-hairline)] bg-[#12151B] flex flex-wrap gap-2">
          {scenario.suggestedReplies.map((sr) => (
            <button
              key={sr.text}
              type="button"
              onClick={() => sendMessage(sr.text)}
              className="text-left text-xs px-3.5 py-2 rounded-full bg-white/5 border border-[var(--border-hairline)] hover:border-[#FF5C38]/60 hover:text-white text-[#A1A9B8] cursor-pointer transition-colors"
            >
              “{sr.text}”
            </button>
          ))}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-3 border-t border-[var(--border-hairline)] bg-[#171A21] flex items-center gap-2"
        >
          <button
            type="button"
            onClick={handleVoiceInput}
            aria-label={vi ? 'Nhập bằng giọng nói' : 'Voice input'}
            className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
              listening
                ? 'bg-rose-500 text-white animate-pulse'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Mic className="w-4 h-4" aria-hidden="true" />
          </button>
          <input
            type="text"
            autoComplete="off"
            aria-label={vi ? 'Nhập câu trả lời tiếng Anh của bạn' : 'Type your English reply'}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              vi ? 'Nhập hoặc nói câu tiếng Anh của bạn…' : 'Type or speak your English reply…'
            }
            className="flex-1 min-h-11 px-4 rounded-full bg-[#0F1115] border border-[var(--border-hairline)] text-white placeholder:text-[#7C8596] text-base sm:text-sm"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label={vi ? 'Gửi câu trả lời' : 'Send reply'}
            className="min-h-11 px-5 rounded-full bg-[#FF5C38] text-[#0F1115] font-bold text-sm inline-flex items-center gap-1.5 hover:bg-[#FF7152] disabled:opacity-40 cursor-pointer transition-colors"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
