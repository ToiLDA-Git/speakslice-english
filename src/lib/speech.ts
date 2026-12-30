import type { Accent } from '../types';

export interface VoiceOption {
  name: string;
  lang: string;
  isNatural: boolean;
  score: number;
}

const AUDIO_CACHE = new Map<string, string>(); // key -> blob object URL
let currentUtterance: SpeechSynthesisUtterance | null = null;
let currentAudio: HTMLAudioElement | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let voicesListenerAttached = false;
let cloudTtsAvailable = true;

export function isTtsSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function scoreEnglishVoice(v: SpeechSynthesisVoice, accent: Accent, preferredGender?: 'female' | 'male'): number {
  const name = v.name.toLowerCase();
  const lang = v.lang.toLowerCase();
  const targetLang = accent.toLowerCase();
  let score = 0;

  if (lang === targetLang) score += 20;
  else if (lang.startsWith('en-')) score += 5;

  if (name.includes('natural')) score += 45;
  if (name.includes('neural')) score += 45;
  if (name.includes('online')) score += 35;
  if (name.includes('premium')) score += 40;
  if (name.includes('enhanced')) score += 32;
  if (name.includes('wavenet') || name.includes('studio')) score += 35;
  if (name.includes('google us english') || name.includes('google uk english')) score += 30;
  if (/(aria|jenny|ava|sonia|libby|guy|ryan|andrew|emma|samantha|daniel|serena|karen|moira)/i.test(v.name)) {
    score += 18;
  }

  if (name.includes('desktop')) score -= 35;
  if (name.includes('espeak') || name.includes('compact') || name.includes('eloquence')) score -= 50;
  if (/(david|zira|mark|hazel)/i.test(v.name) && !/(natural|online)/i.test(v.name)) score -= 22;

  if (preferredGender === 'female' && /(aria|jenny|ava|sonia|libby|emma|samantha|serena|karen|moira|female|zira)/i.test(v.name)) score += 6;
  if (preferredGender === 'male' && /(guy|ryan|andrew|daniel|brian|christopher|eric|male|david|mark|alex)/i.test(v.name)) score += 6;

  return score;
}

function loadVoices(): SpeechSynthesisVoice[] {
  if (!isTtsSupported()) return [];
  if (!voicesListenerAttached) {
    voicesListenerAttached = true;
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      cachedVoices = window.speechSynthesis.getVoices();
    });
  }
  const latest = window.speechSynthesis.getVoices();
  if (latest.length) cachedVoices = latest;
  return cachedVoices;
}

export function listEnglishVoices(accent: Accent): VoiceOption[] {
  return loadVoices()
    .filter((v) => v.lang.toLowerCase().startsWith('en'))
    .map((v) => {
      const score = scoreEnglishVoice(v, accent);
      const isNatural = /(natural|neural|online|premium|enhanced|wavenet|studio|google (us|uk) english)/i.test(v.name);
      return { name: v.name, lang: v.lang, isNatural, score };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);
}

export function stopSpeaking(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.currentTime = 0;
    currentAudio = null;
  }
  if (isTtsSupported()) {
    window.speechSynthesis.cancel();
    currentUtterance = null;
  }
}

function pickEnglishVoice(
  accent: Accent,
  preferredVoiceName?: string,
  preferredGender?: 'female' | 'male'
): SpeechSynthesisVoice | null {
  const voices = loadVoices();
  if (!voices.length) return null;

  if (preferredVoiceName) {
    const exactUserChoice = voices.find((v) => v.name === preferredVoiceName);
    if (exactUserChoice) return exactUserChoice;
  }

  const english = voices.filter((v) => v.lang.toLowerCase().startsWith('en'));
  if (!english.length) return null;

  return [...english].sort(
    (a, b) => scoreEnglishVoice(b, accent, preferredGender) - scoreEnglishVoice(a, accent, preferredGender)
  )[0] ?? english[0];
}

let activeOpenAiKey = '';
let activeOpenAiVoice: 'coral' | 'alloy' | 'nova' | 'sage' | 'echo' | 'ash' = 'coral';
let activePreferredVoiceName: string | undefined;

export function configureAudioEngine(config: {
  openAiApiKey?: string;
  openAiVoice?: 'coral' | 'alloy' | 'nova' | 'sage' | 'echo' | 'ash';
  preferredVoiceName?: string;
}): void {
  activeOpenAiKey = (config.openAiApiKey ?? '').trim();
  activeOpenAiVoice = config.openAiVoice ?? 'coral';
  activePreferredVoiceName = config.preferredVoiceName;
}

