// Typewriter sounds, made in the browser. No sound files.
let context: AudioContext | null = null;
let noise: AudioBuffer | null = null;

/** Opening the audio device takes the browser about 0.1 s, so call this before the first sound is due. */
export function start() {
  if (typeof window === "undefined" || !window.AudioContext) return null;
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  if (!noise) {
    noise = context.createBuffer(1, context.sampleRate / 2, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return context;
}

/** A short burst of filtered noise: metal hitting paper, a pawl on a gear */
function tap(at: number, frequency: number, length: number, volume: number, q = 1.2) {
  const source = context!.createBufferSource(), filter = context!.createBiquadFilter(), gain = context!.createGain();
  source.buffer = noise; filter.type = "bandpass"; filter.frequency.value = frequency; filter.Q.value = q;
  gain.gain.setValueAtTime(volume, at); gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(context!.destination);
  source.start(at, Math.random() * 0.4, length + 0.02);
}

function tone(at: number, frequency: number, length: number, volume: number, type: OscillatorType = "sine") {
  const source = context!.createOscillator(), gain = context!.createGain();
  source.type = type; source.frequency.setValueAtTime(frequency, at);
  gain.gain.setValueAtTime(volume, at); gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(gain).connect(context!.destination);
  source.start(at); source.stop(at + length);
}

const sounds = {
  key(t: number) { const p = 0.92 + Math.random() * 0.16; tap(t, 3100 * p, 0.03, 0.5); tap(t + 0.012, 1250 * p, 0.055, 0.42, 0.9); tone(t, 172 * p, 0.05, 0.12, "triangle"); },
  space(t: number) { tap(t, 700, 0.07, 0.4, 0.8); tone(t, 118, 0.07, 0.16, "triangle"); },
  back(t: number) { tap(t, 1900, 0.03, 0.3); tap(t + 0.04, 1100, 0.04, 0.26); },
  bell(t: number) { tone(t, 2093, 1.1, 0.07); tone(t, 4186 * 1.19, 0.6, 0.022); },
  return(t: number) { for (let i = 0; i < 9; i++) tap(t + i * 0.018, 2400 - i * 90, 0.02, 0.2, 3); tap(t + 0.19, 520, 0.1, 0.6, 0.8); },
  paper(t: number) { for (let i = 0; i < 14; i++) tap(t + i * 0.026, 1700 + (i % 2) * 300, 0.022, 0.13, 4); },
  click(t: number) { tap(t, 2600, 0.02, 0.22, 2); },
  book(t: number) { tap(t, 420, 0.16, 0.5, 0.6); tap(t + 0.05, 1500, 0.12, 0.08, 0.5); },
};
export type Sound = keyof typeof sounds;

export function play(sound: Sound, on = true) {
  if (!on) return;
  const ready = start();
  if (ready) sounds[sound](ready.currentTime);
}
