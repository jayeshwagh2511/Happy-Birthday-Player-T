/**
 * BOSS ENCOUNTERS & TITAN DUELS (PHASE 4: MULTI-BOSS ROSTER)
 * 1. Wave 3 Boss: Crimson Ronin (Dual-blade anime samurai with crimson crescent waves & dash cleaves)
 * 2. Wave 6 Boss: Chronos Arbiter (Time-bending juggernaut with gravity wells & temporal laser pillars)
 * 3. Wave 9/10 Boss: Astral Sovereign Titan (Awakened celestial entity with constellation meteor storms & twin celestial greatswords)
 */

/// --- 1. WAVE 3 BOSS: CRIMSON RONIN ---
class CrimsonRoninBoss extends BaseEnemy {
  constructor(x, y, maxHp = 1800) {
    super(x, y, {
      radius: 46,
      maxHp: maxHp,
      speed: 125,
      damage: 24,
      points: 2500,
      nanites: 20,
      color: '#b84a5a',
      type: 'boss',
      attackCooldown: 2.2
    });
    this.name = 'CRIMSON RONIN';
    this.phase = 1;
    this.attackSubTimer = 0;
    this.currentAttack = 'IDLE';
    this.isDashing = false;
    this.isParrying = false;
    this.parryTimer = 0;
    this.dashTimer = 0;
    this.scarfWave = 0;
  }

  takeDamage(amount, knockbackAngle = null, knockbackForce = 0, particles, renderer, bulletAngle = null) {
    if (this.isDead) return false;

    // Active Parry Stance: deflects projectiles and counters melee
    if (this.isParrying) {
      if (particles) {
        particles.createShockwave(this.x, this.y, 110, '#e5c97b', 0.25, 4);
        particles.createSparks(this.x, this.y, 16, '#e5c97b', 340);
      }
      if (renderer) renderer.triggerShake(4);
      if (window.soundEngine) window.soundEngine.playKatanaDeflect();
      return false;
    }

    this.hp -= amount;
    this.hitFlash = 0.08;

    if (particles) {
      particles.createSparks(this.x, this.y, 6, '#b84a5a', 260);
    }

    if (this.hp <= this.maxHp * 0.5 && this.phase < 2) {
      this.phase = 2;
      this.speed *= 1.35;
      if (particles) {
        particles.createShockwave(this.x, this.y, 220, '#b84a5a', 0.5, 6);
        particles.createSparks(this.x, this.y, 35, '#e5c97b', 340);
      }
      if (renderer) renderer.triggerShake(10);
      if (window.soundEngine) window.soundEngine.playExplosion();
      const phaseBadge = document.getElementById('boss-phase-badge');
      if (phaseBadge) {
        phaseBadge.textContent = 'PHASE 2: CRIMSON AWAKENING';
        phaseBadge.style.color = '#ff4d6d';
      }
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.die(particles, renderer);
      return true;
    }
    return false;
  }

