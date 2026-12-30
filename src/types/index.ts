export type Accent = 'en-US' | 'en-GB';
export type UiLang = 'vi' | 'en';
export type Level = 'A1' | 'A2' | 'B1' | 'B2';
export type SceneCategory = 'daily' | 'coffee' | 'work' | 'travel' | 'social' | 'slang';

export interface DialogueLine {
  id: string;
  speaker: string;
  roleVi: string;
  roleEn: string;
  text: string;
  ipa: string;
  connectedSpeechVi?: string;
  connectedSpeechEn?: string;
  vi: string;
  enHint?: string;
}

export interface PhraseItem {
  id: string;
  sceneId: string;
  text: string;
  ipa: string;
  meaningVi: string;
  meaningEn: string;
  nuanceVi: string;
  nuanceEn: string;
  example: string;
  exampleVi: string;
  tag: 'Idiom' | 'Chunk' | 'Reaction' | 'Polite' | 'Slang' | 'Work';
}

export interface GrammarBite {
  id: string;
  pattern: string;
  titleVi: string;
  titleEn: string;
  explanationVi: string;
  explanationEn: string;
  wrongExample: string;
  naturalExample: string;
  whyVi: string;
  whyEn: string;
}

export interface DrillItem {
  id: string;
  type: 'mcq' | 'word_order' | 'fill_blank';
  promptVi: string;
  promptEn: string;
  options: string[];
  answer: string;
  explanationVi: string;
  explanationEn: string;
}

export interface Scene {
  id: string;
  level: Level;
  category: SceneCategory;
  durationSec: number;
  titleVi: string;
  titleEn: string;
  subtitleVi: string;
  subtitleEn: string;
  contextVi: string;
  contextEn: string;
  speakers: [string, string];
  coverTone: string;
  xpReward: number;
  lines: DialogueLine[];
  phrases: PhraseItem[];
  grammar: GrammarBite;
  drills: DrillItem[];
}

export interface SrsCard {
  phraseId: string;
  ease: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
  lastReviewedAt?: number;
}

export interface MistakeItem {
  id: string;
  sceneId: string;
  prompt: string;
  userAnswer: string;
  correctAnswer: string;
  explanationVi: string;
  explanationEn: string;
  createdAt: number;
  resolved: boolean;
}

export interface UserSettings {
  accent: Accent;
  showIpa: boolean;
  showConnectedSpeech: boolean;
  showViTranslation: boolean;
  speechRate: number;
  uiLang: UiLang;
  dailyGoalXp: number;
  preferredVoiceName?: string;
  openAiApiKey?: string;
  openAiVoice?: 'coral' | 'alloy' | 'nova' | 'sage' | 'echo' | 'ash';
}

export interface UserState {
  version: number;
  xp: number;
  todayXp: number;
  streak: number;
  lastStudyDate: string;
  completedScenes: string[];
  savedPhraseIds: string[];
  srsCards: Record<string, SrsCard>;
  mistakes: MistakeItem[];
  settings: UserSettings;
}

export interface RoleplayScenario {
  id: string;
  level: Level;
  titleVi: string;
  titleEn: string;
  aiRoleVi: string;
  aiRoleEn: string;
  goalVi: string;
  goalEn: string;
  openingLine: string;
  openingVi: string;
  suggestedReplies: { text: string; vi: string }[];
  steps: {
    keywords: string[];
    reply: string;
    replyVi: string;
    upgradeFrom?: string;
    upgradeTo: string;
    tipVi: string;
    tipEn: string;
  }[];
  fallbackReply: string;
  fallbackVi: string;
  fallbackTipVi: string;
  fallbackTipEn: string;
}

export type AppTab = 'home' | 'listen' | 'path' | 'speak' | 'review' | 'profile';
