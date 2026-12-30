import type { ReactNode } from 'react';
import {
  Flame,
  Sparkles,
  Home,
  Map,
  Mic,
  RotateCcw,
  User,
  Volume2,
} from 'lucide-react';
import type { AppTab } from '../types';
import { useAppState } from '../state/AppState';
import { BrandMark } from './BrandMark';

interface AppShellProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  children: ReactNode;
}

export function AppShell({ activeTab, onSelectTab, children }: AppShellProps) {
  const { state, updateSettings, dueSrsCount } = useAppState();
  const vi = state.settings.uiLang === 'vi';
  const goalPct = Math.min(100, Math.round((state.todayXp / state.settings.dailyGoalXp) * 100));

  const navItems: { id: AppTab; label: string; icon: typeof Home; badge?: number }[] = [
    { id: 'home', label: vi ? 'Hôm nay' : 'Today', icon: Home },
    { id: 'path', label: vi ? 'Lộ trình' : 'Tracks', icon: Map },
    { id: 'speak', label: vi ? 'AI Luyện nói' : 'AI Coach', icon: Mic },
    { id: 'review', label: vi ? 'Ôn tập' : 'Review', icon: RotateCcw, badge: dueSrsCount },
    { id: 'profile', label: vi ? 'Hồ sơ' : 'Profile', icon: User },
  ];

  return (
    <div className="min-h-dvh flex bg-[var(--bg-canvas)] text-[var(--ink-primary)] overflow-x-hidden">
      {/* Skip link for keyboard navigation */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-xl focus:bg-indigo-600 focus:text-white focus:text-sm focus:font-bold"
      >
        {vi ? 'Chuyển đến nội dung chính' : 'Skip to main content'}
      </a>

      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-62 shrink-0 bg-white border-r border-[var(--border-subtle)] fixed inset-y-0 left-0 z-20">
        <div className="px-5 h-16 flex items-center gap-3 border-b border-[var(--border-subtle)]">
          <BrandMark size={30} />
          <div>
            <div translate="no" className="font-bold text-[15px] tracking-tight leading-none text-indigo-950">
              SpeakSlice
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {vi ? 'Tiếng Anh thực tế' : 'Real-life English'}
            </div>
          </div>
        </div>

        <nav aria-label={vi ? 'Điều hướng chính' : 'Main navigation'} className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`w-full min-h-11 flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-[background-color,color] duration-150 cursor-pointer ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.3 : 1.9} aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span
                    aria-label={`${item.badge} ${vi ? 'cụm đến hạn' : 'due'}`}
                    className="tabular-nums text-[11px] font-semibold bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full"
                  >
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--border-subtle)] space-y-3">
          <div className="rounded-xl bg-indigo-50/70 border border-indigo-100 p-3">
            <div className="flex items-center justify-between text-xs font-medium text-indigo-950 mb-2">
              <span>{vi ? 'Mục tiêu hôm nay' : 'Daily goal'}</span>
              <span className="tabular-nums font-semibold">
                {state.todayXp}/{state.settings.dailyGoalXp}&nbsp;XP
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={goalPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={vi ? 'Tiến độ mục tiêu hàng ngày' : 'Daily goal progress'}
              className="h-2 rounded-full bg-white overflow-hidden"
            >
              <div
                className="h-full bg-indigo-600 rounded-full transition-[width] duration-300"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 px-1">
            <Volume2 className="w-3.5 h-3.5 text-indigo-600" aria-hidden="true" />
            <span>{vi ? 'Miễn phí 100% · Không quảng cáo' : '100% free · No ads or hearts'}</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-62 flex flex-col min-w-0">
        {/* Top Status Strip */}
        <header className="sticky top-0 z-10 h-14 bg-white/92 backdrop-blur-md border-b border-[var(--border-subtle)] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 md:hidden">
            <BrandMark size={26} />
            <span translate="no" className="font-bold text-sm tracking-tight text-indigo-950">
              SpeakSlice
            </span>
          </div>

          <div className="hidden md:flex items-center gap-3 text-xs font-semibold">
            <span className="tabular-nums inline-flex items-center gap-1.5 text-rose-700 bg-rose-50 border border-rose-200/70 px-2.5 py-1 rounded-full">
              <Flame className="w-3.5 h-3.5 fill-rose-500 text-rose-600" aria-hidden="true" />
              {state.streak}&nbsp;{vi ? 'ngày' : 'day streak'}
            </span>
            <span className="tabular-nums inline-flex items-center gap-1.5 text-amber-800 bg-amber-50 border border-amber-200/70 px-2.5 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              {state.xp}&nbsp;XP
            </span>
          </div>

          {/* Instant Global Toggles */}
          <div className="flex items-center gap-1.5" role="group" aria-label={vi ? 'Tùy chỉnh nhanh' : 'Quick toggles'}>
            <button
              type="button"
              onClick={() =>
                updateSettings({ accent: state.settings.accent === 'en-US' ? 'en-GB' : 'en-US' })
              }
              className="min-h-9 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-white hover:bg-indigo-50 text-xs font-semibold text-slate-700 cursor-pointer transition-colors duration-150"
              aria-label={vi ? 'Đổi giọng Anh-Mỹ hoặc Anh-Anh' : 'Switch US or UK accent'}
            >
              {state.settings.accent === 'en-US' ? 'US' : 'UK'}
            </button>

            <button
              type="button"
              aria-pressed={state.settings.showIpa}
              onClick={() => updateSettings({ showIpa: !state.settings.showIpa })}
              className={`min-h-9 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors duration-150 ${
                state.settings.showIpa
                  ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                  : 'bg-white border-[var(--border-subtle)] text-slate-500 hover:bg-slate-50'
              }`}
              aria-label={vi ? 'Bật hoặc tắt phiên âm IPA' : 'Toggle IPA transcription'}
            >
              IPA
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ uiLang: vi ? 'en' : 'vi' })}
              className="min-h-9 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-white hover:bg-indigo-50 text-xs font-semibold text-slate-700 cursor-pointer transition-colors duration-150"
              aria-label={vi ? 'Chuyển ngôn ngữ giao diện Việt / Anh' : 'Switch UI language'}
            >
              {vi ? 'VI' : 'EN'}
            </button>
          </div>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-28 md:pb-10 outline-none"
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav
        aria-label={vi ? 'Điều hướng di động' : 'Mobile navigation'}
        style={{ paddingBottom: 'var(--safe-bottom)' }}
        className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white/95 backdrop-blur-md border-t border-[var(--border-subtle)] px-2 min-h-16 flex items-center justify-around"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelectTab(item.id)}
              className={`relative min-h-12 min-w-12 flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium cursor-pointer transition-colors ${
                active ? 'text-indigo-700 font-semibold' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.3 : 1.9} aria-hidden="true" />
              <span>{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="tabular-nums absolute top-0.5 right-1.5 min-w-[16px] h-4 px-1 text-[10px] font-bold bg-rose-600 text-white rounded-full flex items-center justify-center">
                  {item.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
