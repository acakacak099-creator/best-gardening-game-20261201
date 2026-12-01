// Tiny WebAudio synth: no audio files, no network. Every sound is a few
// oscillators / a filtered noise burst, built fresh per call.
export function createAudio() {
  let ctx = null;
  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }
  function tone(freq, dur, type, gain, when = 0, slideTo = 0) {
    const ac = ensure();
    if (!ac) return;
    try {
      const t0 = ac.currentTime + when;
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g).connect(ac.destination);
      o.start(t0);
      o.stop(t0 + dur + 0.05);
    } catch { /* headless or locked audio: stay silent */ }
  }
  function noise(dur, gain, freq) {
    const ac = ensure();
    if (!ac) return;
    try {
      const t0 = ac.currentTime;
      const len = Math.max(1, Math.floor(ac.sampleRate * dur));
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buf;
      const f = ac.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = freq;
      const g = ac.createGain();
      g.gain.value = gain;
      src.connect(f).connect(g).connect(ac.destination);
      src.start(t0);
    } catch { /* silent */ }
  }
  return {
    plant() { tone(420, 0.12, 'sine', 0.12, 0, 640); },
    water() { noise(0.35, 0.10, 1400); tone(900, 0.2, 'sine', 0.05, 0, 500); },
    harvest() { tone(660, 0.1, 'triangle', 0.12); tone(880, 0.16, 'triangle', 0.12, 0.08); },
    coin() { tone(990, 0.09, 'square', 0.05); tone(1320, 0.14, 'square', 0.05, 0.07); },
    error() { tone(140, 0.18, 'sawtooth', 0.07, 0, 90); },
    weed() { noise(0.15, 0.08, 700); },
    dayEnd() { [523, 659, 784].forEach((f, i) => tone(f, 0.18, 'triangle', 0.10, i * 0.09)); },
    seasonEnd() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.11, i * 0.12)); },
  };
}
