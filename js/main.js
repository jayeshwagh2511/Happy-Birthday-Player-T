/**
 * HAPPY BIRTHDAY, PLAYER - T — MAIN GAME CONTROLLER & STATE ARCHITECTURE
 * Manages full scene lifecycle (MAIN_MENU, MANGA_INTRO, AWAKENING, GAMEPLAY, PAUSE, UPGRADE, GAME_OVER, VICTORY),
 * 60FPS simulation loop, save/load state persistence, player profile, intro video integration,
 * story tutorial, weapon arsenal, and UI synchronization.
 */
class Game {
  constructor() {
    window.cyberStrikeFighterGame = this;
    this.canvas = document.getElementById('gameCanvas');
    this.minimapCanvas = document.getElementById('minimapCanvas');

    this.renderer = new Renderer(this.canvas, this.minimapCanvas);
    this.input = window.inputManager;
    this.saveManager = window.saveManager;
    this.particles = new ParticleSystem();
    this.arena = new Arena();
    this.combat = new CombatEngine();
    this.upgrades = new UpgradeSystem();
    this.waves = new WaveManager();

    this.player = new Player(0, 0);
    this.enemies = [];
    this.activeBosses = [];

    // SCENE / STATE MACHINE
    // MAIN_MENU, MANGA_INTRO, AWAKENING, GAMEPLAY, PAUSE, UPGRADE, GAME_OVER, VICTORY
    this.state = 'MAIN_MENU';
    this.lastTime = performance.now();

    // Story Tutorial State
    this.tutorialActive = false;
    this.tutorialStep = 0;
    this.firstEnemySpawned = false;
    this.firstEnemy = null;
    this.dialogueQueue = [];
    this.dialogueIndex = 0;
    this.pendingNextWave = null;
    this.intermissionTimer = 0;

    this.mangaIntro = new MangaIntroScene(() => this.onMangaIntroComplete());
    this.awakening = new AwakeningSequence(() => this.onAwakeningComplete());

    this.mobilePromptDismissed = false;
    this.initUI();
    this.checkProfile();
  }

  get activeBoss() {
    return this.activeBosses.find(b => b && !b.isDead) || null;
  }

  set activeBoss(val) {
    if (!val) {
      this.activeBosses = [];
    } else if (!this.activeBosses.includes(val)) {
      this.activeBosses = [val];
    }
  }

  checkProfile() {
    const isTouch = (this.input && this.input.isTouchDevice) || 
                    (document.body && document.body.classList.contains('has-touch')) ||
                    ('ontouchstart' in window) || 
                    (navigator && navigator.maxTouchPoints > 0);

    const mobilePromptModal = document.getElementById('mobile-fullscreen-prompt-modal');
    if (isTouch && !this.mobilePromptDismissed && mobilePromptModal) {
      mobilePromptModal.classList.remove('modal-hidden');
      return;
    }

    const profileModal = document.getElementById('profile-modal');
    const startModal = document.getElementById('start-modal');

    if (!this.saveManager.hasProfile()) {
      if (profileModal) profileModal.classList.remove('modal-hidden');
      if (startModal) startModal.classList.add('modal-hidden');
    } else {
      if (profileModal) profileModal.classList.add('modal-hidden');
      if (startModal && this.state === 'MAIN_MENU') startModal.classList.remove('modal-hidden');
      this.refreshMenuState();
    }
  }

  refreshMenuState() {
    const stats = this.saveManager.getProfileDisplayStats();
    const nameEl = document.getElementById('profile-display-name');
    const levelEl = document.getElementById('p-stat-level');
    const waveEl = document.getElementById('p-stat-wave');
    const scoreEl = document.getElementById('p-stat-score');
    const weaponsEl = document.getElementById('p-stat-weapons');
    const abilitiesEl = document.getElementById('p-stat-abilities');

    if (nameEl) nameEl.textContent = stats.name;
    if (levelEl) levelEl.textContent = stats.level;
    if (waveEl) waveEl.textContent = stats.wave;
    if (scoreEl) scoreEl.textContent = stats.bestScore;
    if (weaponsEl) weaponsEl.textContent = `${stats.weaponsCount} / ${stats.maxWeapons}`;
    if (abilitiesEl) abilitiesEl.textContent = `${stats.abilitiesCount} / ${stats.maxAbilities}`;

    const btnContinue = document.getElementById('btn-continue');
    const continueSummary = document.getElementById('continue-summary');

    if (this.saveManager && this.saveManager.hasSave()) {
      const save = this.saveManager.loadRun();
      if (btnContinue && save) {
        btnContinue.disabled = false;
        if (continueSummary) {
          const waveText = save.wave < 10 ? `0${save.wave}` : `${save.wave}`;
          continueSummary.textContent = `CONTINUE WAVE ${waveText} • ${save.score.toLocaleString()} PTS`;
        }
      }
    } else {
      if (btnContinue) btnContinue.disabled = true;
      if (continueSummary) continueSummary.textContent = 'NO SAVED PROGRESS';
    }
  }

