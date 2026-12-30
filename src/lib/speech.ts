import type { Accent } from '../types';

let currentUtterance: SpeechSynthesisUtterance | null = null;

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (!isTtsSupported()) return;
  window.speechSynthesis.cancel();
  currentUtterance = null;
}

function pickEnglishVoice(accent: Accent, preferredGender?: 'female' | 'male'): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const exact = voices.filter((v) => v.lang.toLowerCase() === accent.toLowerCase());
  const prefix = voices.filter((v) => v.lang.toLowerCase().startsWith(accent.split('-')[0].toLowerCase()));
  const pool = exact.length ? exact : prefix;
  if (!pool.length) return null;

  // Prefer natural/neural/google/samantha/daniel voices if available
  const scoreVoice = (v: SpeechSynthesisVoice) => {
    const name = v.name.toLowerCase();
    let score = 0;
    if (name.includes('natural') || name.includes('neural') || name.includes('enhanced')) score += 10;
    if (name.includes('google') || name.includes('samantha') || name.includes('daniel') || name.includes('aria') || name.includes('jenny') || name.includes('guy')) score += 5;
    if (preferredGender === 'female' && (name.includes('female') || name.includes('samantha') || name.includes('aria') || name.includes('jenny') || name.includes('zira') || name.includes('karen') || name.includes('serena'))) score += 3;
    if (preferredGender === 'male' && (name.includes('male') || name.includes('daniel') || name.includes('guy') || name.includes('david') || name.includes('mark') || name.includes('alex'))) score += 3;
    return score;
  };

  return [...pool].sort((a, b) => scoreVoice(b) - scoreVoice(a))[0] ?? pool[0];
}

export function speakText(
  text: string,
  options: {
    accent?: Accent;
    rate?: number;
    pitch?: number;
    gender?: 'female' | 'male';
    onEnd?: () => void;
    onError?: () => void;
  } = {}
): void {
  if (!isTtsSupported()) {
    options.onError?.();
    return;
  }

  stopSpeaking();

  const accent = options.accent ?? 'en-US';
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = accent;
  utterance.rate = options.rate ?? 1;
  utterance.pitch = options.pitch ?? 1;

  const voice = pickEnglishVoice(accent, options.gender);
  if (voice) utterance.voice = voice;

  utterance.onend = () => {
    currentUtterance = null;
    options.onEnd?.();
  };
  utterance.onerror = () => {
    currentUtterance = null;
    options.onError?.();
  };

  currentUtterance = utterance;
  window.speechSynthesis.speak(utterance);
}

// Keep reference lint-clean
export function isSpeaking(): boolean {
  return Boolean(currentUtterance) && isTtsSupported() && window.speechSynthesis.speaking;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

export function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSttSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}
