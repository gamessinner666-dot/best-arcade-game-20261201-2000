export function createArcadeAudio() {
  let ctx = null;
  let lastSpoolTime = 0;
  let spoolStep = 0;
  const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51];

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      ctx = new AudioCtx();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function playTone(freq, endFreq, duration, type, gainPeak, delay = 0) {
    const ac = ensureContext();
    if (!ac) return;
    const t0 = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), t0 + duration);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.linearRampToValueAtTime(gainPeak, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function playNoiseBurst(duration, highpassHz, gainPeak) {
    const ac = ensureContext();
    if (!ac) return;
    const samples = Math.max(1, Math.floor(ac.sampleRate * duration));
    const buffer = ac.createBuffer(1, samples, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < samples; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / samples, 1.8);
    }
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpassHz;
    const gain = ac.createGain();
    gain.gain.value = gainPeak;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start();
  }

  return {
    playSnapWhip(multiplier, muted) {
      if (muted) return;
      playNoiseBurst(0.11, 1400, 0.16);
      const base = multiplier >= 8 ? 640 : multiplier >= 4 ? 520 : 420;
      playTone(base, base * 2.1, 0.12, 'triangle', 0.14);
    },
    playSilkSnare(muted) {
      if (muted) return;
      playTone(135, 58, 0.24, 'sine', 0.2);
      playTone(523.25, 523.25, 0.26, 'triangle', 0.11, 0.02);
      playTone(659.25, 659.25, 0.26, 'triangle', 0.11, 0.05);
      playTone(783.99, 783.99, 0.3, 'triangle', 0.12, 0.08);
    },
    playBulletCancel(muted) {
      if (muted) return;
      playTone(1174.66, 1567.98, 0.11, 'sine', 0.09);
    },
    playSpoolPickup(muted) {
      if (muted) return;
      const now = performance.now();
      if (now - lastSpoolTime < 45) return;
      spoolStep = now - lastSpoolTime > 450 ? 0 : (spoolStep + 1) % pentatonic.length;
      lastSpoolTime = now;
      const note = pentatonic[spoolStep];
      playTone(note, note * 1.12, 0.08, 'sine', 0.08);
    },
    playSliceChain(kills, multiplier, muted) {
      if (muted) return;
      const count = Math.min(5, Math.max(1, kills));
      const offset = multiplier >= 8 ? 3 : multiplier >= 4 ? 2 : multiplier >= 2 ? 1 : 0;
      for (let i = 0; i < count; i++) {
        const note = pentatonic[Math.min(pentatonic.length - 1, i + offset)];
        playTone(note, note * 1.03, 0.18, 'sine', 0.12, i * 0.038);
      }
    },
    playGrazeTick(muted) {
      if (muted) return;
      playTone(980, 1480, 0.06, 'sine', 0.07);
    },
    playIronClang(muted) {
      if (muted) return;
      playTone(320, 190, 0.16, 'square', 0.11);
      playNoiseBurst(0.06, 2200, 0.12);
    },
    playLanternBoom(muted) {
      if (muted) return;
      playTone(180, 52, 0.28, 'sawtooth', 0.16);
      playNoiseBurst(0.2, 420, 0.18);
    },
    playPlayerHit(fatal, muted) {
      if (muted) return;
      playNoiseBurst(fatal ? 0.34 : 0.2, 260, fatal ? 0.22 : 0.16);
      playTone(fatal ? 210 : 280, 58, fatal ? 0.42 : 0.24, 'sawtooth', 0.16);
    },
    playWaveFanfare(muted) {
      if (muted) return;
      playTone(523.25, 523.25, 0.14, 'triangle', 0.1, 0);
      playTone(659.25, 659.25, 0.14, 'triangle', 0.1, 0.08);
      playTone(783.99, 783.99, 0.24, 'triangle', 0.11, 0.16);
    },
  };
}