  updateAI(dt, player, arena, particles, renderer, enemyProjectiles) {
    if (!player || player.isDead) return;

    this.scarfWave += dt * 6;
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    this.angle = Math.atan2(dy, dx);

    if (this.attackTimer > 0) this.attackTimer -= dt;

    // Attack Selector
    if (this.currentAttack === 'IDLE' && this.attackTimer <= 0) {
      const roll = Math.random();
      if (roll < 0.3) {
        this.currentAttack = 'PHANTOM_DASH';
        this.attackSubTimer = 0.55;
        this.isDashing = true;
      } else if (roll < 0.55) {
        this.currentAttack = 'PARRY_STANCE';
        this.attackSubTimer = 1.2;
        this.isParrying = true;
      } else if (roll < 0.8) {
        this.currentAttack = 'CRIMSON_VORTEX';
        this.attackSubTimer = 0.6;
      } else {
        this.currentAttack = 'CRESCENT_WAVES';
        this.attackSubTimer = 0.35;
      }
    }

    // Execute Phantom Dash
    if (this.currentAttack === 'PHANTOM_DASH') {
      this.attackSubTimer -= dt;
      this.vx = Math.cos(this.angle) * 620;
      this.vy = Math.sin(this.angle) * 620;

      if (particles && Math.random() < 0.6) {
        particles.createGhostTrail(this.x, this.y, this.angle, '#b84a5a');
      }

      if (dist < 85) {
        player.takeDamage(this.damage, particles, renderer);
      }

      if (this.attackSubTimer <= 0) {
        this.currentAttack = 'IDLE';
        this.isDashing = false;
        this.attackTimer = this.attackCooldown;
      }
      return;
    }

    // Execute Parry Stance
    if (this.currentAttack === 'PARRY_STANCE') {
      this.attackSubTimer -= dt;
      this.vx *= Math.max(0, 1 - dt * 10);
      this.vy *= Math.max(0, 1 - dt * 10);

      if (particles && Math.random() < 0.4) {
        particles.createSparks(this.x + (Math.random() - 0.5) * 40, this.y + (Math.random() - 0.5) * 40, 2, '#e5c97b', 160);
      }

      if (this.attackSubTimer <= 0) {
        this.isParrying = false;
        this.currentAttack = 'IDLE';
        this.attackTimer = this.attackCooldown * 0.8;
      }
      return;
    }

    // Execute Crimson Vortex (360 Degree Ring)
    if (this.currentAttack === 'CRIMSON_VORTEX') {
      this.attackSubTimer -= dt;
      if (this.attackSubTimer <= 0) {
        this.fireCrimsonVortex(particles, enemyProjectiles);
        this.currentAttack = 'IDLE';
        this.attackTimer = this.attackCooldown;
      }
      return;
    }

    // Execute Crescent Waves
    if (this.currentAttack === 'CRESCENT_WAVES') {
      this.attackSubTimer -= dt;
      if (this.attackSubTimer <= 0) {
        this.fireCrimsonCrescents(player, particles, enemyProjectiles);
        this.currentAttack = 'IDLE';
        this.attackTimer = this.attackCooldown;
      }
      return;
    }

    this.vx += Math.cos(this.angle) * this.speed * dt * 2.5;
    this.vy += Math.sin(this.angle) * this.speed * dt * 2.5;
  }

