import { clamp } from './util';

/** Every sound is synthesised, so there is nothing to download. */
export const createAudio = () => {
  let ctx = null;
  let master;
  let engine;
  let noise;
  let muted = false;

  const start = () => {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (ctx || !Context) {
      return;
    }
    ctx = new Context();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);

    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const samples = buffer.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      samples[i] = Math.random() * 2 - 1;
    }
    noise = buffer;

    // A small single-cylinder putt-putt: a low saw chopped by a slow square
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    const chop = ctx.createOscillator();
    chop.type = 'square';
    const depth = ctx.createGain();
    depth.gain.value = 0.5;
    const body = ctx.createGain();
    body.gain.value = 0.5;
    chop.connect(depth);
    depth.connect(body.gain);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    const level = ctx.createGain();
    level.gain.value = 0;
    osc.connect(body);
    body.connect(filter);
    filter.connect(level);
    level.connect(master);
    osc.start();
    chop.start();
    engine = { osc, chop, filter, level };
    bed('rain', 'highpass', 1800);
    bed('wind', 'bandpass', 420);
    bed('train', 'lowpass', 230);
  };

  const tone = (freq, at, length, type = 'triangle', gain = 0.2) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const g = ctx.createGain();
    const t = ctx.currentTime + at;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0008, t + length);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + length + 0.05);
  };

  const burst = (freq, length, gain, type = 'lowpass') => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(freq, ctx.currentTime);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.25), ctx.currentTime + length);
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0008, ctx.currentTime + length);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(0, Math.random() * 0.5);
    src.stop(ctx.currentTime + length);
  };
  // Rain, wind and the train are one looping hiss each, turned up and down
  const beds = {};
  const bed = (name, type, freq) => {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.value = 0;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start();
    beds[name] = g;
  };
  const live = fn => (...args) => {
    if (ctx && !muted && ctx.state === 'running') {
      fn(...args);
    }
  };

  return {
    start,
    /** Browsers may hold sound back until a finger is lifted or a key pressed. */
    wake() {
      if (ctx && ctx.state === 'suspended' && !document.hidden) {
        ctx.resume();
      }
    },
    mute(value) {
      muted = value;
      if (ctx) {
        master.gain.setTargetAtTime(value ? 0 : 0.5, ctx.currentTime, 0.05);
      }
    },
    engine(speed, throttle, idle) {
      if (!engine) {
        return;
      }
      const v = clamp(Math.abs(speed) / 23);
      const t = ctx.currentTime;
      engine.osc.frequency.setTargetAtTime(48 + v * 78, t, 0.08);
      engine.chop.frequency.setTargetAtTime(9 + v * 34, t, 0.08);
      engine.filter.frequency.setTargetAtTime(210 + v * 520 + Math.abs(throttle) * 160, t, 0.1);
      engine.level.gain.setTargetAtTime(
        idle ? 0 : 0.06 + v * 0.07 + Math.abs(throttle) * 0.03,
        t,
        0.12,
      );
    },
    horn: live(() => {
      tone(415, 0, 0.32, 'square', 0.07);
      tone(523, 0, 0.32, 'square', 0.06);
    }),
    thud: live(power => burst(280 + power * 30, 0.16, clamp(power / 16, 0.06, 0.5))),
    clack: live(power =>
      burst(1500 + Math.random() * 900, 0.08, clamp(power / 26, 0.03, 0.25), 'bandpass'),
    ),
    clang: live(power =>
      [523, 1244, 1873].forEach((f, i) =>
        tone(f, 0, 0.9 - i * 0.2, 'triangle', clamp(power / 90, 0.02, 0.14) / (i + 1)),
      ),
    ),
    splash: live(() => burst(2400, 0.8, 0.4)),
    deliver: live(() => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.085, 0.42))),
    finale: live(() =>
      [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.13, 0.6)),
    ),
    boom: live(() => burst(900, 0.5, 0.16)),
    around({ rain, wind, train }) {
      if (ctx) {
        const t = ctx.currentTime;
        beds.rain.gain.setTargetAtTime(rain * 0.16, t, 0.3);
        beds.wind.gain.setTargetAtTime(wind * 0.09, t, 0.4);
        beds.train.gain.setTargetAtTime(train * 0.75, t, 0.1);
      }
    },
    bell: live(() =>
      [174, 349, 466, 698].forEach((f, i) => tone(f, 0, 4.2 - i * 0.8, 'sine', 0.22 / (i + 1))),
    ),
    toot: live(gain => {
      tone(311, 0, 1.1, 'sawtooth', 0.05 * gain);
      tone(370, 0, 1.1, 'sawtooth', 0.05 * gain);
    }),
    beep: live(() => tone(620, 0, 0.13, 'square', 0.035)),
    cluck: live(() =>
      [0, 0.09, 0.2].forEach(t => tone(700 + Math.random() * 300, t, 0.07, 'square', 0.022)),
    ),
    ward: live(() => {
      tone(784, 0, 0.3, 'sine', 0.13);
      tone(587, 0.17, 0.5, 'sine', 0.13);
    }),
    yelp: live(() => tone(520 + Math.random() * 300, 0, 0.16, 'triangle', 0.09)),
    drum: live((gain, high) => tone(high ? 180 : 92, 0, 0.24, 'sine', gain * 0.5)),
    munch: live(() => [880, 1175].forEach((f, i) => tone(f, i * 0.07, 0.2))),
    fire: live(() => burst(700, 0.5, 0.12)),
    pause(value) {
      if (ctx) {
        ctx[value ? 'suspend' : 'resume']();
      }
    },
    dispose() {
      if (ctx) {
        ctx.close();
      }
    },
  };
};
