// Synthesized sound: no audio files, everything is WebAudio oscillators.
export function createAudio() {
  return { ctx: null, muted: false, musicTimer: 0 };
}

function ensure(audio) {
  if (!audio.ctx) {
    try { audio.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { audio.ctx = null; }
  }
  return audio.ctx;
}

export function playBlip(audio, freq, dur = 0.12, type = 'sine', vol = 0.08) {
  if (audio.muted) return;
  const ctx = ensure(audio);
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g); g.connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + dur);
}

export function playDiscovery(audio) {
  [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => playBlip(audio, f, 0.25, 'triangle', 0.1), i * 90));
}

export function playScanTick(audio) { playBlip(audio, 880, 0.05, 'square', 0.03); }

export function playWarning(audio) { playBlip(audio, 180, 0.3, 'sawtooth', 0.06); }

// A slow ambient pad note every few seconds while flying.
export function updateMusic(audio, dt) {
  if (audio.muted) return;
  audio.musicTimer -= dt;
  if (audio.musicTimer <= 0) {
    audio.musicTimer = 4.5;
    playBlip(audio, 110, 1.8, 'sine', 0.025);
    playBlip(audio, 165, 1.8, 'sine', 0.018);
  }
}
