import { useState, useRef } from 'react';
import {
  ArrowLeft,
  Play,
  Square,
  Bookmark,
  BookmarkCheck,
  Mic,
  CheckCircle2,
  XCircle,
  Sparkles,
  Volume2,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import type { Scene } from '../types';
import { useAppState } from '../state/AppState';
import { speakText, stopSpeaking, getSpeechRecognitionCtor } from '../lib/speech';
import { compareShadowing, type ShadowingScore } from '../lib/diff';
import { AudioPlayButton } from '../components/AudioPlayButton';

interface ScenePlayerPageProps {
  scene: Scene;
  onExit: () => void;
}

type Step = 'script' | 'phrases' | 'grammar' | 'shadow' | 'drill' | 'done';
const STEPS: Step[] = ['script', 'phrases', 'grammar', 'shadow', 'drill'];

export function ScenePlayerPage({ scene, onExit }: ScenePlayerPageProps) {
  const { state, updateSettings, toggleSavePhrase, completeScene, addMistake } = useAppState();
  const vi = state.settings.uiLang === 'vi';

  const [step, setStep] = useState<Step>('script');
  const [activeLineIdx, setActiveLineIdx] = useState<number>(0);
  const [playingAll, setPlayingAll] = useState(false);
  const cancelAllRef = useRef(false);

  const [shadowIdx, setShadowIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [shadowScore, setShadowScore] = useState<ShadowingScore | null>(null);
  const [micNote, setMicNote] = useState<string | null>(null);

  const [drillIdx, setDrillIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [wordOrder, setWordOrder] = useState<string[]>([]);
  const [checkedDrill, setCheckedDrill] = useState(false);
  const [drillCorrect, setDrillCorrect] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  const stepIndex = step === 'done' ? STEPS.length : STEPS.indexOf(step);
  const progressPct = Math.round(((stepIndex + (step === 'done' ? 0 : 0.4)) / STEPS.length) * 100);

  const stopAllAudio = () => {
    cancelAllRef.current = true;
    setPlayingAll(false);
    stopSpeaking();
  };

  const playDialogueSequence = (startIdx = 0) => {
    if (playingAll) {
      stopAllAudio();
      return;
    }
    cancelAllRef.current = false;
    setPlayingAll(true);

    const playAt = (idx: number) => {
      if (cancelAllRef.current || idx >= scene.lines.length) {
        setPlayingAll(false);
        return;
      }
      setActiveLineIdx(idx);
      const line = scene.lines[idx];
      speakText(line.text, {
        accent: state.settings.accent,
        rate: state.settings.speechRate,
        gender: idx % 2 === 0 ? 'male' : 'female',
        onEnd: () => {
          if (!cancelAllRef.current) {
            window.setTimeout(() => playAt(idx + 1), 350);
          }
        },
        onError: () => setPlayingAll(false),
      });
    };

    playAt(startIdx);
  };

  const handleStartShadowing = () => {
    const target = scene.lines[shadowIdx].text;
    const Ctor = getSpeechRecognitionCtor();
    setMicNote(null);

    if (!Ctor) {
      setMicNote(
        vi
          ? 'Trình duyệt không hỗ trợ ghi âm trực tiếp. Hãy gõ câu bạn vừa đọc vào ô bên dưới để chấm điểm từng từ.'
          : 'Live mic recognition is unavailable in this browser. Type what you said below to check your word diff.'
      );
      return;
    }

    const rec = new Ctor();
    rec.lang = state.settings.accent;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    setListening(true);

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      setSpokenText(transcript);
      setShadowScore(compareShadowing(target, transcript));
      setListening(false);
    };
    rec.onerror = () => {
      setListening(false);
      setMicNote(
        vi
          ? 'Không thể truy cập micro. Bạn có thể tự nhập câu đã đọc vào ô bên dưới.'
          : 'Microphone unavailable. You can type your spoken sentence below.'
      );
    };
    rec.onend = () => setListening(false);
    rec.start();
  };

  const handleManualShadowCheck = () => {
    if (!spokenText.trim()) return;
    setShadowScore(compareShadowing(scene.lines[shadowIdx].text, spokenText));
  };

  const currentDrill = scene.drills[drillIdx];

  const checkCurrentDrill = () => {
    if (!currentDrill) return;
    const answer =
      currentDrill.type === 'word_order' ? wordOrder.join(' ').trim() : (selectedOption ?? '').trim();
    if (!answer) return;

    const isRight = answer.toLowerCase() === currentDrill.answer.toLowerCase();
    setDrillCorrect(isRight);
    setCheckedDrill(true);
    if (isRight) {
      setCorrectCount((c) => c + 1);
    } else {
      addMistake({
        sceneId: scene.id,
        prompt: vi ? currentDrill.promptVi : currentDrill.promptEn,
        userAnswer: answer,
        correctAnswer: currentDrill.answer,
        explanationVi: currentDrill.explanationVi,
        explanationEn: currentDrill.explanationEn,
      });
    }
  };

  const handleNextStep = () => {
    stopAllAudio();
    if (step === 'script') setStep('phrases');
    else if (step === 'phrases') setStep('grammar');
    else if (step === 'grammar') setStep('shadow');
    else if (step === 'shadow') setStep('drill');
    else if (step === 'drill') {
      completeScene(
        scene.id,
        scene.xpReward,
        scene.phrases.map((p) => p.id)
      );
      setStep('done');
    }
  };

  const stepLabels: Record<Step, string> = {
    script: vi ? '1. Hội thoại' : '1. Dialogue',
    phrases: vi ? '2. Cụm từ' : '2. Phrases',
    grammar: vi ? '3. Ngữ pháp' : '3. Grammar',
    shadow: vi ? '4. Shadowing' : '4. Shadowing',
    drill: vi ? '5. Luyện tập' : '5. Drills',
    done: vi ? 'Hoàn thành' : 'Done',
  };

  return (
    <div className="min-h-dvh bg-[var(--bg-canvas)] text-[var(--ink-primary)] flex flex-col">
      {/* Studio Recording Header */}
      <header className="sticky top-0 z-20 bg-[#0F1115]/95 backdrop-blur-lg border-b border-[var(--border-hairline)] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            stopAllAudio();
            onExit();
          }}
          className="inline-flex items-center gap-2 text-sm font-semibold text-[#A1A9B8] hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span className="hidden sm:inline">{vi ? 'Studio' : 'Studio'}</span>
        </button>

        <div className="flex-1 max-w-md space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#A1A9B8]">
            <span className="truncate">{vi ? scene.titleVi : scene.titleEn}</span>
            <span className="text-[#FF8B70] shrink-0">{stepLabels[step]}</span>
          </div>
          <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#FF5C38] rounded-full transition-[width] duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-full bg-[#171A21] border border-[var(--border-hairline)] p-0.5">
          {[0.75, 1, 1.15].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => updateSettings({ speechRate: r })}
              className={`min-h-7 px-2.5 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                state.settings.speechRate === r
                  ? 'bg-[#FF5C38] text-[#0F1115]'
                  : 'text-[#A1A9B8] hover:text-white'
              }`}
            >
              {r}×
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-7 pb-32">
        {step === 'script' && (
          <div className="space-y-5">
            <div className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-bold text-[#FF8B70]">
                  {scene.level} · {scene.durationSec}s
                </div>
                <h1 className="text-2xl font-extrabold text-white mt-0.5">
                  {vi ? scene.titleVi : scene.titleEn}
                </h1>
                <p className="text-xs text-[#A1A9B8] mt-1">
                  {vi ? scene.contextVi : scene.contextEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => playDialogueSequence(0)}
                className={`min-h-11 px-5 rounded-full text-sm font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer transition-colors whitespace-nowrap ${
                  playingAll
                    ? 'bg-rose-500 text-white hover:bg-rose-600'
                    : 'bg-[#FF5C38] text-[#0F1115] hover:bg-[#FF7152]'
                }`}
              >
                {playingAll ? <Square className="w-4 h-4 fill-current" aria-hidden="true" /> : <Play className="w-4 h-4 fill-current" aria-hidden="true" />}
                {playingAll ? (vi ? 'Dừng phát' : 'Stop') : (vi ? 'Nghe cả tập' : 'Play all')}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                aria-pressed={state.settings.showIpa}
                onClick={() => updateSettings({ showIpa: !state.settings.showIpa })}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                  state.settings.showIpa
                    ? 'bg-[#FF5C38]/15 border-[#FF5C38]/40 text-[#FF8B70]'
                    : 'bg-[#171A21] border-[var(--border-hairline)] text-[#A1A9B8]'
                }`}
              >
                IPA {state.settings.showIpa ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                aria-pressed={state.settings.showConnectedSpeech}
                onClick={() =>
                  updateSettings({ showConnectedSpeech: !state.settings.showConnectedSpeech })
                }
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                  state.settings.showConnectedSpeech
                    ? 'bg-[#FBBF24]/15 border-[#FBBF24]/40 text-[#FDE68A]'
                    : 'bg-[#171A21] border-[var(--border-hairline)] text-[#A1A9B8]'
                }`}
              >
                {vi ? 'Ghi chú nối âm' : 'Connected speech'} {state.settings.showConnectedSpeech ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                aria-pressed={state.settings.showViTranslation}
                onClick={() =>
                  updateSettings({ showViTranslation: !state.settings.showViTranslation })
                }
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer ${
                  state.settings.showViTranslation
                    ? 'bg-[#34D399]/15 border-[#34D399]/40 text-[#6EE7B7]'
                    : 'bg-[#171A21] border-[var(--border-hairline)] text-[#A1A9B8]'
                }`}
              >
                {vi ? 'Dịch tiếng Việt' : 'Translation'} {state.settings.showViTranslation ? 'ON' : 'OFF'}
              </button>
            </div>

            <div className="space-y-3">
              {scene.lines.map((line, idx) => {
                const active = activeLineIdx === idx;
                return (
                  <div
                    key={line.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setActiveLineIdx(idx)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveLineIdx(idx);
                      }
                    }}
                    className={`rounded-2xl border p-4 transition-[background-color,border-color] cursor-pointer ${
                      active
                        ? 'bg-[#20242E] border-[#FF5C38]/50'
                        : 'bg-[#171A21] border-[var(--border-hairline)] hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5 flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/10 text-white">
                            {line.speaker}
                          </span>
                          <span className="text-[11px] text-[#7C8596]">
                            {vi ? line.roleVi : line.roleEn}
                          </span>
                        </div>
                        <p className="text-[17px] font-bold text-white leading-snug">{line.text}</p>
                        {state.settings.showIpa && (
                          <p className="font-ipa text-xs text-[#FF8B70]">{line.ipa}</p>
                        )}
                        {state.settings.showViTranslation && (
                          <p className="text-sm text-[#A1A9B8]">{line.vi}</p>
                        )}
                        {state.settings.showConnectedSpeech &&
                          (line.connectedSpeechVi || line.connectedSpeechEn) && (
                            <div className="mt-2 rounded-xl bg-[#FBBF24]/10 border border-[#FBBF24]/25 px-3 py-2 text-xs text-[#FDE68A] flex items-start gap-2">
                              <Volume2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#FBBF24]" aria-hidden="true" />
                              <span>{vi ? line.connectedSpeechVi : line.connectedSpeechEn}</span>
                            </div>
                          )}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <AudioPlayButton text={line.text} gender={idx % 2 === 0 ? 'male' : 'female'} />
                        <AudioPlayButton
                          text={line.text}
                          rate={0.72}
                          label="0.7×"
                          variant="ghost"
                          gender={idx % 2 === 0 ? 'male' : 'female'}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {step === 'phrases' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-2xl font-extrabold text-white">
                {vi ? 'Cụm từ ăn điểm cần nhớ' : 'Key natural expressions'}
              </h2>
              <p className="text-sm text-[#A1A9B8] mt-1">
                {vi
                  ? 'Lưu cụm từ để tự động đưa vào lịch ôn tập SM-2.'
                  : 'Save phrases to queue them into your SM-2 deck.'}
              </p>
            </div>

            {scene.phrases.map((phrase) => {
              const saved = state.savedPhraseIds.includes(phrase.id);
              return (
                <div
                  key={phrase.id}
                  className="rounded-2xl bg-[#171A21] border border-[var(--border-hairline)] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#FF5C38]/15 text-[#FF8B70]">
                        {phrase.tag}
                      </span>
                      <h3 className="text-xl font-extrabold text-white mt-2">{phrase.text}</h3>
                      {state.settings.showIpa && (
                        <div className="font-ipa text-xs text-[#FF8B70] mt-0.5">{phrase.ipa}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <AudioPlayButton text={phrase.text} />
                      <button
                        type="button"
                        onClick={() => toggleSavePhrase(phrase.id)}
                        className={`min-h-9 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
                          saved
                            ? 'bg-[#34D399]/15 border-[#34D399]/40 text-[#6EE7B7]'
                            : 'bg-white/5 border-[var(--border-hairline)] text-[#A1A9B8] hover:text-white'
                        }`}
                      >
                        {saved ? <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" /> : <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />}
                        {saved ? (vi ? 'Đã lưu' : 'Saved') : (vi ? 'Lưu SRS' : 'Save')}
                      </button>
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-white">
                    {vi ? phrase.meaningVi : phrase.meaningEn}
                  </div>
                  <p className="text-xs text-[#A1A9B8]">{vi ? phrase.nuanceVi : phrase.nuanceEn}</p>
                  <div className="rounded-xl bg-[#12151B] p-3 flex items-center justify-between gap-3">
                    <div className="text-xs space-y-0.5">
                      <div className="font-semibold text-white">“{phrase.example}”</div>
                      <div className="text-[#A1A9B8]">{phrase.exampleVi}</div>
                    </div>
                    <AudioPlayButton text={phrase.example} variant="ghost" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {step === 'grammar' && (
          <div className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] p-6 space-y-4">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FBBF24] bg-[#FBBF24]/15 px-3 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              {vi ? 'Điểm ngữ pháp cốt lõi' : 'Structured Grammar Bite'}
            </div>
            <h2 className="text-2xl font-extrabold text-white">
              {vi ? scene.grammar.titleVi : scene.grammar.titleEn}
            </h2>
            <div className="rounded-xl bg-[#0F1115] border border-[var(--border-hairline)] text-[#FF8B70] font-ipa text-sm px-4 py-3">
              {scene.grammar.pattern}
            </div>
            <p className="text-sm text-[#A1A9B8] leading-relaxed">
              {vi ? scene.grammar.explanationVi : scene.grammar.explanationEn}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              <div className="rounded-2xl bg-rose-500/10 border border-rose-500/25 p-4 space-y-1.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#FB7185]">
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  {vi ? 'Nghe cứng / Chưa tự nhiên' : 'Textbook / Unnatural'}
                </div>
                <p className="text-sm font-medium text-rose-100">{scene.grammar.wrongExample}</p>
              </div>
              <div className="rounded-2xl bg-emerald-500/10 border border-emerald-500/25 p-4 space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#34D399]">
                    <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                    {vi ? 'Cách người bản xứ nói' : 'Natural native phrasing'}
                  </div>
                  <AudioPlayButton text={scene.grammar.naturalExample} variant="ghost" />
                </div>
                <p className="text-sm font-bold text-emerald-100">{scene.grammar.naturalExample}</p>
              </div>
            </div>
            <p className="text-xs text-[#A1A9B8] bg-[#12151B] rounded-xl p-3">
              <strong className="text-white">{vi ? 'Vì sao?' : 'Why?'}</strong> {vi ? scene.grammar.whyVi : scene.grammar.whyEn}
            </p>
          </div>
        )}

        {step === 'shadow' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-2xl font-extrabold text-white">
                {vi ? 'Phòng thu Shadowing' : 'Word-by-Word Shadowing Booth'}
              </h2>
              <p className="text-sm text-[#A1A9B8] mt-1">
                {vi
                  ? 'Nghe câu mẫu rồi đọc lại. Từ chuẩn tô xanh, từ sót tô đỏ.'
                  : 'Listen and repeat. Matched words highlight green; missed words highlight red.'}
              </p>
            </div>

            <div className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] p-6 space-y-5">
              <div className="flex items-center justify-between text-xs font-semibold text-[#A1A9B8]">
                <span className="tabular-nums">
                  {vi ? 'Câu' : 'Line'} {shadowIdx + 1}/{scene.lines.length}
                </span>
                <div className="flex gap-1.5">
                  {scene.lines.map((l, i) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => {
                        setShadowIdx(i);
                        setSpokenText('');
                        setShadowScore(null);
                      }}
                      className={`min-w-9 min-h-9 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                        i === shadowIdx ? 'bg-[#FF5C38] text-[#0F1115]' : 'bg-white/10 text-[#A1A9B8] hover:text-white'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 text-center py-3">
                <p className="text-2xl font-extrabold text-white leading-snug">
                  “{scene.lines[shadowIdx].text}”
                </p>
                {state.settings.showIpa && (
                  <p className="font-ipa text-sm text-[#FF8B70]">{scene.lines[shadowIdx].ipa}</p>
                )}
                <p className="text-sm text-[#A1A9B8]">{scene.lines[shadowIdx].vi}</p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <AudioPlayButton text={scene.lines[shadowIdx].text} label={vi ? 'Nghe mẫu' : 'Listen'} size="md" variant="soft" />
                <AudioPlayButton text={scene.lines[shadowIdx].text} rate={0.72} label={vi ? 'Nghe chậm' : 'Slow 0.7×'} size="md" variant="ghost" />
                <button
                  type="button"
                  onClick={handleStartShadowing}
                  className={`min-h-11 px-5 rounded-full font-bold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors ${
                    listening
                      ? 'bg-rose-500 text-white animate-pulse'
                      : 'bg-[#FF5C38] text-[#0F1115] hover:bg-[#FF7152]'
                  }`}
                >
                  <Mic className="w-4 h-4" aria-hidden="true" />
                  {listening ? (vi ? 'Đang nghe…' : 'Listening…') : (vi ? 'Bấm để nói' : 'Speak now')}
                </button>
              </div>

              {micNote && (
                <div className="text-xs text-[#FDE68A] bg-[#FBBF24]/10 border border-[#FBBF24]/25 rounded-xl p-3">
                  {micNote}
                </div>
              )}

              <div className="flex gap-2 pt-1">
                <input
                  type="text"
                  autoComplete="off"
                  aria-label={vi ? 'Câu tiếng Anh bạn vừa nói' : 'Your spoken English sentence'}
                  value={spokenText}
                  onChange={(e) => setSpokenText(e.target.value)}
                  placeholder={
                    vi
                      ? 'Câu bạn vừa nói sẽ hiện ở đây (hoặc tự gõ để kiểm tra)…'
                      : 'Your transcript appears here (or type manually to test)…'
                  }
                  className="flex-1 min-h-11 px-4 rounded-full border border-[var(--border-hairline)] text-base sm:text-sm bg-[#0F1115] text-white placeholder:text-[#7C8596]"
                />
                <button
                  type="button"
                  onClick={handleManualShadowCheck}
                  className="min-h-11 px-5 rounded-full bg-white text-[#0F1115] text-xs font-extrabold cursor-pointer hover:bg-white/90"
                >
                  {vi ? 'Chấm điểm' : 'Check'}
                </button>
              </div>

              {shadowScore && (
                <div aria-live="polite" className="rounded-2xl bg-[#12151B] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#A1A9B8]">
                      {vi ? 'Độ khớp từng từ' : 'Word-by-word accuracy'}
                    </span>
                    <span
                      className={`tabular-nums text-sm font-extrabold ${
                        shadowScore.accuracy >= 80
                          ? 'text-[#34D399]'
                          : shadowScore.accuracy >= 50
                            ? 'text-[#FBBF24]'
                            : 'text-[#FB7185]'
                      }`}
                    >
                      {shadowScore.accuracy}% ({shadowScore.matchedCount}/{shadowScore.totalCount})
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {shadowScore.words.map((w, idx) => (
                      <span
                        key={`${w.normalized}-${idx}`}
                        className={`px-2.5 py-1 rounded-lg text-sm font-semibold ${
                          w.matched
                            ? 'bg-emerald-500/20 text-[#6EE7B7]'
                            : 'bg-rose-500/20 text-[#FDA4AF] line-through'
                        }`}
                      >
                        {w.word}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {step === 'drill' && currentDrill && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-extrabold text-white">
                {vi ? 'Kiểm tra phản xạ nhanh' : 'Quick Reflex Drill'}
              </h2>
              <span className="tabular-nums text-xs font-bold text-[#A1A9B8]">
                {drillIdx + 1}/{scene.drills.length}
              </span>
            </div>

            <div className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] p-6 space-y-5">
              <p className="text-base font-bold text-white">
                {vi ? currentDrill.promptVi : currentDrill.promptEn}
              </p>

              {currentDrill.type === 'word_order' ? (
                <div className="space-y-4">
                  <div className="min-h-14 rounded-2xl bg-[#0F1115] border border-dashed border-white/20 p-3 flex flex-wrap gap-2 items-center">
                    {wordOrder.length === 0 ? (
                      <span className="text-xs text-[#7C8596]">
                        {vi ? 'Chạm vào các từ bên dưới để ghép câu…' : 'Tap words below to build the sentence…'}
                      </span>
                    ) : (
                      wordOrder.map((w, idx) => (
                        <button
                          key={`${w}-${idx}`}
                          type="button"
                          onClick={() =>
                            !checkedDrill && setWordOrder((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="px-3 py-1.5 rounded-full bg-[#FF5C38] text-[#0F1115] text-sm font-bold cursor-pointer"
                        >
                          {w}
                        </button>
                      ))
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {currentDrill.options.map((w) => {
                      const used = wordOrder.includes(w);
                      return (
                        <button
                          key={w}
                          type="button"
                          disabled={used || checkedDrill}
                          onClick={() => setWordOrder((prev) => [...prev, w])}
                          className={`px-4 py-2 rounded-full border text-sm font-semibold cursor-pointer transition-colors ${
                            used
                              ? 'bg-white/5 text-white/25 border-white/5 cursor-default'
                              : 'bg-[#20242E] text-white border-[var(--border-hairline)] hover:border-[#FF5C38]/60'
                          }`}
                        >
                          {w}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {currentDrill.options.map((opt) => {
                    const selected = selectedOption === opt;
                    const isCorrectOpt = opt === currentDrill.answer;
                    let cls =
                      'bg-[#12151B] border-[var(--border-hairline)] text-white hover:border-white/30';
                    if (checkedDrill && isCorrectOpt) {
                      cls = 'bg-emerald-500/15 border-emerald-500/50 text-emerald-200';
                    } else if (checkedDrill && selected && !isCorrectOpt) {
                      cls = 'bg-rose-500/15 border-rose-500/50 text-rose-200';
                    } else if (selected) {
                      cls = 'bg-[#FF5C38]/15 border-[#FF5C38] text-white';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={checkedDrill}
                        onClick={() => setSelectedOption(opt)}
                        className={`w-full text-left rounded-2xl border p-4 text-sm font-semibold transition-colors cursor-pointer ${cls}`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {!checkedDrill ? (
                <button
                  type="button"
                  onClick={checkCurrentDrill}
                  disabled={
                    currentDrill.type === 'word_order'
                      ? wordOrder.length !== currentDrill.options.length
                      : !selectedOption
                  }
                  className="min-h-11 px-6 rounded-full bg-[#FF5C38] text-[#0F1115] font-extrabold text-sm hover:bg-[#FF7152] disabled:opacity-40 cursor-pointer"
                >
                  {vi ? 'Kiểm tra đáp án' : 'Check answer'}
                </button>
              ) : (
                <div
                  aria-live="polite"
                  className={`rounded-2xl p-4 space-y-2 border ${
                    drillCorrect
                      ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-100'
                      : 'bg-rose-500/10 border-rose-500/30 text-rose-100'
                  }`}
                >
                  <div className="font-bold text-sm flex items-center gap-2">
                    {drillCorrect ? <CheckCircle2 className="w-4 h-4 text-[#34D399]" aria-hidden="true" /> : <XCircle className="w-4 h-4 text-[#FB7185]" aria-hidden="true" />}
                    {drillCorrect
                      ? (vi ? 'Chính xác!' : 'Spot on!')
                      : `${vi ? 'Đáp án đúng:' : 'Correct answer:'} ${currentDrill.answer}`}
                  </div>
                  <p className="text-xs leading-relaxed opacity-90">
                    {vi ? currentDrill.explanationVi : currentDrill.explanationEn}
                  </p>
                  {drillIdx < scene.drills.length - 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setDrillIdx((i) => i + 1);
                        setSelectedOption(null);
                        setWordOrder([]);
                        setCheckedDrill(false);
                      }}
                      className="mt-2 min-h-9 px-4 rounded-full bg-white text-[#0F1115] text-xs font-extrabold cursor-pointer"
                    >
                      {vi ? 'Câu tiếp theo' : 'Next question'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {step === 'done' && (
          <div className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-500/15 text-[#34D399] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-white">
                {vi ? 'Hoàn thành xuất sắc!' : 'Episode complete!'}
              </h2>
              <p className="tabular-nums text-sm text-[#A1A9B8] mt-1">
                +{scene.xpReward} XP · {correctCount}/{scene.drills.length}{' '}
                {vi ? 'câu đúng' : 'correct'} · {scene.phrases.length}{' '}
                {vi ? 'cụm từ đã vào SRS' : 'phrases queued to SRS'}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setStep('script');
                  setDrillIdx(0);
                  setSelectedOption(null);
                  setWordOrder([]);
                  setCheckedDrill(false);
                  setCorrectCount(0);
                }}
                className="min-h-11 px-5 rounded-full border border-[var(--border-hairline)] text-white font-bold text-sm inline-flex items-center gap-2 cursor-pointer hover:bg-white/10"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                {vi ? 'Học lại' : 'Replay'}
              </button>
              <button
                type="button"
                onClick={onExit}
                className="min-h-11 px-6 rounded-full bg-[#FF5C38] text-[#0F1115] font-extrabold text-sm cursor-pointer hover:bg-[#FF7152]"
              >
                {vi ? 'Về Studio' : 'Back to Studio'}
              </button>
            </div>
          </div>
        )}
      </main>

      {step !== 'done' && (
        <footer
          style={{ paddingBottom: 'var(--safe-bottom)' }}
          className="fixed bottom-0 inset-x-0 bg-[#14171E]/95 backdrop-blur-lg border-t border-[var(--border-hairline)] px-4 sm:px-6 min-h-18 flex items-center justify-between z-20"
        >
          <div className="text-xs font-semibold text-[#A1A9B8]">{stepLabels[step]}</div>
          <button
            type="button"
            onClick={handleNextStep}
            className="min-h-11 px-6 rounded-full bg-[#FF5C38] text-[#0F1115] font-extrabold text-sm inline-flex items-center gap-2 hover:bg-[#FF7152] cursor-pointer transition-colors"
          >
            {step === 'drill'
              ? vi
                ? 'Hoàn thành tập'
                : 'Finish episode'
              : vi
                ? 'Tiếp tục'
                : 'Continue'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </footer>
      )}
    </div>
  );
}
