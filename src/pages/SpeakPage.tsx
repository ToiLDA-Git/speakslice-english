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
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {vi ? 'AI Luyện nói nhập vai' : 'AI Roleplay Coach'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {vi
              ? 'Trò chuyện miễn phí không giới hạn lượt, kèm gợi ý cách nói tự nhiên hơn sau mỗi câu.'
              : 'Unlimited free roleplay practice with instant phrasing upgrades.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => selectScenario(scenarioIdx)}
          className="h-9 px-3.5 rounded-lg border border-[var(--border-subtle)] bg-white text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 cursor-pointer hover:bg-slate-50 self-start"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {vi ? 'Bắt đầu lại' : 'Reset chat'}
        </button>
      </div>

      {/* Scenario Picker */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {ROLEPLAY_SCENARIOS.map((sc, idx) => (
          <button
            key={sc.id}
            type="button"
            onClick={() => selectScenario(idx)}
            className={`px-4 py-2.5 rounded-xl border text-left shrink-0 cursor-pointer transition-colors ${
              idx === scenarioIdx
                ? 'bg-blue-600 text-white border-blue-600'
                : 'bg-white text-slate-700 border-[var(--border-subtle)] hover:border-blue-300'
            }`}
          >
            <div className="text-[11px] font-bold opacity-80">{sc.level}</div>
            <div className="text-xs font-bold mt-0.5">{vi ? sc.titleVi : sc.titleEn}</div>
          </button>
        ))}
      </div>

      {/* Chat Box */}
      <div className="rounded-2xl bg-white border border-[var(--border-subtle)] overflow-hidden flex flex-col">
        <div className="px-5 py-3.5 bg-[var(--surface-muted)]/70 border-b border-[var(--border-subtle)] text-xs text-slate-600">
          <strong>{vi ? 'Mục tiêu:' : 'Goal:'}</strong> {vi ? scenario.goalVi : scenario.goalEn}
        </div>

        <div aria-live="polite" className="p-5 space-y-4 min-h-[300px] max-h-[460px] overflow-y-auto">
          {messages.map((m, i) => (
            <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm space-y-1.5 ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-[var(--surface-muted)] text-slate-900'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <span className="font-medium leading-relaxed">{m.text}</span>
                  {m.role === 'ai' && <AudioPlayButton text={m.text} variant="ghost" />}
                </div>
                {m.vi && state.settings.showViTranslation && (
                  <div className="text-xs text-slate-500">{m.vi}</div>
                )}
              </div>

              {(m.upgradeTo || m.tip) && (
                <div className="mt-2 max-w-[85%] rounded-xl bg-amber-50 border border-amber-200/80 px-3.5 py-2.5 text-xs text-amber-950 space-y-1">
                  {m.upgradeTo && (
                    <div className="flex items-center gap-1.5 font-semibold text-amber-900">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                      <span>
                        {vi ? 'Cách nói bản xứ: ' : 'Native upgrade: '}
                        <span className="underline decoration-amber-400">“{m.upgradeTo}”</span>
                      </span>
                    </div>
                  )}
                  {m.tip && <div className="text-amber-800">{m.tip}</div>}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Suggested Quick Replies */}
        <div className="px-5 py-2.5 border-t border-[var(--border-subtle)] bg-slate-50/70 flex flex-wrap gap-2">
          {scenario.suggestedReplies.map((sr) => (
            <button
              key={sr.text}
              type="button"
              onClick={() => sendMessage(sr.text)}
              className="text-left text-xs px-3 py-1.5 rounded-lg bg-white border border-[var(--border-subtle)] hover:border-blue-400 text-slate-700 cursor-pointer transition-colors"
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
          className="p-3 border-t border-[var(--border-subtle)] bg-white flex items-center gap-2"
        >
          <button
            type="button"
            onClick={handleVoiceInput}
            aria-label="Voice input"
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
              listening
                ? 'bg-rose-600 text-white animate-pulse'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            <Mic className="w-4 h-4" />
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
            className="flex-1 min-h-11 px-3.5 rounded-xl bg-[var(--surface-muted)]/70 border border-transparent focus:border-indigo-400 text-sm"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            aria-label={vi ? 'Gửi câu trả lời' : 'Send reply'}
            className="min-h-11 px-4 rounded-xl bg-indigo-600 text-white font-bold text-sm inline-flex items-center gap-1.5 hover:bg-indigo-700 disabled:opacity-40 cursor-pointer transition-colors"
          >
            <Send className="w-4 h-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
}
