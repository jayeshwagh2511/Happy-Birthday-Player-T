/**
 * CYBERSTRIKE AUDIO SYNTHESIZER ENGINE
 * Pure Web Audio API procedural sound & synthwave combat music generator.
 */
class SoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.musicPlaying = false;
    this.musicInterval = null;
    this.masterGain = null;
    this.sfxGain = null;
    this.musicGain = null;
    this.currentTempo = 128;
    this.step = 0;
    this.bassNotes = [55, 55, 58, 58, 62, 62, 60, 60]; // Hz for A1, A#1, D2, C2
    this.leadScale = [220, 261.63, 293.66, 329.63, 392.00, 440.00, 523.25]; // Minor pentatonic
  }

  init() {
    if (this.ctx) {
      this.resume();
      this.startMusic();
      return;
    }
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.9, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.setValueAtTime(0.8, this.ctx.currentTime);
      this.sfxGain.connect(this.masterGain);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.setValueAtTime(0.5, this.ctx.currentTime);
      this.musicGain.connect(this.masterGain);

      // Load settings
      if (window.saveManager && typeof window.saveManager.loadSettings === 'function') {
        const s = window.saveManager.loadSettings();
        if (s.masterVolume !== undefined) this.setMasterVolume(s.masterVolume);
        if (s.masterAudio !== undefined) this.setEnabled(s.masterAudio);
      }

      this.resume();
      this.startMusic();

      // Autoplay unlock on any user interaction
      const unlockAudio = () => {
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        if (!this.musicPlaying) {
          this.startMusic();
        }
      };
      window.addEventListener('click', unlockAudio, { passive: true });
      window.addEventListener('keydown', unlockAudio, { passive: true });
      window.addEventListener('pointerdown', unlockAudio, { passive: true });
      window.addEventListener('touchstart', unlockAudio, { passive: true });
    } catch (e) {
      console.warn("Web Audio API not supported or blocked", e);
    }
  }

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  toggle() {
    return this.setEnabled(!this.enabled);
  }

  setEnabled(enabled) {
    this.enabled = !!enabled;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.enabled ? 0.9 : 0.0, this.ctx.currentTime);
    }
    return this.enabled;
  }

  setMasterVolume(val) {
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, val)), this.ctx.currentTime);
    }
  }

  setSFXVolume(val) {
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setValueAtTime(Math.max(0, Math.min(1, val)), this.ctx.currentTime);
    }
  }

  setMusicVolume(val) {
    if (this.musicGain && this.ctx) {
      this.musicGain.gain.setValueAtTime(Math.max(0, Math.min(1, val)), this.ctx.currentTime);
    }
  }

  // --- Dynamic Procedural Synthwave BGM ---
  startMusic() {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.resume();
    }
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    this.musicPlaying = true;
    const intervalMs = (60 / this.currentTempo / 4) * 1000; // 16th notes

    this.musicInterval = setInterval(() => {
      if (!this.enabled) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
        return;
      }
      this.playMusicStep(this.step);
      this.step = (this.step + 1) % 32;
    }, intervalMs);
  }

  stopMusic() {
    if (this.musicInterval) {
      clearInterval(this.musicInterval);
      this.musicInterval = null;
    }
    this.musicPlaying = false;
  }

  playMusicStep(step) {
    const t = this.ctx.currentTime + 0.04;

    // Drum Track: Kick on 0, 4, 8, 12, 16, 20, 24, 28
    if (step % 4 === 0) {
      this.synthDrumKick(t, step % 8 === 0 ? 0.65 : 0.45);
    }

    // Snare on 4, 12, 20, 28 (beat 2 and 4)
    if (step % 8 === 4) {
      this.synthDrumSnare(t, 0.4);
    }

    // Hi-hat on every off-beat
    if (step % 2 === 1) {
      this.synthHiHat(t, 0.15);
    }

    // Bassline: 16th note synth arpeggios
    const bar = Math.floor(step / 8) % this.bassNotes.length;
    const root = this.bassNotes[bar];
    const octave = (step % 2 === 0) ? 1 : 2;
    this.synthBass(t, root * octave, 0.22);

    // Lead melody stabs
    if (step === 0 || step === 6 || step === 10 || step === 18 || step === 26) {
      const note = this.leadScale[(step * 3) % this.leadScale.length];
      this.synthLead(t, note, 0.28);
    }
  }

  synthDrumKick(t, vol) {
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(30, t + 0.12);
      gain.gain.setValueAtTime(Math.max(0.001, vol), t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 0.12);
    } catch (e) {}
  }

  synthDrumSnare(t, vol) {
    try {
      const bufferSize = Math.floor(this.ctx.sampleRate * 0.1);
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(1000, t);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(Math.max(0.001, vol), t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      noise.start(t);
    } catch (e) {}
  }

  synthHiHat(t, vol) {
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(8000, t);
      gain.gain.setValueAtTime(Math.max(0.001, vol), t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 0.04);
    } catch (e) {}
  }

  synthBass(t, freq, vol) {
    try {
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, t);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(450, t);
      filter.frequency.exponentialRampToValueAtTime(120, t + 0.1);
      gain.gain.setValueAtTime(Math.max(0.001, vol), t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 0.1);
    } catch (e) {}
  }

  synthLead(t, freq, vol) {
    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(Math.max(0.001, vol), t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      osc.connect(gain);
      gain.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + 0.25);
    } catch (e) {}
  }

  // --- Visceral Sound Effects (SFX) ---
  playPistol() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(500, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.08);
    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  playShotgun() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    // Heavy sub blast
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(30, t + 0.25);
    gain.gain.setValueAtTime(0.8, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.25);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.25);

    // Noise crack
    this.playNoise(t, 0.2, 800, 0.6);
  }

  playPlasma() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1100, t);
    osc.frequency.exponentialRampToValueAtTime(240, t + 0.1);
    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  playMinigun() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(380 + Math.random() * 80, t);
    osc.frequency.exponentialRampToValueAtTime(70, t + 0.05);
    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.05);
  }

  playRailgun() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    // High piercing beam tone
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(2400, t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.45);
    gain.gain.setValueAtTime(0.7, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.45);
  }

  playGrenadeLaunch() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(450, t + 0.12);
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  playExplosion() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    // Sub rumble
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(90, t);
    osc.frequency.exponentialRampToValueAtTime(20, t + 0.6);
    gain.gain.setValueAtTime(0.9, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.6);

    // Deep noise burst
    this.playNoise(t, 0.5, 400, 0.8);
  }

  playEnemyDeath() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(45, t + 0.16);
    gain.gain.setValueAtTime(0.45, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  playKatanaLight1() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(950, t);
    osc.frequency.exponentialRampToValueAtTime(320, t + 0.1);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, t);
    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.005, t + 0.1);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.1);
  }

  playKatanaLight2() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1100, t);
    osc.frequency.exponentialRampToValueAtTime(380, t + 0.11);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2200, t);
    gain.gain.setValueAtTime(0.45, t);
    gain.gain.exponentialRampToValueAtTime(0.005, t + 0.11);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  playKatanaFinisher() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(550, t);
    osc.frequency.exponentialRampToValueAtTime(80, t + 0.22);
    gain.gain.setValueAtTime(0.7, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.22);

    this.playNoise(t, 0.18, 1200, 0.5);
  }

  playKatanaHeavy() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(700, t);
    osc.frequency.exponentialRampToValueAtTime(120, t + 0.28);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, t);
    gain.gain.setValueAtTime(0.75, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.28);

    this.playNoise(t, 0.2, 800, 0.4);
  }

  playKatanaSlash() {
    this.playKatanaLight1();
  }

  playBladeImpact() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(70, t + 0.09);
    gain.gain.setValueAtTime(0.6, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.09);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.09);
  }

  playKatanaDeflect() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2800, t);
    osc.frequency.exponentialRampToValueAtTime(1800, t + 0.25);
    gain.gain.setValueAtTime(0.6, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.25);
  }

  // --- PHASE 3 ABILITY AUDIO SYNTHESIZERS ---
  playVoidSlash() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    // Spatial wave resonance whistle
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(400, t);
    osc.frequency.exponentialRampToValueAtTime(1600, t + 0.08);
    osc.frequency.exponentialRampToValueAtTime(200, t + 0.28);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, t);
    gain.gain.setValueAtTime(0.7, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.28);

    this.playNoise(t, 0.15, 1400, 0.35);
  }

  playTimeBreak() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    // Chronostasis pitch drop
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, t);
    osc.frequency.exponentialRampToValueAtTime(110, t + 0.45);
    gain.gain.setValueAtTime(0.75, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.5);

    // Clockwork tick pulse
    [0.08, 0.18, 0.28, 0.38].forEach((delay, idx) => {
      const tickOsc = this.ctx.createOscillator();
      const tickGain = this.ctx.createGain();
      tickOsc.type = 'triangle';
      tickOsc.frequency.setValueAtTime(1400 - idx * 200, t + delay);
      tickGain.gain.setValueAtTime(0.25, t + delay);
      tickGain.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.04);
      tickOsc.connect(tickGain);
      tickGain.connect(this.sfxGain);
      tickOsc.start(t + delay);
      tickOsc.stop(t + delay + 0.04);
    });
  }

  playPhantomStep() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    // Sub-bass dimensional blink whoosh
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.18);
    gain.gain.setValueAtTime(0.8, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.18);

    this.playNoise(t, 0.12, 1800, 0.3);
  }

  playPhantomDetonate() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.22);
    gain.gain.setValueAtTime(0.7, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.22);

    this.playNoise(t, 0.18, 900, 0.45);
  }

  playDash() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.exponentialRampToValueAtTime(800, t + 0.15);
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, t);
    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  playHitFlesh() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.08);
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  playHitShield() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(900, t);
    osc.frequency.exponentialRampToValueAtTime(400, t + 0.12);
    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.12);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  playReload() {
    if (!this.ctx || !this.enabled) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(600, t);
    osc.frequency.setValueAtTime(1200, t + 0.08);
    gain.gain.setValueAtTime(0.2, t);
    gain.gain.exponentialRampToValueAtTime(0.01, t + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.16);
  }

  playLevelUp() {
    if (!this.ctx || !this.enabled) return;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      const t = this.ctx.currentTime + idx * 0.08;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.4, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  playWaveComplete() {
    if (!this.ctx || !this.enabled) return;
    const notes = [392.00, 523.25, 659.25, 783.99, 1046.50];
    notes.forEach((freq, idx) => {
      const t = this.ctx.currentTime + idx * 0.09;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.45, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.28);
    });
  }

  playNoise(t, duration, filterFreq, vol) {
    const bufferSize = this.ctx.sampleRate * duration;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.4));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterFreq, t);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain);
    noise.start(t);
  }

  // --- CREATOR MEME AUDIO ASSET CONTROLLER ---
  playCreatorMeme(delayMs = 2000) {
    try {
      this.stopCreatorMeme(); // Clear any pending timer or existing audio

      // 1. Temporarily pause procedural synth BGM so it does not overwrite creator audio
      this.stopMusic();

      const notchEl = document.getElementById('creator-music-notch');
      if (notchEl) {
        notchEl.classList.add('notch-hidden');
      }

      // Play audio after 2 seconds delay
      this.creatorAudioTimer = setTimeout(() => {
        this.creatorAudio = document.getElementById('creator-meme-audio') || this.creatorAudio || new Audio('assets/audio/creator/creator_meme.mp3');
        this.creatorAudio.loop = false;
        this.creatorAudio.preload = 'auto';

        // Synchronize volume with game audio settings
        const settings = (window.saveManager && typeof window.saveManager.loadSettings === 'function')
          ? window.saveManager.loadSettings()
          : { masterAudio: true, masterVolume: 0.8 };

        if (!settings.masterAudio || !this.enabled) {
          this.creatorAudio.volume = 0;
        } else {
          const vol = (settings.masterVolume !== undefined && settings.masterVolume !== null) ? Number(settings.masterVolume) : 0.8;
          this.creatorAudio.volume = Math.max(0, Math.min(1, vol));
        }

        // When meme audio finishes or pauses, hide notch and restore BGM
        const onAudioStop = () => {
          if (notchEl) notchEl.classList.add('notch-hidden');
          if (this.creatorAudio) this.creatorAudio.currentTime = 0;
          if (this.enabled && !this.musicPlaying) {
            this.startMusic();
          }
        };

        this.creatorAudio.onended = onAudioStop;
        this.creatorAudio.onpause = () => {
          if (notchEl) notchEl.classList.add('notch-hidden');
        };

        this.creatorAudio.currentTime = 0;
        const playPromise = this.creatorAudio.play();
        if (playPromise !== undefined && typeof playPromise.then === 'function') {
          playPromise.then(() => {
            // Show phone notch equalizer indicator when audio starts playing
            if (notchEl) {
              notchEl.classList.remove('notch-hidden');
            }
          }).catch((err) => {
            // Graceful fallback if asset is missing, pending or unplayable
            console.warn('Creator meme audio pending or not found at assets/audio/creator/creator_meme.mp3:', err);
            if (notchEl) notchEl.classList.add('notch-hidden');
            if (this.enabled) {
              this.startMusic();
            }
          });
        }
      }, delayMs);
    } catch (e) {
      console.warn('Could not initialize/play creator meme audio:', e);
      if (this.enabled) {
        this.startMusic();
      }
    }
  }

  stopCreatorMeme() {
    if (this.creatorAudioTimer) {
      clearTimeout(this.creatorAudioTimer);
      this.creatorAudioTimer = null;
    }

    const notchEl = document.getElementById('creator-music-notch');
    if (notchEl) {
      notchEl.classList.add('notch-hidden');
    }

    if (this.creatorAudio) {
      try {
        this.creatorAudio.pause();
        this.creatorAudio.currentTime = 0;
      } catch (e) {
        console.warn('Could not stop creator meme audio:', e);
      }
    }
    // Resume background music when closing/leaving creator panel
    if (this.enabled && !this.musicPlaying) {
      this.startMusic();
    }
  }
}

// Export Class & Global Instance
window.SoundEngine = SoundEngine;
window.soundEngine = new SoundEngine();
