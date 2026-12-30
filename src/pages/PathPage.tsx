import { CheckCircle2, Play } from 'lucide-react';
import { SCENES } from '../data/scenes';
import type { Level } from '../types';
import { useAppState } from '../state/AppState';

const SEASONS: { level: Level; titleVi: string; titleEn: string; descVi: string; descEn: string }[] = [
  {
    level: 'A1',
    titleVi: 'Season 1 · Phản xạ đời thường',
    titleEn: 'Season 1 · Everyday Survival',
    descVi: 'Gọi món, hỏi đường, bắt nhịp nối âm tự nhiên trong quán cà phê.',
    descEn: 'Order effortlessly and catch casual reduced speech.',
  },
  {
    level: 'A2',
    titleVi: 'Season 2 · Small talk không gượng',
    titleEn: 'Season 2 · Natural Small Talk',
    descVi: 'Mở đầu trò chuyện thứ Hai và chia sẻ tự nhiên với đồng nghiệp.',
    descEn: 'Move past textbook answers and build rapport.',
  },
  {
    level: 'B1',
    titleVi: 'Season 3 · Họp hành & Du lịch',
    titleEn: 'Season 3 · Work & Travel',
    descVi: 'Báo blocker stand-up, đổi chuyến bay và trình bày rành mạch.',
    descEn: 'Handle stand-ups, blockers, and airline rebooking calmly.',
  },
  {
    level: 'B2',
    titleVi: 'Season 4 · Đàm phán cấp Senior',
    titleEn: 'Season 4 · Senior Persuasion',
    descVi: 'Từ chối khéo (push back) và đề xuất phương án đánh đổi thuyết phục.',
    descEn: 'Protect deadlines while keeping stakeholders aligned.',
  },
];

export function PathPage({ onOpenScene }: { onOpenScene: (id: string) => void }) {
  const { state } = useAppState();
  const vi = state.settings.uiLang === 'vi';

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">
          {vi ? 'Series luyện nói theo cấp độ' : 'Fluency Series by Level'}
        </h1>
        <p className="text-sm text-[#A1A9B8] mt-1.5">
          {vi
            ? 'Mỗi season gồm hội thoại gốc, phân tích nối âm IPA, ngữ pháp tương phản và phòng shadowing.'
            : 'Each season blends real dialogue, IPA reductions, grammar contrast, and shadowing.'}
        </p>
      </div>

      <div className="space-y-6">
        {SEASONS.map((group) => {
          const scenes = SCENES.filter((s) => s.level === group.level);
          const doneCount = scenes.filter((s) => state.completedScenes.includes(s.id)).length;
          const pct = scenes.length ? Math.round((doneCount / scenes.length) * 100) : 0;

          return (
            <section
              key={group.level}
              className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] overflow-hidden"
            >
              <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-hairline)]">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-[#FF5C38]/15 border border-[#FF5C38]/30 text-[#FF5C38] font-extrabold text-sm flex items-center justify-center shrink-0">
                    {group.level}
                  </div>
                  <div>
                    <h2 className="font-bold text-lg text-white">
                      {vi ? group.titleVi : group.titleEn}
                    </h2>
                    <p className="text-xs text-[#A1A9B8] mt-0.5">
                      {vi ? group.descVi : group.descEn}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-28 h-1.5 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className="h-full bg-[#34D399] rounded-full transition-[width] duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="tabular-nums text-xs font-bold text-[#A1A9B8]">
                    {doneCount}/{scenes.length}
                  </span>
                </div>
              </div>

              <div className="divide-y divide-[var(--border-hairline)]">
                {scenes.map((scene, idx) => {
                  const done = state.completedScenes.includes(scene.id);
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => onOpenScene(scene.id)}
                      className="w-full text-left px-6 py-4 hover:bg-white/[0.04] flex items-center justify-between gap-4 transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <span className="tabular-nums text-xs font-bold text-[#7C8596] w-6">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <div className="min-w-0">
                          <div className="text-sm font-bold text-white truncate">
                            {vi ? scene.titleVi : scene.titleEn}
                          </div>
                          <div className="tabular-nums text-xs text-[#7C8596] mt-0.5">
                            {scene.durationSec}s · {scene.phrases.length}&nbsp;{vi ? 'cụm' : 'phrases'} · {scene.drills.length}&nbsp;{vi ? 'bài tập' : 'drills'}
                          </div>
                        </div>
                      </div>
                      {done ? (
                        <CheckCircle2 className="w-5 h-5 text-[#34D399] shrink-0" aria-hidden="true" />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-[#FF5C38] text-[#0F1115] flex items-center justify-center shrink-0">
                          <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
