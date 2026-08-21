/**
 * CELESTIAL & SHADOW ADVERSARIES (PHASE 4: ENEMY SKILLS & SKINS)
 * 1. Shadow Void Hound (Larger agile predator with Berserk Frenzy)
 * 2. Astral Marksman (Armored cyber-archer with Tri-Laser Sniping)
 * 3. Runic Templar (Heavy armored warden with Aegis Shockwave Slam)
 * 4. Phantom Assassin (Shadow shinobi with Mirage Decoy & Ambush)
 */

// 1. Shadow Void Hound (Void Beast Skin + Berserk Frenzy)
class SwarmerHound extends BaseEnemy {
  constructor(x, y) {
    super(x, y, {
      radius: 20,
      maxHp: 55,
      speed: 140,
      damage: 10,
      points: 150,
      nanites: 2,
      color: '#b8a9c9',
      type: 'swarmer',
      attackCooldown: 1.5
    });
    this.lungeTimer = 0;
    this.isLunging = false;
    this.isEnraged = false;
    this.tailWave = 0;
  }

  updateAI(dt, player, arena, particles, renderer, enemyProjectiles) {
    if (!player || player.isDead) return;

    this.tailWave += dt * 8;
    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    this.angle = Math.atan2(dy, dx);

    // Enrage Berserk Frenzy when below 50% HP
    if (!this.isEnraged && this.hp <= this.maxHp * 0.5) {
      this.isEnraged = true;
      this.speed *= 1.35;
      if (particles) {
        particles.createShockwave(this.x, this.y, 45, '#b84a5a', 0.3, 3);
        particles.createSparks(this.x, this.y, 14, '#b84a5a', 220);
      }
      if (renderer) {
        renderer.addDamageText('BERSERK!', this.x, this.y - 20, true, '#b84a5a');
      }
    }

    if (this.isEnraged && particles && Math.random() < 0.3) {
      particles.createSparks(this.x + (Math.random() - 0.5) * 16, this.y + (Math.random() - 0.5) * 16, 2, '#b84a5a', 140);
    }

    if (this.lungeTimer > 0) this.lungeTimer -= dt;

    if (this.isLunging) {
      if (this.lungeTimer <= 0) {
        this.isLunging = false;
      }
      return;
    }

    // Pounce Lunge when in close strike distance
    if (dist < 150 && this.lungeTimer <= 0) {
      this.isLunging = true;
      this.lungeTimer = 0.38;
      const lungeSpeed = this.isEnraged ? 480 : 390;
      this.vx = Math.cos(this.angle) * lungeSpeed;
      this.vy = Math.sin(this.angle) * lungeSpeed;
      if (particles) particles.createSparks(this.x, this.y, 10, this.isEnraged ? '#b84a5a' : '#e5c97b');
      return;
    }

    // Flank / Stalk movement around target
    const flankAngle = this.angle + (Math.sin(this.walkCycle) * 0.4);
    this.vx += Math.cos(flankAngle) * this.speed * dt * 4;
    this.vy += Math.sin(flankAngle) * this.speed * dt * 4;
  }

  renderBody(ctx) {
    ctx.rotate(this.angle);

    // Ethereal Shadow Hound Body (Dark Obsidian Armor with Crimson/Lavender Trim)
    ctx.fillStyle = this.isEnraged ? '#2c040d' : '#1a0118';
    ctx.beginPath();
    ctx.ellipse(0, 0, 19, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Spiked Carapace Ridge
    ctx.fillStyle = this.isEnraged ? '#b84a5a' : '#b8a9c9';
    ctx.beginPath();
    ctx.moveTo(-14, -3);
    ctx.lineTo(8, -3);
    ctx.lineTo(0, -9);
    ctx.closePath();
    ctx.fill();

    // Glowing Anime Beast Horns
    ctx.fillStyle = this.isEnraged ? '#ff4d6d' : '#e5c97b';
    ctx.shadowColor = this.isEnraged ? '#ff4d6d' : '#e5c97b';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.moveTo(6, -8);
    ctx.lineTo(16, -14);
    ctx.lineTo(11, -5);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(6, 8);
    ctx.lineTo(16, 14);
    ctx.lineTo(11, 5);
    ctx.closePath();
    ctx.fill();

    // Glowing Eyes
    ctx.fillRect(10, -5, 4, 3);
    ctx.fillRect(10, 2, 4, 3);
    ctx.shadowBlur = 0;

    // Fangs & Jaws
    ctx.fillStyle = '#f5ebe0';
    ctx.beginPath();
    ctx.moveTo(14, -6);
    ctx.lineTo(21, -2);
    ctx.lineTo(14, 0);
    ctx.lineTo(21, 2);
    ctx.lineTo(14, 6);
    ctx.closePath();
    ctx.fill();

    // Quad Cyber Claws
    const legSwing = Math.sin(this.walkCycle) * 6;
    ctx.fillStyle = this.isEnraged ? '#4a0815' : '#33022F';
    ctx.fillRect(-12 + legSwing, -14, 7, 4);
    ctx.fillRect(-12 - legSwing, 10, 7, 4);
    ctx.fillRect(5 - legSwing, -14, 7, 4);
    ctx.fillRect(5 + legSwing, 10, 7, 4);
  }
}

// 2. Astral Marksman (Robed Cyber-Archer + Tri-Laser Sniping)
class TacticalGunner extends BaseEnemy {
  constructor(x, y) {
    super(x, y, {
      radius: 25,
      maxHp: 85,
      speed: 105,
      damage: 10,
      points: 220,
      nanites: 3,
      color: '#e5c97b',
      type: 'gunner',
      attackCooldown: 3.2
    });
    this.burstCount = 0;
    this.burstTimer = 0;
    this.isSniping = false;
    this.snipeLaserTimer = 0;
    this.strafeDir = Math.random() < 0.5 ? 1 : -1;
    this.strafeTimer = 1.5;
  }

