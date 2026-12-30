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
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex flex-col w-62 shrink-0 bg-white border-r border-[var(--border-subtle)] fixed inset-y-0 left-0 z-20">
        <div className="px-5 h-16 flex items-center gap-3 border-b border-[var(--border-subtle)]">
          <BrandMark size={30} />
          <div>
            <div className="font-bold text-[15px] tracking-tight leading-none text-slate-900">
              SpeakSlice
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {vi ? 'Tiếng Anh thực tế' : 'Real-life English'}
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-50 text-blue-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-[18px] h-[18px]" strokeWidth={active ? 2.3 : 1.9} />
                  <span>{item.label}</span>
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="text-[11px] font-semibold bg-rose-100 text-rose-700 px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[var(--border-subtle)] space-y-3">
          <div className="rounded-xl bg-[var(--surface-muted)] p-3">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-2">
              <span>{vi ? 'Mục tiêu hôm nay' : 'Daily goal'}</span>
              <span>
                {state.todayXp}/{state.settings.dailyGoalXp} XP
              </span>
            </div>
            <div className="h-2 rounded-full bg-white overflow-hidden">
              <div
                className="h-full bg-blue-600 rounded-full transition-all duration-300"
                style={{ width: `${goalPct}%` }}
              />
            </div>
          </div>
          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 px-1">
            <Volume2 className="w-3.5 h-3.5 text-blue-600" />
            <span>{vi ? 'Miễn phí 100% · Không quảng cáo' : '100% free · No ads or hearts'}</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:pl-62 flex flex-col min-w-0">
        {/* Top Status Strip */}
        <header className="sticky top-0 z-10 h-14 bg-white/90 backdrop-blur-md border-b border-[var(--border-subtle)] px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 md:hidden">
            <BrandMark size={26} />
            <span className="font-bold text-sm tracking-tight">SpeakSlice</span>
          </div>

          <div className="hidden md:flex items-center gap-4 text-xs font-medium text-slate-600">
            <span className="inline-flex items-center gap-1.5 text-rose-600 bg-rose-50 px-2.5 py-1 rounded-full">
              <Flame className="w-3.5 h-3.5 fill-rose-500" />
              {state.streak} {vi ? 'ngày' : 'day streak'}
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
              <Sparkles className="w-3.5 h-3.5" />
              {state.xp} XP
            </span>
          </div>

          {/* Instant Global Toggles */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                updateSettings({ accent: state.settings.accent === 'en-US' ? 'en-GB' : 'en-US' })
              }
              className="h-8 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
              title={vi ? 'Đổi giọng Anh-Mỹ / Anh-Anh' : 'Switch US / UK accent'}
            >
              {state.settings.accent === 'en-US' ? 'US' : 'UK'}
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ showIpa: !state.settings.showIpa })}
              className={`h-8 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                state.settings.showIpa
                  ? 'bg-blue-50 border-blue-200 text-blue-700'
                  : 'bg-white border-[var(--border-subtle)] text-slate-500 hover:bg-slate-50'
              }`}
              title={vi ? 'Bật/tắt phiên âm IPA' : 'Toggle IPA transcription'}
            >
              IPA
            </button>

            <button
              type="button"
              onClick={() => updateSettings({ uiLang: vi ? 'en' : 'vi' })}
              className="h-8 px-2.5 rounded-lg border border-[var(--border-subtle)] bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer transition-colors"
              title={vi ? 'Chuyển ngôn ngữ giao diện' : 'Switch UI language'}
            >
              {vi ? 'VI' : 'EN'}
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-24 md:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-white border-t border-[var(--border-subtle)] px-2 h-16 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium cursor-pointer ${
                active ? 'text-blue-600' : 'text-slate-500'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={active ? 2.3 : 1.9} />
              <span>{item.label}</span>
              {item.badge && item.badge > 0 ? (
                <span className="absolute top-0.5 right-1.5 min-w-[16px] h-4 px-1 text-[10px] font-bold bg-rose-500 text-white rounded-full flex items-center justify-center">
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
