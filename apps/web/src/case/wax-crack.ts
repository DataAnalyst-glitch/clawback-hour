// seal-crack R5.3, R6.1 to R6.5, R9.2: wax-crack sound made with the Web Audio API.
// No audio files, no storage, no clock reads (the noise is a fixed pseudo-random sequence, not Math.random).
// The window is passed in. The context is built only when playWaxCrack runs, and closed when the sound ends.
export type WaxCrackCode = 'E-AUDIO-UNAVAILABLE' | 'E-AUDIO-FAILED';
export type WindowWithAudio = Window & { AudioContext?: typeof AudioContext };

/** The sound lasts 0.4 s, under the 0.6 s limit (R6.3). */
const DURATION_SECONDS = 0.4;
const NOISE_SEED = 0x2f6e2b1;

function audioCtor(win: WindowWithAudio): typeof AudioContext | null {
  const ctor: unknown = win.AudioContext;
  return typeof ctor === 'function' ? (ctor as typeof AudioContext) : null;
}

/** True when the browser has the API. Builds nothing (R6.4, R9.2). */
export function canPlay(win: WindowWithAudio): boolean {
  return audioCtor(win) !== null;
}

/** Closes a context. A failed close changes nothing the person sees, so the rejection is dropped on purpose. */
function closeQuietly(ctx: AudioContext): void {
  try {
    void Promise.resolve(ctx.close()).catch(() => undefined);
  } catch {
    // Closing is best effort; the sound has already played or failed with its own code.
  }
}

/** Plays one noise burst with a fast gain decay. Returns an error code, or null on success (R6.5). */
export function playWaxCrack(win: WindowWithAudio): WaxCrackCode | null {
  const Ctor = audioCtor(win);
  if (Ctor === null) return 'E-AUDIO-UNAVAILABLE';
  let ctx: AudioContext | null = null;
  try {
    ctx = new Ctor();
    const length = Math.max(1, Math.floor(ctx.sampleRate * DURATION_SECONDS));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let state = NOISE_SEED;
    for (let i = 0; i < length; i += 1) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      data[i] = (state / 0x80000000 - 1) * 0.6;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const gain = ctx.createGain();
    // Context time starts at 0 for a fresh context, so no clock is read.
    gain.gain.setValueAtTime(1, 0);
    gain.gain.exponentialRampToValueAtTime(0.001, DURATION_SECONDS);
    source.connect(gain);
    gain.connect(ctx.destination);
    const owned = ctx;
    source.onended = () => {
      closeQuietly(owned);
    };
    source.start();
    source.stop(DURATION_SECONDS);
    return null;
  } catch {
    if (ctx !== null) closeQuietly(ctx);
    return 'E-AUDIO-FAILED';
  }
}