  updateAI(dt, player, arena, particles, renderer, enemyProjectiles) {
    if (!player || player.isDead) return;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    this.angle = Math.atan2(dy, dx);

    this.strafeTimer -= dt;
    if (this.strafeTimer <= 0) {
      this.strafeDir *= -1;
      this.strafeTimer = 1.0 + Math.random() * 1.5;
    }

    let moveDir = 0;
    if (dist < 260) {
      moveDir = -1; // back off
    } else if (dist > 440) {
      moveDir = 1; // advance
    }

    const hasLOS = !arena.isRayBlocked(this.x, this.y, player.x, player.y);
    const strafeAngle = this.angle + (Math.PI / 2) * this.strafeDir;
    const targetVx = Math.cos(this.angle) * (moveDir * this.speed * 0.7) + Math.cos(strafeAngle) * (this.speed * 0.65);
    const targetVy = Math.sin(this.angle) * (moveDir * this.speed * 0.7) + Math.sin(strafeAngle) * (this.speed * 0.65);

    this.vx += (targetVx - this.vx) * dt * 3.5;
    this.vy += (targetVy - this.vy) * dt * 3.5;

    if (this.attackTimer > 0) this.attackTimer -= dt;

    // Laser Sniping Aim Phase
    if (this.isSniping) {
      this.snipeLaserTimer -= dt;
      if (this.snipeLaserTimer <= 0) {
        this.isSniping = false;
        this.burstCount = 3;
        this.burstTimer = 0;
      }
      return;
    }

    // Burst Fire
    if (this.burstCount > 0) {
      this.burstTimer -= dt;
      if (this.burstTimer <= 0) {
        this.fireTriArrow(player, particles, enemyProjectiles);
        this.burstCount--;
        this.burstTimer = 0.12;
      }
    } else if (this.attackTimer <= 0 && hasLOS && dist < 600) {
      this.isSniping = true;
      this.snipeLaserTimer = 0.55;
      this.attackTimer = this.attackCooldown;
      if (particles) {
        particles.createSparks(this.x, this.y, 6, '#e5c97b', 160);
      }
    }
  }

  fireTriArrow(player, particles, enemyProjectiles) {
    const bowDist = 30;
    const mx = this.x + Math.cos(this.angle) * bowDist;
    const my = this.y + Math.sin(this.angle) * bowDist;
    const spread = (Math.random() - 0.5) * 0.15;
    const arrowAngle = this.angle + spread;
    const speed = 640;

    enemyProjectiles.push({
      x: mx,
      y: my,
      vx: Math.cos(arrowAngle) * speed,
      vy: Math.sin(arrowAngle) * speed,
      angle: arrowAngle,
      radius: 5,
      color: '#e5c97b',
      damage: this.damage,
      isPlayer: false,
      pierce: 0,
      life: 2.2
    });

    if (particles) {
      particles.createMuzzleFlash(mx, my, arrowAngle, '#e5c97b', 14);
    }
    if (window.soundEngine) {
      window.soundEngine.playPistol();
    }
  }

