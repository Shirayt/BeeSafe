/* The stages' sounds, made with Web Audio, as the old site made them (legacy/js/shared/sound.js) */

/* An exponential fall cannot reach 0 */
const SILENT = 0.001;

export type Wave = OscillatorType;

export interface PlayOptions {
  type: Wave;
  volume: number;
  /** The frequency the sound slides to */
  slideTo?: number;
  /** How long the slide lasts; the whole sound by default */
  slideSeconds?: number;
}

export interface Sounds {
  /** One sound that fades out */
  play: (frequency: number, seconds: number, options: PlayOptions) => void;
  /** A sound at one pitch */
  tone: (frequency: number, seconds: number, type?: Wave, volume?: number) => void;
  /** A sound that rises at its end. 'sawtooth' falls instead, and is used for a mistake */
  chirp: (frequency: number, seconds: number, type?: Wave, volume?: number) => void;
  /** Plays the frequencies one after another, `gapMs` apart; `playNote` plays each */
  melody: (frequencies: readonly number[], gapMs: number, playNote: (frequency: number) => void) => void;
  /** While muted, every sound is silent */
  setMuted: (muted: boolean) => void;
}

/**
 * The sounds, with their mute switch. The AudioContext is made at the first sound, and once: browsers allow audio
 * only after the user did something on the page, and only a few AudioContexts at a time
 */
export function createSounds(): Sounds {
  let audio: AudioContext | undefined;
  let muted = false;

  function play(
    frequency: number,
    seconds: number,
    { type, volume, slideTo, slideSeconds = seconds }: PlayOptions,
  ) {
    if (muted) return;
    try {
      audio ??= new AudioContext();
      const start = audio.currentTime;
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, start);
      if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + slideSeconds);
      gain.gain.setValueAtTime(volume, start);
      gain.gain.exponentialRampToValueAtTime(SILENT, start + seconds);
      oscillator.connect(gain).connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + seconds);
    } catch {
      /* Sound is only an extra: a browser without audio goes on in silence */
    }
  }

  return {
    play,
    setMuted: (value) => {
      muted = value;
    },
    tone: (frequency, seconds, type = 'triangle', volume = 0.12) => {
      play(frequency, seconds, { type, volume });
    },
    chirp: (frequency, seconds, type = 'triangle', volume = 0.16) => {
      play(frequency, seconds, { type, volume, slideTo: frequency * (type === 'sawtooth' ? 0.6 : 1.5) });
    },
    melody: (frequencies, gapMs, playNote) => {
      frequencies.forEach((frequency, i) => {
        setTimeout(() => {
          playNote(frequency);
        }, i * gapMs);
      });
    },
  };
}
