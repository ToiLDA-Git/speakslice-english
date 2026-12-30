import { CheckCircle2, Play, BookOpen } from 'lucide-react';
import { SCENES } from '../data/scenes';
import type { Level } from '../types';
import { useAppState } from '../state/AppState';

const LEVELS: { level: Level; titleVi: string; titleEn: string; descVi: string; descEn: string }[] = [
  {
    level: 'A1',
    titleVi: 'Giao tiếp sinh tồn hàng ngày',
    titleEn: 'Daily Survival English',
    descVi: 'Gọi món, hỏi đường, phản xạ nhanh và nghe hiểu nối âm cơ bản.',
    descEn: 'Ordering, everyday requests, and essential reduced speech.',
  },
  {
    level: 'A2',
    titleVi: 'Bắt chuyện & Kết nối tự nhiên',
    titleEn: 'Natural Small Talk',
    descVi: 'Mở đầu hội thoại, chia sẻ cuối tuần, tránh kiểu trả lời sách giáo khoa.',
    descEn: 'Break the ice naturally and react like a fluent speaker.',
  },
  {
    level: 'B1',
    titleVi: 'Công sở, Họp hành & Du lịch',
    titleEn: 'Work, Meetings & Travel',
    descVi: 'Báo tiến độ stand-up, xử lý sự cố sân bay và trình bày rõ ràng.',
    descEn: 'Handle stand-ups, blockers, and real travel situations smoothly.',
  },
  {
    level: 'B2',
    titleVi: 'Đàm phán & Giao tiếp cấp Senior',
    titleEn: 'Senior Persuasion & Pushback',
    descVi: 'Từ chối khéo, đưa lựa chọn đánh đổi và thuyết phục đồng nghiệp.',
    descEn: 'Push back diplomatically and frame clear trade-offs.',
  },
];

export function PathPage({ onOpenScene }: { onOpenScene: (id: string) => void }) {
  const { state } = useAppState();
  const vi = state.settings.uiLang === 'vi';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
          {vi ? 'Lộ trình giao tiếp thực chiến' : 'Structured Fluency Tracks'}
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          {vi
            ? 'Mỗi bài kết hợp hội thoại thực tế, phiên âm IPA, ngữ pháp tương phản và chấm điểm shadowing.'
            : 'Every slice pairs real dialogue with IPA, grammar contrast, and word-level shadowing.'}
        </p>
      </div>

      <div className="space-y-5">
        {LEVELS.map((group) => {
          const scenes = SCENES.filter((s) => s.level === group.level);
          const doneCount = scenes.filter((s) => state.completedScenes.includes(s.id)).length;
          const pct = scenes.length ? Math.round((doneCount / scenes.length) * 100) : 0;

          return (
            <section
              key={group.level}
              className="rounded-2xl bg-white border border-[var(--border-subtle)] p-5 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl bg-blue-600 text-white font-extrabold text-sm flex items-center justify-center shrink-0">
                    {group.level}
                  </div>
                  <div>
                    <h2 className="font-bold text-slate-900">
                      {vi ? group.titleVi : group.titleEn}
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {vi ? group.descVi : group.descEn}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-24 h-2 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-slate-600">
                    {doneCount}/{scenes.length}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {scenes.map((scene) => {
                  const done = state.completedScenes.includes(scene.id);
                  return (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => onOpenScene(scene.id)}
                      className="text-left rounded-xl border border-[var(--border-subtle)] hover:border-blue-300 bg-[var(--surface-muted)]/50 p-3.5 flex items-center justify-between gap-3 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-900 truncate">
                          {vi ? scene.titleVi : scene.titleEn}
                        </div>
                        <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>
                            {scene.phrases.length} {vi ? 'cụm' : 'phrases'} · {scene.drills.length}{' '}
                            {vi ? 'bài tập' : 'drills'}
                          </span>
                        </div>
                      </div>
                      {done ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      ) : (
                        <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0">
                          <Play className="w-3.5 h-3.5 fill-current" />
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
