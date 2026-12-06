// Synthesized sound: no audio files, everything is WebAudio oscillators
// and soft noise. Coins chime, treaties chime higher, docking thunks,
// and a slow market pad hums underneath.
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

export function playCoin(audio) { tone(audio, 1320, 0.08, 'sine', 0.05); tone(audio, 1760, 0.12, 'sine', 0.04); }
export function playBuy(audio) { tone(audio, 990, 0.1, 'triangle', 0.08); tone(audio, 1320, 0.14, 'triangle', 0.06); }
export function playSell(audio) { [880, 1108, 1318].forEach((f, i) => setTimeout(() => tone(audio, f, 0.16, 'triangle', 0.07), i * 70)); }
export function playTreaty(audio) { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(audio, f, 0.24, 'triangle', 0.08), i * 90)); }
export function playDock(audio) { tone(audio, 180, 0.18, 'sine', 0.1, 90); noise(audio, 0.12, 0.06, 500); }
export function playError(audio) { tone(audio, 160, 0.16, 'sawtooth', 0.05, 110); }
export function playJump(audio) { tone(audio, 220, 0.5, 'sine', 0.08, 880); noise(audio, 0.4, 0.05, 900); }

// A slow two-note pad every few seconds while flying.
export function updateMusic(audio, dt) {
  if (audio.muted) return;
  audio.musicTimer -= dt;
  if (audio.musicTimer <= 0) {
    audio.musicTimer = 6;
    tone(audio, 110, 2.6, 'sine', 0.02);
    tone(audio, 165, 2.6, 'sine', 0.014);
  }
}