  renderBody(ctx) {
    // Render Sniping Aim Laser
    if (this.isSniping) {
      ctx.save();
      ctx.strokeStyle = 'rgba(229, 201, 123, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(this.angle) * 450, Math.sin(this.angle) * 450);
      ctx.stroke();
      ctx.restore();
    }

    ctx.rotate(this.angle);

    // Robed Marksman Cloak & Cyber Pauldrons
    ctx.fillStyle = '#220320';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();

    // Oatmeal Anime Hood & Trim
    ctx.fillStyle = '#D9C1A7';
    ctx.beginPath();
    ctx.moveTo(-6, -14);
    ctx.lineTo(12, 0);
    ctx.lineTo(-6, 14);
    ctx.closePath();
    ctx.fill();

    // Glowing Amber Cyber-Visor
    ctx.fillStyle = '#e5c97b';
    ctx.shadowColor = '#e5c97b';
    ctx.shadowBlur = 8;
    ctx.fillRect(6, -4, 6, 8);
    ctx.shadowBlur = 0;

    // Celestial Greatbow / Plasma Arc Rifle
    ctx.strokeStyle = '#e5c97b';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(18, 0, 22, -Math.PI * 0.42, Math.PI * 0.42);
    ctx.stroke();

    // Glowing Bowstring
    ctx.strokeStyle = 'rgba(217, 193, 167, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(18 + Math.cos(-Math.PI * 0.42) * 22, Math.sin(-Math.PI * 0.42) * 22);
    ctx.lineTo(8, 0);
    ctx.lineTo(18 + Math.cos(Math.PI * 0.42) * 22, Math.sin(Math.PI * 0.42) * 22);
    ctx.stroke();
  }
}

// 3. Runic Templar / Iron Vanguard (Heavy Shield + Aegis Shockwave Slam)
class ShieldedSentinel extends BaseEnemy {
  constructor(x, y) {
    super(x, y, {
      radius: 32,
      maxHp: 180,
      speed: 70,
      damage: 16,
      points: 380,
      nanites: 5,
      color: '#D9C1A7',
      type: 'shielded',
      attackCooldown: 3.5
    });
    this.shieldArc = Math.PI * 0.8;
    this.slamTimer = 0;
    this.isPreparingSlam = false;
  }

  takeDamage(amount, knockbackAngle = null, knockbackForce = 0, particles, renderer, bulletAngle = null) {
    if (this.isDead) return false;

    // Check if hit from frontal shield arc
    if (bulletAngle !== null) {
      const incomingDir = (bulletAngle + Math.PI) % (Math.PI * 2);
      let angleDiff = Math.abs(this.angle - incomingDir);
      while (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;

      if (angleDiff < this.shieldArc / 2) {
        // BLOCKED BY RUNIC SHIELD!
        if (particles) {
          particles.createSparks(this.x + Math.cos(this.angle) * 36, this.y + Math.sin(this.angle) * 36, 10, '#e5c97b', 280);
        }
        if (renderer) {
          renderer.addDamageText('BLOCKED', this.x, this.y, false, '#e5c97b');
        }
        if (window.soundEngine) {
          window.soundEngine.playKatanaDeflect();
        }
        return false;
      }
    }

    return super.takeDamage(amount, knockbackAngle, knockbackForce * 0.3, particles, renderer);
  }

  updateAI(dt, player, arena, particles, renderer, enemyProjectiles) {
    if (!player || player.isDead) return;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);
    this.angle = Math.atan2(dy, dx);

    if (this.attackTimer > 0) this.attackTimer -= dt;

    if (this.isPreparingSlam) {
      this.slamTimer -= dt;
      if (particles && Math.random() < 0.4) {
        particles.createSparks(this.x, this.y, 4, '#e5c97b');
      }

      if (this.slamTimer <= 0) {
        this.isPreparingSlam = false;
        if (particles) {
          particles.createShockwave(this.x, this.y, 180, '#D9C1A7', 0.5, 6);
          particles.createSparks(this.x, this.y, 35, '#e5c97b', 360);
        }
        if (renderer) {
          renderer.triggerShake(10);
          renderer.addDecal('scorch', this.x, this.y, 90);
        }
        if (window.soundEngine) {
          window.soundEngine.playExplosion();
        }

        if (dist < 180) {
          player.takeDamage(this.damage, particles, renderer);
        }
      }
      return;
    }

    if (dist < 140 && this.attackTimer <= 0) {
      this.isPreparingSlam = true;
      this.slamTimer = 0.55;
      this.attackTimer = this.attackCooldown;
      return;
    }

    this.vx += Math.cos(this.angle) * this.speed * dt * 2.5;
    this.vy += Math.sin(this.angle) * this.speed * dt * 2.5;
  }

