/* The stages' sounds, made with Web Audio */

/* An exponential fall cannot reach 0 */
const SILENT = 0.001;

/** The splat: noise through a filter that closes, so it sounds wet, with a low thump under it */
const SPLAT = { seconds: 0.2, volume: 0.18, from: 1800, to: 250, resonance: 4 } as const;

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
  /** Something thick and wet hits: the honey */
  splat: () => void;
  /** Plays the frequencies one after another, `gapMs` apart; `playNote` plays each */
  melody: (frequencies: readonly number[], gapMs: number, playNote: (frequency: number) => void) => void;
  /** While muted, every sound is silent */
  setMuted: (muted: boolean) => void;
}

/** White noise, as long as the splat */
function makeNoise(audio: AudioContext): AudioBuffer {
  const buffer = audio.createBuffer(1, Math.ceil(audio.sampleRate * SPLAT.seconds), audio.sampleRate);
  const samples = buffer.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  return buffer;
}

/**
 * The sounds, with their mute switch. The AudioContext is made at the first sound, and once: browsers allow audio
 * only after the user did something on the page, and only a few AudioContexts at a time
 */
export function createSounds(): Sounds {
  let audio: AudioContext | undefined;
  let noise: AudioBuffer | undefined;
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

  function splat() {
    if (muted) return;
    play(170, 0.14, { type: 'sine', volume: 0.12, slideTo: 60 });
    try {
      audio ??= new AudioContext();
      noise ??= makeNoise(audio);
      const start = audio.currentTime;
      const end = start + SPLAT.seconds;
      const source = audio.createBufferSource();
      const filter = audio.createBiquadFilter();
      const gain = audio.createGain();
      source.buffer = noise;
      filter.type = 'lowpass';
      filter.Q.value = SPLAT.resonance;
      filter.frequency.setValueAtTime(SPLAT.from, start);
      filter.frequency.exponentialRampToValueAtTime(SPLAT.to, end);
      gain.gain.setValueAtTime(SPLAT.volume, start);
      gain.gain.exponentialRampToValueAtTime(SILENT, end);
      source.connect(filter).connect(gain).connect(audio.destination);
      source.start(start);
    } catch {
      /* As in play() */
    }
  }

  return {
    play,
    splat,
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
