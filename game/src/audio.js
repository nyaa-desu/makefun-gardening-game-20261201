// Small sounds, synthesized with the Web Audio API — no audio files, no network. A plip
// for planting, a splash for watering, a two-note chime for harvest, a coin tick for sales,
// a low buzz for a refused action, and a little arpeggio when a day turns over.

export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context !== null && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freq, dur, type, gain, when) {
    const ctx = ensure();
    if (ctx === null || muted) return;
    const start = ctx.currentTime + (when ?? 0);
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    amp.gain.setValueAtTime(0.0001, start);
    amp.gain.exponentialRampToValueAtTime(gain, start + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    plant() {
      tone(220, 0.12, 'sine', 0.18);
      tone(330, 0.1, 'sine', 0.12, 0.05);
    },
    water() {
      tone(520, 0.16, 'sine', 0.1);
      tone(380, 0.2, 'sine', 0.1, 0.07);
      tone(260, 0.22, 'sine', 0.08, 0.14);
    },
    harvest() {
      tone(660, 0.12, 'triangle', 0.16);
      tone(880, 0.18, 'triangle', 0.16, 0.08);
    },
    tend() {
      tone(300, 0.08, 'triangle', 0.12);
      tone(420, 0.1, 'triangle', 0.12, 0.06);
    },
    coin() {
      tone(990, 0.1, 'square', 0.07);
      tone(1320, 0.14, 'square', 0.06, 0.07);
    },
    bad() {
      tone(140, 0.16, 'sawtooth', 0.08);
    },
    day() {
      tone(523, 0.12, 'triangle', 0.12);
      tone(659, 0.12, 'triangle', 0.12, 0.09);
      tone(784, 0.2, 'triangle', 0.12, 0.18);
    },
    win() {
      tone(523, 0.14, 'triangle', 0.14);
      tone(659, 0.14, 'triangle', 0.14, 0.12);
      tone(784, 0.14, 'triangle', 0.14, 0.24);
      tone(1047, 0.3, 'triangle', 0.14, 0.36);
    },
  };
}
