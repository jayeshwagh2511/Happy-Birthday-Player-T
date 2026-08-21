/**
 * WAVE DIRECTOR & SPAWNER (MULTI-BOSS ROSTER & SCALED THREATS)
 * Boss encounters:
 * - Wave 3: CRIMSON RONIN (Dual-blade samurai boss)
 * - Wave 6: CHRONOS ARBITER (Time goliath boss)
 * - Wave 9/10: ASTRAL SOVEREIGN TITAN (Supreme celestial god-emperor)
 */
class WaveManager {
  constructor() {
    this.currentWave = 1;
    this.waveInProgress = false;
    this.enemiesToSpawn = [];
    this.spawnTimer = 0;
    this.spawnInterval = 0.35;
    this.isBossWave = false;
  }

  startWave(waveNum, arena) {
    this.currentWave = waveNum;
    this.waveInProgress = true;
    this.isBossWave = (waveNum === 3 || waveNum === 6 || waveNum === 9 || waveNum === 10 || (waveNum > 10 && waveNum % 3 === 0));
    this.enemiesToSpawn = [];
    this.spawnTimer = 0;

    // Update UI
    const waveNumEl = document.getElementById('wave-num');
    if (waveNumEl) {
      waveNumEl.textContent = waveNum < 10 ? `0${waveNum}` : `${waveNum}`;
    }

    const bossHud = document.getElementById('boss-hud');
    const bossTitle = document.getElementById('boss-name');

    if (this.isBossWave) {
      if (bossHud) bossHud.classList.remove('boss-hud-hidden');
      const bossName = waveNum === 3 
        ? 'CRIMSON RONIN' 
        : (waveNum === 6 
          ? 'CHRONOS ARBITER' 
          : (waveNum === 9 
            ? 'ASTRAL SOVEREIGN TITAN' 
            : 'TRIPLE BOSS CLASH: RONIN • CHRONOS • TITAN'));
      if (bossTitle) bossTitle.textContent = `⚠️ ${bossName}`;
      this.showNotification(`⚠️ BOSS DUEL: ${bossName} AWAKENED! ⚠️`);
      if (window.soundEngine && typeof window.soundEngine.playExplosion === 'function') {
        window.soundEngine.playExplosion();
      }
    } else {
      if (bossHud) bossHud.classList.add('boss-hud-hidden');
      this.showNotification(`✦ WAVE ${waveNum} COMMENCED ✦`);
    }

    // Health Capsule Drop Every 3 Waves (and Wave 1)
    if (waveNum === 1 || waveNum % 3 === 0) {
      if (arena && typeof arena.spawnHealthCapsules === 'function') {
        const count = 2 + Math.floor(waveNum / 3);
        arena.spawnHealthCapsules(count);
      }
    }

    this.buildWaveRoster(waveNum, arena);
  }

  buildWaveRoster(waveNum, arena) {
    this.enemiesToSpawn = [];
    this.spawnInterval = Math.max(0.35, 0.7 - waveNum * 0.04);

    if (this.isBossWave) {
      if (waveNum === 3) {
        this.enemiesToSpawn.push({ type: 'boss_ronin', x: 0, y: -240, bossHp: 1800 });
      } else if (waveNum === 6) {
        this.enemiesToSpawn.push({ type: 'boss_chronos', x: 0, y: -240, bossHp: 3000 });
      } else if (waveNum === 9) {
        this.enemiesToSpawn.push({ type: 'boss_titan', x: 0, y: -240, bossHp: 4800 });
      } else {
        // Wave 10 and Endless Mode Past Wave 10: ALL 3 BOSSES COME TO FIGHT TOGETHER!
        const scale = 1 + (waveNum - 10) * 0.12;
        this.enemiesToSpawn.push({ type: 'boss_ronin', x: -280, y: -200, bossHp: Math.round(2000 * scale) });
        this.enemiesToSpawn.push({ type: 'boss_chronos', x: 280, y: -200, bossHp: Math.round(3200 * scale) });
        this.enemiesToSpawn.push({ type: 'boss_titan', x: 0, y: -260, bossHp: Math.round(5200 * scale) });
      }

      // Supporting elite minions on boss waves
      const minions = waveNum === 3 ? 2 : Math.min(6, 2 + Math.floor(waveNum * 0.4));
      for (let i = 0; i < minions; i++) {
        this.enemiesToSpawn.push({
          type: i % 2 === 0 ? 'swarmer' : 'gunner',
          ...this.getRandomSpawnPoint(arena)
        });
      }
      return;
    }

    // Escalating wave composition (Smooth, rewarding progression)
    const swarmers = Math.min(20, 4 + waveNum * 2);
    const gunners = waveNum >= 2 ? Math.max(2, Math.floor((waveNum - 1) * 1.5)) : 0;
    const shieldeds = waveNum >= 4 ? Math.max(1, Math.floor((waveNum - 3) * 1.0)) : 0;
    const stalkers = waveNum >= 5 ? Math.max(1, Math.floor((waveNum - 4) * 0.9)) : 0;

    for (let i = 0; i < swarmers; i++) {
      this.enemiesToSpawn.push({ type: 'swarmer', ...this.getRandomSpawnPoint(arena) });
    }
    for (let i = 0; i < gunners; i++) {
      this.enemiesToSpawn.push({ type: 'gunner', ...this.getRandomSpawnPoint(arena) });
    }
    for (let i = 0; i < shieldeds; i++) {
      this.enemiesToSpawn.push({ type: 'shielded', ...this.getRandomSpawnPoint(arena) });
    }
    for (let i = 0; i < stalkers; i++) {
      this.enemiesToSpawn.push({ type: 'stalker', ...this.getRandomSpawnPoint(arena) });
    }

    // Shuffle spawn queue
    this.enemiesToSpawn.sort(() => 0.5 - Math.random());
  }

