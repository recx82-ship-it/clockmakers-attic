// Synthesised sound only: every effect is a few WebAudio oscillators, so the
// game ships no audio files and makes no network request. Created lazily on
// the first user gesture (browsers block audio before one); silent when muted.
export function createAudio() {
  let context = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (context) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      context = new AC();
      master = context.createGain();
      master.gain.value = 0.35;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function tone(freq, start, dur, type, vol, slideTo) {
    if (!ensure() || muted || !context) return;
    if (context.state === 'suspended') context.resume().catch(() => {});
    const t0 = context.currentTime + start;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(start, dur, vol, low) {
    if (!ensure() || muted || !context) return;
    if (context.state === 'suspended') context.resume().catch(() => {});
    const t0 = context.currentTime + start;
    const len = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, len, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = context.createBufferSource();
    src.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low || 900;
    const gain = context.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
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
    click() {
      tone(660, 0, 0.07, 'triangle', 0.25);
      tone(880, 0.02, 0.06, 'triangle', 0.15);
    },
    pick() {
      tone(520, 0, 0.08, 'sine', 0.22, 780);
    },
    wrong() {
      tone(220, 0, 0.16, 'sawtooth', 0.12, 160);
    },
    unlockChest() {
      noise(0, 0.12, 0.3, 500);
      tone(180, 0.05, 0.18, 'square', 0.14, 90);
      tone(320, 0.22, 0.12, 'triangle', 0.18);
    },
    oil() {
      tone(300, 0, 0.5, 'sine', 0.16, 620);
      tone(450, 0.15, 0.4, 'sine', 0.1, 900);
    },
    chime() {
      // A clocktower chime: three struck bells, low to high.
      [392, 523.25, 659.25].forEach((f, i) => {
        tone(f, i * 0.35, 1.4, 'sine', 0.3);
        tone(f * 2.76, i * 0.35, 0.5, 'sine', 0.06);
      });
    },
    flutter() {
      noise(0, 0.25, 0.12, 2400);
      noise(0.18, 0.25, 0.1, 2400);
    },
    light() {
      tone(523.25, 0, 0.3, 'sine', 0.2);
      tone(783.99, 0.12, 0.5, 'sine', 0.18);
      noise(0, 0.08, 0.2, 3000);
    },
    win() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.16, 0.9, 'triangle', 0.22));
      tone(261.63, 0, 1.6, 'sine', 0.14);
    },
  };
}
