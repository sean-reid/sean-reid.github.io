let audio;
let noise;

const context = () => {
  if (!audio) {
    audio = new AudioContext();
    const buffer = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    buffer.getChannelData(0).forEach((_, i, data) => (data[i] = Math.random() * 2 - 1));
    noise = buffer;
  }
  audio.resume();
  return audio;
};

/* Plays soft notes and drums through one quiet bus. fill(until) must schedule every event before `until`, in
   AudioContext seconds, and is called ahead of the audio clock so playback never depends on frame rate. */
export function createPlayer(fill, { lead = 0.25, volume = 0.5 } = {}) {
  let bus;
  let timer = 0;
  let observer;
  const player = {
    playing: false,
    get time() {
      return audio ? audio.currentTime : 0;
    },
    start() {
      const c = context();
      bus = c.createGain();
      bus.gain.value = volume;
      bus.connect(c.destination);
      player.playing = true;
      const tick = () => fill(c.currentTime + lead);
      timer = setInterval(tick, 40);
      document.addEventListener('visibilitychange', hide);
      tick();
    },
    stop() {
      if (!player.playing) return;
      player.playing = false;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', hide);
      bus.gain.setTargetAtTime(0, audio.currentTime, 0.02);
    },
    toggle() {
      if (player.playing) player.stop();
      else player.start();
      return player.playing;
    },
    watch(el) {
      if (observer || typeof IntersectionObserver === 'undefined') return;
      observer = new IntersectionObserver((e) => e[0].isIntersecting || player.stop());
      observer.observe(el);
    },
    note(freq, when, length = 0.5, { gain = 0.2, type = 'sine' } = {}) {
      const c = audio;
      const osc = c.createOscillator();
      const env = c.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      env.gain.setValueAtTime(0.0001, when);
      env.gain.exponentialRampToValueAtTime(gain, when + 0.01);
      env.gain.exponentialRampToValueAtTime(0.0001, when + length);
      osc.connect(env).connect(bus);
      osc.start(when);
      osc.stop(when + length + 0.05);
    },
    drum(kind, when, level = 1) {
      const c = audio;
      if (kind === 'kick') {
        const osc = c.createOscillator();
        const env = c.createGain();
        osc.frequency.setValueAtTime(130, when);
        osc.frequency.exponentialRampToValueAtTime(45, when + 0.12);
        env.gain.setValueAtTime(0.5 * level, when);
        env.gain.exponentialRampToValueAtTime(0.0001, when + 0.25);
        osc.connect(env).connect(bus);
        osc.start(when);
        osc.stop(when + 0.3);
      } else if (kind === 'perc') player.note(660, when, 0.12, { gain: 0.14 * level, type: 'triangle' });
      else {
        const src = c.createBufferSource();
        const filter = c.createBiquadFilter();
        const env = c.createGain();
        const snare = kind === 'snare';
        src.buffer = noise;
        filter.type = snare ? 'bandpass' : 'highpass';
        filter.frequency.value = snare ? 1800 : 7000;
        env.gain.setValueAtTime((snare ? 0.35 : 0.16) * level, when);
        env.gain.exponentialRampToValueAtTime(0.0001, when + (snare ? 0.16 : 0.05));
        src.connect(filter).connect(env).connect(bus);
        src.start(when);
        src.stop(when + 0.2);
      }
    },
  };
  const hide = () => document.hidden && player.stop();
  return player;
}
