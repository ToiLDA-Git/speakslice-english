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
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            {vi ? 'Trung tâm ôn tập' : 'Review Center'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {vi
              ? 'Thuật toán lặp lại ngắt quãng SM-2 với 3 chế độ nhớ chủ động.'
              : 'SM-2 spaced repetition with 3 active recall modes.'}
          </p>
        </div>
        <div className="inline-flex rounded-xl bg-white border border-[var(--border-subtle)] p-1">
          <button
            type="button"
            onClick={() => setTab('srs')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'srs' ? 'bg-slate-900 text-white' : 'text-slate-600'
            }`}
          >
            SRS ({duePhrases.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('mistakes')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
              tab === 'mistakes' ? 'bg-slate-900 text-white' : 'text-slate-600'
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
                onClick={() => {
                  setMode(m.id);
                  setRevealed(false);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                  mode === m.id
                    ? 'bg-blue-50 border-blue-200 text-blue-700'
                    : 'bg-white border-[var(--border-subtle)] text-slate-600'
                }`}
              >
                {vi ? m.vi : m.en}
              </button>
            ))}
          </div>

          {activePhrase ? (
            <div aria-live="polite" className="rounded-2xl bg-white border border-[var(--border-subtle)] p-8 text-center space-y-6">
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
                {activePhrase.tag}
              </span>

              <div className="space-y-3 py-2">
                {mode === 'text' && (
                  <>
                    <div className="text-3xl font-extrabold text-slate-900">
                      {activePhrase.text}
                    </div>
                    {state.settings.showIpa && (
                      <div className="font-ipa text-sm text-blue-700">{activePhrase.ipa}</div>
                    )}
                    <div className="pt-1 flex justify-center">
                      <AudioPlayButton text={activePhrase.text} label={vi ? 'Nghe' : 'Play'} size="md" />
                    </div>
                  </>
                )}

                {mode === 'audio' && (
                  <div className="space-y-3">
                    <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-blue-50 text-blue-600 mx-auto">
                      <Volume2 className="w-7 h-7" />
                    </div>
                    <div className="text-sm text-slate-600">
                      {vi ? 'Nghe và đoán xem đây là cụm từ nào' : 'Listen and recall the expression'}
                    </div>
                    <div className="flex justify-center">
                      <AudioPlayButton text={activePhrase.text} label={vi ? 'Phát âm thanh' : 'Play audio'} size="md" variant="solid" />
                    </div>
                  </div>
                )}

                {mode === 'meaning' && (
                  <div className="space-y-2">
                    <div className="text-2xl font-extrabold text-slate-900">
                      {vi ? activePhrase.meaningVi : activePhrase.meaningEn}
                    </div>
                    <div className="text-xs text-slate-500">
                      {vi ? 'Bạn sẽ nói câu này bằng tiếng Anh như thế nào?' : 'How do you say this naturally in English?'}
                    </div>
                  </div>
                )}
              </div>

              {!revealed ? (
                <button
                  type="button"
                  onClick={() => setRevealed(true)}
                  className="h-11 px-6 rounded-xl bg-slate-900 text-white text-sm font-bold inline-flex items-center gap-2 hover:bg-slate-800 cursor-pointer"
                >
                  <Eye className="w-4 h-4" />
                  {vi ? 'Hiện đáp án' : 'Reveal answer'}
                </button>
              ) : (
                <div className="space-y-5 border-t border-[var(--border-subtle)] pt-5">
                  <div className="space-y-1.5">
                    <div className="text-xl font-extrabold text-blue-700">{activePhrase.text}</div>
                    <div className="text-sm font-semibold text-slate-800">
                      {vi ? activePhrase.meaningVi : activePhrase.meaningEn}
                    </div>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      {vi ? activePhrase.nuanceVi : activePhrase.nuanceEn}
                    </p>
                    <p className="text-xs text-slate-700 italic pt-1">“{activePhrase.example}”</p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {(
                      [
                        { id: 'again', labelVi: 'Quên rồi', labelEn: 'Again', days: 0, cls: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100' },
                        { id: 'hard', labelVi: 'Hơi khó', labelEn: 'Hard', days: 1, cls: 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100' },
                        { id: 'good', labelVi: 'Nhớ ổn', labelEn: 'Good', days: 4, cls: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100' },
                        { id: 'easy', labelVi: 'Quá dễ', labelEn: 'Easy', days: 7, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100' },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.id}
                        type="button"
                        onClick={() => handleGrade(btn.id)}
                        className={`min-h-12 rounded-xl border py-2.5 px-3 text-center cursor-pointer transition-colors ${btn.cls}`}
                      >
                        <div className="text-xs font-bold">{vi ? btn.labelVi : btn.labelEn}</div>
                        <div className="text-[11px] opacity-80 mt-0.5">
                          {formatInterval(btn.days, state.settings.uiLang)}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl bg-white border border-[var(--border-subtle)] p-10 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <div className="font-bold text-slate-900">
                {vi ? 'Bạn đã ôn hết thẻ đến hạn hôm nay!' : 'All caught up for today!'}
              </div>
              <p className="text-xs text-slate-500">
                {vi
                  ? 'Hãy học thêm bài hội thoại mới để lưu thêm cụm từ thực tế.'
                  : 'Complete another conversation slice to add more natural phrases.'}
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {openMistakes.length === 0 ? (
            <div className="rounded-2xl bg-white border border-[var(--border-subtle)] p-10 text-center space-y-2">
              <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto" />
              <div className="font-bold text-slate-900 text-sm">
                {vi ? 'Chưa có lỗi sai nào cần sửa.' : 'No open mistakes right now.'}
              </div>
            </div>
          ) : (
            openMistakes.map((m) => (
              <div
                key={m.id}
                className="rounded-2xl bg-white border border-[var(--border-subtle)] p-5 space-y-2.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold text-rose-700">
                    <AlertCircle className="w-4 h-4" />
                    <span>{m.prompt}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => resolveMistake(m.id)}
                    className="text-xs font-semibold text-emerald-700 hover:underline shrink-0 cursor-pointer"
                  >
                    {vi ? 'Đánh dấu đã hiểu' : 'Mark mastered'}
                  </button>
                </div>
                <div className="text-xs space-y-1">
                  <div className="text-rose-700 line-through">{m.userAnswer}</div>
                  <div className="text-emerald-700 font-bold">{m.correctAnswer}</div>
                  <div className="text-slate-600 pt-1">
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
