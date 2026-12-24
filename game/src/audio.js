// Procedural Web Audio desert wind, sail rush, and chimes.
export function createDesertAudio() {
  return initAudio();
}
export function updateDesertAudio(audio, speed, inVehicle, muted) {
  return modulateAudio(audio, speed, inVehicle, muted);
}
export function playDiscoveryChime(audio, isMajor) {
  return triggerChime(audio, isMajor);
}

function initAudio() {
  const ctx = typeof AudioContext !== 'undefined' ? new AudioContext() : null;
  if (!ctx) return { ctx: null, ready: false };

  const bufSize = ctx.sampleRate * 2;
  const noiseBuf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = noiseBuf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < bufSize; i++) {
    const white = Math.random() * 2 - 1;
    data[i] = (last + 0.03 * white) / 1.03;
    last = data[i];
    data[i] *= 2.8;
  }

  const windSrc = ctx.createBufferSource();
  windSrc.buffer = noiseBuf;
  windSrc.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 340;
  filter.Q.value = 0.85;

  const gain = ctx.createGain();
  gain.gain.value = 0.0;

  windSrc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  windSrc.start();

  return { ctx, filter, gain, ready: true };
}

function modulateAudio(audio, speed, inVehicle, muted) {
  if (!audio || !audio.ready || !audio.ctx) return;
  if (audio.ctx.state === 'suspended') return;
  const now = audio.ctx.currentTime;
  const targetGain = muted ? 0 : Math.min(0.24, 0.04 + (speed / 45) * (inVehicle ? 0.18 : 0.08));
  const targetFreq = 260 + speed * (inVehicle ? 18 : 8);
  audio.gain.gain.setTargetAtTime(targetGain, now, 0.15);
  audio.filter.frequency.setTargetAtTime(targetFreq, now, 0.15);
}

function triggerChime(audio, isMajor) {
  if (!audio || !audio.ready || audio.ctx.state !== 'running') return;
  const notes = isMajor ? [293.66, 369.99, 440, 587.33, 739.99] : [392.0, 493.88, 587.33];
  const now = audio.ctx.currentTime;
  notes.forEach((freq, i) => {
    const osc = audio.ctx.createOscillator();
    const g = audio.ctx.createGain();
    osc.type = isMajor ? 'triangle' : 'sine';
    osc.frequency.setValueAtTime(freq, now + i * 0.09);
    g.gain.setValueAtTime(0.001, now + i * 0.09);
    g.gain.exponentialRampToValueAtTime(isMajor ? 0.14 : 0.09, now + i * 0.09 + 0.04);
    g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.09 + (isMajor ? 1.8 : 0.95));
    osc.connect(g);
    g.connect(audio.ctx.destination);
    osc.start(now + i * 0.09);
    osc.stop(now + i * 0.09 + 2.0);
  });
}
