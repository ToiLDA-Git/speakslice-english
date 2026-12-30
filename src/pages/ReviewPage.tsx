import { useState } from 'react';
import { CheckCircle2, Eye, Volume2, AlertCircle } from 'lucide-react';
import { ALL_PHRASES } from '../data/scenes';
import { useAppState } from '../state/AppState';
import { formatInterval, type SrsRating } from '../lib/srs';
import { AudioPlayButton } from '../components/AudioPlayButton';

type RecallMode = 'text' | 'audio' | 'meaning';

export function ReviewPage() {
  const { state, gradeSrsCard, resolveMistake } = useAppState();
  const vi = state.settings.uiLang === 'vi';

  const [tab, setTab] = useState<'srs' | 'mistakes'>('srs');
  const [mode, setMode] = useState<RecallMode>('text');
  const [revealed, setRevealed] = useState(false);

  const now = Date.now();
  const savedPhrases = ALL_PHRASES.filter((p) => state.savedPhraseIds.includes(p.id));
  const duePhrases = savedPhrases.filter((p) => {
    const card = state.srsCards[p.id];
    return !card || card.dueAt <= now;
  });

  const activePhrase = duePhrases[0];
  const openMistakes = state.mistakes.filter((m) => !m.resolved);

  const handleGrade = (rating: SrsRating) => {
    if (!activePhrase) return;
    gradeSrsCard(activePhrase.id, rating);
    setRevealed(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white">
            {vi ? 'Thẻ nhớ & Lỗi sai' : 'Phrase Deck & Mistakes'}
          </h1>
          <p className="text-sm text-[#A1A9B8] mt-1">
            {vi
              ? 'Thuật toán lặp lại ngắt quãng SM-2 với 3 chế độ nhớ chủ động.'
              : 'SM-2 spaced repetition with 3 active recall modes.'}
          </p>
        </div>
        <div className="inline-flex rounded-full bg-[#171A21] border border-[var(--border-hairline)] p-1 self-start">
          <button
            type="button"
            onClick={() => setTab('srs')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
              tab === 'srs' ? 'bg-[#FF5C38] text-[#0F1115]' : 'text-[#A1A9B8] hover:text-white'
            }`}
          >
            SRS ({duePhrases.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('mistakes')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
              tab === 'mistakes' ? 'bg-[#FF5C38] text-[#0F1115]' : 'text-[#A1A9B8] hover:text-white'
            }`}
          >
            {vi ? 'Lỗi sai' : 'Mistakes'} ({openMistakes.length})
          </button>
        </div>
      </div>

      {tab === 'srs' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'text', vi: 'Nhìn cụm từ', en: 'See phrase' },
                { id: 'audio', vi: 'Chỉ nghe âm thanh', en: 'Audio only' },
                { id: 'meaning', vi: 'Nhớ từ nghĩa Việt', en: 'From meaning' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={mode === m.id}
                onClick={() => {
                  setMode(m.id);
                  setRevealed(false);
                }}
                className={`min-h-9 px-3.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                  mode === m.id
                    ? 'bg-white text-[#0F1115] border-white'
                    : 'bg-[#171A21] border-[var(--border-hairline)] text-[#A1A9B8] hover:text-white'
                }`}
              >
                {vi ? m.vi : m.en}
              </button>
            ))}
          </div>

          {activePhrase ? (
            <div aria-live="polite" className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] p-8 text-center space-y-6">
              <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#FF5C38]/15 text-[#FF8B70]">
                {activePhrase.tag}
              </span>

              <div className="space-y-3 py-2">
                {mode === 'text' && (
                  <>
                    <div className="text-3xl font-extrabold text-white">{activePhrase.text}</div>
                    {state.settings.showIpa && (
                      <div className="font-ipa text-sm text-[#FF8B70]">{activePhrase.ipa}</div>
                    )}
                    <div className="pt-2 flex justify-center">
                      <AudioPlayButton text={activePhrase.text} label={vi ? 'Nghe' : 'Play'} size="md" />
                    </div>
                  </>
                )}

                {mode === 'audio' && (
                  <div className="space-y-3">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-[#FF5C38]/15 text-[#FF5C38] mx-auto">
                      <Volume2 className="w-7 h-7" aria-hidden="true" />
                    </div>
                    <div className="text-sm text-[#A1A9B8]">
                      {vi ? 'Nghe và đoán xem đây là cụm từ nào' : 'Listen and recall the expression'}
                    </div>
                    <div className="flex justify-center">
                      <AudioPlayButton text={activePhrase.text} label={vi ? 'Phát âm thanh' : 'Play audio'} size="md" variant="solid" />
                    </div>
                  </div>
                )}

                {mode === 'meaning' && (
                  <div className="space-y-2">
                    <div className="text-2xl font-extrabold text-white">
                      {vi ? activePhrase.meaningVi : activePhrase.meaningEn}
                    </div>
                    <div className="text-xs text-[#A1A9B8]">
                      {vi ? 'Bạn sẽ nói câu này bằng tiếng Anh như thế nào?' : 'How do you say this naturally in English?'}
                    </div>
                  </div>
                )}
              </div>

              {!revealed ? (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="min-h-12 px-7 rounded-full bg-white text-[#0F1115] text-sm font-extrabold inline-flex items-center gap-2 hover:bg-white/90 cursor-pointer"
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  {vi ? 'Hiện đáp án' : 'Reveal answer'}
                </button>
              ) : (
                <div className="space-y-5 border-t border-[var(--border-hairline)] pt-5">
                  <div className="space-y-1.5">
                    <div className="text-xl font-extrabold text-[#FF8B70]">{activePhrase.text}</div>
                    <div className="text-sm font-semibold text-white">
                      {vi ? activePhrase.meaningVi : activePhrase.meaningEn}
                    </div>
                    <p className="text-xs text-[#A1A9B8] max-w-md mx-auto">
                      {vi ? activePhrase.nuanceVi : activePhrase.nuanceEn}
                    </p>
                    <p className="text-xs text-[#7C8596] italic pt-1">“{activePhrase.example}”</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'again', labelVi: 'Quên rồi', labelEn: 'Again', days: 0, cls: 'bg-rose-500/15 text-rose-300 border-rose-500/30 hover:bg-rose-500/25' },
                        { id: 'hard', labelVi: 'Hơi khó', labelEn: 'Hard', days: 1, cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30 hover:bg-amber-500/25' },
                        { id: 'good', labelVi: 'Nhớ ổn', labelEn: 'Good', days: 4, cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30 hover:bg-sky-500/25' },
                        { id: 'easy', labelVi: 'Quá dễ', labelEn: 'Easy', days: 7, cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30 hover:bg-emerald-500/25' },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => handleGrade(btn.id)}
                        className={`min-h-12 rounded-2xl border py-2.5 px-3 text-center cursor-pointer transition-colors ${btn.cls}`}
                      >
                        <div className="text-xs font-bold">{vi ? btn.labelVi : btn.labelEn}</div>
                        <div className="tabular-nums text-[11px] opacity-80 mt-0.5">
                          {formatInterval(btn.days, state.settings.uiLang)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] p-10 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#34D399] mx-auto" aria-hidden="true" />
              <div className="font-bold text-white">
                {vi ? 'Bạn đã ôn hết thẻ đến hạn hôm nay!' : 'All caught up for today!'}
              </div>
              <p className="text-xs text-[#A1A9B8]">
                {vi
                  ? 'Hãy học thêm tập mới để lưu thêm cụm từ thực tế.'
                  : 'Complete another episode to add more natural phrases.'}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {openMistakes.length === 0 ? (
            <div className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] p-10 text-center space-y-2">
              <CheckCircle2 className="w-9 h-9 text-[#34D399] mx-auto" aria-hidden="true" />
              <div className="font-bold text-white text-sm">
                {vi ? 'Chưa có lỗi sai nào cần sửa.' : 'No open mistakes right now.'}
              </div>
            </div>
          ) : (
            openMistakes.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl bg-[#171A21] border border-[var(--border-hairline)] p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#FB7185]">
                    <AlertCircle className="w-4 h-4" aria-hidden="true" />
                    <span>{m.prompt}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => resolveMistake(m.id)}
                    className="text-xs font-semibold text-[#34D399] hover:underline shrink-0 cursor-pointer"
                  >
                    {vi ? 'Đánh dấu đã hiểu' : 'Mark mastered'}
                  </button>
                </div>
                <div className="text-xs space-y-1">
                  <div className="text-[#FB7185] line-through">{m.userAnswer}</div>
                  <div className="text-[#34D399] font-bold">{m.correctAnswer}</div>
                  <div className="text-[#A1A9B8] pt-1">
                    {vi ? m.explanationVi : m.explanationEn}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
