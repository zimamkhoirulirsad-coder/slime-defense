class SoundManager {
  private ctx: AudioContext | null = null;
  private recordDest: MediaStreamAudioDestinationNode | null = null;
  private lastPlayedMs: Record<string, number> = {};
  public enabled = true;
  public volume = 0.85;
  public bgmEnabled = true;
  public bgmVolume = 0.65;

  private bgmAudio: HTMLAudioElement | null = null;
  private bgmShouldPlay = false;
  private bgmTrack: 'lobby' | 'gacha' = 'lobby';
  private bgmUnlockAttached = false;
  private sfxAudioCache = new Map<string, HTMLAudioElement>();

  private playAudioClip(url: string, volumeScale = 1, fallback?: () => void) {
    if (!this.enabled || typeof window === 'undefined' || typeof Audio === 'undefined') return;
    const vol = Math.max(0, Math.min(1, this.volume * volumeScale));
    if (vol <= 0.001) return;
    try {
      let base = this.sfxAudioCache.get(url);
      if (!base) {
        base = new Audio(url);
        base.preload = 'auto';
        this.sfxAudioCache.set(url, base);
      }
      const clip = base.cloneNode(true) as HTMLAudioElement;
      clip.volume = vol;
      const p = clip.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          fallback?.();
        });
      }
    } catch {
      fallback?.();
    }
  }

  private lastResumeAttemptMs = 0;

  private ensureContext(allowResume = true): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (allowResume && this.ctx.state === 'suspended') {
        const now = typeof performance !== 'undefined' ? performance.now() : 0;
        if (now - this.lastResumeAttemptMs > 250) {
          this.lastResumeAttemptMs = now;
          void this.ctx.resume();
        }
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  getCaptureStream(): MediaStream | null {
    const ctx = this.ensureContext();
    if (!ctx || typeof ctx.createMediaStreamDestination !== 'function') return null;
    try {
      if (!this.recordDest) {
        this.recordDest = ctx.createMediaStreamDestination();
      }
      return this.recordDest.stream;
    } catch {
      return null;
    }
  }

  private canPlayThrottled(key: string, minGapMs: number): boolean {
    if (!this.enabled || typeof performance === 'undefined') return false;
    if (this.ctx && this.ctx.state === 'suspended') return false;
    const now = performance.now();
    const prev = this.lastPlayedMs[key] ?? 0;
    if (now - prev < minGapMs) return false;
    this.lastPlayedMs[key] = now;
    return true;
  }

  private playTone(
    freq: number,
    endFreq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.08,
    delayMs = 0,
    isAmbientCombat = false,
  ) {
    const ctx = this.ensureContext(!isAmbientCombat);
    const vol = Math.max(0, Math.min(1, this.volume));
    if (!ctx || vol <= 0.001) return;
    if (isAmbientCombat && ctx.state === 'suspended') return;
    try {
      const start = ctx.currentTime + delayMs / 1000;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const effectiveGain = gainVal * vol;
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(40, freq), start);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), start + duration);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(effectiveGain, start + Math.min(0.008, duration * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      if (this.recordDest) {
        gain.connect(this.recordDest);
      }
      osc.start(start);
      osc.stop(start + duration + 0.01);
    } catch {
      // Ignore audio scheduling errors
    }
  }

  // --- UI & Navigation SFX ---

  playClick() {
    this.playTone(540, 720, 0.045, 'triangle', 0.055);
  }

  playTab() {
    this.playTone(430, 580, 0.055, 'sine', 0.055);
  }

  playSelect() {
    this.playTone(620, 820, 0.065, 'sine', 0.06);
  }

  playModalOpen() {
    this.playTone(440, 620, 0.08, 'sine', 0.055);
    this.playTone(660, 880, 0.09, 'sine', 0.045, 45);
  }

  playModalClose() {
    this.playTone(520, 320, 0.08, 'sine', 0.05);
  }

  playToggle(on: boolean) {
    if (on) {
      this.playTone(480, 760, 0.08, 'triangle', 0.065);
    } else {
      this.playTone(520, 310, 0.08, 'triangle', 0.055);
    }
  }

  playError() {
    this.playTone(210, 140, 0.08, 'square', 0.04);
    this.playTone(170, 110, 0.1, 'square', 0.035, 75);
  }

  // --- Core Slime & Economy SFX ---

  playPop() {
    this.playTone(360, 680, 0.11, 'sine', 0.09);
  }

  playSummon() {
    this.playTone(340, 680, 0.11, 'sine', 0.085);
    this.playTone(720, 1140, 0.14, 'triangle', 0.075, 55);
  }

  playMove() {
    this.playTone(280, 420, 0.075, 'triangle', 0.07);
  }

  playStack() {
    this.playTone(460, 700, 0.09, 'triangle', 0.08);
    this.playTone(700, 920, 0.1, 'sine', 0.07, 45);
  }

  playMerge() {
    this.playTone(520, 880, 0.13, 'triangle', 0.095);
    this.playTone(780, 1180, 0.14, 'sine', 0.09, 65);
    this.playTone(1040, 1480, 0.18, 'triangle', 0.085, 130);
  }

  playCoin() {
    if (!this.canPlayThrottled('coin', 50)) return;
    this.playTone(880, 1320, 0.085, 'sine', 0.065);
    this.playTone(1320, 1760, 0.09, 'sine', 0.05, 45);
  }

  playSell() {
    this.playTone(740, 1120, 0.08, 'triangle', 0.07);
    this.playTone(1120, 1520, 0.11, 'sine', 0.065, 55);
  }

  playUpgrade() {
    this.playTone(260, 520, 0.09, 'triangle', 0.08);
    this.playTone(680, 1080, 0.13, 'sine', 0.075, 55);
  }

  playMineAssign() {
    this.playTone(720, 980, 0.07, 'triangle', 0.065);
    this.playTone(960, 1280, 0.09, 'sine', 0.055, 50);
  }

  playUnlock() {
    this.playTone(523, 659, 0.09, 'triangle', 0.075);
    this.playTone(659, 988, 0.13, 'triangle', 0.08, 65);
  }

  // --- Combat & Battle Flow SFX ---

  playShoot(element?: string) {
    if (!this.canPlayThrottled(`shoot_${element ?? 'base'}`, 85)) return;
    if (element === 'Ice' || element === 'Water') {
      this.playTone(820, 1120, 0.055, 'sine', 0.028, 0, true);
    } else if (element === 'Lightning') {
      this.playTone(960, 420, 0.048, 'sawtooth', 0.024, 0, true);
    } else if (element === 'Nature') {
      this.playTone(540, 740, 0.055, 'triangle', 0.028, 0, true);
    } else if (element === 'Earth') {
      this.playTone(210, 120, 0.065, 'triangle', 0.032, 0, true);
    } else if (element === 'Arcane') {
      this.playTone(720, 1080, 0.055, 'sine', 0.028, 0, true);
    } else {
      this.playTone(390, 220, 0.055, 'triangle', 0.03, 0, true);
    }
  }

  playElementEffect(
    type: 'burn' | 'freeze' | 'chain_lightning' | 'poison' | 'shatter' | 'arcane_nova',
  ) {
    if (!this.canPlayThrottled(`fx_${type}`, 120)) return;
    if (type === 'freeze') {
      this.playTone(1160, 1540, 0.08, 'sine', 0.036, 0, true);
    } else if (type === 'chain_lightning') {
      this.playTone(1280, 560, 0.055, 'sawtooth', 0.032, 0, true);
      this.playTone(1440, 880, 0.055, 'triangle', 0.028, 35, true);
    } else if (type === 'poison') {
      this.playTone(460, 290, 0.085, 'sine', 0.032, 0, true);
    } else if (type === 'shatter') {
      this.playTone(260, 110, 0.09, 'sawtooth', 0.034, 0, true);
    } else if (type === 'arcane_nova') {
      this.playTone(920, 1380, 0.075, 'sine', 0.032, 0, true);
      this.playTone(680, 1020, 0.075, 'triangle', 0.028, 30, true);
    } else {
      this.playTone(320, 150, 0.085, 'triangle', 0.034, 0, true);
    }
  }

  playHit() {
    if (!this.canPlayThrottled('hit', 55)) return;
    this.playTone(230, 115, 0.065, 'triangle', 0.045, 0, true);
  }

  playHurt() {
    this.playTone(240, 90, 0.2, 'sawtooth', 0.08);
  }

  playBossSpawn() {
    this.playTone(180, 110, 0.28, 'sawtooth', 0.075);
    this.playTone(240, 145, 0.32, 'triangle', 0.075, 110);
  }

  playBossDefeated() {
    const notes = [523, 659, 784, 1046, 1318];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.03, 0.16, 'triangle', 0.08, idx * 70);
    });
  }

  playRoundClear(fastCleared = false) {
    const notes = fastCleared ? [587, 740, 880, 1175] : [523, 659, 784];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.02, 0.13, 'triangle', 0.068, idx * 65);
    });
  }

  playGameOver() {
    const notes = [360, 290, 220, 150];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 0.92, 0.2, 'sawtooth', 0.065, idx * 120);
    });
  }

  playPause(paused: boolean) {
    if (paused) {
      this.playTone(460, 280, 0.09, 'triangle', 0.06);
    } else {
      this.playTone(330, 560, 0.09, 'triangle', 0.06);
    }
  }

  playSpeedToggle(speedMultiplier: number) {
    if (speedMultiplier > 1) {
      this.playTone(620, 980, 0.08, 'triangle', 0.06);
    } else {
      this.playTone(620, 440, 0.08, 'triangle', 0.055);
    }
  }

  playRouletteSpin() {
    const tickDelays = [0, 95, 195, 305, 430, 575, 740, 930, 1150, 1410, 1710, 2040];
    tickDelays.forEach((delay, idx) => {
      const pitch = 840 - idx * 22;
      this.playTone(pitch, pitch * 0.85, 0.032, 'triangle', 0.05, delay);
    });
  }

  playGachaStart() {
    this.playAudioClip('/audio/gacha_spin_3250ms.wav', 0.9, () => {
      this.playTone(294, 440, 0.13, 'triangle', 0.08);
      this.playTone(587, 880, 0.17, 'sine', 0.06, 75);
    });
  }

  playGachaTick(slot: number) {
    this.playAudioClip('/audio/gacha_tick.wav', 0.75, () => {
      const pitch = slot % 2 ? 1040 : 930;
      this.playTone(pitch, pitch * 0.6, 0.027, 'triangle', 0.056);
    });
  }

  playGachaReveal(rarity: string, duplicate: boolean) {
    const key = duplicate
      ? 'duplicate'
      : rarity === 'Legendary' || rarity === 'Epic' || rarity === 'Rare'
        ? rarity.toLowerCase()
        : 'common';
    this.playAudioClip(`/audio/reward_${key}.wav`, 1, () => {
      const melody = duplicate ? [740, 587] :
        rarity === 'Legendary' ? [587, 740, 880, 1175, 1480, 1760] :
        rarity === 'Epic' ? [587, 740, 880, 1175, 1480] :
        rarity === 'Rare' ? [587, 740, 880, 1175] : [587, 740, 880];
      melody.forEach((pitch, i) => {
        const length = i === melody.length - 1 ? 0.38 : 0.14;
        this.playTone(pitch, pitch, length, 'triangle', 0.08, i * 85);
        this.playTone(pitch * 2, pitch * 2, length * 0.6, 'sine', 0.023, i * 85 + 15);
      });
    });
  }

  playWin() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.03, 0.16, 'triangle', 0.08, idx * 80);
    });
  }

  // --- Promo / Animated Ad SFX ---

  playPromoBass() {
    this.playTone(150, 42, 0.28, 'sine', 0.14);
    this.playTone(95, 45, 0.22, 'triangle', 0.09);
  }

  playPromoBeat(step: number) {
    const phase = step % 4;
    if (phase === 0) {
      // Kick punch
      this.playTone(125, 46, 0.11, 'sine', 0.085);
    } else if (phase === 2) {
      // Crisp clap/snare synth
      this.playTone(340, 140, 0.075, 'triangle', 0.05);
      this.playTone(920, 480, 0.04, 'sawtooth', 0.022);
    } else {
      // Light hi-hat tick
      this.playTone(2200, 1400, 0.028, 'square', 0.015);
    }
    // Subtle bassline groove
    const bassNotes = [110, 110, 130.8, 146.8, 110, 110, 164.8, 146.8];
    const note = bassNotes[step % bassNotes.length];
    this.playTone(note, note * 0.96, 0.12, 'triangle', 0.036);
  }

  playMegaEvolve(starTier: number) {
    const base = 380 + starTier * 75;
    this.playTone(base, base * 1.5, 0.14, 'triangle', 0.1);
    this.playTone(base * 1.25, base * 1.85, 0.15, 'sine', 0.09, 60);
    this.playTone(base * 1.5, base * 2.25, 0.22, 'triangle', 0.095, 120);
    if (starTier >= 5) {
      this.playPromoBass();
      this.playTone(1568, 2093, 0.26, 'sine', 0.08, 180);
    }
  }

  playCrystalCascade() {
    const notes = [784, 988, 1175, 1397, 1568, 1976];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.06, 0.11, 'sine', 0.065, idx * 45);
    });
  }

  playCashOut() {
    // Crisp metallic cash-register cha-ching
    this.playTone(1318, 1318, 0.08, 'triangle', 0.095);
    this.playTone(1760, 1760, 0.12, 'sine', 0.1, 70);
    this.playTone(2349, 2349, 0.32, 'sine', 0.09, 130);
    this.playTone(2637, 2637, 0.28, 'triangle', 0.055, 145);
  }

  playEndFanfare() {
    const chord = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    chord.forEach((n, idx) => {
      this.playTone(n, n * 1.015, 0.28, 'triangle', 0.085, idx * 65);
    });
  }

  // --- Feature Motion-Graphics Ad SFX ---

  playMotionWhoosh() {
    this.playTone(220, 860, 0.16, 'sine', 0.065);
    this.playTone(540, 1420, 0.14, 'triangle', 0.04, 30);
  }

  playMotionTitleSlam() {
    this.playTone(135, 48, 0.2, 'sine', 0.13);
    this.playTone(440, 660, 0.09, 'triangle', 0.07, 15);
  }

  playMotionCardPop(index = 0) {
    const scale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
    const freq = scale[Math.abs(index) % scale.length];
    this.playTone(freq * 0.85, freq * 1.08, 0.09, 'triangle', 0.068);
  }

  playMotionSparkle() {
    const notes = [880, 1174.66, 1396.91, 1760];
    notes.forEach((n, idx) => {
      this.playTone(n, n * 1.04, 0.1, 'sine', 0.048, idx * 38);
    });
  }

  // --- Lobby & Login BGM ---

  private ensureBgmAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
    if (!this.bgmAudio) {
      const audio = new Audio(this.bgmTrack === 'gacha' ? '/audio/guardian-carousel.wav' : '/audio/slime_defense_lobby.wav');
      audio.loop = true;
      audio.preload = 'auto';
      audio.volume = this.bgmVolume;
      this.bgmAudio = audio;
    }
    return this.bgmAudio;
  }

  private attachBgmAutoplayUnlock() {
    if (typeof window === 'undefined' || this.bgmUnlockAttached) return;
    this.bgmUnlockAttached = true;
    const onFirstGesture = () => {
      this.bgmUnlockAttached = false;
      window.removeEventListener('pointerdown', onFirstGesture, true);
      window.removeEventListener('keydown', onFirstGesture, true);
      window.removeEventListener('touchstart', onFirstGesture, true);
      if (this.bgmShouldPlay && this.bgmEnabled && this.bgmVolume > 0.001) {
        const audio = this.ensureBgmAudio();
        if (audio) {
          audio.volume = this.bgmVolume;
          void audio.play().catch(() => {});
        }
      }
    };
    window.addEventListener('pointerdown', onFirstGesture, { once: true, capture: true });
    window.addEventListener('keydown', onFirstGesture, { once: true, capture: true });
    window.addEventListener('touchstart', onFirstGesture, { once: true, capture: true });
  }

  setBgmSettings(enabled: boolean, volumePct: number) {
    this.bgmEnabled = enabled;
    this.bgmVolume = Math.max(0, Math.min(1, volumePct / 100));
    if (this.bgmAudio) {
      this.bgmAudio.volume = this.bgmVolume;
    }
    this.syncLobbyBgm(this.bgmShouldPlay);
  }

  syncLobbyBgm(shouldPlay: boolean, track = this.bgmTrack) {
    if (track !== this.bgmTrack) {
      this.bgmAudio?.pause();
      this.bgmAudio = null;
      this.bgmTrack = track;
    }
    this.bgmShouldPlay = shouldPlay;
    const audio = this.bgmAudio ?? (shouldPlay ? this.ensureBgmAudio() : null);
    if (!audio) return;

    if (!shouldPlay || !this.bgmEnabled || this.bgmVolume <= 0.001) {
      if (!audio.paused) {
        audio.pause();
      }
      return;
    }

    audio.volume = this.bgmVolume;
    if (audio.paused) {
      const p = audio.play();
      if (p && typeof p.catch === 'function') {
        p.catch(() => {
          this.attachBgmAutoplayUnlock();
        });
      }
    }
  }
}

export const soundFx = new SoundManager();
