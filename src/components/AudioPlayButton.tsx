import { useState } from 'react';
import { Play, Square } from 'lucide-react';
import { speakText, stopSpeaking } from '../lib/speech';
import { useAppState } from '../state/AppState';

interface AudioPlayButtonProps {
  text: string;
  rate?: number;
  label?: string;
  size?: 'sm' | 'md';
  variant?: 'solid' | 'soft' | 'ghost' | 'on-dark';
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

  const sizeCls = size === 'sm' ? 'min-h-9 px-3 text-xs gap-1.5' : 'min-h-11 px-4 text-sm gap-2';
  const variantCls =
    variant === 'solid'
      ? 'bg-[#FF5C38] text-[#0F1115] hover:bg-[#FF7152] font-bold'
      : variant === 'on-dark'
        ? 'bg-white/10 text-white hover:bg-white/20 border border-white/15'
        : variant === 'soft'
          ? 'bg-[#FF5C38]/15 text-[#FF8B70] hover:bg-[#FF5C38]/25 border border-[#FF5C38]/30'
          : 'text-[#A1A9B8] hover:bg-white/10 hover:text-white';

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-pressed={playing}
      aria-label={playing ? `Stop audio: ${text}` : `Play audio: ${text}`}
      className={`inline-flex items-center justify-center rounded-full font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.96] cursor-pointer shrink-0 whitespace-nowrap ${sizeCls} ${variantCls}`}
    >
      {playing ? (
        <>
          <span className="inline-flex items-end gap-[2px] h-3" aria-hidden="true">
            <span className="eq-bar w-[2px] h-3 rounded-full bg-current" />
            <span className="eq-bar w-[2px] h-3 rounded-full bg-current" />
            <span className="eq-bar w-[2px] h-3 rounded-full bg-current" />
          </span>
          <Square className="w-2.5 h-2.5 fill-current hidden sm:block" aria-hidden="true" />
        </>
      ) : (
        <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
      )}
      {label ? <span>{label}</span> : null}
    </button>
  );
}