  getRandomSpawnPoint(arena) {
    const margin = 80;
    const side = Math.floor(Math.random() * 4);
    let x = 0, y = 0;

    if (side === 0) { // Top
      x = arena.bounds.minX + margin + Math.random() * (arena.bounds.maxX - arena.bounds.minX - margin * 2);
      y = arena.bounds.minY + margin;
    } else if (side === 1) { // Bottom
      x = arena.bounds.minX + margin + Math.random() * (arena.bounds.maxX - arena.bounds.minX - margin * 2);
      y = arena.bounds.maxY - margin;
    } else if (side === 2) { // Left
      x = arena.bounds.minX + margin;
      y = arena.bounds.minY + margin + Math.random() * (arena.bounds.maxY - arena.bounds.minY - margin * 2);
    } else { // Right
      x = arena.bounds.maxX - margin;
      y = arena.bounds.minY + margin + Math.random() * (arena.bounds.maxY - arena.bounds.minY - margin * 2);
    }
    return { x, y };
  }

  update(dt, enemies, activeBoss, arena, particles, onSpawnEnemy, onWaveComplete) {
    if (!this.waveInProgress) return;

    // Process Spawning Queue
    if (this.enemiesToSpawn.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const item = this.enemiesToSpawn.shift();
        let entity = null;

        if (item.type === 'boss_ronin' || (item.type === 'boss' && this.currentWave === 3)) {
          entity = new CrimsonRoninBoss(item.x, item.y, item.bossHp || 1600);
        } else if (item.type === 'boss_chronos' || (item.type === 'boss' && this.currentWave === 6)) {
          entity = new ChronosArbiterBoss(item.x, item.y, item.bossHp || 2800);
        } else if (item.type === 'boss_titan' || item.type === 'boss') {
          entity = new TitanBoss(item.x, item.y, item.bossHp || 4200);
        } else if (item.type === 'swarmer') {
          entity = new SwarmerHound(item.x, item.y);
          entity.maxHp += Math.min(120, (this.currentWave - 1) * 15);
          entity.speed += Math.min(75, (this.currentWave - 1) * 9);
          entity.hp = entity.maxHp;
        } else if (item.type === 'gunner') {
          entity = new TacticalGunner(item.x, item.y);
          entity.maxHp += Math.min(160, (this.currentWave - 1) * 18);
          entity.speed += Math.min(60, (this.currentWave - 1) * 7);
          entity.hp = entity.maxHp;
        } else if (item.type === 'shielded') {
          entity = new ShieldedSentinel(item.x, item.y);
          entity.maxHp += Math.min(220, (this.currentWave - 1) * 25);
          entity.speed += Math.min(45, (this.currentWave - 1) * 5);
          entity.hp = entity.maxHp;
        } else if (item.type === 'stalker') {
          entity = new PhaseStalker(item.x, item.y);
          entity.maxHp += Math.min(180, (this.currentWave - 1) * 20);
          entity.speed += Math.min(65, (this.currentWave - 1) * 8);
          entity.hp = entity.maxHp;
        }

        if (entity) {
          if (particles && (item.type.startsWith('boss') || item.type === 'boss')) {
            particles.createShockwave(item.x, item.y, 200, '#e5c97b', 0.5, 6);
          }
          onSpawnEnemy(entity);
        }

        this.spawnTimer = this.spawnInterval;
      }
    }

    // Check Wave Completion
    const isBossDefeated = Array.isArray(activeBoss)
      ? activeBoss.every(b => !b || b.isDead)
      : (!activeBoss || activeBoss.isDead);

    if (this.enemiesToSpawn.length === 0 && enemies.length === 0 && isBossDefeated) {
      this.waveInProgress = false;
      this.showNotification(`✦ WAVE ${this.currentWave} CLEARED! ✦`);
      if (window.soundEngine && typeof window.soundEngine.playWaveComplete === 'function') {
        window.soundEngine.playWaveComplete();
      }
      setTimeout(() => {
        if (onWaveComplete) {
          onWaveComplete(this.currentWave);
        }
      }, 1200);
    }
  }

  showNotification(text) {
    const banner = document.getElementById('notification-banner');
    const bannerText = document.getElementById('notification-text');
    if (!banner || !bannerText) return;

    bannerText.textContent = text;
    banner.classList.remove('notification-hidden');

    clearTimeout(this.notificationTimer);
    this.notificationTimer = setTimeout(() => {
      banner.classList.add('notification-hidden');
    }, 2800);
  }
}

window.WaveManager = WaveManager;
