/**
 * The sounds of the game at the shooting booth, made by the browser itself:
 * the air rifle's pop, the ring of a hit, a little tune at the end.
 *
 * @module
 */

/** The pop: a burst of noise, so long (seconds), through a filter at this pitch (Hz), so loud. */
const POP = { length: 0.12, pitch: 1400, loud: 0.25 };

/** The notes (Hz) of a hit and of the end, one after the other `every` so far, each `length` long. */
const TUNES = {
  hit: { notes: [{ hz: 1320 }, { hz: 1760 }], every: 0.07, length: 0.25, loud: 0.12 },
  end: { notes: [{ hz: 523 }, { hz: 659 }, { hz: 784 }, { hz: 1047 }], every: 0.13, length: 0.35, loud: 0.1 },
};

/** How quiet a note is when it has died away. */
const SILENCE = 0.0001;

/** The game's sounds. */
export interface ShootingSounds {
  /** The rifle's pop. */
  pop: () => void;
  /** Notes: of a hit, or of the end. */
  tune: (which: keyof typeof TUNES) => void;
  /** Ends all sound. */
  dispose: () => void;
}

/**
 * Makes the sounds, silent until the first is played (a click must come before).
 *
 * @returns the sounds
 */
export function createShootingSounds(): ShootingSounds {
  let context: AudioContext | null = null;
  const ready = (): AudioContext => (context ??= new AudioContext());

  /**
   * A volume that dies away.
   *
   * @param audio - where it is played
   * @param loud - how loud it begins
   * @param from - when it begins
   * @param length - how long it takes
   * @returns what to play through
   */
  const fading = (audio: AudioContext, loud: number, from: number, length: number): GainNode => {
    const volume = audio.createGain();
    volume.gain.setValueAtTime(loud, from);
    volume.gain.exponentialRampToValueAtTime(SILENCE, from + length);
    volume.connect(audio.destination);
    return volume;
  };
  return {
    pop: () => {
      const audio = ready();
      const buffer = audio.createBuffer(1, Math.ceil(POP.length * audio.sampleRate), audio.sampleRate);
      const wave = buffer.getChannelData(0);
      wave.forEach((_, i) => {
        wave[i] = 2 * Math.random() - 1;
      });
      const noise = new AudioBufferSourceNode(audio, { buffer });
      const filter = new BiquadFilterNode(audio, { type: "lowpass", frequency: POP.pitch });
      noise.connect(filter).connect(fading(audio, POP.loud, audio.currentTime, POP.length));
      noise.start();
    },
    tune: (which) => {
      const audio = ready();
      const { notes, every, length, loud } = TUNES[which];
      notes.forEach(({ hz: frequency }, i) => {
        const from = audio.currentTime + i * every;
        const note = new OscillatorNode(audio, { type: "triangle", frequency });
        note.connect(fading(audio, loud, from, length));
        note.start(from);
        note.stop(from + length);
      });
    },
    dispose: () => {
      if (context) void context.close();
    },
  };
}
