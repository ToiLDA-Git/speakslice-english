import { useState, useRef, useEffect } from 'react';
import {
  Headphones,
  Play,
  Square,
  Eye,
  EyeOff,
  Lightbulb,
  CheckCircle2,
  XCircle,
  ArrowRight,
  RotateCcw,
  Volume2,
  Repeat,
  ExternalLink,
  Zap,
} from 'lucide-react';
import { SCENES } from '../data/scenes';
import { useAppState } from '../state/AppState';
import { compareShadowing, type ShadowingScore } from '../lib/diff';
import { AudioPlayButton } from '../components/AudioPlayButton';
import { speakText, stopSpeaking } from '../lib/speech';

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

type ListenMode = 'gapfill' | 'reflex' | 'dictation' | 'connected';

function buildGapChallenge(text: string, seedIdx: number) {
  const words = text.split(/\s+/);
  // Pick a meaningful word (len >= 4, skip very first word if possible)
  const candidates = words
    .map((w, i) => ({ raw: w, clean: w.replace(/[^a-zA-Z']/g, ''), idx: i }))
    .filter((c) => c.clean.length >= 4);
  const chosen = candidates[seedIdx % Math.max(1, candidates.length)] ?? {
    raw: words[words.length - 1],
    clean: words[words.length - 1].replace(/[^a-zA-Z']/g, ''),
    idx: words.length - 1,
  };

  // Distractors drawn from other lines (deterministic, clean)
  const otherWords = ALL_LISTENING_LINES.flatMap((l) =>
    l.text
      .split(/\s+/)
      .map((w) => w.replace(/[^a-zA-Z']/g, '').toLowerCase())
      .filter((w) => w.length >= 4 && w !== chosen.clean.toLowerCase())
  );
  const uniqueOthers = Array.from(new Set(otherWords));
  const d1 = uniqueOthers[(seedIdx * 7 + 3) % uniqueOthers.length] ?? 'actually';
  const d2 = uniqueOthers[(seedIdx * 11 + 5) % uniqueOthers.length] ?? 'really';
  const d3 = uniqueOthers[(seedIdx * 13 + 2) % uniqueOthers.length] ?? 'better';

  const options = [chosen.clean, d1, d2, d3].map((w) => w.toLowerCase());
  const uniqueOpts = Array.from(new Set(options)).slice(0, 4);
  // Deterministic shuffle
  const shuffled = [...uniqueOpts].sort(
    (a, b) => ((a.charCodeAt(0) + seedIdx) % 7) - ((b.charCodeAt(0) + seedIdx) % 7)
  );

  return {
    words,
    blankIdx: chosen.idx,
    answer: chosen.clean,
    options: shuffled,
  };
}

function buildReflexOptions(lineIdx: number) {
  const correct = ALL_LISTENING_LINES[lineIdx];
  const others = ALL_LISTENING_LINES.filter((_, i) => i !== lineIdx);
  const d1 = others[(lineIdx * 5 + 1) % others.length];
  const d2 = others[(lineIdx * 9 + 3) % others.length];
  const list = [
    { id: correct.id, vi: correct.vi, isCorrect: true },
    { id: d1.id, vi: d1.vi, isCorrect: false },
    { id: d2.id, vi: d2.vi, isCorrect: false },
  ];
  return list.sort((a, b) => ((a.id.charCodeAt(0) + lineIdx) % 5) - ((b.id.charCodeAt(0) + lineIdx) % 5));
}

export function ListeningPage() {
  const { state, updateSettings, addXp } = useAppState();
  const vi = state.settings.uiLang === 'vi';

  const [mode, setMode] = useState<ListenMode>('gapfill');
  const [cursor, setCursor] = useState(0);
  const [levelFilter, setLevelFilter] = useState<'ALL' | 'A1' | 'A2' | 'B1' | 'B2'>('ALL');

  // Shared Loop 3× state
  const [loopStep, setLoopStep] = useState<number>(0); // 0 = idle, 1..3 = active
  const cancelLoopRef = useRef(false);

  // Gap-Fill state
  const [gapPick, setGapPick] = useState<string | null>(null);

  // Reflex Quiz state
  const [reflexPick, setReflexPick] = useState<string | null>(null);
  const [reflexTimeLeft, setReflexTimeLeft] = useState(8);
  const [reflexRunning, setReflexRunning] = useState(false);

  // Dictation state
  const [typed, setTyped] = useState('');
  const [score, setScore] = useState<ShadowingScore | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [hintWords, setHintWords] = useState(0);

  const pool =
    levelFilter === 'ALL'
      ? ALL_LISTENING_LINES
      : ALL_LISTENING_LINES.filter((l) => l.level === levelFilter);
  const safeCursor = cursor % (pool.length || 1);
  const current = pool[safeCursor] ?? ALL_LISTENING_LINES[0];
  const globalIdx = Math.max(0, ALL_LISTENING_LINES.findIndex((l) => l.id === current.id));

  const targetWords = current.text.split(/\s+/);
  const gap = buildGapChallenge(current.text, globalIdx);
  const reflexOptions = buildReflexOptions(globalIdx);

  // Countdown timer for Voscreen-style Reflex Quiz
  useEffect(() => {
    if (!reflexRunning || reflexPick) return;
    if (reflexTimeLeft <= 0) {
      setReflexRunning(false);
      return;
    }
    const id = window.setTimeout(() => setReflexTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(id);
  }, [reflexRunning, reflexTimeLeft, reflexPick]);

  useEffect(() => {
    return () => {
      cancelLoopRef.current = true;
      stopSpeaking();
    };
  }, []);

  const stopLoop = () => {
    cancelLoopRef.current = true;
    setLoopStep(0);
    stopSpeaking();
  };

  const resetLine = () => {
    stopLoop();
    setGapPick(null);
    setReflexPick(null);
    setReflexTimeLeft(8);
    setReflexRunning(false);
    setTyped('');
    setScore(null);
    setRevealed(false);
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

  const playCurrent = (rate?: number) => {
    stopLoop();
    speakText(current.text, {
      accent: state.settings.accent,
      rate: rate ?? state.settings.speechRate,
      gender: current.gender,
    });
  };

  // Speechling/VoiceTube style 3× speed ladder loop: 0.7× → 1.0× → 1.15×
  const playLoop3x = () => {
    if (loopStep > 0) {
      stopLoop();
      return;
    }
    cancelLoopRef.current = false;
    const speeds = [0.7, 1.0, 1.15];

    const run = (i: number) => {
      if (cancelLoopRef.current || i >= speeds.length) {
        setLoopStep(0);
        return;
      }
      setLoopStep(i + 1);
      speakText(current.text, {
        accent: state.settings.accent,
        rate: speeds[i],
        gender: current.gender,
        onEnd: () => {
          if (!cancelLoopRef.current) {
            window.setTimeout(() => run(i + 1), 420);
          }
        },
        onError: () => setLoopStep(0),
      });
    };

    run(0);
  };

  const handleGapAnswer = (choice: string) => {
    if (gapPick) return;
    setGapPick(choice);
    if (choice.toLowerCase() === gap.answer.toLowerCase()) addXp(8);
    else addXp(2);
  };

  const startReflexRound = () => {
    setReflexPick(null);
    setReflexTimeLeft(8);
    setReflexRunning(true);
    playCurrent(1.0);
  };

  const handleReflexAnswer = (id: string, isCorrect: boolean) => {
    if (reflexPick) return;
    setReflexPick(id);
    setReflexRunning(false);
    if (isCorrect) addXp(10);
    else addXp(2);
  };

  const checkDictation = () => {
    if (!typed.trim()) return;
    const res = compareShadowing(current.text, typed);
    setScore(res);
    setRevealed(true);
    if (res.accuracy >= 80) addXp(12);
    else addXp(3);
  };

  const playContrast = (text: string, gender: 'male' | 'female') => {
    stopLoop();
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

  const youglishUrl = (phrase: string) =>
    `https://youglish.com/pronounce/${encodeURIComponent(
      phrase.replace(/[^a-zA-Z0-9\s']/g, '').trim()
    )}/${state.settings.accent === 'en-GB' ? 'english/uk' : 'english/us'}`;

  return (
    <div className="space-y-5 w-full min-w-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF5C38] mb-1.5">
            <Headphones className="w-4 h-4" aria-hidden="true" />
            <span>{vi ? 'Phòng luyện nghe chuyên sâu' : 'Deep Listening Lab'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            {vi ? 'Nghe hiểu trước, nhìn chữ sau' : 'Train your ears before your eyes'}
          </h1>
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

      {/* 4 Compact Mode Tabs — guaranteed zero overflow on 375px–390px */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 w-full min-w-0">
        <div
          role="tablist"
          aria-label={vi ? 'Chế độ luyện nghe' : 'Listening mode'}
          className="grid grid-cols-4 gap-1 rounded-2xl sm:rounded-full bg-[#171A21] border border-[var(--border-hairline)] p-1 w-full md:w-auto"
        >
          {(
            [
              { id: 'gapfill', viShort: 'Điền từ', vi: 'Điền từ', en: 'Gap-Fill' },
              { id: 'reflex', viShort: 'Phản xạ', vi: 'Phản xạ nhanh', en: 'Reflex' },
              { id: 'dictation', viShort: 'Chép câu', vi: 'Chép chính tả', en: 'Dictation' },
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
              className={`min-h-10 px-1.5 sm:px-4 rounded-xl sm:rounded-full text-[11px] sm:text-xs font-bold cursor-pointer transition-colors text-center leading-tight ${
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

      {/* Shared Audio Deck for Gap-Fill / Dictation */}
      {mode !== 'connected' && (
        <section className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] p-4 sm:p-7 space-y-5 min-w-0">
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

          {/* One-Thumb Audio Control Strip + Loop 3× Ladder */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 py-4 px-3 rounded-2xl bg-[#12151B] border border-[var(--border-hairline)]">
            <button
              type="button"
              onClick={() => (mode === 'reflex' && !reflexRunning && !reflexPick ? startReflexRound() : playCurrent())}
              className="w-14 h-14 rounded-full bg-[#FF5C38] text-[#0F1115] hover:bg-[#FF7152] active:scale-95 flex items-center justify-center cursor-pointer transition-[background-color,transform] shrink-0"
              aria-label={vi ? 'Phát âm thanh' : 'Play audio'}
            >
              <Play className="w-6 h-6 fill-current ml-0.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={playLoop3x}
              className={`min-h-11 px-4 rounded-full text-xs font-bold inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
                loopStep > 0
                  ? 'bg-[#34D399]/20 border-[#34D399] text-[#6EE7B7]'
                  : 'bg-white/5 border-[var(--border-hairline)] text-white hover:bg-white/15'
              }`}
            >
              {loopStep > 0 ? <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" /> : <Repeat className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>
                {loopStep > 0
                  ? `${loopStep}/3 (${loopStep === 1 ? '0.7×' : loopStep === 2 ? '1.0×' : '1.15×'})`
                  : 'Loop 3×'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => playCurrent(0.7)}
              className="min-h-11 px-3.5 rounded-full bg-white/5 hover:bg-white/15 text-xs font-semibold text-[#A1A9B8] hover:text-white cursor-pointer transition-colors"
            >
              0.7×
            </button>
          </div>

          {/* MODE 1: GAP-FILL (LyricsTraining style — fast mobile tap!) */}
          {mode === 'gapfill' && (
            <div className="space-y-5">
              <p className="text-lg sm:text-xl font-bold text-white leading-relaxed text-center px-1">
                “
                {gap.words.map((w, i) =>
                  i === gap.blankIdx ? (
                    <span
                      key={i}
                      className={`inline-block mx-1 px-3 py-0.5 rounded-lg border-b-2 align-baseline ${
                        gapPick
                          ? gapPick.toLowerCase() === gap.answer.toLowerCase()
                            ? 'bg-emerald-500/20 border-[#34D399] text-[#6EE7B7]'
                            : 'bg-rose-500/20 border-[#FB7185] text-[#FDA4AF]'
                          : 'bg-[#FF5C38]/15 border-[#FF5C38] text-[#FF8B70] min-w-[72px]'
                      }`}
                    >
                      {gapPick ?? '_____'}
                    </span>
                  ) : (
                    <span key={i}>{w} </span>
                  )
                )}
                ”
              </p>

              <div className="grid grid-cols-2 gap-2.5">
                {gap.options.map((opt) => {
                  const isCorrect = opt.toLowerCase() === gap.answer.toLowerCase();
                  const picked = gapPick?.toLowerCase() === opt.toLowerCase();
                  let cls = 'bg-[#12151B] border-[var(--border-hairline)] text-white hover:border-[#FF5C38]/60';
                  if (gapPick && isCorrect) cls = 'bg-emerald-500/20 border-[#34D399] text-[#6EE7B7]';
                  else if (gapPick && picked && !isCorrect) cls = 'bg-rose-500/20 border-[#FB7185] text-[#FDA4AF]';
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(gapPick)}
                      onClick={() => handleGapAnswer(opt)}
                      className={`min-h-12 px-3 rounded-2xl border text-sm font-bold cursor-pointer transition-colors ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>

              {gapPick && (
                <div aria-live="polite" className="rounded-2xl bg-[#12151B] border border-[var(--border-hairline)] p-4 space-y-2">
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    {gapPick.toLowerCase() === gap.answer.toLowerCase() ? (
                      <span className="text-[#34D399] inline-flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        {vi ? 'Chuẩn! +8 XP' : 'Nice! +8 XP'}
                      </span>
                    ) : (
                      <span className="text-[#FB7185] inline-flex items-center gap-1">
                        <XCircle className="w-4 h-4" aria-hidden="true" />
                        {vi ? 'Từ đúng:' : 'Answer:'} {gap.answer}
                      </span>
                    )}
                  </div>
                  {state.settings.showIpa && <p className="font-ipa text-xs text-[#FF8B70]">{current.ipa}</p>}
                  <p className="text-xs text-[#A1A9B8]">{current.vi}</p>
                </div>
              )}
            </div>
          )}

          {/* MODE 2: REFLEX QUIZ (Voscreen style — blind + 8s countdown!) */}
          {mode === 'reflex' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 text-[#FBBF24] font-bold">
                  <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                  {vi ? 'Nghe mù & chọn nghĩa trong 8 giây' : 'Blind listen — pick meaning in 8s'}
                </span>
                <span className="tabular-nums font-extrabold text-white">{reflexTimeLeft}s</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-[width] duration-700 ${
                    reflexTimeLeft <= 3 ? 'bg-[#FB7185]' : 'bg-[#FBBF24]'
                  }`}
                  style={{ width: `${(reflexTimeLeft / 8) * 100}%` }}
                />
              </div>

              <div className="space-y-2.5">
                {reflexOptions.map((opt) => {
                  const picked = reflexPick === opt.id;
                  let cls = 'bg-[#12151B] border-[var(--border-hairline)] text-white hover:border-[#FF5C38]/60';
                  if ((reflexPick || reflexTimeLeft === 0) && opt.isCorrect) {
                    cls = 'bg-emerald-500/20 border-[#34D399] text-[#6EE7B7]';
                  } else if (picked && !opt.isCorrect) {
                    cls = 'bg-rose-500/20 border-[#FB7185] text-[#FDA4AF]';
                  }
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={Boolean(reflexPick) || reflexTimeLeft === 0}
                      onClick={() => handleReflexAnswer(opt.id, opt.isCorrect)}
                      className={`w-full text-left min-h-13 px-4 py-3 rounded-2xl border text-sm font-medium cursor-pointer transition-colors ${cls}`}
                    >
                      {opt.vi}
                    </button>
                  );
                })}
              </div>

              {(reflexPick || reflexTimeLeft === 0) && (
                <div aria-live="polite" className="rounded-2xl bg-[#12151B] border border-[var(--border-hairline)] p-4 space-y-1.5">
                  <p className="text-sm font-bold text-white">“{current.text}”</p>
                  {state.settings.showIpa && <p className="font-ipa text-xs text-[#FF8B70]">{current.ipa}</p>}
                </div>
              )}
            </div>
          )}

          {/* MODE 3: FULL DICTATION */}
          {mode === 'dictation' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setHintWords((h) => Math.min(targetWords.length, h + 1))}
                  className="min-h-9 px-3.5 rounded-full bg-[#FBBF24]/15 hover:bg-[#FBBF24]/25 text-xs font-semibold text-[#FDE68A] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                  {vi ? 'Gợi ý 1 từ' : 'Hint word'}
                </button>
                <button
                  type="button"
                  onClick={() => setRevealed((r) => !r)}
                  className="min-h-9 px-3.5 rounded-full bg-white/5 hover:bg-white/15 text-xs font-semibold text-[#A1A9B8] hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {revealed ? <EyeOff className="w-3.5 h-3.5" aria-hidden="true" /> : <Eye className="w-3.5 h-3.5" aria-hidden="true" />}
                  {revealed ? (vi ? 'Ẩn' : 'Hide') : (vi ? 'Xem đáp án' : 'Peek')}
                </button>
              </div>

              {hintWords > 0 && !revealed && (
                <div className="text-xs font-ipa text-[#FBBF24] text-center">
                  {targetWords.slice(0, hintWords).join(' ')} … ({targetWords.length} {vi ? 'từ' : 'words'})
                </div>
              )}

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
                  className="w-full sm:w-auto min-h-12 px-6 rounded-2xl bg-[#FF5C38] text-[#0F1115] font-extrabold text-sm hover:bg-[#FF7152] disabled:opacity-40 cursor-pointer whitespace-nowrap"
                >
                  {vi ? 'Kiểm tra' : 'Check'}
                </button>
              </form>

              {(score || revealed) && (
                <div aria-live="polite" className="rounded-2xl bg-[#12151B] border border-[var(--border-hairline)] p-4 space-y-2.5">
                  {score ? (
                    <>
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="text-[#A1A9B8]">{vi ? 'Độ khớp từng từ' : 'Accuracy'}</span>
                        <span
                          className={`tabular-nums ${
                            score.accuracy >= 80 ? 'text-[#34D399]' : score.accuracy >= 50 ? 'text-[#FBBF24]' : 'text-[#FB7185]'
                          }`}
                        >
                          {score.accuracy}% ({score.matchedCount}/{score.totalCount})
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {score.words.map((w, i) => (
                          <span
                            key={`${w.normalized}-${i}`}
                            className={`px-2 py-0.5 rounded-lg text-sm font-semibold ${
                              w.matched ? 'bg-emerald-500/20 text-[#6EE7B7]' : 'bg-rose-500/20 text-[#FDA4AF]'
                            }`}
                          >
                            {w.word}
                          </span>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-base font-bold text-white">{current.text}</p>
                  )}
                  {state.settings.showIpa && <p className="font-ipa text-xs text-[#FF8B70]">{current.ipa}</p>}
                  <p className="text-xs text-[#A1A9B8]">{current.vi}</p>
                </div>
              )}
            </div>
          )}

          {/* Bottom Nav Row + YouGlish shortcut */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-[var(--border-hairline)]">
            <a
              href={youglishUrl(current.text)}
              target="_blank"
              rel="noreferrer"
              className="min-h-10 px-4 rounded-full bg-white/5 hover:bg-white/10 text-xs font-semibold text-[#A1A9B8] hover:text-white inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              {vi ? 'Nghe thực tế trên YouGlish' : 'Hear on YouGlish'}
            </a>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={goPrev}
                className="flex-1 sm:flex-none min-h-11 px-4 rounded-full border border-[var(--border-hairline)] text-xs font-semibold text-[#A1A9B8] hover:text-white cursor-pointer"
              >
                {vi ? '← Trước' : '← Prev'}
              </button>
              <button
                type="button"
                onClick={resetLine}
                className="min-h-11 px-3.5 rounded-full border border-[var(--border-hairline)] text-xs font-semibold text-[#A1A9B8] hover:text-white inline-flex items-center justify-center cursor-pointer"
                aria-label={vi ? 'Làm lại câu này' : 'Reset line'}
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                className="flex-1 sm:flex-none min-h-11 px-5 rounded-full bg-white text-[#0F1115] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 hover:bg-white/90 cursor-pointer"
              >
                {vi ? 'Tiếp theo' : 'Next'}
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* MODE 4: CONNECTED SPEECH DECODER + YOUGLISH */}
      {mode === 'connected' && (
        <section className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] overflow-hidden">
          {CONNECTED_SPEECH_DECK.map((item) => (
            <div
              key={item.id}
              className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 hover:bg-white/[0.02] transition-colors"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2 text-[11px]">
                  <span className="px-2 py-0.5 rounded-full bg-white/10 text-white font-bold">
                    {item.level}
                  </span>
                  <span className="text-[#7C8596] truncate">{vi ? item.sceneTitleVi : item.sceneTitleEn}</span>
                </div>
                <p className="text-base font-bold text-white">“{item.text}”</p>
                {state.settings.showIpa && (
                  <p className="font-ipa text-xs text-[#FF8B70]">{item.ipa}</p>
                )}
                <div className="rounded-xl bg-[#FBBF24]/10 border border-[#FBBF24]/25 px-3 py-2 text-xs text-[#FDE68A] flex items-start gap-2">
                  <Volume2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#FBBF24]" aria-hidden="true" />
                  <span>{vi ? item.connectedSpeechVi : item.connectedSpeechEn}</span>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => playContrast(item.text, item.gender)}
                  className="min-h-10 px-4 rounded-full bg-[#FF5C38]/15 border border-[#FF5C38]/30 text-[#FF8B70] hover:bg-[#FF5C38] hover:text-[#0F1115] text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                >
                  0.7× → 1.05×
                </button>
                <a
                  href={youglishUrl(item.text)}
                  target="_blank"
                  rel="noreferrer"
                  className="min-h-10 px-3.5 rounded-full bg-white/5 hover:bg-white/15 text-[#A1A9B8] hover:text-white text-xs font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  YouGlish
                </a>
                <AudioPlayButton text={item.text} variant="ghost" gender={item.gender} />
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
