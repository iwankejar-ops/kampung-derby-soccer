// Kampung Derby Soccer — procedural WebAudio: kick thump, whistle, goal
// cheer, click. No audio files, so the game stays fully offline.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let noiseBuf = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    return ctx;
  }

  function blip(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function noise(dur, gain, filterFreq) {
    const ac = ensure();
    if (!ac || muted || !noiseBuf) return;
    const src = ac.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq || 1200;
    filter.Q.value = 0.8;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(ac.destination);
    src.start();
    src.stop(ac.currentTime + dur);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() { return muted; },
    kick() {
      blip(150, 0.12, 'sine', 0.5, 55);
      noise(0.08, 0.25, 900);
    },
    tackle() { noise(0.12, 0.3, 500); },
    save() {
      blip(320, 0.1, 'square', 0.2, 180);
      noise(0.15, 0.3, 1400);
    },
    click() { blip(700, 0.05, 'square', 0.12); },
    whistle(times) {
      const ac = ensure();
      if (!ac || muted) return;
      const n = times || 1;
      for (let i = 0; i < n; i += 1) {
        setTimeout(() => blip(2350, 0.28, 'square', 0.14, 2100), i * 380);
      }
    },
    goalCheer() {
      noise(1.4, 0.5, 900);
      blip(523, 0.5, 'sine', 0.18);
      setTimeout(() => blip(659, 0.5, 'sine', 0.18), 120);
      setTimeout(() => blip(784, 0.7, 'sine', 0.2), 240);
    },
    fullTime() {
      const ac = ensure();
      if (!ac || muted) return;
      for (let i = 0; i < 3; i += 1) {
        setTimeout(() => blip(2350, 0.3, 'square', 0.14, 2100), i * 400);
      }
    },
  };
}
