// audio.js — small WebAudio bleeps: kicks, whistles and a goal cheer.
// No audio files, no network; everything is synthesized, and it stays
// silent until the player first interacts (browser autoplay rules).
export function createAudio() {
  const audio = { ctx: null, muted: false };

  function ensure() {
    if (!audio.ctx) {
      try {
        audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        audio.ctx = null;
      }
    }
    if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume();
    return audio.ctx;
  }

  function tone(freq, dur, type, gain, when = 0) {
    if (audio.muted) return;
    const ctx = ensure();
    if (!ctx) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  audio.kick = () => tone(150, 0.09, 'sine', 0.25);
  audio.pass = () => tone(320, 0.07, 'triangle', 0.14);
  audio.whistle = () => {
    tone(2350, 0.18, 'square', 0.08);
    tone(2350, 0.3, 'square', 0.08, 0.22);
  };
  audio.fulltime = () => {
    tone(2350, 0.25, 'square', 0.09);
    tone(2350, 0.25, 'square', 0.09, 0.3);
    tone(2350, 0.6, 'square', 0.09, 0.6);
  };
  audio.goal = () => {
    // A rising cheer: quick arpeggio over a low thump.
    tone(90, 0.25, 'sine', 0.3);
    [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.35, 'triangle', 0.12, i * 0.09));
  };
  audio.toggleMute = () => {
    audio.muted = !audio.muted;
    return audio.muted;
  };
  return audio;
}
