/**
 * SAVE & STATE PERSISTENCE MANAGER
 * Handles browser-local player profile, run saves, career statistics, settings,
 * and intro completion status using localStorage.
 */
class SaveManager {
  constructor() {
    this.profileKey = 'HB_PLAYER_T_PROFILE_V1';
    this.saveKey = 'HB_PLAYER_T_RUN_SAVE_V1';
    this.settingsKey = 'HB_PLAYER_T_SETTINGS_V1';
    this.careerStatsKey = 'HB_PLAYER_T_CAREER_STATS_V1';
  }

  // --- 1. LOCAL PLAYER PROFILE ---
  hasProfile() {
    try {
      const raw = localStorage.getItem(this.profileKey);
      if (!raw) return false;
      const data = JSON.parse(raw);
      return !!(data && data.name && data.name.trim().length > 0);
    } catch (e) {
      console.warn('Error checking profile:', e);
      return false;
    }
  }

  getProfile() {
    try {
      const raw = localStorage.getItem(this.profileKey);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      console.warn('Error getting profile:', e);
      return null;
    }
  }

  saveProfile(name) {
    try {
      const existing = this.getProfile() || {};
      const cleanName = (name && typeof name === 'string' && name.trim().length > 0)
        ? name.trim().toUpperCase()
        : (existing.name || 'PLAYER - T');

      const profile = {
        name: cleanName,
        introCompleted: true,
        createdAt: existing.createdAt || Date.now()
      };
      localStorage.setItem(this.profileKey, JSON.stringify(profile));
      return profile;
    } catch (e) {
      console.error('Failed to save profile:', e);
      return { name: 'PLAYER - T', introCompleted: true, createdAt: Date.now() };
    }
  }

  getCareerStats() {
    try {
      const raw = localStorage.getItem(this.careerStatsKey);
      if (!raw) {
        return {
          bestScore: 0,
          highestWave: 1,
          highestLevel: 1,
          totalKills: 0
        };
      }
      return JSON.parse(raw);
    } catch (e) {
      return { bestScore: 0, highestWave: 1, highestLevel: 1, totalKills: 0 };
    }
  }

  updateCareerStats(runData) {
    try {
      const stats = this.getCareerStats();
      if (runData.score && runData.score > stats.bestScore) stats.bestScore = runData.score;
      if (runData.wave && runData.wave > stats.highestWave) stats.highestWave = runData.wave;
      if (runData.level && runData.level > stats.highestLevel) stats.highestLevel = runData.level;
      if (runData.kills) stats.totalKills = (stats.totalKills || 0) + runData.kills;
      localStorage.setItem(this.careerStatsKey, JSON.stringify(stats));
    } catch (e) {
      console.warn('Failed to update career stats:', e);
    }
  }

  getProfileDisplayStats() {
    const profile = this.getProfile() || { name: 'PLAYER - T' };
    const currentRun = this.loadRun();
    const career = this.getCareerStats();

    const level = currentRun ? currentRun.level : Math.max(1, career.highestLevel);
    const wave = currentRun ? currentRun.wave : Math.max(1, career.highestWave);
    const bestScore = Math.max(currentRun ? currentRun.score : 0, career.bestScore || 0);

    return {
      name: profile.name || 'PLAYER - T',
      level: level < 10 ? `0${level}` : `${level}`,
      wave: wave < 10 ? `0${wave}` : `${wave}`,
      bestScore: bestScore.toLocaleString(),
      weaponsCount: 7,
      maxWeapons: 7,
      abilitiesCount: 3,
      maxAbilities: 4
    };
  }

  // --- 2. SETTINGS ---
  getDefaultSettings() {
    return {
      masterAudio: true,
      masterVolume: 0.8,
      sfxVolume: 0.7,
      bgmVolume: 0.35,
      screenShake: true,
      showDamageNumbers: true
    };
  }

  loadSettings() {
    try {
      const raw = localStorage.getItem(this.settingsKey);
      if (!raw) return this.getDefaultSettings();
      const parsed = JSON.parse(raw);
      return Object.assign(this.getDefaultSettings(), parsed);
    } catch (e) {
      return this.getDefaultSettings();
    }
  }

  saveSettings(settings) {
    try {
      const merged = Object.assign(this.loadSettings(), settings);
      localStorage.setItem(this.settingsKey, JSON.stringify(merged));
      return true;
    } catch (e) {
      console.warn('Failed to save settings:', e);
      return false;
    }
  }

  // --- 3. RUN DATA & INTRO PROGRESSION ---
  getDefaultRunData() {
    return {
      version: 1,
      hasActiveRun: true,
      introCompleted: true,
      storyTutorialCompleted: true,
      level: 1,
      xp: 0,
      xpToNext: 100,
      wave: 1,
      score: 0,
      nanites: 0,
      kills: 0,
      maxCombo: 1.0,
      playerHp: 100,
      playerMaxHp: 100,
      playerShield: 100,
      playerMaxShield: 100,
      playerEnergy: 100,
      currentWeaponIndex: 6,
      abilities: {
        dashUnlocked: true,
        deflectUnlocked: true,
        voidSlashReady: true,
        timeBreakReady: true,
        phantomStepReady: true
      },
      upgrades: [],
      lastSaved: Date.now()
    };
  }

