import { useState } from 'react';
import { Play, CheckCircle2, Clock, Mic, RotateCcw, Bookmark, Sparkles } from 'lucide-react';
import { SCENES } from '../data/scenes';
import type { SceneCategory } from '../types';
import { useAppState } from '../state/AppState';
import { AudioPlayButton } from '../components/AudioPlayButton';

interface HomePageProps {
  onOpenScene: (sceneId: string) => void;
  onGoSpeak: () => void;
  onGoReview: () => void;
}

const CATEGORIES: { id: SceneCategory | 'all'; vi: string; en: string }[] = [
  { id: 'all', vi: 'Tất cả', en: 'All' },
  { id: 'coffee', vi: 'Cà phê & Đời sống', en: 'Café' },
  { id: 'social', vi: 'Bắt chuyện', en: 'Small talk' },
  { id: 'work', vi: 'Công sở & Tech', en: 'Work' },
  { id: 'travel', vi: 'Du lịch', en: 'Travel' },
];

export function HomePage({ onOpenScene, onGoSpeak, onGoReview }: HomePageProps) {
  const { state, dueSrsCount } = useAppState();
  const vi = state.settings.uiLang === 'vi';
  const [category, setCategory] = useState<SceneCategory | 'all'>('all');

  const featured = SCENES[0];
  const filtered = category === 'all' ? SCENES : SCENES.filter((s) => s.category === category);

  return (
    <div className="space-y-7">
      {/* Hero / Daily Slice */}
      <section className="rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-[0_12px_32px_rgba(79,70,229,0.22)]">
        <div className="space-y-3 max-w-xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold bg-white/15 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{vi ? 'Bài nói ngắn hôm nay · ' : 'Today’s slice · '}{featured.level}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight text-white">
            {vi ? featured.titleVi : featured.titleEn}
          </h1>
          <p className="text-indigo-100 text-sm sm:text-[15px] leading-relaxed">
            {vi ? featured.subtitleVi : featured.subtitleEn}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenScene(featured.id)}
              className="inline-flex items-center gap-2 min-h-11 px-5 rounded-xl bg-white text-indigo-700 font-bold text-sm hover:bg-indigo-50 transition-[background-color,transform] duration-150 active:scale-[0.98] cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" aria-hidden="true" />
              {vi ? 'Bắt đầu luyện nói' : 'Start practicing'}
            </button>
            <AudioPlayButton
              text={featured.lines[1].text}
              label={vi ? 'Nghe thử câu mẫu' : 'Preview line'}
              size="md"
              variant="on-dark"
            />
          </div>
        </div>

        {/* Sample Line Preview Card */}
        <div className="md:w-76 rounded-xl bg-white/12 border border-white/25 p-4 backdrop-blur-sm space-y-2">
          <div className="text-[11px] font-semibold text-indigo-100">
            {vi ? 'Câu cửa miệng bản xứ' : 'Native takeaway'}
          </div>
          <div className="text-lg font-bold leading-snug">
            “{featured.lines[1].text}”
          </div>
          {state.settings.showIpa ? (
            <div className="font-ipa text-xs text-indigo-100">{featured.lines[1].ipa}</div>
          ) : null}
          <div className="text-xs text-indigo-100/95 pt-1.5 border-t border-white/20">
            {featured.lines[1].vi}
          </div>
        </div>
      </section>

      {/* Quick Action Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={onGoSpeak}
          className="card-interactive text-left rounded-2xl bg-white border border-[var(--border-subtle)] p-4 hover:border-indigo-300 flex items-center gap-3.5 cursor-pointer"
        >
          <div className="w-11 h-11 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <Mic className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-indigo-950">AI Roleplay</div>
            <div className="text-xs text-slate-600">
              {vi ? 'Luyện hội thoại có gợi ý nâng cấp câu' : 'Free scenarios with phrasing upgrades'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onGoReview}
          className="card-interactive text-left rounded-2xl bg-white border border-[var(--border-subtle)] p-4 hover:border-emerald-300 flex items-center gap-3.5 cursor-pointer"
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
            <RotateCcw className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-bold text-indigo-950">
              {vi ? 'Ôn thẻ SRS' : 'SRS Review'}
            </div>
            <div className="tabular-nums text-xs text-slate-600">
              {dueSrsCount}&nbsp;{vi ? 'cụm từ đến hạn hôm nay' : 'phrases due today'}
            </div>
          </div>
        </button>

        <div className="rounded-2xl bg-white border border-[var(--border-subtle)] p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <Bookmark className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <div className="tabular-nums text-sm font-bold text-indigo-950">
              {state.savedPhraseIds.length}&nbsp;{vi ? 'cụm đã lưu' : 'saved phrases'}
            </div>
            <div className="tabular-nums text-xs text-slate-600">
              {state.completedScenes.length}/{SCENES.length}&nbsp;{vi ? 'bài đã hoàn thành' : 'scenes completed'}
            </div>
          </div>
        </div>
      </section>

      {/* Filterable Scene Library */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-indigo-950">
            {vi ? 'Thư viện đoạn hội thoại thực tế' : 'Real-life conversation slices'}
          </h2>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1" role="group" aria-label={vi ? 'Lọc theo chủ đề' : 'Filter by category'}>
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={category === c.id}
                onClick={() => setCategory(c.id)}
                className={`min-h-9 px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                  category === c.id
                    ? 'bg-indigo-950 text-white'
                    : 'bg-white border border-[var(--border-subtle)] text-slate-600 hover:bg-indigo-50 hover:text-indigo-900'
                }`}
              >
                {vi ? c.vi : c.en}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((scene) => {
            const done = state.completedScenes.includes(scene.id);
            return (
              <article
                key={scene.id}
                className="card-interactive group rounded-2xl bg-white border border-[var(--border-subtle)] hover:border-indigo-300 overflow-hidden flex flex-col"
              >
                <div className={`h-1.5 bg-gradient-to-r ${scene.coverTone}`} />
                <div className="p-5 flex-1 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700">
                        {scene.level}
                      </span>
                      <span className="tabular-nums inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        {scene.durationSec}s
                      </span>
                    </div>
                    {done ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                        <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                        {vi ? 'Đã xong' : 'Done'}
                      </span>
                    ) : (
                      <span className="tabular-nums text-xs font-semibold text-amber-800">
                        +{scene.xpReward}&nbsp;XP
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-bold text-[16px] text-indigo-950 group-hover:text-indigo-700 transition-colors">
                      {vi ? scene.titleVi : scene.titleEn}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2">
                      {vi ? scene.subtitleVi : scene.subtitleEn}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[var(--surface-muted)] px-3.5 py-2.5 text-xs text-slate-700 flex items-center justify-between gap-2">
                    <span className="truncate min-w-0 font-medium">“{scene.lines[0].text}”</span>
                    <AudioPlayButton text={scene.lines[0].text} />
                  </div>

                  <div className="mt-auto pt-1 flex items-center justify-between gap-3">
                    <span className="tabular-nums text-xs text-slate-500">
                      {scene.lines.length}&nbsp;{vi ? 'câu thoại' : 'lines'} · {scene.phrases.length}&nbsp;
                      {vi ? 'cụm từ' : 'phrases'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenScene(scene.id)}
                      className="min-h-9 px-3.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-600 hover:text-white text-xs font-bold transition-colors duration-150 cursor-pointer"
                    >
                      {done ? (vi ? 'Luyện lại' : 'Replay') : (vi ? 'Vào học' : 'Open slice')}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
