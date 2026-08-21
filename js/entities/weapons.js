/**
 * WEAPONS ARSENAL & PROJECTILE SYSTEM
 * Implements 7 distinct weapon classes with unique ballistics, muzzle flashes, and recoil mechanics.
 */
class Weapon {
  constructor(config) {
    this.id = config.id;
    this.name = config.name;
    this.type = config.type; // 'pistol', 'shotgun', 'rifle', 'minigun', 'railgun', 'launcher', 'melee'
    this.damage = config.damage;
    this.fireRate = config.fireRate; // shots per sec
    this.fireInterval = 1 / config.fireRate;
    this.fireTimer = 0;
    this.maxAmmo = config.maxAmmo;
    this.ammo = config.maxAmmo;
    this.reloadTime = config.reloadTime;
    this.reloadTimer = 0;
    this.isReloading = false;
    this.spread = config.spread || 0.05; // radians
    this.projectileSpeed = config.projectileSpeed || 900;
    this.projectileCount = config.projectileCount || 1;
    this.projectileColor = config.projectileColor || '#00f3ff';
    this.range = config.range || 1200;
    this.pierce = config.pierce || 0;
    this.recoil = config.recoil || 2;
    this.screenShake = config.screenShake || 3;
    this.spoolUp = config.spoolUp || 0; // minigun spool
    this.currentSpool = 0;
    this.isAutomatic = config.isAutomatic !== false;
    this.soundMethod = config.soundMethod;
  }

  update(dt) {
    if (this.fireTimer > 0) this.fireTimer -= dt;

    if (this.isReloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.ammo = this.maxAmmo;
        this.isReloading = false;
      }
    }
  }

  startReload() {
    if (this.isReloading || this.ammo >= this.maxAmmo) return false;
    this.isReloading = true;
    this.reloadTimer = this.reloadTime;
    if (window.soundEngine) window.soundEngine.playReload();
    return true;
  }

  canFire() {
    return !this.isReloading && this.ammo > 0 && this.fireTimer <= 0;
  }

  fire(originX, originY, angle, particles, renderer, projectiles) {
    if (!this.canFire()) {
      if (this.ammo <= 0 && !this.isReloading) {
        this.startReload();
      }
      return false;
    }

    this.fireTimer = this.fireInterval;
    this.ammo--;

    // Play Sound
    if (window.soundEngine && this.soundMethod && window.soundEngine[this.soundMethod]) {
      window.soundEngine[this.soundMethod]();
    }

    // Screen Shake & Recoil
    if (renderer) {
      renderer.triggerShake(this.screenShake);
    }

    // Muzzle Flash & Shell Casings
    const muzzleDist = 28;
    const muzzleX = originX + Math.cos(angle) * muzzleDist;
    const muzzleY = originY + Math.sin(angle) * muzzleDist;

    if (particles) {
      if (this.type !== 'melee') {
        particles.createMuzzleFlash(muzzleX, muzzleY, angle, this.projectileColor, 20);
        particles.createShellCasing(originX, originY, angle);
      }
    }

    // Railgun Hitscan vs Projectile
    if (this.type === 'railgun') {
      const beamDist = 1300;
      const endX = originX + Math.cos(angle) * beamDist;
      const endY = originY + Math.sin(angle) * beamDist;

      if (particles) {
        particles.createLaserBeam(muzzleX, muzzleY, endX, endY, '#00f3ff', 8, 0.35);
        particles.createShockwave(muzzleX, muzzleY, 40, '#00f3ff', 0.2);
      }

      projectiles.push({
        isHitscan: true,
        type: 'railgun',
        x1: muzzleX,
        y1: muzzleY,
        x2: endX,
        y2: endY,
        damage: this.damage,
        isPlayer: true,
        pierce: 99,
        life: 0.1
      });
      return true;
    }

    // Standard & Multi-pellet Projectiles
    for (let i = 0; i < this.projectileCount; i++) {
      const bulletAngle = angle + (Math.random() - 0.5) * this.spread;
      const speed = this.projectileSpeed * (0.95 + Math.random() * 0.1);

      projectiles.push({
        x: muzzleX,
        y: muzzleY,
        vx: Math.cos(bulletAngle) * speed,
        vy: Math.sin(bulletAngle) * speed,
        angle: bulletAngle,
        radius: this.type === 'launcher' ? 8 : 4,
        color: this.projectileColor,
        damage: this.damage,
        type: this.type,
        isPlayer: true,
        pierce: this.pierce,
        hitEntities: new Set(),
        life: this.range / speed,
        isExplosive: this.type === 'launcher',
        blastRadius: this.type === 'launcher' ? 140 : 0
      });
    }

    return true;
  }
}

