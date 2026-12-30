import { useState } from 'react';
import { Play, Square } from 'lucide-react';
import { speakText, stopSpeaking } from '../lib/speech';
import { useAppState } from '../state/AppState';

interface AudioPlayButtonProps {
  text: string;
  rate?: number;
  label?: string;
  size?: 'sm' | 'md';
  variant?: 'solid' | 'soft' | 'ghost';
  gender?: 'female' | 'male';
}

export function AudioPlayButton({
  text,
  rate,
  label,
  size = 'sm',
  variant = 'soft',
  gender,
}: AudioPlayButtonProps) {
  const { state } = useAppState();
  const [playing, setPlaying] = useState(false);

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (playing) {
      stopSpeaking();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    speakText(text, {
      accent: state.settings.accent,
      rate: rate ?? state.settings.speechRate,
      gender,
      onEnd: () => setPlaying(false),
      onError: () => setPlaying(false),
    });
  };

  const sizeCls = size === 'sm' ? 'h-8 px-2.5 text-xs gap-1.5' : 'h-10 px-4 text-sm gap-2';
  const variantCls =
    variant === 'solid'
      ? 'bg-blue-600 text-white hover:bg-blue-700'
      : variant === 'soft'
        ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200/70'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900';

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={playing ? 'Stop audio' : `Play audio: ${text}`}
      className={`inline-flex items-center justify-center rounded-lg font-medium transition-colors cursor-pointer shrink-0 ${sizeCls} ${variantCls}`}
    >
      {playing ? (
        <>
          <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
            <span className="eq-bar w-[2px] h-3 rounded-full bg-current" />
            <span className="eq-bar w-[2px] h-3 rounded-full bg-current" />
            <span className="eq-bar w-[2px] h-3 rounded-full bg-current" />
          </span>
          <Square className="w-2.5 h-2.5 fill-current hidden sm:block" />
        </>
      ) : (
        <Play className="w-3.5 h-3.5 fill-current" />
      )}
      {label ? <span>{label}</span> : null}
    </button>
  );
}