  fireCrimsonVortex(particles, enemyProjectiles) {
    const count = this.phase === 2 ? 16 : 12;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 / count) * i;
      enemyProjectiles.push({
        x: this.x + Math.cos(angle) * 45,
        y: this.y + Math.sin(angle) * 45,
        vx: Math.cos(angle) * 460,
        vy: Math.sin(angle) * 460,
        angle: angle,
        radius: 8,
        color: '#ff4d6d',
        damage: 24,
        isPlayer: false,
        pierce: 0,
        life: 2.8
      });
    }
    if (particles) {
      particles.createShockwave(this.x, this.y, 140, '#ff4d6d', 0.4, 5);
      particles.createSparks(this.x, this.y, 25, '#e5c97b', 340);
    }
    if (window.soundEngine) window.soundEngine.playKatanaFinisher();
  }

  fireCrimsonCrescents(player, particles, enemyProjectiles) {
    const count = this.phase === 2 ? 6 : 4;
    const baseAngle = this.angle;
    const spread = Math.PI * 0.4;

    for (let i = 0; i < count; i++) {
      const angle = baseAngle - spread / 2 + (spread / (count - 1)) * i;
      enemyProjectiles.push({
        x: this.x + Math.cos(angle) * 45,
        y: this.y + Math.sin(angle) * 45,
        vx: Math.cos(angle) * 520,
        vy: Math.sin(angle) * 520,
        angle: angle,
        radius: 8,
        color: '#ff4d6d',
        damage: 26,
        isPlayer: false,
        pierce: 0,
        life: 2.5
      });
    }

    if (particles) {
      particles.createShockwave(this.x, this.y, 80, '#b84a5a', 0.3, 4);
    }
    if (window.soundEngine) {
      window.soundEngine.playKatanaFinisher();
    }
  }

  renderBody(ctx) {
    ctx.rotate(this.angle);

    // Parry Glow Effect
    if (this.isParrying) {
      ctx.save();
      ctx.strokeStyle = '#e5c97b';
      ctx.lineWidth = 4;
      ctx.shadowColor = '#e5c97b';
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.arc(0, 0, 50, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Samurai Armor (Crimson & Obsidian)
    ctx.fillStyle = '#2b030b';
    ctx.beginPath();
    ctx.arc(0, 0, 36, 0, Math.PI * 2);
    ctx.fill();

    // Golden Armor Trim
    ctx.strokeStyle = '#e5c97b';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Demon Horned Kabuto Helmet
    ctx.fillStyle = '#ff4d6d';
    ctx.shadowColor = '#ff4d6d';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(12, -26);
    ctx.lineTo(34, -40);
    ctx.lineTo(22, -18);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(12, 26);
    ctx.lineTo(34, 40);
    ctx.lineTo(22, 18);
    ctx.closePath();
    ctx.fill();

    // Glowing Crimson Visor
    ctx.fillRect(14, -6, 10, 12);
    ctx.shadowBlur = 0;

    // Massive Crimson Katana
    ctx.strokeStyle = '#ff4d6d';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(58, 0);
    ctx.stroke();

    // Katana Tsuba Guard
    ctx.fillStyle = '#e5c97b';
    ctx.fillRect(16, -10, 6, 20);
  }
}

// --- 2. WAVE 6 BOSS: CHRONOS ARBITER ---
class ChronosArbiterBoss extends BaseEnemy {
  constructor(x, y, maxHp = 3000) {
    super(x, y, {
      radius: 54,
      maxHp: maxHp,
      speed: 100,
      damage: 36,
      points: 3500,
      nanites: 30,
      color: '#b8a9c9',
      type: 'boss',
      attackCooldown: 2.2
    });
    this.name = 'CHRONOS ARBITER';
    this.phase = 1;
    this.ringAngle = 0;
    this.currentAttack = 'IDLE';
    this.attackSubTimer = 0;
    this.slowFields = [];
  }

  takeDamage(amount, knockbackAngle = null, knockbackForce = 0, particles, renderer, bulletAngle = null) {
    if (this.isDead) return false;
    this.hp -= amount;
    this.hitFlash = 0.08;

    if (particles) {
      particles.createSparks(this.x, this.y, 8, '#b8a9c9', 280);
    }

    if (this.hp <= this.maxHp * 0.5 && this.phase < 2) {
      this.phase = 2;
      this.speed *= 1.3;
      if (particles) {
        particles.createShockwave(this.x, this.y, 250, '#b8a9c9', 0.6, 8);
        particles.createSparks(this.x, this.y, 45, '#e5c97b', 360);
      }
      if (renderer) renderer.triggerShake(12);
      if (window.soundEngine) window.soundEngine.playExplosion();
      const phaseBadge = document.getElementById('boss-phase-badge');
      if (phaseBadge) {
        phaseBadge.textContent = 'PHASE 2: TEMPORAL OVERLOAD';
        phaseBadge.style.color = '#b8a9c9';
      }
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.die(particles, renderer);
      return true;
    }
    return false;
  }

  updateAI(dt, player, arena, particles, renderer, enemyProjectiles) {
    if (!player || player.isDead) return;

    this.ringAngle += dt * 2.5;
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    this.angle = Math.atan2(dy, dx);

    // 1. Process Active Slow Fields
    for (let i = this.slowFields.length - 1; i >= 0; i--) {
      const field = this.slowFields[i];
      field.life -= dt;
      const pDist = Math.hypot(player.x - field.x, player.y - field.y);
      if (pDist < field.radius) {
        player.vx *= 0.55;
        player.vy *= 0.55;
        if (particles && Math.random() < 0.2) {
          particles.createGhostTrail(player.x, player.y, player.angle, '#b8a9c9');
        }
      }
      if (field.life <= 0) {
        this.slowFields.splice(i, 1);
      }
    }

    if (this.attackTimer > 0) this.attackTimer -= dt;

    if (this.currentAttack === 'IDLE' && this.attackTimer <= 0) {
      const roll = Math.random();
      if (roll < 0.35) {
        this.currentAttack = 'TELEPORT_RIFT';
        this.attackSubTimer = 0.4;
      } else if (roll < 0.65) {
        this.currentAttack = 'SLOW_FIELD_BURST';
        this.attackSubTimer = 0.4;
      } else {
        this.currentAttack = 'SPIRAL_TEMPORAL_BURST';
        this.attackSubTimer = 0.6;
      }
    }

    // Teleport Rift Strike
    if (this.currentAttack === 'TELEPORT_RIFT') {
      this.attackSubTimer -= dt;
      if (this.attackSubTimer <= 0) {
        const offsetAngle = Math.random() * Math.PI * 2;
        const targetX = player.x + Math.cos(offsetAngle) * 160;
        const targetY = player.y + Math.sin(offsetAngle) * 160;

        if (particles) {
          particles.createShockwave(this.x, this.y, 160, '#b8a9c9', 0.4, 5);
          particles.createPhantomBlink(this.x, this.y);
        }

        this.x = targetX;
        this.y = targetY;
        arena.resolveEntityMovement(this, this.radius);

        if (particles) {
          particles.createShockwave(this.x, this.y, 180, '#e5c97b', 0.5, 6);
          particles.createSparks(this.x, this.y, 25, '#b8a9c9', 320);
        }
        if (renderer) renderer.triggerShake(8);
        if (window.soundEngine) window.soundEngine.playPhantomStep();

        // Fire focused triple pulse
        const aimAngle = Math.atan2(player.y - this.y, player.x - this.x);
        for (let k = -1; k <= 1; k++) {
          const a = aimAngle + k * 0.25;
          enemyProjectiles.push({
            x: this.x + Math.cos(a) * 45,
            y: this.y + Math.sin(a) * 45,
            vx: Math.cos(a) * 560,
            vy: Math.sin(a) * 560,
            angle: a,
            radius: 9,
            color: '#b8a9c9',
            damage: 30,
            isPlayer: false,
            pierce: 0,
            life: 2.5
          });
        }

        this.currentAttack = 'IDLE';
        this.attackTimer = this.attackCooldown;
      }
      return;
    }

    // Slow Field Deployment
    if (this.currentAttack === 'SLOW_FIELD_BURST') {
      this.attackSubTimer -= dt;
      if (this.attackSubTimer <= 0) {
        this.slowFields.push({
          x: player.x,
          y: player.y,
          radius: 140,
          life: 4.5
        });
        if (particles) {
          particles.createShockwave(player.x, player.y, 140, '#b8a9c9', 0.6, 4);
        }
        this.currentAttack = 'IDLE';
        this.attackTimer = this.attackCooldown * 0.9;
      }
      return;
    }

    // Spiral Temporal Burst
    if (this.currentAttack === 'SPIRAL_TEMPORAL_BURST') {
      this.attackSubTimer -= dt;
      if (this.attackSubTimer <= 0) {
        this.fireTemporalSpiral(particles, enemyProjectiles);
        this.currentAttack = 'IDLE';
        this.attackTimer = this.attackCooldown;
      }
      return;
    }

    this.vx += Math.cos(this.angle) * this.speed * dt * 2.5;
    this.vy += Math.sin(this.angle) * this.speed * dt * 2.5;
  }

  fireTemporalSpiral(particles, enemyProjectiles) {
    const count = this.phase === 2 ? 18 : 14;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 / count) * i + this.ringAngle;
      enemyProjectiles.push({
        x: this.x + Math.cos(angle) * 50,
        y: this.y + Math.sin(angle) * 50,
        vx: Math.cos(angle) * 440,
        vy: Math.sin(angle) * 440,
        angle: angle,
        radius: 7,
        color: '#b8a9c9',
        damage: 28,
        isPlayer: false,
        pierce: 0,
        life: 3.0
      });
    }

    if (particles) {
      particles.createShockwave(this.x, this.y, 140, '#b8a9c9', 0.4, 5);
    }
    if (window.soundEngine) {
      window.soundEngine.playTimeBreak();
    }
  }

  renderBody(ctx) {
    // Draw Temporal Slow Fields in World Coordinates
    if (this.slowFields && this.slowFields.length > 0) {
      ctx.save();
      for (const field of this.slowFields) {
        ctx.strokeStyle = 'rgba(184, 169, 201, 0.45)';
        ctx.fillStyle = 'rgba(184, 169, 201, 0.08)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(field.x - this.x, field.y - this.y, field.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.rotate(this.angle);

    // Floating Chronos Gear Rings
    ctx.save();
    ctx.rotate(this.ringAngle);
    ctx.strokeStyle = 'rgba(184, 169, 201, 0.7)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // Heavy Goliath Core
    ctx.fillStyle = '#1c031c';
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();

    // Runic Outer Plate
    ctx.strokeStyle = '#e5c97b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing Temporal Core
    ctx.fillStyle = '#b8a9c9';
    ctx.shadowColor = '#b8a9c9';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}

// --- 3. WAVE 9/10 BOSS: ASTRAL SOVEREIGN TITAN ---
class TitanBoss extends BaseEnemy {
  constructor(x, y, maxHp = 4800) {
    super(x, y, {
      radius: 62,
      maxHp: maxHp,
      speed: 95,
      damage: 42,
      points: 5000,
      nanites: 50,
      color: '#e5c97b',
      type: 'boss',
      attackCooldown: 2.0
    });

    this.name = 'ASTRAL SOVEREIGN';
    this.phase = 1; // 1, 2, 3
    this.currentAttack = 'IDLE';
    this.attackSubTimer = 0;
    this.sweepAngle = 0;
    this.sweepDir = 1;
    this.chronosPillars = [];
    this.capeWave = 0;
  }

  takeDamage(amount, knockbackAngle = null, knockbackForce = 0, particles, renderer, bulletAngle = null) {
    if (this.isDead) return false;
    this.hp -= amount;
    this.hitFlash = 0.08;

    if (particles) {
      particles.createSparks(this.x, this.y, 8, '#e5c97b', 280);
    }

    const hpRatio = this.hp / this.maxHp;
    if (hpRatio <= 0.33 && this.phase < 3) {
      this.phase = 3;
      this.triggerPhaseShift(3, particles, renderer);
    } else if (hpRatio <= 0.66 && this.phase < 2) {
      this.phase = 2;
      this.triggerPhaseShift(2, particles, renderer);
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.die(particles, renderer);
      return true;
    }
    return false;
  }

  triggerPhaseShift(newPhase, particles, renderer) {
    if (particles) {
      particles.createShockwave(this.x, this.y, 280, '#e5c97b', 0.6, 8);
      particles.createSparks(this.x, this.y, 50, '#D9C1A7', 400);
      particles.createSparks(this.x, this.y, 40, '#b8a9c9', 360);
    }
    if (renderer) {
      renderer.triggerShake(14);
    }
    if (window.soundEngine) {
      window.soundEngine.playExplosion();
    }
    const phaseBadge = document.getElementById('boss-phase-badge');
    if (phaseBadge) {
      phaseBadge.textContent = `PHASE ${newPhase} ${newPhase === 3 ? 'AWAKENED ARBITER' : 'RUNIC STORM'}`;
      phaseBadge.style.color = newPhase === 3 ? '#b84a5a' : '#e5c97b';
    }
  }

  updateAI(dt, player, arena, particles, renderer, enemyProjectiles) {
    if (!player || player.isDead) return;

    this.capeWave += dt * 7;
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    this.angle = Math.atan2(dy, dx);

    const moveSpeed = this.phase === 3 ? this.speed * 1.8 : this.speed;

    if (dist > 180) {
      this.vx += Math.cos(this.angle) * moveSpeed * dt * 2.5;
      this.vy += Math.sin(this.angle) * moveSpeed * dt * 2.5;
    }

    // 1. Process Chronos Pillar Strike Zones
    for (let i = this.chronosPillars.length - 1; i >= 0; i--) {
      const pillar = this.chronosPillars[i];
      pillar.timer -= dt;

      if (pillar.timer <= 0) {
        if (particles) {
          particles.createShockwave(pillar.x, pillar.y, pillar.radius, '#e5c97b', 0.45, 6);
          particles.createSparks(pillar.x, pillar.y, 25, '#b8a9c9', 320);
        }
        if (renderer) {
          renderer.triggerShake(8);
          renderer.addDecal('scorch', pillar.x, pillar.y, pillar.radius * 0.7);
        }
        if (window.soundEngine) {
          window.soundEngine.playExplosion();
        }

        const pDist = Math.hypot(player.x - pillar.x, player.y - pillar.y);
        if (pDist < pillar.radius) {
          player.takeDamage(42, particles, renderer);
        }

        this.chronosPillars.splice(i, 1);
      }
    }

    // 2. Boss Attack Selector
    if (this.attackTimer > 0) this.attackTimer -= dt;

    if (this.currentAttack === 'IDLE' && this.attackTimer <= 0) {
      const roll = Math.random();
      if (roll < 0.3) {
        this.currentAttack = 'METEOR_SLAM';
        this.attackSubTimer = 0.55;
      } else if (roll < 0.6) {
        this.currentAttack = 'PILLAR_STORM';
        this.attackSubTimer = 0.35;
      } else if (roll < 0.85) {
        this.currentAttack = 'CRESCENT_SWEEP';
        this.attackSubTimer = 0.45;
      } else {
        this.currentAttack = 'SPIRAL_BULLETS';
        this.attackSubTimer = 0.55;
      }
    }

    // Meteor Slam Ground Pound
    if (this.currentAttack === 'METEOR_SLAM') {
      this.attackSubTimer -= dt;
      if (this.attackSubTimer <= 0) {
        this.vx = Math.cos(this.angle) * 450;
        this.vy = Math.sin(this.angle) * 450;

        if (particles) {
          particles.createShockwave(this.x, this.y, 240, '#e5c97b', 0.6, 8);
          particles.createSparks(this.x, this.y, 45, '#D9C1A7', 400);
        }
        if (renderer) renderer.triggerShake(14);
        if (window.soundEngine) window.soundEngine.playExplosion();

        // 8 exploding astral fragments
        for (let i = 0; i < 8; i++) {
          const a = (Math.PI * 2 / 8) * i;
          enemyProjectiles.push({
            x: this.x + Math.cos(a) * 50,
            y: this.y + Math.sin(a) * 50,
            vx: Math.cos(a) * 480,
            vy: Math.sin(a) * 480,
            angle: a,
            radius: 10,
            color: '#e5c97b',
            damage: 32,
            isPlayer: false,
            pierce: 0,
            life: 2.4
          });
        }

        if (dist < 220) {
          player.takeDamage(this.damage, particles, renderer);
        }

        this.currentAttack = 'IDLE';
        this.attackTimer = this.attackCooldown;
      }
      return;
    }

    if (this.currentAttack === 'CRESCENT_SWEEP') {
      this.attackSubTimer -= dt;
      if (this.attackSubTimer <= 0) {
        this.fireCrescentFlurry(player, particles, enemyProjectiles);
        this.currentAttack = 'IDLE';
        this.attackTimer = this.attackCooldown;
      }
      return;
    }

    if (this.currentAttack === 'PILLAR_STORM') {
      this.attackSubTimer -= dt;
      if (this.attackSubTimer <= 0) {
        this.spawnChronosPillars(player, arena);
        this.currentAttack = 'IDLE';
        this.attackTimer = this.attackCooldown;
      }
      return;
    }

    if (this.currentAttack === 'SPIRAL_BULLETS') {
      this.attackSubTimer -= dt;
      if (this.attackSubTimer <= 0) {
        this.fireSpiralBarrage(particles, enemyProjectiles);
        this.currentAttack = 'IDLE';
        this.attackTimer = this.attackCooldown;
      }
      return;
    }
  }

  fireCrescentFlurry(player, particles, enemyProjectiles) {
    const count = this.phase === 3 ? 8 : 6;
    const baseAngle = this.angle;
    const spread = Math.PI * 0.45;

    for (let i = 0; i < count; i++) {
      const angle = baseAngle - spread / 2 + (spread / (count - 1)) * i;
      enemyProjectiles.push({
        x: this.x + Math.cos(angle) * 55,
        y: this.y + Math.sin(angle) * 55,
        vx: Math.cos(angle) * 520,
        vy: Math.sin(angle) * 520,
        angle: angle,
        radius: 9,
        color: '#e5c97b',
        damage: 34,
        isPlayer: false,
        pierce: 0,
        life: 2.8
      });
    }

    if (particles) {
      particles.createShockwave(this.x, this.y, 90, '#e5c97b', 0.3, 4);
    }
    if (window.soundEngine) {
      window.soundEngine.playKatanaFinisher();
    }
  }

  spawnChronosPillars(player, arena) {
    const count = this.phase === 3 ? 6 : 4;
    for (let i = 0; i < count; i++) {
      const offsetX = (Math.random() - 0.5) * 420;
      const offsetY = (Math.random() - 0.5) * 420;
      const targetX = Math.max(arena.bounds.minX + 80, Math.min(arena.bounds.maxX - 80, player.x + offsetX));
      const targetY = Math.max(arena.bounds.minY + 80, Math.min(arena.bounds.maxY - 80, player.y + offsetY));

      this.chronosPillars.push({
        x: targetX,
        y: targetY,
        radius: 80,
        timer: 1.2
      });
    }
  }

  fireSpiralBarrage(particles, enemyProjectiles) {
    const count = this.phase === 3 ? 20 : 14;
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 / count) * i;
      enemyProjectiles.push({
        x: this.x + Math.cos(angle) * 55,
        y: this.y + Math.sin(angle) * 55,
        vx: Math.cos(angle) * 440,
        vy: Math.sin(angle) * 440,
        angle: angle,
        radius: 8,
        color: '#b8a9c9',
        damage: 30,
        isPlayer: false,
        pierce: 0,
        life: 3.0
      });
    }

    if (particles) {
      particles.createShockwave(this.x, this.y, 160, '#b8a9c9', 0.45, 6);
    }
    if (window.soundEngine) {
      window.soundEngine.playTimeBreak();
    }
  }

  renderBody(ctx) {
    // Render Chronos Pillars Ground Warning Rings
    for (const pillar of this.chronosPillars) {
      ctx.save();
      ctx.strokeStyle = 'rgba(229, 201, 123, 0.8)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(pillar.x - this.x, pillar.y - this.y, pillar.radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = 'rgba(229, 201, 123, 0.15)';
      ctx.beginPath();
      ctx.arc(pillar.x - this.x, pillar.y - this.y, pillar.radius * (1 - pillar.timer / 1.2), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.rotate(this.angle);

    // Supreme Armor (Obsidian, Dark Plum & Gold)
    ctx.fillStyle = '#220320';
    ctx.beginPath();
    ctx.arc(0, 0, 48, 0, Math.PI * 2);
    ctx.fill();

    // Radiant Gold Trim & Pauldrons
    ctx.strokeStyle = '#e5c97b';
    ctx.lineWidth = 5;
    ctx.stroke();

    // Twin Radiant Celestial Greatblades
    ctx.strokeStyle = '#e5c97b';
    ctx.lineWidth = 6;
    ctx.shadowColor = '#e5c97b';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.moveTo(14, -28);
    ctx.lineTo(76, -42);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(14, 28);
    ctx.lineTo(76, 42);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Glowing God-Emperor Crest Core
    ctx.fillStyle = '#e5c97b';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
  }
}

window.CrimsonRoninBoss = CrimsonRoninBoss;
window.ChronosArbiterBoss = ChronosArbiterBoss;
window.TitanBoss = TitanBoss;
