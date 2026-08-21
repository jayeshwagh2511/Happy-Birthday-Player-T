/**
 * INTRO VIDEO PLAYBACK & AWAKENING CONTROLLER
 * Dedicated asset playback system for `assets/intro/manga_intro.mp4`.
 * Fits game viewport, preserves aspect ratio, handles graceful fallback
 * when video asset is pending, integrates game audio, and handles intro completion.
 */
class MangaIntroScene {
  constructor(onComplete) {
    this.onComplete = onComplete;
    this.container = document.getElementById('manga-intro-overlay');
    this.videoEl = document.getElementById('intro-video-player');
    this.skipBtn = document.getElementById('btn-skip-intro');
    this.fallbackNotice = document.getElementById('intro-fallback-notice');
    this.proceedBtn = document.getElementById('btn-proceed-intro');

    this.isActive = false;
    this.hasEnded = false;

    this.initEvents();
  }

  initEvents() {
    if (this.skipBtn) {
      this.skipBtn.addEventListener('click', () => this.finish());
    }

    if (this.proceedBtn) {
      this.proceedBtn.addEventListener('click', () => this.finish());
    }

    if (this.videoEl) {
      this.videoEl.addEventListener('ended', () => this.finish());
      
      this.videoEl.addEventListener('error', (e) => {
        console.warn('Intro video asset pending or not found at assets/intro/manga_intro.mp4:', e);
        this.showFallback();
      });
    }

    window.addEventListener('keydown', (e) => {
      if (!this.isActive) return;
      if (e.code === 'Escape' || e.code === 'Space' || e.code === 'Enter') {
        e.preventDefault();
        this.finish();
      }
    });
  }

  start() {
    this.isActive = true;
    this.hasEnded = false;

    if (this.container) {
      this.container.classList.remove('modal-hidden');
    }

    // Hide fallback notice initially
    if (this.fallbackNotice) {
      this.fallbackNotice.classList.add('modal-hidden');
    }

    // Stop procedural synthwave BGM during video playback so it does not overwrite video audio
    if (window.soundEngine) {
      window.soundEngine.init();
      window.soundEngine.resume();
      window.soundEngine.stopMusic();
    }

    if (this.videoEl) {
      this.videoEl.style.display = 'block';
      try {
        this.videoEl.currentTime = 0;
      } catch (e) {}
      
      try {
        const playPromise = this.videoEl.play();
        if (playPromise !== undefined && typeof playPromise.catch === 'function') {
          playPromise.catch((err) => {
            console.warn('Intro video playback deferred or file pending:', err);
            this.showFallback();
          });
        }
      } catch (err) {
        this.showFallback();
      }
    } else {
      this.showFallback();
    }
  }

  showFallback() {
    if (!this.isActive) return;
    if (this.videoEl) {
      this.videoEl.style.display = 'none';
    }
    if (this.fallbackNotice) {
      this.fallbackNotice.classList.remove('modal-hidden');
    }
  }

  finish() {
    if (!this.isActive || this.hasEnded) return;
    this.hasEnded = true;
    this.isActive = false;

    if (this.videoEl) {
      try {
        this.videoEl.pause();
        this.videoEl.currentTime = 0;
      } catch (e) {}
    }

    if (this.container) {
      this.container.classList.add('modal-hidden');
    }

    // Immediately record that the introduction has been completed
    if (window.saveManager) {
      window.saveManager.setIntroCompleted(true);
    }

    // Resume/start game combat music when intro completes
    if (window.soundEngine && window.soundEngine.enabled) {
      window.soundEngine.startMusic();
    }

    if (this.onComplete) {
      this.onComplete();
    }
  }
}

/**
 * AWAKENING SEQUENCE CONTROLLER
 * Brief dramatic awakening transition sequence between intro and playable story.
 */
class AwakeningSequence {
  constructor(onReady) {
    this.onReady = onReady;
    this.overlay = document.getElementById('awakening-overlay');
    this.titleEl = document.getElementById('awakening-title');
    this.subEl = document.getElementById('awakening-sub');
  }

  play() {
    if (!this.overlay) {
      if (this.onReady) this.onReady();
      return;
    }

    this.overlay.classList.remove('modal-hidden');
    this.overlay.classList.add('awakening-active');

    if (window.soundEngine) {
      window.soundEngine.playLevelUp();
    }

    setTimeout(() => {
      this.overlay.classList.remove('awakening-active');
      this.overlay.classList.add('modal-hidden');
      if (this.onReady) {
        this.onReady();
      }
    }, 2200);
  }
}

window.MangaIntroScene = MangaIntroScene;
window.AwakeningSequence = AwakeningSequence;
