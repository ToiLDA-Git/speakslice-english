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
      <section className="rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 text-white p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3 max-w-xl">
          <div className="inline-flex items-center gap-2 text-xs font-semibold bg-white/15 px-3 py-1 rounded-full">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{vi ? 'Bài nói ngắn hôm nay · ' : "Today's slice · "}{featured.level}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight">
            {vi ? featured.titleVi : featured.titleEn}
          </h1>
          <p className="text-blue-100 text-sm sm:text-[15px] leading-relaxed">
            {vi ? featured.subtitleVi : featured.subtitleEn}
          </p>
          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenScene(featured.id)}
              className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white text-blue-700 font-bold text-sm hover:bg-blue-50 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              {vi ? 'Bắt đầu luyện nói' : 'Start practicing'}
            </button>
            <AudioPlayButton
              text={featured.lines[1].text}
              label={vi ? 'Nghe thử câu mẫu' : 'Preview line'}
              size="md"
              variant="ghost"
            />
          </div>
        </div>

        {/* Sample Line Preview Card */}
        <div className="md:w-72 rounded-xl bg-white/10 border border-white/20 p-4 backdrop-blur-sm space-y-2">
          <div className="text-[11px] font-medium text-blue-200">
            {vi ? 'Câu cửa miệng bản xứ' : 'Native takeaway'}
          </div>
          <div className="text-lg font-bold leading-snug">
            “{featured.lines[1].text}”
          </div>
          {state.settings.showIpa ? (
            <div className="font-ipa text-xs text-blue-100">{featured.lines[1].ipa}</div>
          ) : null}
          <div className="text-xs text-blue-100/90 pt-1 border-t border-white/15">
            {featured.lines[1].vi}
          </div>
        </div>
      </section>

      {/* Quick Action Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <button
          type="button"
          onClick={onGoSpeak}
          className="text-left rounded-xl bg-white border border-[var(--border-subtle)] p-4 hover:border-blue-300 transition-colors flex items-center gap-3.5 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Mic className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">
              {vi ? 'AI Roleplay' : 'AI Roleplay'}
            </div>
            <div className="text-xs text-slate-500">
              {vi ? 'Luyện hội thoại có gợi ý nâng cấp câu' : 'Free scenarios with phrasing upgrades'}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onGoReview}
          className="text-left rounded-xl bg-white border border-[var(--border-subtle)] p-4 hover:border-blue-300 transition-colors flex items-center gap-3.5 cursor-pointer"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <RotateCcw className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">
              {vi ? 'Ôn thẻ SRS' : 'SRS Review'}
            </div>
            <div className="text-xs text-slate-500">
              {dueSrsCount} {vi ? 'cụm từ đến hạn hôm nay' : 'phrases due today'}
            </div>
          </div>
        </button>

        <div className="rounded-xl bg-white border border-[var(--border-subtle)] p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Bookmark className="w-5 h-5" />
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">
              {state.savedPhraseIds.length} {vi ? 'cụm đã lưu' : 'saved phrases'}
            </div>
            <div className="text-xs text-slate-500">
              {state.completedScenes.length}/{SCENES.length} {vi ? 'bài đã hoàn thành' : 'scenes completed'}
            </div>
          </div>
        </div>
      </section>

      {/* Filterable Scene Library */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">
            {vi ? 'Thư viện đoạn hội thoại thực tế' : 'Real-life conversation slices'}
          </h2>
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  category === c.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-white border border-[var(--border-subtle)] text-slate-600 hover:bg-slate-50'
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
                onClick={() => onOpenScene(scene.id)}
                className="group rounded-2xl bg-white border border-[var(--border-subtle)] hover:border-blue-300 transition-all overflow-hidden flex flex-col cursor-pointer"
              >
                <div className={`h-2 bg-gradient-to-r ${scene.coverTone}`} />
                <div className="p-5 flex-1 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-blue-50 text-blue-700">
                        {scene.level}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                        <Clock className="w-3.5 h-3.5" />
                        {scene.durationSec}s
                      </span>
                    </div>
                    {done ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600">
                        <CheckCircle2 className="w-4 h-4" />
                        {vi ? 'Đã xong' : 'Done'}
                      </span>
                    ) : (
                      <span className="text-xs font-semibold text-amber-700">
                        +{scene.xpReward} XP
                      </span>
                    )}
                  </div>

                  <div>
                    <h3 className="font-bold text-[16px] text-slate-900 group-hover:text-blue-700 transition-colors">
                      {vi ? scene.titleVi : scene.titleEn}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                      {vi ? scene.subtitleVi : scene.subtitleEn}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[var(--surface-muted)] px-3.5 py-2.5 text-xs text-slate-700 flex items-center justify-between gap-2">
                    <span className="truncate font-medium">“{scene.lines[0].text}”</span>
                    <AudioPlayButton text={scene.lines[0].text} />
                  </div>

                  <div className="mt-auto pt-1 flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {scene.lines.length} {vi ? 'câu thoại' : 'lines'} · {scene.phrases.length}{' '}
                      {vi ? 'cụm từ' : 'phrases'}
                    </span>
                    <span className="font-semibold text-blue-600 group-hover:underline">
                      {done ? (vi ? 'Luyện lại' : 'Replay') : (vi ? 'Vào học' : 'Open')}
                    </span>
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