function pickAuraSpeaker(accent: Accent, gender?: 'female' | 'male'): string {
  if (accent === 'en-GB') {
    return gender === 'male' ? 'draco' : 'cordelia';
  }
  return gender === 'male' ? 'orion' : 'luna';
}

async function playAudioUrl(
  url: string,
  rate: number,
  onEnd?: () => void,
  onError?: () => void
): Promise<void> {
  const audio = new Audio(url);
  audio.playbackRate = rate;
  currentAudio = audio;
  audio.onended = () => {
    currentAudio = null;
    onEnd?.();
  };
  audio.onerror = () => {
    currentAudio = null;
    onError?.();
  };
  await audio.play();
}

async function playWithWorkersAi(
  text: string,
  options: {
    accent?: Accent;
    rate?: number;
    gender?: 'female' | 'male';
    onEnd?: () => void;
    onError?: () => void;
  }
): Promise<boolean> {
  if (!cloudTtsAvailable || text.length > 500) return false;
  const speaker = pickAuraSpeaker(options.accent ?? 'en-US', options.gender);
  const cacheKey = `aura::${speaker}::${text}`;

  try {
    let url = AUDIO_CACHE.get(cacheKey);
    if (!url) {
      const apiUrl = `/api/tts?speaker=${encodeURIComponent(speaker)}&text=${encodeURIComponent(text)}`;
      const res = await fetch(apiUrl);
      if (!res.ok) {
        if (res.status === 404 || res.status === 503) cloudTtsAvailable = false;
        return false;
      }
      const contentType = res.headers.get('Content-Type') ?? '';
      if (!contentType.startsWith('audio/')) {
        // Likely Vite SPA index.html fallback during local dev
        cloudTtsAvailable = false;
        return false;
      }
      const blob = await res.blob();
      url = URL.createObjectURL(blob);
      AUDIO_CACHE.set(cacheKey, url);
    }

    await playAudioUrl(url, options.rate ?? 1, options.onEnd, options.onError);
    return true;
  } catch {
    return false;
  }
}

async function playWithOpenAi(
  text: string,
  options: {
    rate?: number;
    gender?: 'female' | 'male';
    onEnd?: () => void;
    onError?: () => void;
  }
): Promise<boolean> {
  if (!activeOpenAiKey) return false;
  const voice =
    options.gender === 'male'
      ? activeOpenAiVoice === 'coral' || activeOpenAiVoice === 'nova'
        ? 'echo'
        : activeOpenAiVoice
      : activeOpenAiVoice;

  const cacheKey = `openai::${voice}::${text}`;
  try {
    let url = AUDIO_CACHE.get(cacheKey);
    if (!url) {
      const res = await fetch('https://api.openai.com/v1/audio/speech', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${activeOpenAiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'tts-1',
          voice,
          input: text,
          response_format: 'mp3',
        }),
      });
      if (!res.ok) return false;
      const blob = await res.blob();
      url = URL.createObjectURL(blob);
      AUDIO_CACHE.set(cacheKey, url);
    }

    await playAudioUrl(url, options.rate ?? 1, options.onEnd, options.onError);
    return true;
  } catch {
    return false;
  }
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
  stopSpeaking();

  // 1) Optional user OpenAI Studio voice
  if (activeOpenAiKey) {
    void playWithOpenAi(text, options).then((ok) => {
      if (!ok) {
        void playWithWorkersAi(text, options).then((auraOk) => {
          if (!auraOk) speakWithBrowser(text, options);
        });
      }
    });
    return;
  }

  // 2) Default: Free human-like Deepgram Aura-2 English voice via Cloudflare Workers AI
  if (cloudTtsAvailable && text.length <= 500) {
    void playWithWorkersAi(text, options).then((ok) => {
      if (!ok) speakWithBrowser(text, options);
    });
    return;
  }

  // 3) Offline / local dev fallback: best ranked browser voice
  speakWithBrowser(text, options);
}

function speakWithBrowser(
  text: string,
  options: {
    accent?: Accent;
    rate?: number;
    pitch?: number;
    gender?: 'female' | 'male';
    onEnd?: () => void;
    onError?: () => void;
  }
): void {
  if (!isTtsSupported()) {
    options.onError?.();
    return;
  }

  const accent = options.accent ?? 'en-US';
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = accent;
  const requestedRate = options.rate ?? 1;
  utterance.rate = requestedRate === 1 ? 0.94 : requestedRate;
  utterance.pitch = options.pitch ?? 1;

  const voice = pickEnglishVoice(accent, activePreferredVoiceName, options.gender);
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

export function isSpeaking(): boolean {
  return Boolean(currentAudio) || (Boolean(currentUtterance) && isTtsSupported() && window.speechSynthesis.speaking);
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