  initUI() {
    // 0. PROFILE CREATION
    const btnCreateProfile = document.getElementById('btn-create-profile');
    const profileInput = document.getElementById('profile-name-input');
    if (btnCreateProfile) {
      btnCreateProfile.addEventListener('click', () => {
        const name = profileInput ? profileInput.value : 'PLAYER - T';
        this.saveManager.saveProfile(name);
        if (window.soundEngine) {
          window.soundEngine.init();
          window.soundEngine.resume();
        }
        this.checkProfile();
      });
    }

    // 1. MAIN MENU BUTTONS
    const btnNewGame = document.getElementById('btn-new-game');
    if (btnNewGame) {
      btnNewGame.addEventListener('click', () => this.onNewGameClicked());
    }

    const btnContinue = document.getElementById('btn-continue');
    if (btnContinue) {
      btnContinue.addEventListener('click', () => this.onContinueClicked());
    }

    // Confirmation Modal
    const btnCancelNewGame = document.getElementById('btn-confirm-newgame-cancel') || document.getElementById('btn-cancel-newgame');
    const btnConfirmStart = document.getElementById('btn-confirm-newgame-start');
    const confirmModal = document.getElementById('newgame-confirm-modal');

    if (btnCancelNewGame && confirmModal) {
      btnCancelNewGame.addEventListener('click', () => {
        confirmModal.classList.add('modal-hidden');
      });
    }

    if (btnConfirmStart && confirmModal) {
      btnConfirmStart.addEventListener('click', () => {
        confirmModal.classList.add('modal-hidden');
        this.launchNewGame();
      });
    }

    const btnHowToPlay = document.getElementById('btn-how-to-play');
    const howToPlayModal = document.getElementById('howtoplay-modal');
    const btnCloseHowToPlay = document.getElementById('btn-close-howtoplay');
    if (btnHowToPlay && howToPlayModal) {
      btnHowToPlay.addEventListener('click', () => {
        howToPlayModal.classList.remove('modal-hidden');
      });
    }
    if (btnCloseHowToPlay && howToPlayModal) {
      btnCloseHowToPlay.addEventListener('click', () => {
        howToPlayModal.classList.add('modal-hidden');
      });
    }

    // CREATOR MODAL
    const btnCreator = document.getElementById('btn-creator');
    const creatorModal = document.getElementById('creator-modal');
    const btnCloseCreator = document.getElementById('btn-close-creator');
    if (btnCreator && creatorModal) {
      btnCreator.addEventListener('click', () => {
        creatorModal.classList.remove('modal-hidden');
        if (window.soundEngine && typeof window.soundEngine.playCreatorMeme === 'function') {
          window.soundEngine.playCreatorMeme();
        }
      });
    }
    if (btnCloseCreator && creatorModal) {
      btnCloseCreator.addEventListener('click', () => {
        creatorModal.classList.add('modal-hidden');
        if (window.soundEngine && typeof window.soundEngine.stopCreatorMeme === 'function') {
          window.soundEngine.stopCreatorMeme();
        }
      });
    }

    // 2. SETTINGS MODAL
    const btnSettings = document.getElementById('btn-settings');
    const btnSettingsPause = document.getElementById('btn-settings-pause');
    const settingsModal = document.getElementById('settings-modal');
    const pauseModal = document.getElementById('pause-modal');
    const btnCloseSettings = document.getElementById('btn-close-settings');
    const audioToggleBtn = document.getElementById('setting-audio-toggle');
    const shakeToggleBtn = document.getElementById('setting-shake-toggle');
    const resetSaveBtn = document.getElementById('setting-reset-save');
    const volSlider = document.getElementById('setting-vol-slider');

    const updateSettingsUI = () => {
      const s = this.saveManager.loadSettings();
      if (audioToggleBtn) audioToggleBtn.textContent = s.masterAudio ? 'ON' : 'OFF';
      if (shakeToggleBtn) shakeToggleBtn.textContent = s.screenShake ? 'ON' : 'OFF';
      if (volSlider && s.masterVolume !== undefined) volSlider.value = Math.round(s.masterVolume * 100);
    };

    let settingsOpenedFromPause = false;

    if (btnSettings && settingsModal) {
      btnSettings.addEventListener('click', () => {
        settingsOpenedFromPause = false;
        updateSettingsUI();
        settingsModal.classList.remove('modal-hidden');
      });
    }
    if (btnSettingsPause && settingsModal) {
      btnSettingsPause.addEventListener('click', () => {
        settingsOpenedFromPause = true;
        updateSettingsUI();
        if (pauseModal) pauseModal.classList.add('modal-hidden');
        settingsModal.classList.remove('modal-hidden');
      });
    }
    if (btnCloseSettings && settingsModal) {
      btnCloseSettings.addEventListener('click', () => {
        settingsModal.classList.add('modal-hidden');
        if (settingsOpenedFromPause && pauseModal && this.state === 'PAUSE') {
          pauseModal.classList.remove('modal-hidden');
        }
      });
    }

    if (audioToggleBtn) {
      audioToggleBtn.addEventListener('click', () => {
        const s = this.saveManager.loadSettings();
        s.masterAudio = !s.masterAudio;
        this.saveManager.saveSettings(s);
        if (window.soundEngine) {
          window.soundEngine.setEnabled(s.masterAudio);
        }
        updateSettingsUI();
      });
    }

    if (volSlider) {
      volSlider.addEventListener('input', (e) => {
        const val = parseFloat(e.target.value) / 100;
        const s = this.saveManager.loadSettings();
        s.masterVolume = val;
        this.saveManager.saveSettings(s);
        if (window.soundEngine) {
          window.soundEngine.setMasterVolume(val);
        }
      });
    }

    if (shakeToggleBtn) {
      shakeToggleBtn.addEventListener('click', () => {
        const s = this.saveManager.loadSettings();
        s.screenShake = !s.screenShake;
        this.saveManager.saveSettings(s);
        updateSettingsUI();
      });
    }

    const btnFsSettings = document.getElementById('btn-fullscreen-settings');
    if (btnFsSettings) {
      btnFsSettings.addEventListener('click', () => this.toggleFullscreen());
    }

    if (resetSaveBtn) {
      resetSaveBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear saved progression?')) {
          this.saveManager.clearRun();
          this.refreshMenuState();
          alert('Save data cleared.');
        }
      });
    }

    // 3. PAUSE MODAL
    const btnResume = document.getElementById('btn-resume');
    if (btnResume) {
      btnResume.addEventListener('click', () => this.togglePause());
    }

    // Global Key Listener for Instant ESC / P Pause Toggle
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();

        // Clear single-frame keypress flags to prevent downstream loops
        if (this.input) {
          this.input.consumeKeyPress('Escape');
          this.input.consumeKeyPress('KeyP');
          if (this.input.keysPressed) {
            this.input.keysPressed['Escape'] = false;
            this.input.keysPressed['KeyP'] = false;
          }
        }

        const settingsModal = document.getElementById('settings-modal');
        const howToPlayModal = document.getElementById('howtoplay-modal');
        const creatorModal = document.getElementById('creator-modal');

        // Priority 1: Dismiss child modals if active
        if (settingsModal && !settingsModal.classList.contains('modal-hidden')) {
          settingsModal.classList.add('modal-hidden');
          const pauseModal = document.getElementById('pause-modal');
          if (settingsOpenedFromPause && pauseModal && this.state === 'PAUSE') {
            pauseModal.classList.remove('modal-hidden');
          }
          return;
        }

        if (howToPlayModal && !howToPlayModal.classList.contains('modal-hidden')) {
          howToPlayModal.classList.add('modal-hidden');
          return;
        }

        if (creatorModal && !creatorModal.classList.contains('modal-hidden')) {
          creatorModal.classList.add('modal-hidden');
          if (window.soundEngine && typeof window.soundEngine.stopCreatorMeme === 'function') {
            window.soundEngine.stopCreatorMeme();
          }
          return;
        }

        // Priority 2: Toggle Gameplay Pause
        if (this.state === 'GAMEPLAY' || this.state === 'PAUSE') {
          this.togglePause();
        }
      }
    });

    const btnFsPause = document.getElementById('btn-fullscreen-pause');
    if (btnFsPause) {
      btnFsPause.addEventListener('click', () => this.toggleFullscreen());
    }

    const btnRestartPause = document.getElementById('btn-restart-pause');
    if (btnRestartPause) {
      btnRestartPause.addEventListener('click', () => {
        document.getElementById('pause-modal').classList.add('modal-hidden');
        this.startNewGameRun();
      });
    }

    const btnQuitMainMenu = document.getElementById('btn-quit-main-menu');
    if (btnQuitMainMenu) {
      btnQuitMainMenu.addEventListener('click', () => {
        this.autoSave();
        this.changeState('MAIN_MENU');
      });
    }

    // 4. GAME OVER & VICTORY
    const btnRestart = document.getElementById('btn-restart');
    if (btnRestart) {
      btnRestart.addEventListener('click', () => {
        document.getElementById('gameover-modal').classList.add('modal-hidden');
        this.startNewGameRun();
      });
    }

    const btnGameOverMenu = document.getElementById('btn-gameover-menu');
    if (btnGameOverMenu) {
      btnGameOverMenu.addEventListener('click', () => {
        this.changeState('MAIN_MENU');
      });
    }

    const btnVictoryContinue = document.getElementById('btn-victory-continue');
    if (btnVictoryContinue) {
      btnVictoryContinue.addEventListener('click', () => {
        document.getElementById('victory-modal').classList.add('modal-hidden');
        this.changeState('GAMEPLAY');
        this.waves.startWave(this.waves.currentWave + 1, this.arena);
      });
    }

    const btnVictoryMenu = document.getElementById('btn-victory-menu');
    if (btnVictoryMenu) {
      btnVictoryMenu.addEventListener('click', () => {
        document.getElementById('victory-modal').classList.add('modal-hidden');
        this.changeState('MAIN_MENU');
      });
    }

    // 5. UPGRADE MODAL
    const btnSkipUpgrade = document.getElementById('btn-skip-upgrade');
    if (btnSkipUpgrade) {
      btnSkipUpgrade.addEventListener('click', () => this.resumeAfterUpgrade());
    }

    // 6. WEAPON SLOTS
    const slots = document.querySelectorAll('.weapon-slot');
    slots.forEach(slot => {
      slot.addEventListener('click', () => {
        const idx = parseInt(slot.getAttribute('data-slot'), 10) - 1;
        this.player.selectWeapon(idx);
      });
    });

    // 7. MOBILE FULLSCREEN ENTRY BUTTON
    const btnMobileEnterFs = document.getElementById('btn-mobile-enter-fullscreen');
    const mobileFsModal = document.getElementById('mobile-fullscreen-prompt-modal');
    if (btnMobileEnterFs) {
      btnMobileEnterFs.addEventListener('click', () => {
        this.enterFullscreen();
        this.mobilePromptDismissed = true;
        if (mobileFsModal) mobileFsModal.classList.add('modal-hidden');
        if (window.soundEngine) {
          window.soundEngine.init();
          window.soundEngine.resume();
        }
        this.checkProfile();
      });
    }
  }

  // --- FULLSCREEN CONTROLLER ---
  enterFullscreen() {
    const docEl = document.documentElement;
    try {
      if (docEl.requestFullscreen) {
        docEl.requestFullscreen().catch(() => {});
      } else if (docEl.webkitRequestFullscreen) {
        docEl.webkitRequestFullscreen();
      } else if (docEl.mozRequestFullScreen) {
        docEl.mozRequestFullScreen();
      } else if (docEl.msRequestFullscreen) {
        docEl.msRequestFullscreen();
      }
    } catch (e) {
      // Graceful fallback
    }
  }

  exitFullscreen() {
    try {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
      } else if (document.webkitExitFullscreen) {
        document.webkitExitFullscreen();
      } else if (document.mozCancelFullScreen) {
        document.mozCancelFullScreen();
      } else if (document.msExitFullscreen) {
        document.msExitFullscreen();
      }
    } catch (e) {
      // Graceful fallback
    }
  }

  isFullscreen() {
    return !!(
      document.fullscreenElement ||
      document.webkitFullscreenElement ||
      document.mozFullScreenElement ||
      document.msFullscreenElement
    );
  }

  toggleFullscreen() {
    if (this.isFullscreen()) {
      this.exitFullscreen();
    } else {
      this.enterFullscreen();
    }
  }

  // --- STATE SWITCHER ---
  changeState(newState, params = {}) {
    this.state = newState;

    const startModal = document.getElementById('start-modal');
    const pauseModal = document.getElementById('pause-modal');
    const upgradeModal = document.getElementById('upgrade-modal');
    const gameoverModal = document.getElementById('gameover-modal');
    const victoryModal = document.getElementById('victory-modal');
    const creatorModal = document.getElementById('creator-modal');

    if (creatorModal && newState !== 'MAIN_MENU') {
      creatorModal.classList.add('modal-hidden');
      if (window.soundEngine && typeof window.soundEngine.stopCreatorMeme === 'function') {
        window.soundEngine.stopCreatorMeme();
      }
    }

    if (newState === 'MAIN_MENU') {
      if (startModal) startModal.classList.remove('modal-hidden');
      if (pauseModal) pauseModal.classList.add('modal-hidden');
      if (upgradeModal) upgradeModal.classList.add('modal-hidden');
      if (gameoverModal) gameoverModal.classList.add('modal-hidden');
      if (victoryModal) victoryModal.classList.add('modal-hidden');
      this.refreshMenuState();
    } else if (newState === 'MANGA_INTRO') {
      if (startModal) startModal.classList.add('modal-hidden');
      this.mangaIntro.start();
    } else if (newState === 'AWAKENING') {
      this.awakening.play();
    } else if (newState === 'GAMEPLAY') {
      if (startModal) startModal.classList.add('modal-hidden');
      if (pauseModal) pauseModal.classList.add('modal-hidden');
      if (upgradeModal) upgradeModal.classList.add('modal-hidden');
      if (gameoverModal) gameoverModal.classList.add('modal-hidden');
      if (victoryModal) victoryModal.classList.add('modal-hidden');
      if (window.soundEngine) {
        window.soundEngine.init();
        window.soundEngine.resume();
        window.soundEngine.startMusic();
      }
    } else if (newState === 'PAUSE') {
      if (pauseModal) pauseModal.classList.remove('modal-hidden');
    } else if (newState === 'UPGRADE') {
      this.openUpgradeShop();
    } else if (newState === 'GAME_OVER') {
      if (gameoverModal) gameoverModal.classList.remove('modal-hidden');
    } else if (newState === 'VICTORY') {
      if (victoryModal) victoryModal.classList.remove('modal-hidden');
    }

    const mobileControls = document.getElementById('mobile-touch-controls');
    if (mobileControls) {
      const isTouch = (this.input && this.input.isTouchDevice) || (document.body && document.body.classList.contains('has-touch'));
      if (newState === 'GAMEPLAY' && isTouch) {
        mobileControls.classList.remove('mobile-hidden');
      } else {
        mobileControls.classList.add('mobile-hidden');
      }
    }
  }

  onNewGameClicked() {
    const save = this.saveManager.loadRun();
    if (save && save.wave > 1) {
      const confirmModal = document.getElementById('newgame-confirm-modal');
      if (confirmModal) confirmModal.classList.remove('modal-hidden');
    } else {
      this.launchNewGame();
    }
  }

  launchNewGame() {
    if (window.soundEngine) {
      window.soundEngine.init();
      window.soundEngine.resume();
      window.soundEngine.startMusic();
    }

    // Play intro video every time player selects New Game
    this.changeState('MANGA_INTRO');
  }

  onMangaIntroComplete() {
    this.saveManager.setIntroCompleted(true);
    this.startNewGameRun();
  }

  onAwakeningComplete() {
    this.startStoryTutorialRun();
  }

  onContinueClicked() {
    const save = this.saveManager.loadRun();
    if (window.soundEngine) {
      window.soundEngine.init();
      window.soundEngine.resume();
      window.soundEngine.startMusic();
    }

    if (save && save.wave >= 1) {
      this.loadGameRun(save);
    } else {
      this.startNewGameRun();
    }
  }

  startStoryTutorialRun() {
    this.player = new Player(0, 0);
    this.enemies = [];
    this.activeBoss = null;
    this.particles = new ParticleSystem();
    this.arena = new Arena();
    this.combat = new CombatEngine();
    this.upgrades = new UpgradeSystem();
    this.waves = new WaveManager();

    this.waves.waveInProgress = false; // Do NOT start normal waves yet
    this.tutorialActive = true;
    this.tutorialStep = 0;
    this.tutorialStepTimer = 2.4;
    this.firstEnemySpawned = false;
    this.firstEnemy = null;
    this.dialogueQueue = [];
    this.dialogueIndex = 0;

    this.changeState('GAMEPLAY');
    this.showStoryStep(0);
    this.autoSave();
  }

  showStoryStep(stepIndex) {
    const overlay = document.getElementById('story-dialogue-overlay');
    const textEl = document.getElementById('story-dialogue-text');
    const tipEl = document.getElementById('story-prompt-tip');
    if (!overlay || !textEl) return;

    overlay.classList.remove('story-dialogue-hidden');
    this.tutorialStepTimer = 2.5;

    const steps = [
      { text: `"...Where am I?"`, tip: 'PRESS [SPACE] OR CLICK TO ADVANCE' },
      { text: `KATANA EQUIPPED: LEFT CLICK TO ATTACK (3-HIT COMBO)`, tip: 'LEFT CLICK OR [SPACE] TO ADVANCE' },
      { text: `ARSENAL: KEYS [1 - 7] OR SCROLL WHEEL TO SWITCH WEAPONS`, tip: 'PRESS [1 - 7] OR [SPACE] TO ADVANCE' },
      { text: `DEFLECT: RIGHT CLICK / [F] FOR HEAVY 360° SPIN & DEFLECT`, tip: 'RIGHT CLICK / [F] TO ADVANCE' },
      { text: `ABILITIES: [Q] VOID SLASH • [E] TIME BREAK • [R] PHANTOM STEP`, tip: 'PRESS [SPACE] TO COMMENCE TRIAL' }
    ];

    if (stepIndex < steps.length) {
      this.tutorialStep = stepIndex;
      textEl.textContent = steps[stepIndex].text;
      if (tipEl) tipEl.textContent = steps[stepIndex].tip;
    } else {
      this.spawnFirstEnemy();
    }
  }

  spawnFirstEnemy() {
    this.tutorialStep = 99; // active combat phase
    this.firstEnemySpawned = true;
    const overlay = document.getElementById('story-dialogue-overlay');
    const textEl = document.getElementById('story-dialogue-text');
    const tipEl = document.getElementById('story-prompt-tip');

    if (textEl) textEl.textContent = 'HOSTILE DETECTED';
    if (tipEl) tipEl.textContent = 'OBJECTIVE: DEFEAT THE ENEMY';

    const enemy = new window.SwarmerHound(this.player.x, this.player.y - 180);
    enemy.maxHp = 35;
    enemy.hp = 35;
    enemy.speed = 180;
    this.firstEnemy = enemy;
    this.enemies = [enemy];

    if (this.particles) {
      this.particles.createShockwave(enemy.x, enemy.y, 60, '#b8a9c9', 0.4);
    }
  }

  onFirstEnemyDefeated() {
    this.firstEnemySpawned = false;
    this.firstEnemy = null;

    // +100 XP award
    this.combat.score += 100;
    if (this.renderer) {
      this.renderer.addDamageText('+100 XP', this.player.x, this.player.y - 30, true, '#e5c97b');
    }
    if (window.soundEngine) {
      window.soundEngine.playLevelUp();
    }

    this.dialogueQueue = [
      "Okay... that's new.",
      "So this is a game...",
      "...and apparently I'm pretty good at it.",
      "This might be fun."
    ];
    this.dialogueIndex = 0;
    this.tutorialStepTimer = 1.8;
    this.showNextPostCombatDialogue();
  }

  showNextPostCombatDialogue() {
    const overlay = document.getElementById('story-dialogue-overlay');
    const textEl = document.getElementById('story-dialogue-text');
    const tipEl = document.getElementById('story-prompt-tip');
    this.tutorialStepTimer = 1.8;

    if (this.dialogueIndex < this.dialogueQueue.length) {
      if (overlay) overlay.classList.remove('story-dialogue-hidden');
      if (textEl) textEl.textContent = `"${this.dialogueQueue[this.dialogueIndex]}"`;
      if (tipEl) tipEl.textContent = 'PRESS [SPACE] OR CLICK TO ADVANCE';
    } else {
      if (overlay) overlay.classList.add('story-dialogue-hidden');
      this.tutorialActive = false;
      this.dialogueQueue = [];
      this.saveManager.setIntroCompleted(true);
      this.saveManager.saveRun({
        introCompleted: true,
        storyTutorialCompleted: true,
        wave: 1,
        score: this.combat.score
      });
      this.waves.startWave(1, this.arena);
    }
  }

  startNewGameRun() {
    if (window.soundEngine) {
      window.soundEngine.init();
      window.soundEngine.resume();
      window.soundEngine.startMusic();
    }

    this.player = new Player(0, 0);
    this.enemies = [];
    this.activeBoss = null;
    this.particles = new ParticleSystem();
    this.arena = new Arena();
    this.combat = new CombatEngine();
    this.upgrades = new UpgradeSystem();
    this.waves = new WaveManager();

    this.tutorialActive = false;
    this.changeState('GAMEPLAY');
    this.waves.startWave(1, this.arena);
    this.autoSave();
  }

  loadGameRun(save) {
    if (window.soundEngine) {
      window.soundEngine.init();
      window.soundEngine.resume();
      window.soundEngine.startMusic();
    }

    this.player = new Player(0, 0);
    this.enemies = [];
    this.activeBoss = null;
    this.particles = new ParticleSystem();
    this.arena = new Arena();
    this.combat = new CombatEngine();
    this.upgrades = new UpgradeSystem();
    this.waves = new WaveManager();

    // Restore stats
    this.combat.score = save.score || 0;
    this.combat.nanites = save.nanites || 0;
    this.combat.kills = save.kills || 0;
    this.combat.maxCombo = save.maxCombo || 1.0;

    this.player.maxHp = save.playerMaxHp || 150;
    this.player.hp = save.playerHp !== undefined ? save.playerHp : this.player.maxHp;
    this.player.maxShield = save.playerMaxShield || 125;
    this.player.shield = save.playerShield !== undefined ? save.playerShield : this.player.maxShield;
    this.player.energy = save.playerEnergy !== undefined ? save.playerEnergy : 100;

    // Apply saved perks
    if (save.upgrades && save.upgrades.length > 0) {
      this.upgrades.loadSavedPerks(save.upgrades, this.player);
    }

    this.tutorialActive = false;
    this.changeState('GAMEPLAY');
    const startWave = Math.max(1, save.wave || 1);
    this.waves.startWave(startWave, this.arena);
  }

  autoSave() {
    if (this.state === 'MAIN_MENU') return;

    this.saveManager.saveRun({
      introCompleted: true,
      hasActiveRun: true,
      storyTutorialCompleted: true,
      level: 1,
      xp: 0,
      xpToNext: 100,
      wave: this.waves.currentWave || 1,
      score: this.combat.score,
      nanites: this.combat.nanites,
      kills: this.combat.kills,
      maxCombo: this.combat.maxCombo,
      playerHp: this.player.hp,
      playerMaxHp: this.player.maxHp,
      playerShield: this.player.shield,
      playerMaxShield: this.player.maxShield,
      playerEnergy: this.player.energy,
      currentWeaponIndex: this.player.selectedWeaponIndex,
      abilities: {
        dashUnlocked: true,
        deflectUnlocked: true,
        voidSlashReady: true,
        timeBreakReady: true,
        phantomStepReady: true
      },
      upgrades: this.upgrades.acquiredPerks || []
    });
  }

  togglePause() {
    if (this.state === 'GAMEPLAY') {
      this.changeState('PAUSE');
    } else if (this.state === 'PAUSE') {
      this.changeState('GAMEPLAY');
    }
  }

  onWaveCleared(waveNum) {
    this.autoSave();

    // Check Victory condition on wave 10 completion
    if (waveNum === 10) {
      this.triggerVictory();
      return;
    }

    // Upgrade Shop opens every 2 waves (e.g. Wave 2, Wave 4, Wave 6, Wave 8)
    if (waveNum % 2 === 0) {
      this.changeState('UPGRADE');
    } else {
      // Non-upgrade wave: auto-advance to next wave after smooth intermission
      this.showWaveIntermission(waveNum + 1);
    }
  }

  showWaveIntermission(nextWave) {
    this.pendingNextWave = nextWave;
    this.intermissionTimer = 1.8;
    this.waves.showNotification(`✦ WAVE ${nextWave - 1} CLEARED • ADVANCING TO WAVE ${nextWave} ✦`);
  }

  openUpgradeShop() {
    const modal = document.getElementById('upgrade-modal');
    const cardsCont = document.getElementById('upgrade-cards');
    if (!modal || !cardsCont) return;

    cardsCont.innerHTML = '';
    const perks = this.upgrades.getRandomOptions(3);

    for (const perk of perks) {
      const card = document.createElement('div');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div class="upgrade-icon">${perk.icon}</div>
        <div class="upgrade-name">${perk.name}</div>
        <div class="upgrade-desc">${perk.desc}</div>
        <div class="upgrade-tier">${perk.tier}</div>
      `;
      card.addEventListener('click', () => {
        this.upgrades.applyPerk(perk.id, this.player);
        this.autoSave();
        this.resumeAfterUpgrade();
      });
      cardsCont.appendChild(card);
    }

    modal.classList.remove('modal-hidden');
  }

  resumeAfterUpgrade() {
    document.getElementById('upgrade-modal').classList.add('modal-hidden');
    this.changeState('GAMEPLAY');
    const prevWave = this.waves.currentWave;
    const nextWave = prevWave + 1;
    this.waves.startWave(nextWave, this.arena);
    this.autoSave();
  }

  triggerGameOver() {
    this.changeState('GAME_OVER');
    this.saveManager.saveRun({
      introCompleted: true,
      hasActiveRun: false,
      storyTutorialCompleted: true,
      wave: this.waves.currentWave,
      score: this.combat.score,
      kills: this.combat.kills
    });

    const endWave = document.getElementById('end-wave');
    const endKills = document.getElementById('end-kills');
    const endCombo = document.getElementById('end-combo');
    const endScore = document.getElementById('end-score');

    if (endWave) endWave.textContent = this.waves.currentWave < 10 ? `0${this.waves.currentWave}` : `${this.waves.currentWave}`;
    if (endKills) endKills.textContent = this.combat.kills;
    if (endCombo) endCombo.textContent = `x${this.combat.maxCombo.toFixed(1)}`;
    if (endScore) endScore.textContent = this.combat.score.toLocaleString();
  }

  triggerVictory() {
    this.changeState('VICTORY');
    this.autoSave();

    const vicWave = document.getElementById('vic-wave');
    const vicKills = document.getElementById('vic-kills');
    const vicCombo = document.getElementById('vic-combo');
    const vicScore = document.getElementById('vic-score');

    if (vicWave) vicWave.textContent = `${this.waves.currentWave}`;
    if (vicKills) vicKills.textContent = `${this.combat.kills}`;
    if (vicCombo) vicCombo.textContent = `x${this.combat.maxCombo.toFixed(1)}`;
    if (vicScore) vicScore.textContent = this.combat.score.toLocaleString();

    if (this.particles) {
      for (let i = 0; i < 5; i++) {
        setTimeout(() => {
          if (this.particles && this.player) {
            this.particles.createShockwave(this.player.x + (Math.random() - 0.5) * 120, this.player.y + (Math.random() - 0.5) * 120, 140, '#e5c97b', 0.5, 4);
            this.particles.createSparks(this.player.x, this.player.y, 35, '#D9C1A7', 360);
          }
        }, i * 140);
      }
    }
  }

  update(dt) {
    if (this.state !== 'GAMEPLAY') return;

    // Handle Wave Intermission Countdown
    if (this.intermissionTimer > 0) {
      this.intermissionTimer -= dt;
      if (this.intermissionTimer <= 0 && this.pendingNextWave) {
        const nWave = this.pendingNextWave;
        this.pendingNextWave = null;
        this.intermissionTimer = 0;
        this.waves.startWave(nWave, this.arena);
        this.autoSave();
      }
    }

    // Story Tutorial Input & Auto-Progression Handlers
    if (this.tutorialActive) {
      this.tutorialStepTimer -= dt;
      const advanceRequested = this.input.consumeKeyPress('Space') || this.input.consumeKeyPress('Enter') || this.input.consumeMouseClick(0) || this.tutorialStepTimer <= 0;

      if (this.tutorialStep < 5) {
        if (advanceRequested) {
          this.showStoryStep(this.tutorialStep + 1);
        }
      } else if (this.dialogueQueue.length > 0) {
        if (advanceRequested) {
          this.dialogueIndex++;
          this.showNextPostCombatDialogue();
        }
      }
    }

    // Update Input World Projection
    this.input.updateWorldCoordinates(this.renderer.camera);

    // Detonation handler for Phantom Step clones and vortices
    const onDetonateDamage = (x, y, radius, damage) => {
      this.combat.triggerExplosion(x, y, radius, damage, [...this.enemies, this.activeBoss].filter(Boolean), this.player, this.particles, this.renderer);
    };

    // Update Player & Near Enemies for Auto-Aegis
    this.player._nearEnemies = this.enemies;
    this.player.update(dt, this.input, this.arena, this.particles, this.renderer, this.combat.playerProjectiles, onDetonateDamage);

    // Check Player Death
    if (this.player.isDead) {
      this.triggerGameOver();
      return;
    }

    // Check Arena Pickups (Health Capsules, Relics)
    this.arena.checkPlayerPickups(this.player, this.particles, this.renderer);

    // Update Arena (Barrels, Pickups)
    this.arena.update(dt, this.particles, this.renderer, (x, y, radius, damage) => {
      this.combat.triggerExplosion(x, y, radius, damage, [...this.enemies, ...this.activeBosses].filter(Boolean), this.player, this.particles, this.renderer);
    });

    // Time Break Slowdown factor for Hostiles
    const enemyDt = this.player.timeBreakActive > 0 ? dt * 0.2 : dt;

    // Update Active Bosses
    for (let i = this.activeBosses.length - 1; i >= 0; i--) {
      const boss = this.activeBosses[i];
      if (boss && !boss.isDead) {
        boss.update(enemyDt, this.player, this.arena, this.particles, this.renderer, this.combat.enemyProjectiles);
        if (boss.isDead) {
          this.combat.handleKill(boss, this.player, this.particles, this.renderer);
          this.activeBosses.splice(i, 1);
        }
      } else {
        this.activeBosses.splice(i, 1);
      }
    }

    // Update Enemies
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      enemy.update(enemyDt, this.player, this.arena, this.particles, this.renderer, this.combat.enemyProjectiles);
      if (enemy.isDead) {
        if (this.tutorialActive && enemy === this.firstEnemy) {
          this.enemies.splice(i, 1);
          this.onFirstEnemyDefeated();
          continue;
        }
        this.enemies.splice(i, 1);
      }
    }

    // Update Combat Engine (Collisions, Deflections, Damage, Combos)
    this.combat.update(dt, this.player, this.enemies, this.activeBosses, this.arena, this.particles, this.renderer);

    // Update Particles
    this.particles.update(dt, this.renderer);

    // Update Wave Spawner (only when tutorial is completed)
    if (!this.tutorialActive) {
      this.waves.update(
        dt,
        this.enemies,
        this.activeBosses,
        this.arena,
        this.particles,
        (spawnedEntity) => {
          if (spawnedEntity.type === 'boss' || (spawnedEntity instanceof BaseEnemy && spawnedEntity.type === 'boss')) {
            if (!this.activeBosses.includes(spawnedEntity)) {
              this.activeBosses.push(spawnedEntity);
            }
          } else {
            this.enemies.push(spawnedEntity);
          }
        },
        (waveNum) => this.onWaveCleared(waveNum)
      );
    }

    // Update Camera Target Lerp
    this.renderer.update(dt, this.player.x, this.player.y);

    // Synchronize UI HUD
    this.updateHUD();

    // Clear single-frame input flags
    this.input.endFrame();
  }

  updateHUD() {
    // 1. Health
    const hpFill = document.getElementById('hp-bar');
    const hpVal = document.getElementById('hp-val');
    if (hpFill) hpFill.style.width = `${(this.player.hp / this.player.maxHp) * 100}%`;
    if (hpVal) hpVal.textContent = `${Math.round(this.player.hp)} / ${this.player.maxHp}`;

    // 2. Energy
    const energyFill = document.getElementById('energy-bar');
    const energyVal = document.getElementById('energy-val');
    if (energyFill) energyFill.style.width = `${(this.player.energy / this.player.maxEnergy) * 100}%`;
    if (energyVal) energyVal.textContent = `${Math.round(this.player.energy)} / ${this.player.maxEnergy}`;

    // 3. Score
    const scoreVal = document.getElementById('score-val');
    if (scoreVal) scoreVal.textContent = this.combat.score.toLocaleString();

    // 4. Enemy Count
    const enemyCount = document.getElementById('enemy-count');
    if (enemyCount) enemyCount.textContent = this.enemies.length + this.activeBosses.length;

    // 5. Boss Bar
    const bossHud = document.getElementById('boss-hud');
    const bossHpBar = document.getElementById('boss-hp-bar');
    const bossNameEl = document.getElementById('boss-name');
    if (this.activeBosses.length > 0) {
      if (bossHud) bossHud.classList.remove('boss-hud-hidden');
      if (this.activeBosses.length === 1) {
        const b = this.activeBosses[0];
        if (bossNameEl) bossNameEl.textContent = `⚠️ ${b.name}`;
        if (bossHpBar) bossHpBar.style.width = `${Math.max(0, (b.hp / b.maxHp) * 100)}%`;
      } else {
        let curHp = 0, maxHp = 0;
        for (const b of this.activeBosses) {
          curHp += Math.max(0, b.hp);
          maxHp += b.maxHp;
        }
        if (bossNameEl) bossNameEl.textContent = `⚠️ TRIPLE BOSS CLASH (${this.activeBosses.length} BOSSES ALIVE)`;
        if (bossHpBar) bossHpBar.style.width = `${Math.max(0, (curHp / maxHp) * 100)}%`;
      }
    } else {
      if (bossHud) bossHud.classList.add('boss-hud-hidden');
    }

    // 6. Dash Ready Badge
    const dashBadge = document.getElementById('dash-ready-text');
    if (dashBadge) {
      if (this.player.dashTimer <= 0) {
        dashBadge.classList.add('dash-ready');
        dashBadge.textContent = 'DASH READY';
      } else {
        dashBadge.classList.remove('dash-ready');
        dashBadge.textContent = `${this.player.dashTimer.toFixed(1)}s`;
      }
    }

    // 7. Active Weapon & Ammo HUD
    const weaponTitle = document.getElementById('active-weapon-title');
    const comboBadge = document.getElementById('combo-step-badge');
    const actionText = document.getElementById('katana-action-text');

    if (this.player.currentWeapon) {
      const curW = this.player.currentWeapon;
      if (weaponTitle) weaponTitle.textContent = `✦ ${curW.name}`;

      if (comboBadge) {
        if (curW.type === 'melee') {
          comboBadge.textContent = this.player.comboStep > 0 ? `HIT ${this.player.comboStep} / 3` : 'READY';
        } else {
          comboBadge.textContent = curW.isReloading ? 'RELOADING...' : `AMMO: ${curW.ammo} / ${curW.maxAmmo}`;
        }
      }

      if (actionText) {
        if (curW.type === 'melee') {
          const defStr = this.player.deflectCharges < this.player.maxDeflectCharges 
            ? `DEFLECT: ${this.player.deflectCharges}/${this.player.maxDeflectCharges} (${this.player.deflectRechargeTimer.toFixed(1)}s)` 
            : `DEFLECT: ${this.player.deflectCharges}/${this.player.maxDeflectCharges} READY`;
          actionText.textContent = `L-CLICK: COMBO • R-CLICK: ${defStr}`;
        } else {
          actionText.textContent = 'LEFT CLICK: FIRE • [R]: RELOAD';
        }
      }
    }

    // Synchronize weapon slot highlights
    const slots = document.querySelectorAll('.weapon-slot');
    slots.forEach(slot => {
      const slotNum = parseInt(slot.getAttribute('data-slot'), 10) - 1;
      if (slotNum === this.player.selectedWeaponIndex) {
        slot.classList.add('active-weapon');
      } else {
        slot.classList.remove('active-weapon');
      }
    });

    // 8. Ability HUD Slots [Q, E, R, C]
    this.updateAbilitySlot('q', this.player.voidSlashTimer, this.player.voidSlashCooldown, 30);
    this.updateAbilitySlot('e', this.player.timeBreakTimer, this.player.timeBreakCooldown, 40);
    this.updateAbilitySlot('r', this.player.phantomStepTimer, this.player.phantomStepCooldown, 35);
    this.updateAbilitySlot('c', this.player.aegisShieldTimer, this.player.aegisShieldCooldown, 0);

    const slotC = document.getElementById('ab-slot-c');
    if (slotC) {
      if (this.player.aegisShieldActive > 0) {
        slotC.classList.add('ready');
        const textC = document.getElementById('ab-cd-text-c');
        if (textC) textC.textContent = `${this.player.aegisShieldActive.toFixed(1)}s`;
      }
    }
  }

  updateAbilitySlot(slotKey, timer, maxCooldown, cost) {
    const slot = document.getElementById(`ab-slot-${slotKey}`);
    const overlay = document.getElementById(`ab-cd-${slotKey}`);
    const text = document.getElementById(`ab-cd-text-${slotKey}`);
    if (!slot || !overlay || !text) return;

    if (timer > 0) {
      const pct = (timer / maxCooldown) * 100;
      overlay.style.height = `${pct}%`;
      text.textContent = `${timer.toFixed(1)}s`;
      slot.classList.add('on-cooldown');
      slot.classList.remove('ready', 'low-energy');
    } else {
      overlay.style.height = '0%';
      text.textContent = '';
      slot.classList.remove('on-cooldown');
      if (this.player.energy < cost) {
        slot.classList.add('low-energy');
        slot.classList.remove('ready');
      } else {
        slot.classList.add('ready');
        slot.classList.remove('low-energy');
      }
    }
  }

  render() {
    this.renderer.beginRender();
    this.renderer.renderFloor(this.arena);
    this.arena.draw(this.renderer.ctx);

    // Draw Enemies
    for (const enemy of this.enemies) {
      enemy.draw(this.renderer.ctx);
    }

    // Draw Bosses
    for (const boss of this.activeBosses) {
      if (boss && !boss.isDead) {
        boss.draw(this.renderer.ctx);
      }
    }

    // Draw Player-T & Projectiles
    this.player.draw(this.renderer.ctx);
    this.combat.drawProjectiles(this.renderer.ctx);
    this.particles.draw(this.renderer.ctx);

    this.renderer.endRender();
    this.renderer.renderMinimap(this.player, this.enemies, this.activeBosses, this.arena);
  }

  loop(timestamp) {
    const dt = Math.min((timestamp - this.lastTime) / 1000, 0.05); // max 50ms cap
    this.lastTime = timestamp;

    this.update(dt);
    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }
}

// Export Class & Start Loop
window.Game = Game;

window.addEventListener('DOMContentLoaded', () => {
  if (window.soundEngine) {
    window.soundEngine.init();
  }
  window.game = new Game();
  requestAnimationFrame((t) => window.game.loop(t));
});