  hasSave() {
    try {
      const raw = localStorage.getItem(this.saveKey);
      if (!raw) return false;
      const data = JSON.parse(raw);
      if (!data) return false;
      return !!(data && (data.wave > 1 || (data.score && data.score > 0) || (data.kills && data.kills > 0)));
    } catch (e) {
      return false;
    }
  }

  loadRun() {
    try {
      const raw = localStorage.getItem(this.saveKey);
      if (!raw) return this.getDefaultRunData();
      const data = JSON.parse(raw);
      if (!data) return this.getDefaultRunData();
      return Object.assign(this.getDefaultRunData(), data);
    } catch (e) {
      return this.getDefaultRunData();
    }
  }

  saveRun(gameState) {
    try {
      if (!gameState) return;
      const existing = this.loadRun() || this.getDefaultRunData();
      const introDone = gameState.introCompleted !== undefined ? gameState.introCompleted : (existing.introCompleted || this.isIntroCompleted());
      
      const runData = {
        version: 1,
        hasActiveRun: gameState.hasActiveRun !== undefined ? gameState.hasActiveRun : true,
        introCompleted: introDone,
        storyTutorialCompleted: gameState.storyTutorialCompleted !== undefined ? gameState.storyTutorialCompleted : (existing.storyTutorialCompleted || false),
        level: gameState.level || existing.level || 1,
        xp: gameState.xp || existing.xp || 0,
        xpToNext: gameState.xpToNext || existing.xpToNext || 100,
        wave: gameState.wave || existing.wave || 1,
        score: gameState.score !== undefined ? gameState.score : (existing.score || 0),
        nanites: gameState.nanites !== undefined ? gameState.nanites : (existing.nanites || 0),
        kills: gameState.kills !== undefined ? gameState.kills : (existing.kills || 0),
        maxCombo: gameState.maxCombo !== undefined ? gameState.maxCombo : (existing.maxCombo || 1.0),
        playerHp: gameState.playerHp !== undefined ? gameState.playerHp : (existing.playerHp || 150),
        playerMaxHp: gameState.playerMaxHp || existing.playerMaxHp || 150,
        playerShield: gameState.playerShield !== undefined ? gameState.playerShield : (existing.playerShield || 125),
        playerMaxShield: gameState.playerMaxShield || existing.playerMaxShield || 125,
        playerEnergy: gameState.playerEnergy !== undefined ? gameState.playerEnergy : (existing.playerEnergy || 100),
        currentWeaponIndex: gameState.currentWeaponIndex !== undefined ? gameState.currentWeaponIndex : (existing.currentWeaponIndex || 6),
        abilities: gameState.abilities || existing.abilities || {
          dashUnlocked: true,
          deflectUnlocked: true,
          voidSlashReady: true,
          timeBreakReady: true,
          phantomStepReady: true
        },
        upgrades: Array.isArray(gameState.upgrades) ? gameState.upgrades : (existing.upgrades || []),
        lastSaved: Date.now()
      };

      localStorage.setItem(this.saveKey, JSON.stringify(runData));
      this.updateCareerStats(runData);

      // Ensure profile also remembers that intro was completed permanently
      if (introDone) {
        const profile = this.getProfile();
        if (profile && !profile.introCompleted) {
          profile.introCompleted = true;
          localStorage.setItem(this.profileKey, JSON.stringify(profile));
        }
      }

      return true;
    } catch (e) {
      console.error('Failed to save run data:', e);
      return false;
    }
  }

  setIntroCompleted(completed = true) {
    try {
      const profile = this.getProfile() || { name: 'PLAYER - T', createdAt: Date.now() };
      profile.introCompleted = !!completed;
      localStorage.setItem(this.profileKey, JSON.stringify(profile));

      let data = this.loadRun() || this.getDefaultRunData();
      data.introCompleted = !!completed;
      data.lastSaved = Date.now();
      localStorage.setItem(this.saveKey, JSON.stringify(data));
    } catch (e) {
      console.warn('Failed to set intro completed:', e);
    }
  }

  isIntroCompleted() {
    try {
      const profile = this.getProfile();
      if (profile && profile.introCompleted) return true;
      const data = this.loadRun();
      if (data && data.introCompleted) return true;
      return false;
    } catch (e) {
      return false;
    }
  }

  clearRun() {
    try {
      const introDone = this.isIntroCompleted();
      const defaultRun = this.getDefaultRunData();
      defaultRun.introCompleted = introDone;
      defaultRun.storyTutorialCompleted = true; // don't repeat tutorial after death/restart
      defaultRun.hasActiveRun = false;
      localStorage.setItem(this.saveKey, JSON.stringify(defaultRun));
    } catch (e) {
      console.warn('Failed to clear run data:', e);
    }
  }
}

window.SaveManager = SaveManager;
window.saveManager = new SaveManager();
