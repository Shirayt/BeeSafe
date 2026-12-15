/* הצלילים של השלבים וכפתור ההשתקה. */
(() => {
  'use strict';

  const SILENT = 0.001; /* ירידה מעריכית לא יכולה להגיע ל-0 */
  let muted = false;
  let audio;

  /* צליל אחד שדועך. slideTo: התדר שאליו הוא גולש, slideSeconds: כמה זמן הגלישה נמשכת. */
  function play(frequency, seconds, { type, volume, slideTo, slideSeconds = seconds }) {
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
      /* צליל הוא תוספת בלבד: בדפדפן בלי אודיו ממשיכים בשקט */
    }
  }

  /* צליל בגובה קבוע */
  const tone = (frequency, seconds, type = 'triangle', volume = 0.12) =>
    play(frequency, seconds, { type, volume });

  /* צליל שעולה בסופו. 'sawtooth' יורד, ומשמש לטעות. */
  const chirp = (frequency, seconds, type = 'triangle', volume = 0.16) =>
    play(frequency, seconds, { type, volume, slideTo: frequency * (type === 'sawtooth' ? 0.6 : 1.5) });

  /* מנגן תדרים בזה אחר זה. playNote מקבל כל תדר בתורו. */
  const melody = (frequencies, gapMs, playNote) =>
    frequencies.forEach((frequency, i) => setTimeout(() => playNote(frequency), i * gapMs));

  /* aria-pressed אומר אם מושתק. ה־CSS מסתיר את הגלים בסמל לפיו (css/shared/stage-header.css) */
  function setUpMuteButton(button) {
    button.addEventListener('click', () => {
      muted = !muted;
      button.setAttribute('aria-pressed', muted);
    });
  }

  window.Sound = { play, tone, chirp, melody, setUpMuteButton };
})();
