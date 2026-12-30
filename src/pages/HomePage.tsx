import { useState } from 'react';
import { Play, CheckCircle2, Clock, Headphones, Mic, Layers, ArrowUpRight, Radio } from 'lucide-react';
import { SCENES } from '../data/scenes';
import type { SceneCategory } from '../types';
import { useAppState } from '../state/AppState';
import { AudioPlayButton } from '../components/AudioPlayButton';

interface HomePageProps {
  onOpenScene: (sceneId: string) => void;
  onGoListen: () => void;
  onGoSpeak: () => void;
  onGoReview: () => void;
}

const CATEGORIES: { id: SceneCategory | 'all'; vi: string; en: string }[] = [
  { id: 'all', vi: 'Tất cả', en: 'All' },
  { id: 'coffee', vi: 'Cà phê', en: 'Café' },
  { id: 'social', vi: 'Small talk', en: 'Small talk' },
  { id: 'work', vi: 'Công sở', en: 'Work' },
  { id: 'travel', vi: 'Du lịch', en: 'Travel' },
];

const WAVE_HEIGHTS = [24, 48, 36, 72, 58, 92, 66, 84, 44, 76, 52, 95, 64, 40, 78, 56, 88, 38, 62, 30, 50, 70, 42, 28];

export function HomePage({ onOpenScene, onGoListen, onGoSpeak, onGoReview }: HomePageProps) {
  const { state, dueSrsCount } = useAppState();
  const vi = state.settings.uiLang === 'vi';
  const [category, setCategory] = useState<SceneCategory | 'all'>('all');
  const [featuredId, setFeaturedId] = useState<string>(SCENES[0].id);

  const featured = SCENES.find((s) => s.id === featuredId) ?? SCENES[0];
  const filtered = category === 'all' ? SCENES : SCENES.filter((s) => s.category === category);
  const goalPct = Math.min(100, Math.round((state.todayXp / state.settings.dailyGoalXp) * 100));

  return (
    <div className="space-y-10">
      {/* Split On-Air Studio Stage — totally different from ZìDào */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] overflow-hidden">
        {/* Left: Episode Stage */}
        <div className="lg:col-span-7 p-5 sm:p-8 flex flex-col justify-between gap-6 relative">
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 text-[#FF5C38]">
                <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{vi ? 'Tập đang phát' : 'On air'}</span>
              </span>
              <span className="text-[#7C8596]">•</span>
              <span className="px-2 py-0.5 rounded-full bg-white/10 text-[#F8FAFC] text-[11px] font-bold">
                {featured.level}
              </span>
              <span className="tabular-nums text-[#A1A9B8] inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                {featured.durationSec}s
              </span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-[-0.025em] leading-[1.12] text-white">
              {vi ? featured.titleVi : featured.titleEn}
            </h1>

            <p className="text-[#A1A9B8] text-sm sm:text-[15px] leading-relaxed max-w-xl">
              {vi ? featured.subtitleVi : featured.subtitleEn}
            </p>

            {/* Studio Waveform Visual Strip */}
            <div className="flex items-end gap-[5px] h-12 pt-2" aria-hidden="true">
              {WAVE_HEIGHTS.map((h, i) => (
                <div
                  key={i}
                  className={`flex-1 rounded-full transition-colors ${
                    i < 9 ? 'bg-[#FF5C38]' : 'bg-white/15'
                  }`}
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={() => onOpenScene(featured.id)}
                className="min-h-12 px-6 rounded-full bg-[#FF5C38] text-[#0F1115] font-extrabold text-sm inline-flex items-center justify-center gap-2 hover:bg-[#FF7152] active:scale-[0.98] transition-[background-color,transform] cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                {vi ? 'Mở studio luyện nói' : 'Open speaking studio'}
              </button>
              <AudioPlayButton
                text={featured.lines.map((l) => l.text).join(' ')}
                label={vi ? 'Nghe cả tập' : 'Play episode'}
                size="md"
                variant="on-dark"
              />
            </div>

            {/* Slim inline daily goal meter */}
            <div className="flex items-center gap-4 pt-4 border-t border-[var(--border-hairline)]">
              <div className="flex-1">
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-[#A1A9B8] font-medium">
                    {vi ? 'Mục tiêu studio hôm nay' : 'Today’s studio goal'}
                  </span>
                  <span className="tabular-nums text-white font-bold">
                    {state.todayXp}/{state.settings.dailyGoalXp}&nbsp;XP
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-valuenow={goalPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-1.5 rounded-full bg-white/10 overflow-hidden"
                >
                  <div
                    className="h-full bg-[#FF5C38] rounded-full transition-[width] duration-300"
                    style={{ width: `${goalPct}%` }}
                  />
                </div>
              </div>
              <span className="tabular-nums text-xs font-semibold text-[#34D399] whitespace-nowrap">
                {state.completedScenes.length}/{SCENES.length}&nbsp;{vi ? 'tập' : 'done'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Live Cue Sheet Transcript */}
        <div className="lg:col-span-5 bg-[#12151B] border-t lg:border-t-0 lg:border-l border-[var(--border-hairline)] p-5 sm:p-6 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs pb-2 border-b border-[var(--border-hairline)]">
            <span className="font-bold text-white">
              {vi ? 'Cue sheet xem trước' : 'Live cue sheet'}
            </span>
            <span className="text-[#7C8596]">
              {featured.speakers[0]} &amp; {featured.speakers[1]}
            </span>
          </div>

          <div className="space-y-2.5 flex-1">
            {featured.lines.slice(0, 4).map((line, idx) => (
              <div
                key={line.id}
                className={`rounded-2xl p-3.5 transition-colors border ${
                  idx === 1
                    ? 'bg-[#20242E] border-[#FF5C38]/40'
                    : 'bg-transparent border-transparent hover:bg-white/5'
                }`}
              >
                <div className="flex items-start justify-between gap-2.5">
                  <div className="min-w-0 space-y-1">
                    <div className="text-[11px] font-bold text-[#FF8B70]">{line.speaker}</div>
                    <p className="text-sm font-semibold text-white leading-snug">{line.text}</p>
                    {state.settings.showIpa && (
                      <p className="font-ipa text-[11px] text-[#7C8596] truncate">{line.ipa}</p>
                    )}
                    {state.settings.showViTranslation && (
                      <p className="text-xs text-[#A1A9B8]">{line.vi}</p>
                    )}
                  </div>
                  <AudioPlayButton
                    text={line.text}
                    variant="ghost"
                    gender={idx % 2 === 0 ? 'male' : 'female'}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Studio Shortcuts Strip (clean hairline links, NOT card soup) */}
      <section className="grid grid-cols-1 md:grid-cols-3 border-y border-[var(--border-hairline)] divide-y md:divide-y-0 md:divide-x divide-[var(--border-hairline)]">
        <button
          type="button"
          onClick={onGoListen}
          className="group py-5 md:pr-6 flex items-center justify-between gap-4 text-left cursor-pointer hover:opacity-90 transition-opacity"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-full bg-[#FF5C38]/15 text-[#FF5C38] flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white group-hover:text-[#FF8B70] transition-colors">
                {vi ? 'Phòng nghe sâu' : 'Listening Lab'}
              </div>
              <div className="text-xs text-[#A1A9B8] truncate">
                {vi ? 'Chép chính tả, nghe mù & nối âm' : 'Dictation, blind & connected speech'}
              </div>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-[#7C8596] group-hover:text-[#FF5C38] shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onGoSpeak}
          className="group py-5 md:px-6 flex items-center justify-between gap-4 text-left cursor-pointer hover:opacity-90 transition-opacity"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-full bg-amber-500/15 text-[#FBBF24] flex items-center justify-center shrink-0">
              <Mic className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white group-hover:text-[#FBBF24] transition-colors">
                {vi ? 'AI Roleplay' : 'AI Roleplay Booth'}
              </div>
              <div className="text-xs text-[#A1A9B8] truncate">
                {vi ? 'Nhập vai & nâng cấp câu bản xứ' : 'Unlimited roleplay upgrades'}
              </div>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-[#7C8596] group-hover:text-[#FBBF24] shrink-0" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onGoReview}
          className="group py-5 md:pl-6 flex items-center justify-between gap-4 text-left cursor-pointer hover:opacity-90 transition-opacity"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-full bg-[#34D399]/15 text-[#34D399] flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-white group-hover:text-[#34D399] transition-colors">
                {vi ? 'Thẻ nhớ SM-2' : 'SM-2 Phrase Deck'}
              </div>
              <div className="tabular-nums text-xs text-[#A1A9B8]">
                {dueSrsCount}&nbsp;{vi ? 'cụm đến hạn hôm nay' : 'phrases due today'}
              </div>
            </div>
          </div>
          <ArrowUpRight className="w-4 h-4 text-[#7C8596] group-hover:text-[#34D399] shrink-0" aria-hidden="true" />
        </button>
      </section>

      {/* Episode Queue Playlist — sleek rows like Spotify/Pocket Casts */}
      <section className="space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h2 className="text-xl font-extrabold tracking-tight text-white">
            {vi ? 'Danh sách tập luyện' : 'Episode queue'}
          </h2>
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={vi ? 'Lọc theo chủ đề' : 'Filter by category'}>
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={category === c.id}
                onClick={() => setCategory(c.id)}
                className={`min-h-9 px-3.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  category === c.id
                    ? 'bg-white text-[#0F1115]'
                    : 'bg-[#171A21] border border-[var(--border-hairline)] text-[#A1A9B8] hover:text-white hover:bg-[#20242E]'
                }`}
              >
                {vi ? c.vi : c.en}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl bg-[#171A21] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)] overflow-hidden">
          {filtered.map((scene, index) => {
            const done = state.completedScenes.includes(scene.id);
            const isFeatured = scene.id === featured.id;
            return (
              <div
                key={scene.id}
                className={`px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                  isFeatured ? 'bg-[#20242E]/75' : 'hover:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-start sm:items-center gap-4 min-w-0 flex-1">
                  <button
                    type="button"
                    onClick={() => setFeaturedId(scene.id)}
                    aria-label={vi ? `Xem trước tập ${scene.titleVi}` : `Preview ${scene.titleEn}`}
                    className={`tabular-nums w-9 h-9 rounded-full text-xs font-bold flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      isFeatured
                        ? 'bg-[#FF5C38] text-[#0F1115]'
                        : 'bg-white/5 text-[#A1A9B8] hover:bg-white/15 hover:text-white'
                    }`}
                  >
                    {String(index + 1).padStart(2, '0')}
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenScene(scene.id)}
                        className="text-left font-bold text-[15px] text-white hover:text-[#FF8B70] transition-colors cursor-pointer"
                      >
                        {vi ? scene.titleVi : scene.titleEn}
                      </button>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/10 text-[#F8FAFC]">
                        {scene.level}
                      </span>
                      {done && (
                        <CheckCircle2 className="w-4 h-4 text-[#34D399] shrink-0" aria-label={vi ? 'Đã hoàn thành' : 'Completed'} />
                      )}
                    </div>
                    <p className="text-xs text-[#A1A9B8] mt-1 truncate">
                      {vi ? scene.subtitleVi : scene.subtitleEn}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-2.5 pl-12 sm:pl-0 shrink-0">
                  <span className="tabular-nums text-xs text-[#7C8596] whitespace-nowrap">
                    {scene.durationSec}s · +{scene.xpReward}&nbsp;XP
                  </span>
                  <AudioPlayButton text={scene.lines[0].text} variant="ghost" />
                  <button
                    type="button"
                    onClick={() => onOpenScene(scene.id)}
                    className="min-h-9 px-4 rounded-full bg-white/10 text-white hover:bg-[#FF5C38] hover:text-[#0F1115] text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                  >
                    {done ? (vi ? 'Nghe lại' : 'Replay') : (vi ? 'Vào học' : 'Open')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
