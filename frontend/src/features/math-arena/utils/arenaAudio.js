let audioCtx = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, durationMs, type = 'sine', volume = 0.08, delayMs = 0) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime + delayMs / 1000;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000);
  } catch {}
}

export function playArenaSound(event, isMuted = false) {
  if (isMuted) return;
  if (event === 'correct') {
    playTone(523.25, 90, 'triangle', 0.07, 0);
    playTone(659.25, 140, 'triangle', 0.08, 70);
  } else if (event === 'wrong') {
    playTone(240, 120, 'sawtooth', 0.05, 0);
    playTone(190, 160, 'sawtooth', 0.05, 80);
  } else if (event === 'combo') {
    playTone(587.33, 80, 'triangle', 0.07, 0);
    playTone(783.99, 90, 'triangle', 0.08, 60);
    playTone(1046.5, 160, 'triangle', 0.09, 130);
  } else if (event === 'complete') {
    playTone(523.25, 100, 'triangle', 0.07, 0);
    playTone(659.25, 100, 'triangle', 0.07, 90);
    playTone(783.99, 120, 'triangle', 0.08, 180);
    playTone(1046.5, 220, 'triangle', 0.09, 270);
  }
}