  renderBody(ctx) {
    ctx.rotate(this.angle);

    // Heavy Templar Armor (Obsidian & Dark Plum)
    ctx.fillStyle = '#1c011a';
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.fill();

    // Golden Crest Helmet & Pauldrons
    ctx.fillStyle = '#e5c97b';
    ctx.beginPath();
    ctx.moveTo(-10, -22);
    ctx.lineTo(8, -20);
    ctx.lineTo(4, -10);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(-10, 22);
    ctx.lineTo(8, 20);
    ctx.lineTo(4, 10);
    ctx.closePath();
    ctx.fill();

    // Runic Energy Core
    ctx.fillStyle = '#e5c97b';
    ctx.shadowColor = '#e5c97b';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Massive Radiant Runic Shield Arc
    ctx.strokeStyle = '#D9C1A7';
    ctx.lineWidth = 7.0;
    ctx.shadowColor = '#e5c97b';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(0, 0, 36, -this.shieldArc / 2, this.shieldArc / 2);
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Shield Golden Crest Runes
    ctx.fillStyle = '#e5c97b';
    ctx.fillRect(26, -20, 6, 6);
    ctx.fillRect(26, 14, 6, 6);
  }
}

// 4. Phantom Assassin / Void Shinobi (Shadow Decoy & Ambush)
class PhaseStalker extends BaseEnemy {
  constructor(x, y) {
    super(x, y, {
      radius: 24,
      maxHp: 120,
      speed: 130,
      damage: 14,
      points: 300,
      nanites: 4,
      color: '#b8a9c9',
      type: 'stalker',
      attackCooldown: 3.5
    });
    this.isCloaked = false;
    this.cloakAlpha = 1.0;
    this.teleportTimer = 0;
    this.ambushPrep = 0;
  }

  updateAI(dt, player, arena, particles, renderer, enemyProjectiles) {
    if (!player || player.isDead) return;

    const dx = player.x - this.x;
    const dy = player.y - this.y;
    const dist = Math.hypot(dx, dy);

    if (this.attackTimer > 0) this.attackTimer -= dt;

    if (this.ambushPrep > 0) {
      this.ambushPrep -= dt;
      this.angle = Math.atan2(player.y - this.y, player.x - this.x);

      if (this.ambushPrep <= 0) {
        this.isCloaked = false;
        this.cloakAlpha = 1.0;
        this.vx = Math.cos(this.angle) * 580;
        this.vy = Math.sin(this.angle) * 580;

        if (particles) {
          particles.createShockwave(this.x, this.y, 80, '#b8a9c9', 0.25, 4);
          particles.createSparks(this.x, this.y, 16, '#e5c97b', 280);
        }
        if (window.soundEngine) {
          window.soundEngine.playKatanaLight1();
        }
      }
      return;
    }

    if (!this.isCloaked && this.attackTimer <= 0 && dist > 140) {
      this.isCloaked = true;
      this.teleportTimer = 0.5;
      this.attackTimer = this.attackCooldown;
      if (particles) {
        particles.createShockwave(this.x, this.y, 40, '#b8a9c9', 0.2, 2);
      }
      return;
    }

    if (this.isCloaked) {
      this.cloakAlpha = Math.max(0.1, this.cloakAlpha - dt * 2.5);
      this.teleportTimer -= dt;

      if (this.teleportTimer <= 0) {
        const behindAngle = player.angle + Math.PI + (Math.random() - 0.5) * 0.35;
        const targetX = player.x + Math.cos(behindAngle) * 95;
        const targetY = player.y + Math.sin(behindAngle) * 95;

        this.x = targetX;
        this.y = targetY;
        this.ambushPrep = 0.38;
        this.cloakAlpha = 0.9;

        if (particles) {
          particles.createSparks(this.x, this.y, 18, '#e5c97b', 260);
        }
        if (window.soundEngine) {
          window.soundEngine.playPhantomStep();
        }
      }
      return;
    }

    this.angle = Math.atan2(dy, dx);
    this.vx += Math.cos(this.angle) * this.speed * dt * 3.5;
    this.vy += Math.sin(this.angle) * this.speed * dt * 3.5;
  }

  renderBody(ctx) {
    ctx.globalAlpha = this.cloakAlpha;
    ctx.rotate(this.angle);

    // Shinobi Hood & Shadow Cloak
    ctx.fillStyle = '#1c021a';
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();

    // Flowing Scarf
    ctx.fillStyle = '#b8a9c9';
    ctx.beginPath();
    ctx.moveTo(-12, -4);
    ctx.lineTo(-24, -8);
    ctx.lineTo(-20, 0);
    ctx.closePath();
    ctx.fill();

    // Glowing Shinobi Visor Eyes (Red Trail)
    ctx.fillStyle = '#ff4d6d';
    ctx.shadowColor = '#ff4d6d';
    ctx.shadowBlur = 8;
    ctx.fillRect(8, -4, 5, 2.5);
    ctx.fillRect(8, 2, 5, 2.5);
    ctx.shadowBlur = 0;

    // Dual Glowing Lavender Katanas
    ctx.strokeStyle = '#e5c97b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(6, -14);
    ctx.lineTo(24, -22);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(6, 14);
    ctx.lineTo(24, 22);
    ctx.stroke();

    ctx.globalAlpha = 1.0;
  }
}

window.SwarmerHound = SwarmerHound;
window.TacticalGunner = TacticalGunner;
window.ShieldedSentinel = ShieldedSentinel;
window.PhaseStalker = PhaseStalker;
