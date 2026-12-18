// Small Web Audio instruments. Each one schedules a note at time `at` (AudioContext seconds)
// into `out` and cleans its nodes up when it ends. Volumes are 0..1 before the bus gain.

/** Music-box bell: a few decaying sine partials. */
export function bell(ctx: AudioContext, out: AudioNode, hz: number, at: number, volume = 0.5, ring = 1.4) {
  const partials: [ratio: number, level: number][] = [[1, 1], [2, 0.42], [3, 0.16], [4.2, 0.08]];
  // Overtones above hearing (or above what the context can play) only add aliasing and warnings.
  const ceiling = Math.min(18000, ctx.sampleRate / 2);
  for (const [ratio, level] of partials) {
    if (hz * ratio > ceiling) continue;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = hz * ratio;
    const peak = volume * level;
    const decay = ring / ratio ** 0.6;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + decay);
    osc.connect(gain).connect(out);
    osc.start(at);
    osc.stop(at + decay + 0.05);
  }
}

/** Soft rounded bass note that holds for `length` seconds. */
export function bass(ctx: AudioContext, out: AudioNode, hz: number, at: number, length: number, volume = 0.35) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = hz;
  const end = at + Math.max(0.2, length * 0.92);
  gain.gain.setValueAtTime(0, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.02);
  gain.gain.exponentialRampToValueAtTime(volume * 0.35, end - 0.05);
  gain.gain.linearRampToValueAtTime(0, end);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(end + 0.02);
}

// One second of white noise per context, reused by every sleigh-bell hit.
const noiseBuffers = new WeakMap<AudioContext, AudioBuffer>();
function noise(ctx: AudioContext) {
  let buffer = noiseBuffers.get(ctx);
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    noiseBuffers.set(ctx, buffer);
  }
  return buffer;
}

/** One sleigh-bell jingle: filtered noise plus two metallic overtones. */
export function jingle(ctx: AudioContext, out: AudioNode, at: number, volume = 0.3) {
  const src = ctx.createBufferSource();
  src.buffer = noise(ctx);
  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.value = 8200;
  filter.Q.value = 1.4;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.16);
  src.connect(filter).connect(gain).connect(out);
  src.start(at, Math.random() * 0.7, 0.2);

  for (const hz of [5400, 7100]) bell(ctx, out, hz, at, volume * 0.12, 0.12);
}

/** Short wooden tick, for the countdown. */
export function tick(ctx: AudioContext, out: AudioNode, at: number, hz = 1500, volume = 0.35) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(hz, at);
  osc.frequency.exponentialRampToValueAtTime(hz * 0.6, at + 0.05);
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.06);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + 0.08);
}

/** Low, soft thud that falls in pitch, for errors. */
export function thud(ctx: AudioContext, out: AudioNode, at: number, volume = 0.5) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(240, at);
  osc.frequency.exponentialRampToValueAtTime(110, at + 0.22);
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.3);
  osc.connect(gain).connect(out);
  osc.start(at);
  osc.stop(at + 0.32);
}
