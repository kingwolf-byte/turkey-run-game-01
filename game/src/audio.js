// Gobble Run — all sound is synthesised live with WebAudio: no audio files,
// no network, nothing to load. Each effect is a few oscillators shaped by a
// gain envelope. The bank stays silent until the player first interacts
// (browsers block audio before a gesture), and M toggles mute.

export class SoundBank {
  constructor() {
    this.context = null;
    this.muted = false;
    this.alarmTimer = 0;
  }

  /** Create the context on first user gesture; safe to call repeatedly. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  /** One short tone: frequency slide, shape and length describe the sound. */
  tone(from, to, seconds, type, volume, when = 0) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), now + seconds);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    osc.connect(gain).connect(this.context.destination);
    osc.start(now);
    osc.stop(now + seconds + 0.05);
  }

  /** A burst of filtered noise: the thud of a landing or a hit. */
  thud(volume = 0.25) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const size = Math.floor(this.context.sampleRate * 0.12);
    const buffer = this.context.createBuffer(1, size, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < size; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / size);
    const src = this.context.createBufferSource();
    src.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
    src.connect(filter).connect(gain).connect(this.context.destination);
    src.start(now);
  }

  gobble() {
    // Two quick "gob-gob" clucks: a square wave dropping fast, twice.
    this.tone(520, 180, 0.09, 'square', 0.12);
    this.tone(480, 150, 0.11, 'square', 0.12, 0.11);
  }

  stage() {
    // A new stage (farmyard to barn to kitchen): two rising notes.
    this.tone(523, 523, 0.1, 'triangle', 0.11);
    this.tone(784, 784, 0.16, 'triangle', 0.11, 0.1);
  }

  jump() { this.tone(340, 660, 0.14, 'sine', 0.14); }

  flap() { this.tone(500, 900, 0.1, 'triangle', 0.1); }

  dash() { this.tone(220, 880, 0.16, 'sawtooth', 0.07); }

  pickup() {
    this.tone(880, 880, 0.07, 'sine', 0.12);
    this.tone(1318, 1318, 0.1, 'sine', 0.12, 0.07);
  }

  feather() {
    this.tone(660, 660, 0.08, 'sine', 0.12);
    this.tone(880, 880, 0.08, 'sine', 0.12, 0.08);
    this.tone(1320, 1320, 0.14, 'sine', 0.12, 0.16);
  }

  hit() {
    this.thud(0.3);
    this.tone(200, 60, 0.25, 'sawtooth', 0.16);
  }

  hide() { this.tone(300, 700, 0.18, 'triangle', 0.1); }

  alarm() {
    // Farmer closing in: two urgent blips, rate-limited by the caller.
    this.tone(980, 980, 0.09, 'square', 0.07);
    this.tone(740, 740, 0.09, 'square', 0.07, 0.1);
  }

  caught() {
    this.tone(392, 392, 0.16, 'sawtooth', 0.14);
    this.tone(311, 311, 0.16, 'sawtooth', 0.14, 0.16);
    this.tone(233, 110, 0.5, 'sawtooth', 0.14, 0.32);
  }

  escaped() {
    // Little victory arpeggio, low to high.
    [523, 659, 784, 1046].forEach((note, i) => {
      this.tone(note, note, 0.16, 'triangle', 0.13, i * 0.13);
    });
  }
}
