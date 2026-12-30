import { Flame, Sparkles, Radio, Bookmark, RotateCcw } from 'lucide-react';
import { useAppState } from '../state/AppState';
import { SCENES } from '../data/scenes';

export function ProfilePage() {
  const { state, updateSettings, resetAll } = useAppState();
  const vi = state.settings.uiLang === 'vi';

  const stats = [
    { label: vi ? 'Chuỗi ngày' : 'Streak', value: `${state.streak} ${vi ? 'ngày' : 'days'}`, icon: Flame, tone: 'text-[#FB7185] bg-rose-500/15' },
    { label: vi ? 'Tổng điểm XP' : 'Total XP', value: `${state.xp}`, icon: Sparkles, tone: 'text-[#FBBF24] bg-amber-500/15' },
    { label: vi ? 'Tập đã xong' : 'Episodes done', value: `${state.completedScenes.length}/${SCENES.length}`, icon: Radio, tone: 'text-[#FF8B70] bg-[#FF5C38]/15' },
    { label: vi ? 'Cụm đã lưu' : 'Saved phrases', value: `${state.savedPhraseIds.length}`, icon: Bookmark, tone: 'text-[#34D399] bg-emerald-500/15' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight text-white">
          {vi ? 'Cài đặt Studio' : 'Studio Settings'}
        </h1>
        <p className="text-sm text-[#A1A9B8] mt-1">
          {vi
            ? 'Dữ liệu học tập được lưu cục bộ tức thì trên trình duyệt của bạn.'
            : 'Progress saves instantly in your browser with zero paywalls.'}
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="rounded-2xl bg-[#171A21] border border-[var(--border-hairline)] p-4 space-y-2">
              <div className={`w-9 h-9 rounded-full flex items-center justify-center ${s.tone}`}>
                <Icon className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="tabular-nums text-xl font-extrabold text-white">{s.value}</div>
              <div className="text-xs text-[#A1A9B8]">{s.label}</div>
            </div>
          );
        })}
      </div>

      <section className="rounded-3xl bg-[#171A21] border border-[var(--border-hairline)] divide-y divide-[var(--border-hairline)]">
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-white">
              {vi ? 'Giọng đọc ưu tiên' : 'Preferred accent'}
            </div>
            <div className="text-xs text-[#A1A9B8]">
              {vi ? 'Áp dụng cho nghe mẫu và nhận diện giọng nói.' : 'Used for audio playback and speech recognition.'}
            </div>
          </div>
          <div className="flex gap-1.5">
            {(['en-US', 'en-GB'] as const).map((acc) => (
              <button
                key={acc}
                type="button"
                onClick={() => updateSettings({ accent: acc })}
                className={`min-h-9 px-3.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  state.settings.accent === acc
                    ? 'bg-[#FF5C38] text-[#0F1115]'
                    : 'bg-white/10 text-[#A1A9B8] hover:text-white'
                }`}
              >
                {acc === 'en-US' ? 'US' : 'UK'}
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-white">
              {vi ? 'Mục tiêu XP mỗi ngày' : 'Daily XP goal'}
            </div>
            <div className="text-xs text-[#A1A9B8]">
              {vi ? 'Khoảng 1–2 tập hội thoại ngắn mỗi ngày.' : 'About 1–2 short episodes per day.'}
            </div>
          </div>
          <div className="flex gap-1.5">
            {[40, 60, 100].map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => updateSettings({ dailyGoalXp: g })}
                className={`tabular-nums min-h-9 px-3.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  state.settings.dailyGoalXp === g
                    ? 'bg-[#FF5C38] text-[#0F1115]'
                    : 'bg-white/10 text-[#A1A9B8] hover:text-white'
                }`}
              >
                {g}&nbsp;XP
              </button>
            ))}
          </div>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-white">
              {vi ? 'Hiện phiên âm IPA' : 'Show IPA transcriptions'}
            </div>
            <div className="text-xs text-[#A1A9B8]">
              {vi ? 'Luyện nghe đúng âm thay vì đoán theo mặt chữ.' : 'Train real sounds instead of guessing from spelling.'}
            </div>
          </div>
          <button
            type="button"
            aria-pressed={state.settings.showIpa}
            onClick={() => updateSettings({ showIpa: !state.settings.showIpa })}
            className={`min-h-9 px-4 rounded-full text-xs font-bold cursor-pointer transition-colors ${
              state.settings.showIpa ? 'bg-[#34D399] text-[#0F1115]' : 'bg-white/10 text-[#A1A9B8]'
            }`}
          >
            {state.settings.showIpa ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <div className="text-sm font-bold text-white">
              {vi ? 'Ngôn ngữ giao diện' : 'Interface language'}
            </div>
            <div className="text-xs text-[#A1A9B8]">
              {vi ? 'Song ngữ Việt / Anh tức thì.' : 'Instant Vietnamese / English toggle.'}
            </div>
          </div>
          <div className="flex gap-1.5">
            {(['vi', 'en'] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => updateSettings({ uiLang: lang })}
                className={`min-h-9 px-3.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  state.settings.uiLang === lang
                    ? 'bg-[#FF5C38] text-[#0F1115]'
                    : 'bg-white/10 text-[#A1A9B8] hover:text-white'
                }`}
              >
                {lang.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </section>

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => {
            if (window.confirm(vi ? 'Đặt lại toàn bộ tiến độ học tập?' : 'Reset all learning progress?')) {
              resetAll();
            }
          }}
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#FB7185] hover:text-rose-300 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          {vi ? 'Đặt lại tiến độ' : 'Reset progress'}
        </button>
      </div>
    </div>
  );
}
