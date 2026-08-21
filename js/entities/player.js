/**
 * PLAYER-T ENTITY & KATANA COMBAT SYSTEM (PHASE 3: PLAYER ABILITIES)
 * Anime/manga protagonist with 3-hit combo, heavy whirl, dash,
 * and 3 Special Abilities: [Q] Void Slash, [E] Time Break, [R] Phantom Step.
 */
class Player {
  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = 18;
    this.speed = 300;
    this.angle = 0; // facing direction (mouse aim)

    // Health & Shields
    this.maxHp = 150;
    this.hp = 150;
    this.maxShield = 125;
    this.shield = 125;
    this.shieldRegenRate = 35; // per sec
    this.shieldRegenDelay = 1.8;
    this.shieldTimer = 0;
    this.isDead = false;

    // Energy / Stamina
    this.maxEnergy = 100;
    this.energy = 100;
    this.energyRegenRate = 50; // per sec

    // Dash / Dodge-Roll Mechanics
    this.dashCooldown = 1.0;
    this.dashTimer = 0;
    this.isDashing = false;
    this.dashDuration = 0.18;
    this.dashTimeLeft = 0;
    this.dashSpeed = 780;
    this.dashAngle = 0;
    this.iFrames = 0; // Invulnerability frames

    // Katana 3-Hit Combo & Heavy Attack System
    this.isAttacking = false;
    this.attackType = 'none'; // 'light1', 'light2', 'finisher', 'heavy'
    this.attackTimer = 0;
    this.attackDuration = 0.18;
    this.comboStep = 0; // 0=ready, 1=hit1, 2=hit2, 3=finisher
    this.comboResetTimer = 0;
    this.comboMaxWindow = 1.1; // seconds to chain next strike

    // Active Attack Attributes
    this.currentReach = 80;
    this.currentArc = Math.PI * 0.7;
    this.currentDamage = 90;
    this.currentKnockback = 200;
    this.slashProgress = 0;
    this.hasHitThisSwing = new Set();

    // Deflect / Heavy Spin Charges (Limit to 3 hits per 12 sec)
    this.maxDeflectCharges = 3;
    this.deflectCharges = 3;
    this.deflectRechargeTimer = 4.0; // 4s per charge

    // --- PHASE 3 ABILITY ARSENAL ---
    // [Q] Void Slash
    this.voidSlashCooldown = 3.5;
    this.voidSlashTimer = 0;
    this.voidSlashCost = 25;

    // [E] Time Break
    this.timeBreakCooldown = 10.0;
    this.timeBreakTimer = 0;
    this.timeBreakActive = 0;
    this.timeBreakDuration = 3.5;
    this.timeBreakCost = 35;

    // [R] Phantom Step
    this.phantomStepCooldown = 7.0;
    this.phantomStepTimer = 0;
    this.phantomStepCost = 30;
    this.phantomClones = [];

    // [C] Aegis Protection Shield (Invulnerable barrier & auto-triggers when surrounded)
    this.aegisShieldCooldown = 14.0;
    this.aegisShieldTimer = 0;
    this.aegisShieldDuration = 4.0;
    this.aegisShieldActive = 0;
    this.aegisShieldRadius = 45;

    // Procedural Animation Variables
    this.walkCycle = 0;
    this.scarfWave = 0;
    this.hairSway = 0;

    // Upgrades Modifiers
    this.perks = {
      chainLightning: 0,
      vampire: 0,
      hasDrone: false,
      droneAngle: 0,
      droneFireTimer: 0,
      damageMultiplier: 1.0,
      speedMultiplier: 1.0,
      critChance: 0.18,
      critDamage: 2.2,
      dashCooldownReduction: 0,
      abilityCooldownReduction: 0,
      voidConvergence: false,
      chronosDominion: false,
      phantomVortex: false,
      astralResonance: false
    };

