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

  // Shadowing state
  const [shadowIdx, setShadowIdx] = useState(0);
  const [listening, setListening] = useState(false);
  const [spokenText, setSpokenText] = useState('');
  const [shadowScore, setShadowScore] = useState<ShadowingScore | null>(null);
  const [micNote, setMicNote] = useState<string | null>(null);

  // Drill state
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
    <div className="min-h-dvh bg-[var(--bg-canvas)] flex flex-col">
      {/* Focused Player Header */}
      <header className="sticky top-0 z-20 bg-white border-b border-[var(--border-subtle)] px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            stopAllAudio();
            onExit();
          }}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">{vi ? 'Thoát' : 'Exit'}</span>
        </button>

        <div className="flex-1 max-w-md space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
            <span className="truncate">{vi ? scene.titleVi : scene.titleEn}</span>
            <span>{stepLabels[step]}</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-[width] duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {[0.75, 1, 1.15].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => updateSettings({ speechRate: r })}
              className={`h-7 px-2 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                state.settings.speechRate === r
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {r}×
            </button>
          ))}
        </div>
      </header>

      {/* Body */}
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-6 pb-28">
        {/* STEP 1: SCRIPT */}
        {step === 'script' && (
          <div className="space-y-5">
            <div className="rounded-2xl bg-white border border-[var(--border-subtle)] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="text-xs font-semibold text-blue-600">
                  {scene.level} · {scene.durationSec}s
                </div>
                <h1 className="text-xl font-extrabold text-slate-900 mt-0.5">
                  {vi ? scene.titleVi : scene.titleEn}
                </h1>
                <p className="text-xs text-slate-500 mt-1">
                  {vi ? scene.contextVi : scene.contextEn}
                </p>
              </div>
              <button
                type="button"
                onClick={() => playDialogueSequence(0)}
                className={`h-11 px-4 rounded-xl text-sm font-bold inline-flex items-center gap-2 shrink-0 cursor-pointer transition-colors ${
                  playingAll
                    ? 'bg-rose-600 text-white hover:bg-rose-700'
                    : 'bg-blue-600 text-white hover:bg-blue-700'
                }`}
              >
                {playingAll ? <Square className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
                {playingAll ? (vi ? 'Dừng phát' : 'Stop') : (vi ? 'Nghe cả đoạn' : 'Play all')}
              </button>
            </div>

            {/* Transcript Display Toggles */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => updateSettings({ showIpa: !state.settings.showIpa })}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  state.settings.showIpa
                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                    : 'bg-white border-[var(--border-subtle)] text-slate-600'
                }`}
              >
                IPA {state.settings.showIpa ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSettings({ showConnectedSpeech: !state.settings.showConnectedSpeech })
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  state.settings.showConnectedSpeech
                    ? 'bg-amber-50 border-amber-200 text-amber-800'
                    : 'bg-white border-[var(--border-subtle)] text-slate-600'
                }`}
              >
                {vi ? 'Ghi chú nối âm' : 'Connected speech'} {state.settings.showConnectedSpeech ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() =>
                  updateSettings({ showViTranslation: !state.settings.showViTranslation })
                }
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  state.settings.showViTranslation
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-white border-[var(--border-subtle)] text-slate-600'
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
                    className={`rounded-2xl border p-4 transition-[background-color,border-color] duration-150 cursor-pointer ${
                      active
                        ? 'bg-indigo-50/80 border-indigo-300'
                        : 'bg-white border-[var(--border-subtle)] hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1.5 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-900 text-white">
                            {line.speaker}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {vi ? line.roleVi : line.roleEn}
                          </span>
                        </div>
                        <p className="text-[17px] font-bold text-slate-900 leading-snug">
                          {line.text}
                        </p>
                        {state.settings.showIpa && (
                          <p className="font-ipa text-xs text-blue-700">{line.ipa}</p>
                        )}
                        {state.settings.showViTranslation && (
                          <p className="text-sm text-slate-600">{line.vi}</p>
                        )}
                        {state.settings.showConnectedSpeech &&
                          (line.connectedSpeechVi || line.connectedSpeechEn) && (
                            <div className="mt-2 rounded-lg bg-amber-50 border border-amber-200/80 px-3 py-2 text-xs text-amber-900 flex items-start gap-2">
                              <Volume2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-600" />
                              <span>{vi ? line.connectedSpeechVi : line.connectedSpeechEn}</span>
                            </div>
                          )}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <AudioPlayButton
                          text={line.text}
                          gender={idx % 2 === 0 ? 'male' : 'female'}
                        />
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

        {/* STEP 2: KEY PHRASES */}
        {step === 'phrases' && (
          <div className="space-y-4">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                {vi ? 'Cụm từ ăn điểm cần nhớ' : 'Key natural expressions'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {vi
                  ? 'Lưu cụm từ để tự động đưa vào lịch ôn tập lặp lại ngắt quãng (SRS).'
                  : 'Save phrases to queue them into your SM-2 spaced repetition deck.'}
              </p>
            </div>

            {scene.phrases.map((phrase) => {
              const saved = state.savedPhraseIds.includes(phrase.id);
              return (
                <div
                  key={phrase.id}
                  className="rounded-2xl bg-white border border-[var(--border-subtle)] p-5 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
                        {phrase.tag}
                      </span>
                      <h3 className="text-xl font-extrabold text-slate-900 mt-2">{phrase.text}</h3>
                      {state.settings.showIpa && (
                        <div className="font-ipa text-xs text-blue-700 mt-0.5">{phrase.ipa}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <AudioPlayButton text={phrase.text} />
                      <button
                        type="button"
                        onClick={() => toggleSavePhrase(phrase.id)}
                        className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border cursor-pointer transition-colors ${
                          saved
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'bg-white border-[var(--border-subtle)] text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {saved ? <BookmarkCheck className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                        {saved ? (vi ? 'Đã lưu' : 'Saved') : (vi ? 'Lưu SRS' : 'Save')}
                      </button>
                    </div>
                  </div>
                  <div className="text-sm font-semibold text-slate-800">
                    {vi ? phrase.meaningVi : phrase.meaningEn}
                  </div>
                  <p className="text-xs text-slate-600">{vi ? phrase.nuanceVi : phrase.nuanceEn}</p>
                  <div className="rounded-xl bg-[var(--surface-muted)] p-3 flex items-center justify-between gap-3">
                    <div className="text-xs space-y-0.5">
                      <div className="font-semibold text-slate-900">“{phrase.example}”</div>
                      <div className="text-slate-600">{phrase.exampleVi}</div>
                    </div>
                    <AudioPlayButton text={phrase.example} variant="ghost" />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* STEP 3: GRAMMAR BITE */}
        {step === 'grammar' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-white border border-[var(--border-subtle)] p-6 space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5" />
                {vi ? 'Điểm ngữ pháp cốt lõi' : 'Structured Grammar Bite'}
              </div>
              <h2 className="text-xl font-extrabold text-slate-900">
                {vi ? scene.grammar.titleVi : scene.grammar.titleEn}
              </h2>
              <div className="rounded-xl bg-slate-900 text-white font-ipa text-sm px-4 py-3">
                {scene.grammar.pattern}
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {vi ? scene.grammar.explanationVi : scene.grammar.explanationEn}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-rose-700">
                    <XCircle className="w-4 h-4" />
                    {vi ? 'Nghe cứng / Chưa tự nhiên' : 'Textbook / Unnatural'}
                  </div>
                  <p className="text-sm font-medium text-rose-950">{scene.grammar.wrongExample}</p>
                </div>
                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4" />
                      {vi ? 'Cách người bản xứ nói' : 'Natural native phrasing'}
                    </div>
                    <AudioPlayButton text={scene.grammar.naturalExample} variant="ghost" />
                  </div>
                  <p className="text-sm font-bold text-emerald-950">{scene.grammar.naturalExample}</p>
                </div>
              </div>

              <p className="text-xs text-slate-600 bg-[var(--surface-muted)] rounded-xl p-3">
                <strong>{vi ? 'Vì sao?' : 'Why?'}</strong> {vi ? scene.grammar.whyVi : scene.grammar.whyEn}
              </p>
            </div>
          </div>
        )}

        {/* STEP 4: SHADOWING MIC */}
        {step === 'shadow' && (
          <div className="space-y-5">
            <div>
              <h2 className="text-xl font-extrabold text-slate-900">
                {vi ? 'Luyện nói nhại (Shadowing)' : 'Word-by-Word Shadowing Studio'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                {vi
                  ? 'Nghe câu mẫu rồi đọc lại. Hệ thống tô màu xanh cho từ chuẩn và đỏ cho từ bị sót.'
                  : 'Listen and repeat. Matched words highlight in green; missed words highlight in red.'}
              </p>
            </div>

            <div className="rounded-2xl bg-white border border-[var(--border-subtle)] p-6 space-y-5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>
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
                      className={`min-w-9 min-h-9 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                        i === shadowIdx ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2 text-center py-2">
                <p className="text-2xl font-extrabold text-slate-900 leading-snug">
                  “{scene.lines[shadowIdx].text}”
                </p>
                {state.settings.showIpa && (
                  <p className="font-ipa text-sm text-blue-700">{scene.lines[shadowIdx].ipa}</p>
                )}
                <p className="text-sm text-slate-500">{scene.lines[shadowIdx].vi}</p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <AudioPlayButton
                  text={scene.lines[shadowIdx].text}
                  label={vi ? 'Nghe mẫu' : 'Listen'}
                  size="md"
                  variant="soft"
                />
                <AudioPlayButton
                  text={scene.lines[shadowIdx].text}
                  rate={0.72}
                  label={vi ? 'Nghe chậm' : 'Slow 0.7×'}
                  size="md"
                  variant="ghost"
                />
                <button
                  type="button"
                  onClick={handleStartShadowing}
                  className={`h-10 px-5 rounded-xl font-bold text-sm inline-flex items-center gap-2 cursor-pointer transition-colors ${
                    listening
                      ? 'bg-rose-600 text-white animate-pulse'
                      : 'bg-blue-600 text-white hover:bg-blue-700'
                  }`}
                >
                  <Mic className="w-4 h-4" />
                  {listening ? (vi ? 'Đang nghe...' : 'Listening...') : (vi ? 'Bấm để nói' : 'Speak now')}
                </button>
              </div>

              {micNote && (
                <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                  {micNote}
                </div>
              )}

              {/* Manual / Transcript Input for Diff */}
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
                  className="flex-1 min-h-11 px-3.5 rounded-xl border border-[var(--border-subtle)] text-sm bg-[var(--surface-muted)]/50"
                />
                <button
                  type="button"
                  onClick={handleManualShadowCheck}
                  className="h-10 px-4 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer hover:bg-slate-800"
                >
                  {vi ? 'Chấm điểm' : 'Check'}
                </button>
              </div>

              {shadowScore && (
                <div aria-live="polite" className="rounded-xl bg-[var(--surface-muted)] p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">
                      {vi ? 'Độ khớp từng từ' : 'Word-by-word accuracy'}
                    </span>
                    <span
                      className={`text-sm font-extrabold ${
                        shadowScore.accuracy >= 80
                          ? 'text-emerald-600'
                          : shadowScore.accuracy >= 50
                            ? 'text-amber-600'
                            : 'text-rose-600'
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
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800 line-through decoration-rose-400'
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

        {/* STEP 5: INTERACTIVE DRILLS */}
        {step === 'drill' && currentDrill && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-extrabold text-slate-900">
                {vi ? 'Kiểm tra phản xạ nhanh' : 'Quick Reflex Drill'}
              </h2>
              <span className="text-xs font-bold text-slate-500">
                {drillIdx + 1}/{scene.drills.length}
              </span>
            </div>

            <div className="rounded-2xl bg-white border border-[var(--border-subtle)] p-6 space-y-5">
              <p className="text-base font-bold text-slate-900">
                {vi ? currentDrill.promptVi : currentDrill.promptEn}
              </p>

              {currentDrill.type === 'word_order' ? (
                <div className="space-y-4">
                  <div className="min-h-14 rounded-xl bg-[var(--surface-muted)] border border-dashed border-slate-300 p-3 flex flex-wrap gap-2 items-center">
                    {wordOrder.length === 0 ? (
                      <span className="text-xs text-slate-400">
                        {vi ? 'Chạm vào các từ bên dưới để ghép câu...' : 'Tap words below to build the sentence...'}
                      </span>
                    ) : (
                      wordOrder.map((w, idx) => (
                        <button
                          key={`${w}-${idx}`}
                          type="button"
                          onClick={() =>
                            !checkedDrill && setWordOrder((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-sm font-semibold cursor-pointer"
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
                          className={`px-3.5 py-2 rounded-xl border text-sm font-semibold cursor-pointer transition-colors ${
                            used
                              ? 'bg-slate-100 text-slate-300 border-slate-200 cursor-default'
                              : 'bg-white text-slate-800 border-[var(--border-subtle)] hover:border-blue-400'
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
                      'bg-white border-[var(--border-subtle)] text-slate-800 hover:border-blue-300';
                    if (checkedDrill && isCorrectOpt) {
                      cls = 'bg-emerald-50 border-emerald-400 text-emerald-900';
                    } else if (checkedDrill && selected && !isCorrectOpt) {
                      cls = 'bg-rose-50 border-rose-400 text-rose-900';
                    } else if (selected) {
                      cls = 'bg-blue-50 border-blue-500 text-blue-900';
                    }
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={checkedDrill}
                        onClick={() => setSelectedOption(opt)}
                        className={`w-full text-left rounded-xl border p-4 text-sm font-semibold transition-colors cursor-pointer ${cls}`}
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
                  className="h-11 px-6 rounded-xl bg-blue-600 text-white font-bold text-sm hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
                >
                  {vi ? 'Kiểm tra đáp án' : 'Check answer'}
                </button>
              ) : (
                <div
                  aria-live="polite"
                  className={`rounded-xl p-4 space-y-2 border ${
                    drillCorrect
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <div className="font-bold text-sm flex items-center gap-2">
                    {drillCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    {drillCorrect
                      ? (vi ? 'Chính xác!' : 'Spot on!')
                      : `${vi ? 'Đáp án đúng:' : 'Correct answer:'} ${currentDrill.answer}`}
                  </div>
                  <p className="text-xs leading-relaxed">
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
                      className="mt-2 h-9 px-4 rounded-lg bg-slate-900 text-white text-xs font-bold cursor-pointer"
                    >
                      {vi ? 'Câu tiếp theo' : 'Next question'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* SUMMARY */}
        {step === 'done' && (
          <div className="rounded-2xl bg-white border border-[var(--border-subtle)] p-8 text-center space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">
                {vi ? 'Hoàn thành xuất sắc!' : 'Slice complete!'}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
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
                className="h-11 px-5 rounded-xl border border-[var(--border-subtle)] text-slate-700 font-bold text-sm inline-flex items-center gap-2 cursor-pointer hover:bg-slate-50"
              >
                <RotateCcw className="w-4 h-4" />
                {vi ? 'Học lại' : 'Replay'}
              </button>
              <button
                type="button"
                onClick={onExit}
                className="h-11 px-6 rounded-xl bg-blue-600 text-white font-bold text-sm cursor-pointer hover:bg-blue-700"
              >
                {vi ? 'Về trang chủ' : 'Back to Today'}
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Persistent Action Footer */}
      {step !== 'done' && (
        <footer
          style={{ paddingBottom: 'var(--safe-bottom)' }}
          className="fixed bottom-0 inset-x-0 bg-white/95 backdrop-blur-md border-t border-[var(--border-subtle)] px-4 sm:px-6 min-h-18 flex items-center justify-between z-20"
        >
          <div className="text-xs font-medium text-slate-500">
            {stepLabels[step]}
          </div>
          <button
            type="button"
            onClick={handleNextStep}
            className="h-11 px-6 rounded-xl bg-blue-600 text-white font-bold text-sm inline-flex items-center gap-2 hover:bg-blue-700 cursor-pointer transition-colors"
          >
            {step === 'drill'
              ? vi
                ? 'Hoàn thành bài học'
                : 'Finish slice'
              : vi
                ? 'Tiếp tục'
                : 'Continue'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </footer>
      )}
    </div>
  );
}
