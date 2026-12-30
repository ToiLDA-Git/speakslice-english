import type { ReactNode } from 'react';
import { Headphones, Flame, Radio, Compass, Mic, Layers, SlidersHorizontal } from 'lucide-react';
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

  // Keep mobile bottom dock strictly ≤ 5 spacious, thumb-friendly tabs
  const primaryNavItems: { id: AppTab; label: string; icon: typeof Radio; badge?: number }[] = [
    { id: 'home', label: vi ? 'Studio' : 'Studio', icon: Radio },
    { id: 'listen', label: vi ? 'Nghe sâu' : 'Listen', icon: Headphones },
    { id: 'path', label: vi ? 'Series' : 'Series', icon: Compass },
    { id: 'speak', label: vi ? 'Roleplay' : 'Roleplay', icon: Mic },
    { id: 'review', label: vi ? 'Thẻ nhớ' : 'Deck', icon: Layers, badge: dueSrsCount },
  ];

  const desktopNavItems = [
    ...primaryNavItems,
    { id: 'profile' as AppTab, label: vi ? 'Cài đặt' : 'Settings', icon: SlidersHorizontal },
  ];

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)] overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:rounded-full focus:bg-[#FF5C38] focus:text-[#0F1115] focus:text-sm focus:font-bold"
      >
        {vi ? 'Chuyển đến nội dung chính' : 'Skip to main content'}
      </a>

      {/* Compact Mobile-First Broadcast Header */}
      <header className="sticky top-0 z-30 h-14 sm:h-16 bg-[#0F1115]/92 backdrop-blur-lg border-b border-[var(--border-hairline)]">
        <div className="max-w-6xl mx-auto h-full px-3.5 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="flex items-center gap-2 cursor-pointer shrink-0"
          >
            <BrandMark size={26} />
            <span translate="no" className="font-extrabold text-[15px] tracking-tight text-white">
              SpeakSlice
            </span>
          </button>

          {/* Desktop Centered Pill Nav */}
          <nav
            aria-label={vi ? 'Điều hướng chính' : 'Main navigation'}
            className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-[#171A21] border border-[var(--border-hairline)]"
          >
            {desktopNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => onSelectTab(item.id)}
                  className={`min-h-9 px-3.5 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 transition-[background-color,color] duration-150 cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#FF5C38] text-[#0F1115] font-bold'
                      : 'text-[#A1A9B8] hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.badge && item.badge > 0 ? (
                    <span
                      className={`tabular-nums px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                        active ? 'bg-[#0F1115] text-white' : 'bg-[#FF5C38]/20 text-[#FF8B70]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          {/* Right Compact Mobile Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <span className="hidden xl:inline-flex tabular-nums items-center gap-1 text-xs font-semibold text-[#FBBF24] pr-1">
              <Flame className="w-3.5 h-3.5 fill-[#FBBF24]" aria-hidden="true" />
              {state.streak}
            </span>

            <div className="flex items-center rounded-full bg-[#171A21] border border-[var(--border-hairline)] p-0.5">
              <button
                type="button"
                onClick={() =>
                  updateSettings({ accent: state.settings.accent === 'en-US' ? 'en-GB' : 'en-US' })
                }
                aria-label={vi ? 'Đổi giọng Anh-Mỹ hoặc Anh-Anh' : 'Switch US or UK accent'}
                className="min-h-8 min-w-9 px-2 rounded-full text-[11px] font-bold text-[#F8FAFC] hover:bg-white/10 cursor-pointer transition-colors"
              >
                {state.settings.accent === 'en-US' ? 'US' : 'UK'}
              </button>
              <button
                type="button"
                aria-pressed={state.settings.showIpa}
                onClick={() => updateSettings({ showIpa: !state.settings.showIpa })}
                aria-label={vi ? 'Bật hoặc tắt phiên âm IPA' : 'Toggle IPA transcription'}
                className={`min-h-8 min-w-9 px-2 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                  state.settings.showIpa
                    ? 'bg-white/15 text-[#FF8B70]'
                    : 'text-[#7C8596] hover:text-white'
                }`}
              >
                IPA
              </button>
              <button
                type="button"
                onClick={() => updateSettings({ uiLang: vi ? 'en' : 'vi' })}
                aria-label={vi ? 'Chuyển ngôn ngữ giao diện Việt / Anh' : 'Switch UI language'}
                className="min-h-8 min-w-9 px-2 rounded-full text-[11px] font-bold text-[#A1A9B8] hover:text-white hover:bg-white/10 cursor-pointer transition-colors"
              >
                {vi ? 'VI' : 'EN'}
              </button>
            </div>

            {/* Settings button on mobile & tablet */}
            <button
              type="button"
              onClick={() => onSelectTab('profile')}
              aria-current={activeTab === 'profile' ? 'page' : undefined}
              aria-label={vi ? 'Cài đặt' : 'Settings'}
              className={`lg:hidden w-9 h-9 rounded-full border flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                activeTab === 'profile'
                  ? 'bg-[#FF5C38] border-[#FF5C38] text-[#0F1115]'
                  : 'bg-[#171A21] border-[var(--border-hairline)] text-[#A1A9B8] hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 py-4 sm:py-7 pb-24 lg:pb-12 outline-none"
      >
        {children}
      </main>

      {/* Mobile & Tablet 5-Tab Bottom Dock (≤5 tabs, ≥48px touch targets) */}
      <nav
        aria-label={vi ? 'Điều hướng di động' : 'Mobile navigation'}
        style={{ paddingBottom: 'var(--safe-bottom)' }}
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#12151B]/95 backdrop-blur-lg border-t border-[var(--border-hairline)]"
      >
        <div className="max-w-lg mx-auto grid grid-cols-5 h-16 px-1">
          {primaryNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(item.id)}
                className={`relative min-h-12 flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium cursor-pointer transition-colors active:scale-95 ${
                  active ? 'text-[#FF5C38] font-bold' : 'text-[#8E96A6]'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.85} aria-hidden="true" />
                <span className="truncate max-w-full px-1">{item.label}</span>
                {item.badge && item.badge > 0 ? (
                  <span className="tabular-nums absolute top-1.5 right-3 min-w-[16px] h-4 px-1 text-[10px] font-bold bg-[#FF5C38] text-[#0F1115] rounded-full flex items-center justify-center">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
