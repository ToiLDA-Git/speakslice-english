import { useState } from 'react';
import {
  Headphones,
  Play,
  Eye,
  EyeOff,
  Lightbulb,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { SCENES } from '../data/scenes';
import { useAppState } from '../state/AppState';
import { compareShadowing, type ShadowingScore } from '../lib/diff';
import { AudioPlayButton } from '../components/AudioPlayButton';
import { speakText } from '../lib/speech';

const ALL_LISTENING_LINES = SCENES.flatMap((scene) =>
  scene.lines.map((line, idx) => ({
    ...line,
    sceneTitleVi: scene.titleVi,
    sceneTitleEn: scene.titleEn,
    level: scene.level,
    gender: (idx % 2 === 0 ? 'male' : 'female') as 'male' | 'female',
  }))
);

const CONNECTED_SPEECH_DECK = ALL_LISTENING_LINES.filter(
  (l) => Boolean(l.connectedSpeechVi || l.connectedSpeechEn)
);

type ListenMode = 'dictation' | 'blind' | 'connected';

export function ListeningPage() {
  const { state, updateSettings, addXp } = useAppState();
  const vi = state.settings.uiLang === 'vi';

  const [mode, setMode] = useState<ListenMode>('dictation');
  const [cursor, setCursor] = useState(0);
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState<ShadowingScore | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [showVi, setShowVi] = useState(false);
  const [hintWords, setHintWords] = useState(0);
  const [levelFilter, setLevelFilter] = useState<'ALL' | 'A1' | 'A2' | 'B1' | 'B2'>('ALL');

  const pool =
    levelFilter === 'ALL'
      ? ALL_LISTENING_LINES
      : ALL_LISTENING_LINES.filter((l) => l.level === levelFilter);
  const safeCursor = cursor % (pool.length || 1);
  const current = pool[safeCursor] ?? ALL_LISTENING_LINES[0];

  const targetWords = current.text.split(/\s+/);

  const resetLine = () => {
    setTyped('');
    setScore(null);
    setRevealed(false);
    setShowVi(false);
    setHintWords(0);
  };

  const goNext = () => {
    setCursor((c) => (c + 1) % pool.length);
    resetLine();
  };

  const goPrev = () => {
    setCursor((c) => (c - 1 + pool.length) % pool.length);
    resetLine();
  };

  const checkDictation = () => {
    if (!typed.trim()) return;
    const res = compareShadowing(current.text, typed);
    setScore(res);
    setRevealed(true);
    if (res.accuracy >= 80) addXp(10);
    else addXp(3);
  };

  const playCurrent = (rate?: number) => {
    speakText(current.text, {
      accent: state.settings.accent,
      rate: rate ?? state.settings.speechRate,
      gender: current.gender,
    });
  };

  const playContrast = (text: string, gender: 'male' | 'female') => {
    speakText(text, {
      accent: state.settings.accent,
      rate: 0.72,
      gender,
      onEnd: () => {
        window.setTimeout(() => {
          speakText(text, { accent: state.settings.accent, rate: 1.05, gender });
        }, 420);
      },
    });
  };

  return (
    <div className="space-y-6 w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#FF5C38] mb-2">
            <Headphones className="w-4 h-4" aria-hidden="true" />
            <span>{vi ? 'Phòng luyện nghe chuyên sâu' : 'Deep Listening Lab'}</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            {vi ? 'Nghe hiểu trước, nhìn chữ sau' : 'Train your ears before your eyes'}
          </h1>
          <p className="text-sm text-[#A1A9B8] mt-1.5 max-w-2xl">
            {vi
              ? 'Chép chính tả từng câu, nghe mù không phụ đề và giải mã nối âm thực tế để bắt kịp tốc độ nói bản xứ.'
              : 'Practice dictation, blind listening, and connected-speech decoding at natural native speed.'}
          </p>
        </div>

        {/* Speed Selector */}
        <div className="flex items-center gap-1 rounded-full bg-[#171A21] border border-[var(--border-hairline)] p-1 self-start">
          {[0.7, 0.85, 1, 1.2].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => updateSettings({ speechRate: r })}
              className={`tabular-nums min-h-8 px-3 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                state.settings.speechRate === r
                  ? 'bg-[#FF5C38] text-[#0F1115]'
                  : 'text-[#A1A9B8] hover:text-white'
              }`}
            >
              {r}×
            </button>
          ))}
        </div>
      </div>

      {/* Mode Tabs + Level Filter — guaranteed zero overflow on 375px–390px */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 w-full min-w-0">
        <div
          role="tablist"
          aria-label={vi ? 'Chế độ luyện nghe' : 'Listening mode'}
          className="grid grid-cols-3 gap-1 rounded-2xl sm:rounded-full bg-[#171A21] border border-[var(--border-hairline)] p-1 w-full md:w-auto"
        >
          {(
            [
              { id: 'dictation', viShort: 'Chép chính tả', vi: 'Nghe chép chính tả', en: 'Dictation' },
              { id: 'blind', viShort: 'Nghe mù', vi: 'Nghe mù (Blind)', en: 'Blind listen' },
              { id: 'connected', viShort: 'Nối âm', vi: 'Giải mã nối âm', en: 'Connected' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={mode === tab.id}
              onClick={() => {
                setMode(tab.id);
                resetLine();
              }}
              className={`min-h-10 px-2 sm:px-4 rounded-xl sm:rounded-full text-[11px] sm:text-xs font-bold cursor-pointer transition-colors text-center leading-tight ${
                mode === tab.id
                  ? 'bg-white text-[#0F1115]'
                  : 'text-[#A1A9B8] hover:text-white'
              }`}
            >
              <span className="sm:hidden">{vi ? tab.viShort : tab.en}</span>
              <span className="hidden sm:inline">{vi ? tab.vi : tab.en}</span>
            </button>
          ))}
        </div>

        {mode !== 'connected' && (
          <div className="flex flex-wrap gap-1.5" role="group" aria-label={vi ? 'Lọc cấp độ' : 'Filter level'}>
            {(['ALL', 'A1', 'A2', 'B1', 'B2'] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                aria-pressed={levelFilter === lv}
                onClick={() => {
                  setLevelFilter(lv);
                  setCursor(0);
                  resetLine();
                }}
                className={`min-h-8 px-3 rounded-full text-xs font-bold border cursor-pointer transition-colors ${
                  levelFilter === lv
                    ? 'bg-[#FF5C38]/20 border-[#FF5C38] text-[#FF8B70]'
                    : 'bg-[#171A21] border-[var(--border-hairline)] text-[#A1A9B8] hover:text-white'
                }`}
              >
                {lv === 'ALL' ? (vi ? 'Mọi cấp' : 'All') : lv}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* MODE 1: DICTATION */}
      {mode === 'dictation' && (
        <section className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] p-4 sm:p-8 space-y-5 min-w-0">
          <div className="flex items-center justify-between gap-2 text-xs text-[#A1A9B8] min-w-0">
            <span className="flex items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-white font-bold shrink-0">
                {current.level}
              </span>
              <span className="truncate min-w-0">{vi ? current.sceneTitleVi : current.sceneTitleEn}</span>
            </span>
            <span className="tabular-nums font-semibold shrink-0">
              {safeCursor + 1}/{pool.length}
            </span>
          </div>

          {/* Big Audio Control Center */}
          <div className="flex flex-col items-center justify-center gap-4 py-4 rounded-2xl bg-[#12151B] border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => playCurrent()}
              className="w-16 h-16 rounded-full bg-[#FF5C38] text-[#0F1115] hover:bg-[#FF7152] active:scale-95 flex items-center justify-center cursor-pointer transition-[background-color,transform] shadow-[0_8px_24px_rgba(255,92,56,0.3)]"
              aria-label={vi ? 'Phát câu để chép chính tả' : 'Play sentence for dictation'}
            >
              <Play className="w-7 h-7 fill-current ml-0.5" aria-hidden="true" />
            </button>

            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => playCurrent(0.7)}
                className="min-h-8 px-3 rounded-full bg-white/5 hover:bg-white/15 text-xs font-semibold text-[#A1A9B8] hover:text-white cursor-pointer transition-colors"
              >
                {vi ? 'Nghe chậm 0.7×' : 'Slow 0.7×'}
              </button>
              <button
                type="button"
                onClick={() => setHintWords((h) => Math.min(targetWords.length, h + 1))}
                className="min-h-8 px-3 rounded-full bg-[#FBBF24]/15 hover:bg-[#FBBF24]/25 text-xs font-semibold text-[#FDE68A] inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                {vi ? 'Gợi ý 1 từ' : 'Hint next word'}
              </button>
              <button
                type="button"
                onClick={() => setRevealed((r) => !r)}
                className="min-h-8 px-3 rounded-full bg-white/5 hover:bg-white/15 text-xs font-semibold text-[#A1A9B8] hover:text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                {revealed ? <EyeOff className="w-3.5 h-3.5" aria-hidden="true" /> : <Eye className="w-3.5 h-3.5" aria-hidden="true" />}
                {revealed ? (vi ? 'Ẩn đáp án' : 'Hide answer') : (vi ? 'Xem đáp án' : 'Peek')}
              </button>
            </div>

            {hintWords > 0 && !revealed && (
              <div className="text-xs font-ipa text-[#FBBF24] px-4 text-center">
                {targetWords.slice(0, hintWords).join(' ')} … ({targetWords.length}{' '}
                {vi ? 'từ' : 'words'})
              </div>
            )}
          </div>

          {/* Dictation Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              checkDictation();
            }}
            className="flex flex-col sm:flex-row gap-2.5"
          >
            <input
              type="text"
              autoComplete="off"
              aria-label={vi ? 'Gõ lại chính xác câu bạn nghe được' : 'Type exactly what you heard'}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={vi ? 'Gõ chính xác câu bạn vừa nghe được…' : 'Type exactly what you heard…'}
              className="flex-1 min-h-12 px-4 rounded-2xl bg-[#0F1115] border border-[var(--border-hairline)] text-white placeholder:text-[#7C8596] text-base sm:text-sm"
            />
            <button
              type="submit"
              disabled={!typed.trim()}
              className="w-full sm:w-auto min-h-12 px-6 rounded-2xl bg-[#FF5C38] text-[#0F1115] font-extrabold text-sm hover:bg-[#FF7152] disabled:opacity-40 cursor-pointer whitespace-nowrap transition-colors"
            >
              {vi ? 'Kiểm tra' : 'Check'}
            </button>
          </form>

          {/* Word-by-word Feedback */}
          {(score || revealed) && (
            <div aria-live="polite" className="rounded-2xl bg-[#12151B] border border-[var(--border-hairline)] p-5 space-y-3">
              {score && (
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#A1A9B8] inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 text-[#34D399]" aria-hidden="true" />
                    {vi ? 'Độ chính xác từng từ' : 'Word-by-word accuracy'}
                  </span>
                  <span
                    className={`tabular-nums text-sm font-extrabold ${
                      score.accuracy >= 80
                        ? 'text-[#34D399]'
                        : score.accuracy >= 50
                          ? 'text-[#FBBF24]'
                          : 'text-[#FB7185]'
                    }`}
                  >
                    {score.accuracy}% ({score.matchedCount}/{score.totalCount})
                  </span>
                </div>
              )}

              {score ? (
                <div className="flex flex-wrap gap-2">
                  {score.words.map((w, i) => (
                    <span
                      key={`${w.normalized}-${i}`}
                      className={`px-2.5 py-1 rounded-lg text-sm font-semibold ${
                        w.matched
                          ? 'bg-emerald-500/20 text-[#6EE7B7]'
                          : 'bg-rose-500/20 text-[#FDA4AF]'
                      }`}
                    >
                      {w.word}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-base font-bold text-white">{current.text}</p>
              )}

              {state.settings.showIpa && (
                <p className="font-ipa text-xs text-[#FF8B70]">{current.ipa}</p>
              )}
              <p className="text-xs text-[#A1A9B8]">{current.vi}</p>
              {(current.connectedSpeechVi || current.connectedSpeechEn) && (
                <div className="rounded-xl bg-[#FBBF24]/10 border border-[#FBBF24]/25 px-3 py-2 text-xs text-[#FDE68A] flex items-start gap-2">
                  <Volume2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#FBBF24]" aria-hidden="true" />
                  <span>{vi ? current.connectedSpeechVi : current.connectedSpeechEn}</span>
                </div>
              )}
            </div>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2">
            <button
              type="button"
              onClick={goPrev}
              className="min-h-11 px-4 rounded-full border border-[var(--border-hairline)] text-xs font-semibold text-[#A1A9B8] hover:text-white cursor-pointer"
            >
              {vi ? '← Câu trước' : '← Prev'}
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={resetLine}
                className="flex-1 sm:flex-none min-h-11 px-4 rounded-full border border-[var(--border-hairline)] text-xs font-semibold text-[#A1A9B8] hover:text-white inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                {vi ? 'Làm lại' : 'Reset'}
              </button>
              <button
                type="button"
                onClick={goNext}
                className="flex-1 sm:flex-none min-h-11 px-5 rounded-full bg-white text-[#0F1115] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 hover:bg-white/90 cursor-pointer"
              >
                {vi ? 'Câu tiếp theo' : 'Next line'}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* MODE 2: BLIND LISTEN */}
      {mode === 'blind' && (
        <section className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] p-6 sm:p-8 text-center space-y-6">
          <div className="text-xs font-semibold text-[#A1A9B8]">
            {current.level} · {current.speaker} ·{' '}
            <span className="tabular-nums">
              {safeCursor + 1}/{pool.length}
            </span>
          </div>

          <button
            type="button"
            onClick={() => playCurrent()}
            className="w-20 h-20 rounded-full bg-[#FF5C38] text-[#0F1115] hover:bg-[#FF7152] active:scale-95 mx-auto flex items-center justify-center cursor-pointer transition-[background-color,transform] shadow-[0_12px_32px_rgba(255,92,56,0.3)]"
            aria-label={vi ? 'Nghe câu mù' : 'Play blind audio'}
          >
            <Play className="w-8 h-8 fill-current ml-0.5" aria-hidden="true" />
          </button>

          <div
            onClick={() => setRevealed((r) => !r)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setRevealed((r) => !r);
              }
            }}
            className="rounded-2xl bg-[#12151B] border border-[var(--border-hairline)] p-6 cursor-pointer max-w-2xl mx-auto space-y-2"
          >
            <p
              className={`text-xl sm:text-2xl font-bold text-white transition-[filter] duration-200 ${
                revealed ? 'blur-0' : 'blur-md select-none'
              }`}
            >
              “{current.text}”
            </p>
            {revealed && state.settings.showIpa && (
              <p className="font-ipa text-xs text-[#FF8B70]">{current.ipa}</p>
            )}
            <div className="text-[11px] text-[#7C8596] pt-1">
              {revealed
                ? vi
                  ? 'Nhấn để làm mờ lại'
                  : 'Tap to hide again'
                : vi
                  ? 'Nghe 2–3 lần trước rồi nhấn để hiện chữ'
                  : 'Listen 2–3 times first, then tap to reveal'}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowVi((s) => !s)}
              className="min-h-10 px-4 rounded-full bg-white/5 border border-[var(--border-hairline)] text-xs font-semibold text-[#A1A9B8] hover:text-white cursor-pointer"
            >
              {showVi ? current.vi : vi ? 'Hiện nghĩa tiếng Việt' : 'Show Vietnamese'}
            </button>
            <button
              type="button"
              onClick={goNext}
              className="min-h-10 px-5 rounded-full bg-white text-[#0F1115] text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
            >
              {vi ? 'Câu tiếp theo' : 'Next line'}
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </section>
      )}

      {/* MODE 3: CONNECTED SPEECH DECODER */}
      {mode === 'connected' && (
        <section className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] overflow-hidden">
          {CONNECTED_SPEECH_DECK.map((item) => (
            <div
              key={item.id}
              className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/[0.02] transition-colors"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-white font-bold">
                    {item.level}
                  </span>
                  <span className="text-[#7C8596]">{vi ? item.sceneTitleVi : item.sceneTitleEn}</span>
                </div>
                <p className="text-base font-bold text-white">“{item.text}”</p>
                {state.settings.showIpa && (
                  <p className="font-ipa text-xs text-[#FF8B70]">{item.ipa}</p>
                )}
                <p className="text-xs text-[#FDE68A]">
                  {vi ? item.connectedSpeechVi : item.connectedSpeechEn}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => playContrast(item.text, item.gender)}
                  className="min-h-10 px-4 rounded-full bg-[#FF5C38]/15 border border-[#FF5C38]/30 text-[#FF8B70] hover:bg-[#FF5C38] hover:text-[#0F1115] text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                >
                  {vi ? 'Nghe 0.7× → 1.05×' : 'Hear 0.7× → 1.05×'}
                </button>
                <AudioPlayButton text={item.text} variant="ghost" gender={item.gender} />
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
