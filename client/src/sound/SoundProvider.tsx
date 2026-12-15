import { useMemo, useState, type ReactNode } from 'react';
import { SoundContext, type SoundValue } from './sound-context.ts';
import { createSounds } from './sounds.ts';

/**
 * One AudioContext and one mute switch for the whole app. Muting lasts while the app is open, also from stage
 * to stage (the old site forgot it on every page)
 */
export function SoundProvider({ children }: { children: ReactNode }) {
  /* Made once, so there is one AudioContext. `muted` is the switch as the buttons show it; the sounds keep
     their own copy, set in the same click, so a sound never plays with an old value */
  const [sounds] = useState(createSounds);
  const [muted, setMuted] = useState(false);
  const value = useMemo<SoundValue>(() => {
    const { setMuted: setSoundsMuted, ...play } = sounds;
    return {
      ...play,
      muted,
      toggleMuted: () => {
        setSoundsMuted(!muted);
        setMuted(!muted);
      },
    };
  }, [sounds, muted]);
  return <SoundContext value={value}>{children}</SoundContext>;
}
