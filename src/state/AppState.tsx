import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { MistakeItem, UserSettings, UserState } from '../types';
import { createInitialCard, reviewCard, type SrsRating } from '../lib/srs';
import { configureAudioEngine } from '../lib/speech';
import { ALL_PHRASES } from '../data/scenes';

const STORAGE_KEY = 'speakslice_state_v2';
const LEGACY_STORAGE_KEYS = ['speakslice_state_v1', 'speakslice_cloud_session_v1'];

function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

const DEFAULT_SETTINGS: UserSettings = {
  accent: 'en-US',
  showIpa: true,
  showConnectedSpeech: true,
  showViTranslation: true,
  speechRate: 1,
  uiLang: 'vi',
  dailyGoalXp: 60,
};

function createInitialState(): UserState {
  return {
    version: 2,
    xp: 0,
    todayXp: 0,
    streak: 0,
    lastStudyDate: todayKey(),
    completedScenes: [],
    savedPhraseIds: [],
    srsCards: {},
    mistakes: [],
    settings: DEFAULT_SETTINGS,
  };
}

function loadState(): UserState {
  try {
    // Clear legacy seeded local data once when upgrading to clean v2 state
    for (const oldKey of LEGACY_STORAGE_KEYS) {
      if (localStorage.getItem(oldKey) !== null) {
        localStorage.removeItem(oldKey);
      }
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<UserState>;
    const today = todayKey();
    const isSameDay = parsed.lastStudyDate === today;
    return {
      ...createInitialState(),
      ...parsed,
      todayXp: isSameDay ? (parsed.todayXp ?? 0) : 0,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return createInitialState();
  }
}

interface AppStateContextValue {
  state: UserState;
  updateSettings: (patch: Partial<UserSettings>) => void;
  addXp: (amount: number) => void;
  completeScene: (sceneId: string, xpReward: number, phraseIds: string[]) => void;
  toggleSavePhrase: (phraseId: string) => void;
  gradeSrsCard: (phraseId: string, rating: SrsRating) => void;
  addMistake: (mistake: Omit<MistakeItem, 'id' | 'createdAt' | 'resolved'>) => void;
  resolveMistake: (id: string) => void;
  importState: (next: Partial<UserState>) => void;
  resetAll: () => void;
  dueSrsCount: number;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<UserState>(loadState);

  useEffect(() => {
    configureAudioEngine({
      openAiApiKey: state.settings.openAiApiKey,
      openAiVoice: state.settings.openAiVoice,
      preferredVoiceName: state.settings.preferredVoiceName,
    });
  }, [state.settings.openAiApiKey, state.settings.openAiVoice, state.settings.preferredVoiceName]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted browsing modes
    }
  }, [state]);

  const bumpStreakIfNeeded = (prev: UserState): { streak: number; lastStudyDate: string; todayXp: number } => {
    const today = todayKey();
    if (prev.lastStudyDate === today) {
      return { streak: prev.streak || 1, lastStudyDate: today, todayXp: prev.todayXp };
    }
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    const nextStreak = prev.lastStudyDate === yesterday ? prev.streak + 1 : 1;
    return { streak: nextStreak, lastStudyDate: today, todayXp: 0 };
  };

  const updateSettings = (patch: Partial<UserSettings>) => {
    setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }));
  };

  const addXp = (amount: number) => {
    setState((prev) => {
      const s = bumpStreakIfNeeded(prev);
      return {
        ...prev,
        xp: prev.xp + amount,
        todayXp: s.todayXp + amount,
        streak: s.streak,
        lastStudyDate: s.lastStudyDate,
      };
    });
  };

  const completeScene = (sceneId: string, xpReward: number, phraseIds: string[]) => {
    setState((prev) => {
      const s = bumpStreakIfNeeded(prev);
      const alreadyDone = prev.completedScenes.includes(sceneId);
      const earned = alreadyDone ? Math.round(xpReward * 0.4) : xpReward;
      const nextSaved = Array.from(new Set([...prev.savedPhraseIds, ...phraseIds]));
      const nextCards = { ...prev.srsCards };
      for (const pid of phraseIds) {
        if (!nextCards[pid]) nextCards[pid] = createInitialCard(pid);
      }
      return {
        ...prev,
        xp: prev.xp + earned,
        todayXp: s.todayXp + earned,
        streak: s.streak,
        lastStudyDate: s.lastStudyDate,
        completedScenes: alreadyDone ? prev.completedScenes : [...prev.completedScenes, sceneId],
        savedPhraseIds: nextSaved,
        srsCards: nextCards,
      };
    });
  };

  const toggleSavePhrase = (phraseId: string) => {
    setState((prev) => {
      const exists = prev.savedPhraseIds.includes(phraseId);
      const nextSaved = exists
        ? prev.savedPhraseIds.filter((id) => id !== phraseId)
        : [...prev.savedPhraseIds, phraseId];
      const nextCards = { ...prev.srsCards };
      if (!exists && !nextCards[phraseId]) {
        nextCards[phraseId] = createInitialCard(phraseId);
      }
      return { ...prev, savedPhraseIds: nextSaved, srsCards: nextCards };
    });
  };

  const gradeSrsCard = (phraseId: string, rating: SrsRating) => {
    setState((prev) => {
      const current = prev.srsCards[phraseId] ?? createInitialCard(phraseId);
      const updated = reviewCard(current, rating);
      const s = bumpStreakIfNeeded(prev);
      return {
        ...prev,
        xp: prev.xp + (rating === 'again' ? 2 : 5),
        todayXp: s.todayXp + (rating === 'again' ? 2 : 5),
        streak: s.streak,
        lastStudyDate: s.lastStudyDate,
        srsCards: { ...prev.srsCards, [phraseId]: updated },
      };
    });
  };

  const addMistake = (mistake: Omit<MistakeItem, 'id' | 'createdAt' | 'resolved'>) => {
    setState((prev) => {
      const duplicate = prev.mistakes.find((m) => m.prompt === mistake.prompt && !m.resolved);
      if (duplicate) return prev;
      const item: MistakeItem = {
        ...mistake,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
        resolved: false,
      };
      return { ...prev, mistakes: [item, ...prev.mistakes].slice(0, 50) };
    });
  };

  const resolveMistake = (id: string) => {
    setState((prev) => ({
      ...prev,
      mistakes: prev.mistakes.map((m) => (m.id === id ? { ...m, resolved: true } : m)),
    }));
  };

  const importState = (next: Partial<UserState>) => {
    setState((prev) => ({
      ...prev,
      ...next,
      settings: {
        ...prev.settings,
        ...(next.settings ?? {}),
      },
    }));
  };

  const resetAll = () => {
    localStorage.removeItem(STORAGE_KEY);
    setState(createInitialState());
  };

  const now = Date.now();
  const validPhraseIds = new Set(ALL_PHRASES.map((p) => p.id));
  const dueSrsCount = state.savedPhraseIds.filter((id) => {
    if (!validPhraseIds.has(id)) return false;
    const card = state.srsCards[id];
    return !card || card.dueAt <= now;
  }).length;

  return (
    <AppStateContext.Provider
      value={{
        state,
        updateSettings,
        addXp,
        completeScene,
        toggleSavePhrase,
        gradeSrsCard,
        addMistake,
        resolveMistake,
        importState,
        resetAll,
        dueSrsCount,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used within AppStateProvider');
  return ctx;
}
