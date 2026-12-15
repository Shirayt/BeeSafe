import { createContext, use } from 'react';
import type { Sounds } from './sounds.ts';

export interface SoundValue extends Omit<Sounds, 'setMuted'> {
  muted: boolean;
  toggleMuted: () => void;
}

export const SoundContext = createContext<SoundValue | null>(null);

/** The sounds and the mute switch. Inside <SoundProvider> */
export function useSound(): SoundValue {
  const value = use(SoundContext);
  if (!value) throw new Error('useSound() must be used inside <SoundProvider>');
  return value;
}