class WeaponArsenal {
  static createAll() {
    return this.createArsenal();
  }

  static createArsenal() {
    return [
      new Weapon({
        id: 1,
        name: 'PULSE BLASTERS',
        type: 'pistol',
        damage: 28,
        fireRate: 5.5,
        maxAmmo: 24,
        reloadTime: 1.1,
        spread: 0.04,
        projectileSpeed: 1050,
        projectileColor: '#00f3ff',
        recoil: 3,
        screenShake: 2,
        isAutomatic: false,
        soundMethod: 'playPistol'
      }),
      new Weapon({
        id: 2,
        name: 'CELESTIAL SHOTGUN',
        type: 'shotgun',
        damage: 18, // per pellet * 8 = 144 max close range!
        projectileCount: 8,
        fireRate: 1.4,
        maxAmmo: 8,
        reloadTime: 1.8,
        spread: 0.22,
        projectileSpeed: 950,
        range: 650,
        projectileColor: '#ffe600',
        recoil: 9,
        screenShake: 8,
        isAutomatic: false,
        soundMethod: 'playShotgun'
      }),
      new Weapon({
        id: 3,
        name: 'PLASMA RIFLE',
        type: 'rifle',
        damage: 32,
        fireRate: 8.5,
        maxAmmo: 36,
        reloadTime: 1.5,
        spread: 0.06,
        projectileSpeed: 1150,
        projectileColor: '#00ffcc',
        recoil: 3,
        screenShake: 3,
        soundMethod: 'playPlasma'
      }),
      new Weapon({
        id: 4,
        name: 'VORTEX MINIGUN',
        type: 'minigun',
        damage: 22,
        fireRate: 15.0,
        maxAmmo: 120,
        reloadTime: 2.8,
        spread: 0.14,
        projectileSpeed: 1100,
        projectileColor: '#ffaa00',
        recoil: 4,
        screenShake: 4,
        soundMethod: 'playMinigun'
      }),
      new Weapon({
        id: 5,
        name: 'QUANTUM RAILGUN',
        type: 'railgun',
        damage: 240,
        fireRate: 1.1,
        maxAmmo: 5,
        reloadTime: 2.2,
        spread: 0.0,
        projectileColor: '#00f3ff',
        pierce: 10,
        recoil: 14,
        screenShake: 12,
        isAutomatic: false,
        soundMethod: 'playRailgun'
      }),
      new Weapon({
        id: 6,
        name: 'CLUSTER LAUNCHER',
        type: 'launcher',
        damage: 160,
        fireRate: 1.2,
        maxAmmo: 6,
        reloadTime: 2.4,
        spread: 0.08,
        projectileSpeed: 600,
        projectileColor: '#ff0055',
        recoil: 8,
        screenShake: 9,
        isAutomatic: false,
        soundMethod: 'playGrenadeLaunch'
      }),
      new Weapon({
        id: 7,
        name: 'CELESTIAL KATANA',
        type: 'melee',
        damage: 95,
        fireRate: 2.8,
        maxAmmo: 999,
        reloadTime: 0.1,
        spread: 0,
        projectileCount: 0,
        recoil: -8, // lunges forward!
        screenShake: 5,
        soundMethod: 'playKatanaSlash'
      })
    ];
  }
}

window.WeaponArsenal = WeaponArsenal;
