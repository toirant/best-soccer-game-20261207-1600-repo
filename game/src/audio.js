// Sunset Strikers — all sounds are synthesized with WebAudio.
// No audio files: a whistle, a boot thump, a rising goal cheer made of
// filtered noise, and a short kickoff jingle. Nothing loads over the network.

'use strict';

function createAudio() {
  let ctx = null;
  let muted = false;
  let crowdGain = null;
  let crowdSource = null;

  function ensure() {
    if (ctx) return ctx;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
    // A low bed of crowd noise that runs under the whole match.
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    crowdSource = ctx.createBufferSource();
    crowdSource.buffer = buffer;
    crowdSource.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = 0.015;
    crowdSource.connect(filter).connect(crowdGain).connect(ctx.destination);
    crowdSource.start();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.15, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur + 0.02);
  }

  function noiseBurst(dur, vol, freq) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = freq || 900;
    filter.Q.value = 0.8;
    const gain = ac.createGain();
    gain.gain.value = vol || 0.2;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  }

  return {
    unlock() { ensure(); },
    setMuted(value) {
      muted = value;
      if (crowdGain) crowdGain.gain.value = muted ? 0 : 0.015;
    },
    isMuted() { return muted; },
    kick(power) {
      tone(140 + power * 60, 0.09, 'triangle', 0.22);
      noiseBurst(0.06, 0.12, 500);
    },
    pass() { tone(320, 0.07, 'triangle', 0.14, 520); },
    bounce() { tone(95, 0.06, 'sine', 0.12); },
    whistle(blasts) {
      const ac = ensure();
      if (!ac || muted) return;
      for (let b = 0; b < blasts; b++) {
        const t0 = ac.currentTime + b * 0.22;
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(2350, t0);
        osc.frequency.setValueAtTime(2250, t0 + 0.08);
        gain.gain.setValueAtTime(0.06, t0);
        gain.gain.setValueAtTime(0.06, t0 + 0.14);
        gain.gain.exponentialRampToValueAtTime(0.001, t0 + 0.17);
        osc.connect(gain).connect(ac.destination);
        osc.start(t0);
        osc.stop(t0 + 0.18);
      }
    },
    goalCheer() {
      noiseBurst(1.4, 0.5, 1100);
      noiseBurst(1.0, 0.3, 700);
      tone(523, 0.5, 'sawtooth', 0.05, 784);
      tone(659, 0.5, 'sawtooth', 0.05, 988);
      if (crowdGain) {
        crowdGain.gain.linearRampToValueAtTime(0.06, ctx.currentTime + 0.15);
        crowdGain.gain.linearRampToValueAtTime(0.015, ctx.currentTime + 1.6);
      }
    },
    kickoffJingle() {
      [262, 330, 392, 523].forEach((f, i) => {
        setTimeout(() => tone(f, 0.16, 'triangle', 0.12), i * 110);
      });
    },
  };
}