    // Full Weapon Arsenal (7 Weapon Types)
    this.weapons = WeaponArsenal.createAll();
    this.selectedWeaponIndex = 6; // Default to Celestial Katana (Slot 7)
  }

  get currentWeapon() {
    return this.weapons[this.selectedWeaponIndex] || this.weapons[6];
  }

  get currentWeaponIndex() {
    return this.selectedWeaponIndex;
  }

  selectWeapon(idx) {
    if (idx >= 0 && idx < this.weapons.length) {
      this.selectedWeaponIndex = idx;
      if (window.soundEngine) {
        if (this.currentWeapon.type === 'melee') {
          window.soundEngine.playKatanaLight1();
        } else {
          window.soundEngine.playReload();
        }
      }
    }
  }

  takeDamage(amount, particles, renderer) {
    if (this.iFrames > 0 || this.isDead) return false;

    this.shieldTimer = this.shieldRegenDelay;

    if (this.shield > 0) {
      if (window.soundEngine) window.soundEngine.playHitShield();
      if (this.shield >= amount) {
        this.shield -= amount;
        amount = 0;
      } else {
        amount -= this.shield;
        this.shield = 0;
      }
    }

    if (amount > 0) {
      this.hp -= amount;
      if (window.soundEngine) window.soundEngine.playHitFlesh();
      if (particles) {
        particles.createBloodSplatter(this.x, this.y, 8, '#b84a5a');
      }
      if (renderer) {
        renderer.triggerShake(5);
      }

      const flashEl = document.getElementById('hit-flash-overlay');
      if (flashEl) {
        flashEl.classList.add('flashing');
        setTimeout(() => flashEl.classList.remove('flashing'), 100);
      }
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.isDead = true;
    }
    return true;
  }

  heal(hpAmt, shieldAmt = 0) {
    this.hp = Math.min(this.maxHp, this.hp + hpAmt);
    this.shield = Math.min(this.maxShield, this.shield + shieldAmt);
  }

  triggerDash(particles) {
    const cd = this.dashCooldown * (1 - this.perks.dashCooldownReduction);
    if (this.dashTimer > 0 || this.isDead) return false;

    this.isDashing = true;
    this.dashTimer = cd;
    this.dashTimeLeft = this.dashDuration;
    this.iFrames = this.dashDuration + 0.08;

    if (Math.hypot(this.vx, this.vy) > 20) {
      this.dashAngle = Math.atan2(this.vy, this.vx);
    } else {
      this.dashAngle = this.angle;
    }

    if (window.soundEngine) window.soundEngine.playDash();
    if (particles) {
      particles.createShockwave(this.x, this.y, 40, '#D9C1A7', 0.2, 2);
    }
    return true;
  }

  // --- 3-HIT LIGHT KATANA COMBO ---
  triggerComboAttack(particles, renderer) {
    if (this.isAttacking || this.isDashing || this.isDead) return false;

    if (this.comboResetTimer > 0) {
      this.comboStep = (this.comboStep % 3) + 1;
    } else {
      this.comboStep = 1;
    }

    this.isAttacking = true;
    this.comboResetTimer = this.comboMaxWindow;
    this.hasHitThisSwing = new Set();

    let forwardLunge = 0;

    if (this.comboStep === 1) {
      this.attackType = 'light1';
      this.attackDuration = 0.18;
      this.currentReach = 78;
      this.currentArc = Math.PI * 0.75;
      this.currentDamage = 70;
      this.currentKnockback = 160;
      forwardLunge = 220;
      if (window.soundEngine) window.soundEngine.playKatanaLight1();
    } else if (this.comboStep === 2) {
      this.attackType = 'light2';
      this.attackDuration = 0.18;
      this.currentReach = 88;
      this.currentArc = Math.PI * 0.85;
      this.currentDamage = 95;
      this.currentKnockback = 200;
      forwardLunge = 260;
      if (window.soundEngine) window.soundEngine.playKatanaLight2();
    } else {
      this.attackType = 'finisher';
      this.attackDuration = 0.26;
      this.currentReach = 105;
      this.currentArc = Math.PI * 0.95;
      this.currentDamage = 160;
      this.currentKnockback = 360;
      forwardLunge = 420;
      if (window.soundEngine) window.soundEngine.playKatanaFinisher();
      if (renderer) renderer.triggerShake(3);
    }

    this.attackTimer = this.attackDuration;

    this.vx += Math.cos(this.angle) * forwardLunge;
    this.vy += Math.sin(this.angle) * forwardLunge;

    if (particles) {
      const trailColor = this.comboStep === 1 ? '#D9C1A7' : (this.comboStep === 2 ? '#b8a9c9' : '#e5c97b');
      particles.createGhostTrail(this.x, this.y, this.angle, trailColor);
    }

    return true;
  }

  // --- HEAVY / SPECIAL 360 WHIRL ATTACK & DEFLECT ---
  triggerHeavyAttack(particles, renderer) {
    if (this.isAttacking || this.isDashing || this.isDead) return false;
    
    // Check Deflect Charges (Limit to 3 per 15s)
    if (this.deflectCharges <= 0) {
      if (renderer) {
        renderer.addDamageText(`DEFLECT RECHARGING (${this.deflectRechargeTimer.toFixed(1)}s)`, this.x, this.y - 30, false, '#b84a5a');
      }
      return false;
    }

    const energyCost = 20;
    if (this.energy < energyCost) return false;

    this.energy -= energyCost;
    this.deflectCharges -= 1;
    if (this.deflectRechargeTimer <= 0) {
      this.deflectRechargeTimer = 5.0;
    }

    this.isAttacking = true;
    this.attackType = 'heavy';
    this.attackDuration = 0.32;
    this.attackTimer = this.attackDuration;
    this.currentReach = 110;
    this.currentArc = Math.PI * 2.0;
    this.currentDamage = 160;
    this.currentKnockback = 360;
    this.hasHitThisSwing = new Set();
    this.comboResetTimer = this.comboMaxWindow;

    this.vx += Math.cos(this.angle) * 300;
    this.vy += Math.sin(this.angle) * 300;

    if (window.soundEngine) window.soundEngine.playKatanaHeavy();
    if (particles) {
      particles.createShockwave(this.x, this.y, this.currentReach, '#e5c97b', 0.25, 3);
      particles.createGhostTrail(this.x, this.y, this.angle, '#f5ebe0');
    }
    if (renderer) renderer.triggerShake(4);

    return true;
  }

  // --- [Q] VOID SLASH ABILITY ---
  castVoidSlash(input, particles, renderer, projectiles) {
    if (this.isDead || this.voidSlashTimer > 0) return false;
    const cd = this.voidSlashCooldown * (1 - this.perks.abilityCooldownReduction);
    const cost = Math.round(this.voidSlashCost * (this.perks.astralResonance ? 0.8 : 1.0));
    if (this.energy < cost) return false;

    this.energy -= cost;
    this.voidSlashTimer = cd;

    if (window.soundEngine) window.soundEngine.playVoidSlash();
    if (renderer) renderer.triggerShake(3);

    const aimAngle = this.angle;
    const waveSpeed = 1250;
    const waveDamage = (this.perks.voidConvergence ? 210 : 180) * this.perks.damageMultiplier;

    const spawnWave = (angleOffset = 0) => {
      const a = aimAngle + angleOffset;
      projectiles.push({
        isVoidSlash: true,
        x: this.x + Math.cos(a) * 28,
        y: this.y + Math.sin(a) * 28,
        vx: Math.cos(a) * waveSpeed,
        vy: Math.sin(a) * waveSpeed,
        angle: a,
        radius: 24,
        color: '#b8a9c9',
        damage: waveDamage,
        isPlayer: true,
        pierce: 99, // Pierces through all hostiles
        hitEntities: new Set(),
        life: 0.85
      });
      if (particles) {
        particles.createShockwave(this.x, this.y, 45, '#b8a9c9', 0.2, 3);
      }
    };

    if (this.perks.voidConvergence) {
      spawnWave(-0.22);
      spawnWave(0);
      spawnWave(0.22);
    } else {
      spawnWave(0);
    }

    return true;
  }

  // --- [E] TIME BREAK ABILITY ---
  castTimeBreak(particles, renderer) {
    if (this.isDead || this.timeBreakTimer > 0) return false;
    const cd = this.timeBreakCooldown * (1 - this.perks.abilityCooldownReduction);
    const cost = Math.round(this.timeBreakCost * (this.perks.astralResonance ? 0.8 : 1.0));
    if (this.energy < cost) return false;

    this.energy -= cost;
    this.timeBreakTimer = cd;
    const dur = this.timeBreakDuration + (this.perks.chronosDominion ? 1.5 : 0);
    this.timeBreakActive = dur;

    if (this.perks.chronosDominion) {
      this.heal(30, 15);
    }

    if (window.soundEngine) window.soundEngine.playTimeBreak();
    if (particles) {
      particles.createChronosRing(this.x, this.y, 380, 0.7);
    }
    if (renderer) renderer.triggerShake(4);

    return true;
  }

  // --- [R] PHANTOM STEP ABILITY ---
  castPhantomStep(input, arena, particles, renderer, onDetonateDamage) {
    if (this.isDead || this.phantomStepTimer > 0) return false;
    const cd = this.phantomStepCooldown * (1 - this.perks.abilityCooldownReduction);
    const cost = Math.round(this.phantomStepCost * (this.perks.astralResonance ? 0.8 : 1.0));
    if (this.energy < cost) return false;

    this.energy -= cost;
    this.phantomStepTimer = cd;
    this.dashTimer = 0; // Immediate dash reset
    this.iFrames = 0.45; // Invulnerability window

    const originX = this.x;
    const originY = this.y;

    const dx = input.mouse.worldX - this.x;
    const dy = input.mouse.worldY - this.y;
    const dist = Math.hypot(dx, dy);
    const maxRange = 380;
    const targetDist = Math.min(dist, maxRange);
    const targetAngle = Math.atan2(dy, dx);

    const destX = this.x + Math.cos(targetAngle) * targetDist;
    const destY = this.y + Math.sin(targetAngle) * targetDist;

    // Leave phantom clone at departure
    this.phantomClones.push({
      x: originX,
      y: originY,
      angle: this.angle,
      timer: 0.5,
      damage: 140 * this.perks.damageMultiplier,
      radius: 95
    });

    if (particles) {
      particles.createPhantomBlink(originX, originY);
    }

    // Teleport and resolve collision
    this.x = destX;
    this.y = destY;
    arena.resolveEntityMovement(this, this.radius);

    if (particles) {
      particles.createPhantomBlink(this.x, this.y);
    }

    if (this.perks.phantomVortex && onDetonateDamage) {
      onDetonateDamage(originX, originY, 80, 120);
      onDetonateDamage(this.x, this.y, 80, 120);
    }

    if (window.soundEngine) window.soundEngine.playPhantomStep();
    if (renderer) renderer.triggerShake(4);

    return true;
  }

  // --- [C] AEGIS PROTECTION SHIELD ABILITY ---
  castAegisShield(particles, renderer, enemies = [], isAuto = false) {
    if (this.isDead || this.aegisShieldTimer > 0) return false;
    const cd = this.aegisShieldCooldown * (1 - this.perks.abilityCooldownReduction);

    this.aegisShieldActive = this.aegisShieldDuration;
    this.aegisShieldTimer = cd;
    this.iFrames = this.aegisShieldDuration;

    // Burst repulsive shockwave
    if (particles) {
      particles.createShockwave(this.x, this.y, 190, '#e5c97b', 0.5, 6);
      particles.createSparks(this.x, this.y, 35, '#7ea172', 320);
      particles.createSparks(this.x, this.y, 25, '#D9C1A7', 280);
    }
    if (renderer) {
      renderer.triggerShake(8);
      renderer.addDamageText(isAuto ? 'EMERGENCY AEGIS SHIELD!' : 'AEGIS SHIELD ACTIVATED!', this.x, this.y - 35, true, '#e5c97b');
    }
    if (window.soundEngine) {
      window.soundEngine.playHitShield();
    }

    // Repel and damage surrounding enemies
    if (Array.isArray(enemies)) {
      for (const e of enemies) {
        if (!e || e.isDead) continue;
        const dx = e.x - this.x;
        const dy = e.y - this.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 190) {
          const knockAngle = Math.atan2(dy, dx);
          e.takeDamage(60 * this.perks.damageMultiplier, knockAngle, 450, particles, renderer);
        }
      }
    }

    return true;
  }

  update(dt, input, arena, particles, renderer, projectiles, onDetonateDamage) {
    if (this.isDead) return;

    // 1. Aim Torso towards Mouse World Coords
    this.angle = Math.atan2(input.mouse.worldY - this.y, input.mouse.worldX - this.x);

    // 2. Dash & Deflect Cooldowns & Processing
    if (this.dashTimer > 0) this.dashTimer -= dt;
    if (this.iFrames > 0) this.iFrames -= dt;

    // Deflect Charge Recharge (3 hits per 15s -> 1 charge every 5s)
    if (this.deflectCharges < this.maxDeflectCharges) {
      this.deflectRechargeTimer -= dt;
      while (this.deflectRechargeTimer <= 0 && this.deflectCharges < this.maxDeflectCharges) {
        this.deflectCharges += 1;
        if (this.deflectCharges < this.maxDeflectCharges) {
          this.deflectRechargeTimer += 5.0;
        } else {
          this.deflectRechargeTimer = 0;
        }
        if (particles) {
          particles.createSparks(this.x, this.y, 6, '#e5c97b', 140);
        }
      }
    }

    // 3. Ability Cooldown Timers & Active Durations
    if (this.voidSlashTimer > 0) this.voidSlashTimer -= dt;
    if (this.timeBreakTimer > 0) this.timeBreakTimer -= dt;
    if (this.timeBreakActive > 0) this.timeBreakActive -= dt;
    if (this.phantomStepTimer > 0) this.phantomStepTimer -= dt;
    if (this.aegisShieldTimer > 0) this.aegisShieldTimer -= dt;
    if (this.aegisShieldActive > 0) {
      this.aegisShieldActive -= dt;
      this.iFrames = Math.max(this.iFrames, 0.2); // Full invulnerability during active shield
    }

    // 4. Update Phantom Clones (Detonate on timer expiry)
    for (let i = this.phantomClones.length - 1; i >= 0; i--) {
      const clone = this.phantomClones[i];
      clone.timer -= dt;
      if (clone.timer <= 0) {
        if (particles) {
          particles.createShockwave(clone.x, clone.y, clone.radius, '#b8a9c9', 0.35, 4);
          particles.createSparks(clone.x, clone.y, 22, '#e5c97b', 300);
        }
        if (renderer) renderer.triggerShake(4);
        if (window.soundEngine) window.soundEngine.playPhantomDetonate();
        if (onDetonateDamage) {
          onDetonateDamage(clone.x, clone.y, clone.radius, clone.damage);
        }
        this.phantomClones.splice(i, 1);
      }
    }

    if (this.isDashing) {
      this.dashTimeLeft -= dt;
      this.vx = Math.cos(this.dashAngle) * this.dashSpeed;
      this.vy = Math.sin(this.dashAngle) * this.dashSpeed;

      if (particles && Math.random() < 0.6) {
        particles.createGhostTrail(this.x, this.y, this.dashAngle, '#b8a9c9');
      }

      if (this.dashTimeLeft <= 0) {
        this.isDashing = false;
      }
    } else {
      // 5. Responsive WASD Movement
      let moveX = 0;
      let moveY = 0;
      if (input.isKeyDown('KeyW') || input.isKeyDown('ArrowUp')) moveY -= 1;
      if (input.isKeyDown('KeyS') || input.isKeyDown('ArrowDown')) moveY += 1;
      if (input.isKeyDown('KeyA') || input.isKeyDown('ArrowLeft')) moveX -= 1;
      if (input.isKeyDown('KeyD') || input.isKeyDown('ArrowRight')) moveX += 1;

      const len = Math.hypot(moveX, moveY);
      const currentMoveSpeed = this.speed * this.perks.speedMultiplier;

      if (len > 0) {
        const targetVx = (moveX / len) * currentMoveSpeed;
        const targetVy = (moveY / len) * currentMoveSpeed;
        this.vx += (targetVx - this.vx) * Math.min(1, dt * 18);
        this.vy += (targetVy - this.vy) * Math.min(1, dt * 18);
        this.walkCycle += dt * 14;
      } else {
        this.vx *= Math.max(0, 1 - dt * 16);
        this.vy *= Math.max(0, 1 - dt * 16);
      }

      if (input.consumeKeyPress('Space')) {
        this.triggerDash(particles);
      }
    }

    // Update all weapons in arsenal
    for (const w of this.weapons) {
      w.update(dt);
    }

    // Weapon Switching [1 - 7] or Mouse Wheel
    for (let k = 1; k <= 7; k++) {
      if (input.consumeKeyPress(`Digit${k}`) || input.consumeKeyPress(`Numpad${k}`)) {
        this.selectWeapon(k - 1);
      }
    }
    if (input.mouse && input.mouse.wheelDelta !== 0) {
      let nextIdx = this.selectedWeaponIndex + (input.mouse.wheelDelta > 0 ? -1 : 1);
      if (nextIdx < 0) nextIdx = this.weapons.length - 1;
      if (nextIdx >= this.weapons.length) nextIdx = 0;
      this.selectWeapon(nextIdx);
    }

    // 6. Weapon Attack & Fire Handlers
    if (this.currentWeapon.type === 'melee') {
      if (input.consumeMouseClick(0)) {
        this.triggerComboAttack(particles, renderer);
      }
      if (input.consumeMouseClick(2) || input.consumeKeyPress('KeyF')) {
        this.triggerHeavyAttack(particles, renderer);
      }
    } else {
      // Firearm shooting
      if (input.isMouseDown(0) || input.consumeMouseClick(0)) {
        this.currentWeapon.fire(this.x, this.y, this.angle, particles, renderer, projectiles);
      }
      if (input.consumeMouseClick(2) || input.consumeKeyPress('KeyF')) {
        this.triggerHeavyAttack(particles, renderer);
      }
      if (input.consumeKeyPress('KeyR')) {
        this.currentWeapon.startReload();
      }
    }

    // 7. Special Abilities Hotkey Input Handlers [Q, E, R, C]
    if (input.consumeKeyPress('KeyQ')) {
      this.castVoidSlash(input, particles, renderer, projectiles);
    }
    if (input.consumeKeyPress('KeyE')) {
      this.castTimeBreak(particles, renderer);
    }
    if (input.consumeKeyPress('KeyR')) {
      this.castPhantomStep(input, arena, particles, renderer, onDetonateDamage);
    }
    if (input.consumeKeyPress('KeyC')) {
      this.castAegisShield(particles, renderer, Array.isArray(projectiles) ? [] : []);
    }

    // 7.5. Emergency Auto-Shield when surrounded by enemies or critical HP
    if (this.aegisShieldTimer <= 0 && this.aegisShieldActive <= 0 && Array.isArray(this._nearEnemies)) {
      let closeCount = 0;
      for (const e of this._nearEnemies) {
        if (e && !e.isDead && Math.hypot(e.x - this.x, e.y - this.y) < 130) {
          closeCount++;
        }
      }
      if (closeCount >= 3 || (this.hp <= this.maxHp * 0.35 && closeCount >= 1)) {
        this.castAegisShield(particles, renderer, this._nearEnemies, true);
      }
    }

    // 8. Attack Progression & Combo Timer Decay
    if (this.isAttacking) {
      this.attackTimer -= dt;
      this.slashProgress = 1 - (this.attackTimer / this.attackDuration);
      if (this.attackTimer <= 0) {
        this.isAttacking = false;
      }
    }

    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) {
        this.comboStep = 0;
      }
    }

    // 9. Energy Auto-Regeneration
    const regenBonus = this.perks.astralResonance ? 1.4 : 1.0;
    if (this.energy < this.maxEnergy) {
      this.energy = Math.min(this.maxEnergy, this.energy + this.energyRegenRate * regenBonus * dt);
    }

    // 10. Shield Auto-Regeneration
    if (this.shieldTimer > 0) {
      this.shieldTimer -= dt;
    } else if (this.shield < this.maxShield) {
      this.shield = Math.min(this.maxShield, this.shield + this.shieldRegenRate * dt);
    }

    // 11. Companion Drone Logic
    if (this.perks.hasDrone) {
      this.perks.droneAngle += dt * 3.5;
      this.perks.droneFireTimer -= dt;
      if (this.perks.droneFireTimer <= 0 && projectiles) {
        this.fireDroneLaser(projectiles, particles);
        this.perks.droneFireTimer = 0.55;
      }
    }

    // 12. Procedural Hair & Scarf Animation
    this.scarfWave += dt * 8;
    this.hairSway += dt * 6;

    // 13. Physics & Collisions
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    arena.resolveEntityMovement(this, this.radius);
  }

  fireDroneLaser(projectiles, particles) {
    const droneDist = 42;
    const dx = this.x + Math.cos(this.perks.droneAngle) * droneDist;
    const dy = this.y + Math.sin(this.perks.droneAngle) * droneDist;
    const aimAngle = this.angle + (Math.random() - 0.5) * 0.15;
    const speed = 1000;

    projectiles.push({
      x: dx,
      y: dy,
      vx: Math.cos(aimAngle) * speed,
      vy: Math.sin(aimAngle) * speed,
      angle: aimAngle,
      radius: 3,
      color: '#7ea172',
      damage: 18,
      isPlayer: true,
      pierce: 0,
      hitEntities: new Set(),
      life: 0.8
    });

    if (particles) {
      particles.createMuzzleFlash(dx, dy, aimAngle, '#7ea172', 10);
    }
  }

  // --- PLAYER-T PROCEDURAL RENDERING ---
  draw(ctx) {
    if (this.isDead) return;

    // Draw active phantom clones in the arena
    for (const clone of this.phantomClones) {
      ctx.save();
      ctx.translate(clone.x, clone.y);
      ctx.rotate(clone.angle);
      ctx.globalAlpha = 0.45 + Math.sin(Date.now() * 0.02) * 0.2;
      ctx.shadowColor = '#b8a9c9';
      ctx.shadowBlur = 12;
      ctx.fillStyle = '#33022F';
      ctx.beginPath();
      ctx.ellipse(0, 0, 13, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(3, 0, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(this.x, this.y);

    // 0. Aegis Protection Shield Barrier Sphere
    if (this.aegisShieldActive > 0) {
      ctx.save();
      const pulse = Math.sin(Date.now() * 0.015) * 3;
      const barrierRadius = this.aegisShieldRadius + pulse;

      // Hexagonal / Circular gradient barrier
      const grad = ctx.createRadialGradient(0, 0, barrierRadius * 0.2, 0, 0, barrierRadius);
      grad.addColorStop(0, 'rgba(126, 161, 114, 0.15)');
      grad.addColorStop(0.7, 'rgba(229, 201, 123, 0.28)');
      grad.addColorStop(1, 'rgba(229, 201, 123, 0.65)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, barrierRadius, 0, Math.PI * 2);
      ctx.fill();

      // Outer Runic Barrier Ring
      ctx.strokeStyle = '#e5c97b';
      ctx.lineWidth = 3.5;
      ctx.shadowColor = '#e5c97b';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.arc(0, 0, barrierRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Rotating Runic Arcs
      ctx.rotate(Date.now() * 0.003);
      ctx.strokeStyle = 'rgba(245, 235, 224, 0.85)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, barrierRadius + 4, 0, Math.PI * 0.4);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, barrierRadius + 4, Math.PI * 0.6, Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, barrierRadius + 4, Math.PI * 1.2, Math.PI * 1.6);
      ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.restore();
    }

    // 1. Time Break Chronos Aura (when active)
    if (this.timeBreakActive > 0) {
      ctx.strokeStyle = 'rgba(229, 201, 123, 0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 12 + Math.sin(Date.now() * 0.01) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Shield Aura Glow
    if (this.shield > 0) {
      ctx.strokeStyle = 'rgba(184, 169, 201, 0.4)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 6, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Procedural Legs & Feet
    const legOffset = Math.sin(this.walkCycle) * 6;
    const moveDir = Math.atan2(this.vy, this.vx);
    const speedMagnitude = Math.hypot(this.vx, this.vy);

    if (speedMagnitude > 20) {
      ctx.save();
      ctx.rotate(moveDir);
      ctx.fillStyle = '#1a0118';
      ctx.fillRect(legOffset - 4, -11, 9, 4.5);
      ctx.fillRect(-legOffset - 4, 6.5, 9, 4.5);
      ctx.restore();
    }

    // 4. Torso, Head, Scarf & Katana
    ctx.rotate(this.angle);

    // Flowing Oatmeal Scarf Tail
    const scarfTailX = -14 + Math.sin(this.scarfWave) * 3;
    const scarfTailY = 5 + Math.cos(this.scarfWave) * 2;
    ctx.fillStyle = '#D9C1A7';
    ctx.beginPath();
    ctx.moveTo(-6, 2);
    ctx.quadraticCurveTo(scarfTailX, scarfTailY, -20, scarfTailY + 4);
    ctx.quadraticCurveTo(scarfTailX + 2, scarfTailY - 4, -6, -2);
    ctx.closePath();
    ctx.fill();

    // Katana Scabbard on Waist
    ctx.save();
    ctx.translate(-2, 10);
    ctx.rotate(0.25);
    ctx.fillStyle = '#1c011a';
    ctx.fillRect(-12, -2, 22, 4);
    ctx.fillStyle = '#e5c97b';
    ctx.fillRect(8, -2, 3, 4);
    ctx.restore();

    // Arms & Hands Gripping Katana
    ctx.fillStyle = '#2c0328';
    ctx.fillRect(2, -10, 11, 5);
    ctx.fillRect(4, 5, 11, 5);

    // Martial Robe Tunic Body
    ctx.fillStyle = '#260223';
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Oatmeal Sash / Belt Accent
    ctx.fillStyle = '#D9C1A7';
    ctx.fillRect(-2, -8, 4, 16);
    ctx.fillStyle = '#e5c97b';
    ctx.fillRect(-1, -2, 3, 4);

    // Head & Skin Tone
    ctx.fillStyle = '#f2dec9';
    ctx.beginPath();
    ctx.arc(3, 0, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    ctx.fillStyle = '#2a0827';
    ctx.fillRect(7, -3, 3, 1.5);
    ctx.fillRect(7, 1.5, 3, 1.5);

    // Layered Dark Messy Hair Tufts
    const hairBob = Math.sin(this.hairSway) * 1.5;
    ctx.fillStyle = '#120211';
    ctx.beginPath();
    ctx.arc(1, 0, 9.5, Math.PI * 0.45, Math.PI * 1.55);
    ctx.lineTo(8, -6 + hairBob);
    ctx.lineTo(5, -3);
    ctx.lineTo(9, 0);
    ctx.lineTo(5, 3);
    ctx.lineTo(8, 6 - hairBob);
    ctx.closePath();
    ctx.fill();

    // Highlight hair tufts
    ctx.strokeStyle = '#4d0847';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, 8.5, Math.PI * 0.7, Math.PI * 1.3);
    ctx.stroke();

    // 5. Render Active Weapon in Hand (Katana or Gun)
    if (this.currentWeapon.type === 'melee') {
      this.drawKatanaBlade(ctx);
    } else {
      this.drawRangedGun(ctx);
    }

    // 6. Render Dynamic Slash Arc
    if (this.isAttacking) {
      this.drawSlashArc(ctx);
    }

    ctx.restore();

    // 7. Draw Companion Drone
    if (this.perks.hasDrone) {
      const droneDist = 42;
      const dx = this.x + Math.cos(this.perks.droneAngle) * droneDist;
      const dy = this.y + Math.sin(this.perks.droneAngle) * droneDist;

      ctx.save();
      ctx.translate(dx, dy);
      ctx.rotate(this.angle);
      ctx.fillStyle = '#7ea172';
      ctx.shadowColor = '#7ea172';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.moveTo(8, 0);
      ctx.lineTo(-6, -5);
      ctx.lineTo(-3, 0);
      ctx.lineTo(-6, 5);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.restore();
    }
  }

  drawKatanaBlade(ctx) {
    ctx.save();
    ctx.translate(14, 2);

    ctx.fillStyle = '#D9C1A7';
    ctx.fillRect(-2, -2, 6, 4);

    ctx.fillStyle = '#e5c97b';
    ctx.fillRect(4, -4, 2.5, 8);

    ctx.fillStyle = '#f5ebe0';
    ctx.beginPath();
    ctx.moveTo(6.5, -1.5);
    ctx.lineTo(34, -1.5);
    ctx.lineTo(37, 0);
    ctx.lineTo(6.5, 1.5);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = this.attackType === 'heavy' ? '#e5c97b' : '#D9C1A7';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(7, -1);
    ctx.lineTo(35, -1);
    ctx.stroke();

    ctx.restore();
  }

  drawRangedGun(ctx) {
    ctx.save();
    ctx.translate(14, 2);

    ctx.fillStyle = '#1c011a';
    ctx.fillRect(0, -3, 16, 6);

    ctx.fillStyle = this.currentWeapon.projectileColor || '#00f3ff';
    ctx.fillRect(16, -2, 6, 4);

    ctx.fillStyle = '#e5c97b';
    ctx.fillRect(4, -4, 3, 8);

    ctx.strokeStyle = this.currentWeapon.projectileColor || '#00f3ff';
    ctx.lineWidth = 0.6;
    ctx.globalAlpha = 0.4;
    ctx.beginPath();
    ctx.moveTo(22, 0);
    ctx.lineTo(90, 0);
    ctx.stroke();

    ctx.restore();
  }

  drawSlashArc(ctx) {
    const startA = -this.currentArc / 2 + this.slashProgress * this.currentArc;
    let arcColor = '#D9C1A7';
    let glowColor = 'rgba(217, 193, 167, 0.4)';
    let bladeWidth = 5;

    if (this.attackType === 'light2') {
      arcColor = '#b8a9c9';
      glowColor = 'rgba(184, 169, 201, 0.45)';
    } else if (this.attackType === 'finisher') {
      arcColor = '#e5c97b';
      glowColor = 'rgba(229, 201, 123, 0.5)';
      bladeWidth = 7;
    } else if (this.attackType === 'heavy') {
      arcColor = '#f5ebe0';
      glowColor = 'rgba(229, 201, 123, 0.6)';
      bladeWidth = 8;
    }

    ctx.save();
    ctx.strokeStyle = arcColor;
    ctx.lineWidth = bladeWidth;
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, this.currentReach, startA - 0.45, startA + 0.45);
    ctx.stroke();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = bladeWidth * 0.4;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();
  }
}

window.Player = Player;
