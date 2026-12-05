// Synthesized sound: no audio files, everything is WebAudio oscillators
// and filtered noise. Lasers zap, wrecks burst, salvage chimes, bosses
// sound an alarm, and a slow pad hums underneath.
export function createAudio() {
  return { ctx: null, muted: false, musicTimer: 0, noiseBuf: null };
}

function ensure(audio) {
  if (!audio.ctx) {
    try { audio.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio.ctx = null; }
  }
  if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
  return audio.ctx;
}

function tone(audio, freq, dur, type, vol, slideTo) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, ctx.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + dur);
}

function noise(audio, dur, vol, lowpass) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  if (!audio.noiseBuf) {
    const len = ctx.sampleRate * 0.5;
    audio.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = audio.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  }
  const src = ctx.createBufferSource();
  src.buffer = audio.noiseBuf;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass || 1200;
  src.connect(filter); filter.connect(g); g.connect(ctx.destination);
  src.start(); src.stop(ctx.currentTime + dur);
}

export function playLaser(audio) { tone(audio, 880, 0.09, 'square', 0.05, 220); }
export function playEnemyLaser(audio) { tone(audio, 320, 0.1, 'sawtooth', 0.03, 140); }
export function playExplosion(audio, big) {
  noise(audio, big ? 0.6 : 0.3, big ? 0.22 : 0.12, big ? 700 : 1400);
  tone(audio, 90, 0.4, 'sine', 0.12, 40);
}
export function playSalvage(audio) {
  [660, 880, 990].forEach((f, i) => setTimeout(() => tone(audio, f, 0.18, 'triangle', 0.08), i * 80));
}
export function playCoin(audio) { tone(audio, 1320, 0.08, 'sine', 0.05); }
export function playAlarm(audio) {
  tone(audio, 220, 0.5, 'sawtooth', 0.09, 440);
  setTimeout(() => tone(audio, 220, 0.5, 'sawtooth', 0.09, 440), 550);
}
export function playRescue(audio) {
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(audio, f, 0.22, 'triangle', 0.09), i * 90));
}
export function playHit(audio) { tone(audio, 140, 0.12, 'sawtooth', 0.06, 70); }
export function playBuy(audio) { tone(audio, 990, 0.1, 'triangle', 0.08); tone(audio, 1320, 0.14, 'triangle', 0.06); }

// A slow two-note pad every few seconds while flying.
export function updateMusic(audio, dt) {
  if (audio.muted) return;
  audio.musicTimer -= dt;
  if (audio.musicTimer <= 0) {
    audio.musicTimer = 5;
    tone(audio, 98, 2.2, 'sine', 0.022);
    tone(audio, 147, 2.2, 'sine', 0.016);
  }
}
