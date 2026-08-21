/**
 * COMBAT ENGINE & COLLISION RESOLVER
 * Handles projectile impacts, katana bullet deflection, Tesla chain arcs, damage formulas, and combo multiplier ranking.
 */
class CombatEngine {
  constructor() {
    this.playerProjectiles = [];
    this.enemyProjectiles = [];
    this.score = 0;
    this.nanites = 0;
    this.kills = 0;

    // Combo Flow Multiplier
    this.combo = 1.0;
    this.maxCombo = 1.0;
    this.comboTimer = 0;
    this.comboMaxTimer = 3.5;
    this.comboHits = 0;
  }

  addScore(basePoints) {
    const gained = Math.round(basePoints * this.combo);
    this.score += gained;
    return gained;
  }

  registerHit() {
    this.comboHits++;
    this.comboTimer = this.comboMaxTimer;
    this.combo = Math.min(5.0, 1.0 + Math.floor(this.comboHits / 3) * 0.25);
    if (this.combo > this.maxCombo) {
      this.maxCombo = this.combo;
    }
    this.updateComboHUD();
  }

  updateCombo(dt) {
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1.0;
        this.comboHits = 0;
        this.updateComboHUD();
      } else {
        const fillEl = document.getElementById('combo-meter-fill');
        if (fillEl) {
          fillEl.style.width = `${(this.comboTimer / this.comboMaxTimer) * 100}%`;
        }
      }
    }
  }

  updateComboHUD() {
    const comboCont = document.getElementById('combo-container');
    const rankEl = document.getElementById('combo-rank');
    const multEl = document.getElementById('combo-multiplier');

    if (!comboCont || !rankEl || !multEl) return;

    if (this.combo > 1.0) {
      comboCont.classList.remove('combo-hidden');
      multEl.textContent = `x${this.combo.toFixed(1)}`;

      let rank = 'D';
      let rankClass = 'rank-d';
      if (this.combo >= 4.5) { rank = 'SSS'; rankClass = 'rank-sss'; }
      else if (this.combo >= 3.5) { rank = 'S'; rankClass = 'rank-s'; }
      else if (this.combo >= 2.5) { rank = 'A'; rankClass = 'rank-a'; }
      else if (this.combo >= 1.8) { rank = 'B'; rankClass = 'rank-b'; }
      else if (this.combo >= 1.3) { rank = 'C'; rankClass = 'rank-c'; }

      rankEl.textContent = rank;
      rankEl.className = rankClass;
    } else {
      comboCont.classList.add('combo-hidden');
    }
  }

  update(dt, player, enemies, boss, arena, particles, renderer) {
    this.updateCombo(dt);

    // 1. Process Katana Melee Swing Hitbox & Deflection
    if (player.isAttacking || player.isMeleeSwinging) {
      this.processMeleeSwing(player, enemies, boss, particles, renderer);
    }

    // 2. Process Player Projectiles
    this.processPlayerProjectiles(dt, player, enemies, boss, arena, particles, renderer);

    // 3. Process Enemy Projectiles (Time Break slow down applies to hostile bullets)
    const enemyDt = player.timeBreakActive > 0 ? dt * 0.2 : dt;
    this.processEnemyProjectiles(enemyDt, player, arena, particles, renderer);
  }

  getTargetList(enemies, boss) {
    if (Array.isArray(boss)) {
      return [...enemies, ...boss.filter(b => b && !b.isDead)];
    }
    return (boss && !boss.isDead) ? [...enemies, boss] : enemies;
  }

  processMeleeSwing(player, enemies, boss, particles, renderer) {
    const allTargets = this.getTargetList(enemies, boss);
    const reach = player.currentReach || player.meleeReach || 80;
    const arc = player.currentArc || player.meleeArc || (Math.PI * 0.8);
    const baseDamage = player.currentDamage || player.meleeDamage || 70;
    const knockbackForce = player.currentKnockback || 180;

    // Check Enemy Hits
    for (const enemy of allTargets) {
      if (enemy.isDead) continue;
      if (player.hasHitThisSwing && player.hasHitThisSwing.has(enemy)) continue;

      const dx = enemy.x - player.x;
      const dy = enemy.y - player.y;
      const dist = Math.hypot(dx, dy);

      if (dist < reach + enemy.radius) {
        let isHit = false;

        if (arc >= Math.PI * 1.9) {
          // 360-degree whirlwind cleave hits in all directions
          isHit = true;
        } else {
          const angleToTarget = Math.atan2(dy, dx);
          let angleDiff = Math.abs(player.angle - angleToTarget);
          while (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;
          if (angleDiff < arc / 2) {
            isHit = true;
          }
        }

        if (isHit) {
          if (player.hasHitThisSwing) player.hasHitThisSwing.add(enemy);

          const angleToTarget = Math.atan2(dy, dx);
          const isCrit = Math.random() < player.perks.critChance;
          const dmg = baseDamage * player.perks.damageMultiplier * (isCrit ? player.perks.critDamage : 1.0);

          const killed = enemy.takeDamage(dmg, angleToTarget, knockbackForce, particles, renderer);
          const textColor = isCrit ? '#e5c97b' : (player.attackType === 'finisher' ? '#e5c97b' : '#D9C1A7');
          renderer.addDamageText(Math.round(dmg), enemy.x, enemy.y, isCrit, textColor);
          renderer.triggerFreeze(25);
          this.registerHit();

          if (window.soundEngine) {
            window.soundEngine.playBladeImpact();
          }

          // Tesla Chain Lightning Perk
          if (player.perks.chainLightning > 0) {
            this.triggerChainLightning(enemy, allTargets, dmg * 0.4, particles, renderer);
          }

          if (killed) {
            this.handleKill(enemy, player, particles, renderer);
          }
        }
      }
    }

    // Deflect Enemy Bullets!
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      const dx = ep.x - player.x;
      const dy = ep.y - player.y;
      const dist = Math.hypot(dx, dy);

      if (dist < reach + 20) {
        let canDeflect = false;
        if (arc >= Math.PI * 1.9) {
          canDeflect = true;
        } else {
          const angleToProj = Math.atan2(dy, dx);
          let angleDiff = Math.abs(player.angle - angleToProj);
          while (angleDiff > Math.PI) angleDiff = Math.PI * 2 - angleDiff;
          if (angleDiff < arc / 2) {
            canDeflect = true;
          }
        }

        if (canDeflect) {
          // DEFLECT BULLET! Turn it into a friendly supercharged projectile
          this.enemyProjectiles.splice(i, 1);
          this.playerProjectiles.push({
            x: ep.x,
            y: ep.y,
            vx: Math.cos(player.angle) * 1100,
            vy: Math.sin(player.angle) * 1100,
            angle: player.angle,
            radius: 5,
            color: '#e5c97b',
            damage: 75,
            isPlayer: true,
            pierce: 2,
            hitEntities: new Set(),
            life: 1.5
          });

          if (particles) {
            particles.createShockwave(ep.x, ep.y, 40, '#D9C1A7', 0.2, 2);
            particles.createSparks(ep.x, ep.y, 10, '#e5c97b', 280);
          }
          if (renderer) renderer.triggerShake(3);
          if (window.soundEngine) window.soundEngine.playKatanaDeflect();
        }
      }
    }
  }

  processPlayerProjectiles(dt, player, enemies, boss, arena, particles, renderer) {
    const allTargets = this.getTargetList(enemies, boss);

    for (let i = this.playerProjectiles.length - 1; i >= 0; i--) {
      const p = this.playerProjectiles[i];
      p.life -= dt;

      // Handle Railgun Hitscan
      if (p.isHitscan) {
        this.processRailgunHitscan(p, allTargets, player, particles, renderer);
        this.playerProjectiles.splice(i, 1);
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      // Spawn subtle smoke / void trail
      if (p.isVoidSlash && particles) {
        particles.createVoidTrail(p.x, p.y, p.angle);
      } else if (p.isExplosive && particles && Math.random() < 0.4) {
        particles.createSmokePuff(p.x, p.y, 1, 'rgba(255, 50, 50, 0.4)');
      }

      // Check Obstacle Collisions (Void Slash pierces obstacles)
      let hitObstacle = false;
      if (!p.isVoidSlash) {
        for (const obs of arena.obstacles) {
          if (this.checkCircleRect(p.x, p.y, p.radius, obs)) {
            hitObstacle = true;
            break;
          }
        }
      }

      // Check Explosive Barrels
      for (const b of arena.barrels) {
        if (Math.hypot(p.x - b.x, p.y - b.y) < p.radius + b.radius) {
          b.hp -= p.damage;
          b.flash = 0.1;
          if (!p.isVoidSlash) hitObstacle = true;
          break;
        }
      }

      if (hitObstacle) {
        if (p.isExplosive) {
          this.triggerExplosion(p.x, p.y, p.blastRadius, p.damage, allTargets, player, particles, renderer);
        } else if (particles) {
          particles.createSparks(p.x, p.y, 6, p.color);
        }
        this.playerProjectiles.splice(i, 1);
        continue;
      }

      // Check Enemy Collisions
      let bulletConsumed = false;
      for (const enemy of allTargets) {
        if (enemy.isDead || p.hitEntities.has(enemy)) continue;

        const dist = Math.hypot(p.x - enemy.x, p.y - enemy.y);
        if (dist < p.radius + enemy.radius) {
          p.hitEntities.add(enemy);

          if (p.isExplosive) {
            this.triggerExplosion(p.x, p.y, p.blastRadius, p.damage, allTargets, player, particles, renderer);
            bulletConsumed = true;
            break;
          } else {
            const isCrit = Math.random() < player.perks.critChance;
            const dmg = p.damage * player.perks.damageMultiplier * (isCrit ? player.perks.critDamage : 1.0);
            const knockAngle = p.angle;

            const killed = enemy.takeDamage(dmg, knockAngle, 180, particles, renderer, p.angle);
            renderer.addDamageText(Math.round(dmg), p.x, p.y, isCrit, isCrit ? '#ffe600' : p.color);
            this.registerHit();

            // Tesla Chain Lightning Perk
            if (player.perks.chainLightning > 0) {
              this.triggerChainLightning(enemy, allTargets, dmg * 0.5, particles, renderer);
            }

            if (killed) {
              this.handleKill(enemy, player, particles, renderer);
            }

            if (p.pierce > 0) {
              p.pierce--;
            } else {
              bulletConsumed = true;
              break;
            }
          }
        }
      }

      if (bulletConsumed || p.life <= 0) {
        if (p.isExplosive && p.life <= 0) {
          this.triggerExplosion(p.x, p.y, p.blastRadius, p.damage, allTargets, player, particles, renderer);
        }
        this.playerProjectiles.splice(i, 1);
      }
    }
  }

  processRailgunHitscan(p, allTargets, player, particles, renderer) {
    for (const enemy of allTargets) {
      if (enemy.isDead) continue;
      const dist = this.distPointToSegment(enemy.x, enemy.y, p.x1, p.y1, p.x2, p.y2);
      if (dist < enemy.radius + 14) {
        const isCrit = Math.random() < player.perks.critChance;
        const dmg = p.damage * (isCrit ? player.perks.critDamage : 1.0);
        const hitAngle = Math.atan2(p.y2 - p.y1, p.x2 - p.x1);

        const killed = enemy.takeDamage(dmg, hitAngle, 300, particles, renderer);
        renderer.addDamageText(Math.round(dmg), enemy.x, enemy.y, isCrit, '#00f3ff');
        this.registerHit();

        if (killed) {
          this.handleKill(enemy, player, particles, renderer);
        }
      }
    }
  }

  triggerExplosion(x, y, radius, damage, allTargets, player, particles, renderer) {
    if (particles) {
      particles.createShockwave(x, y, radius, '#ff0055', 0.35, 6);
      particles.createSparks(x, y, 30, '#ff7700', 350);
      particles.createSmokePuff(x, y, 6, 'rgba(255, 80, 0, 0.6)');
    }
    if (renderer) {
      renderer.triggerShake(10);
      renderer.addDecal('scorch', x, y, radius * 0.65);
    }
    if (window.soundEngine) {
      window.soundEngine.playExplosion();
    }

    for (const enemy of allTargets) {
      if (enemy.isDead) continue;
      const dist = Math.hypot(enemy.x - x, enemy.y - y);
      if (dist < radius + enemy.radius) {
        const falloff = 1 - dist / (radius + enemy.radius);
        const dmg = damage * Math.max(0.3, falloff);
        const angle = Math.atan2(enemy.y - y, enemy.x - x);

        const killed = enemy.takeDamage(dmg, angle, 350, particles, renderer);
        renderer.addDamageText(Math.round(dmg), enemy.x, enemy.y, false, '#ff7700');
        this.registerHit();

        if (killed) {
          this.handleKill(enemy, player, particles, renderer);
        }
      }
    }
  }

  triggerChainLightning(sourceEnemy, allTargets, dmg, particles, renderer) {
    let targetsHit = 0;
    for (const other of allTargets) {
      if (other === sourceEnemy || other.isDead) continue;
      const dist = Math.hypot(other.x - sourceEnemy.x, other.y - sourceEnemy.y);
      if (dist < 260 && targetsHit < 3) {
        targetsHit++;
        other.takeDamage(dmg, null, 0, particles, renderer);
        renderer.addDamageText(Math.round(dmg), other.x, other.y, false, '#00f3ff');
        if (particles) {
          particles.createLightningArc(sourceEnemy.x, sourceEnemy.y, other.x, other.y, '#00f3ff');
        }
      }
    }
  }

  processEnemyProjectiles(dt, player, arena, particles, renderer) {
    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const ep = this.enemyProjectiles[i];
      ep.life -= dt;
      ep.x += ep.vx * dt;
      ep.y += ep.vy * dt;

      // Obstacle collision
      let hitObs = false;
      for (const obs of arena.obstacles) {
        if (this.checkCircleRect(ep.x, ep.y, ep.radius, obs)) {
          hitObs = true;
          break;
        }
      }

      if (hitObs) {
        if (particles) particles.createSparks(ep.x, ep.y, 4, ep.color);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }

      // Check Player Collision
      if (!player.isDead) {
        const dist = Math.hypot(ep.x - player.x, ep.y - player.y);
        if (dist < ep.radius + player.radius) {
          const hurt = player.takeDamage(ep.damage, particles, renderer);
          if (hurt) {
            this.enemyProjectiles.splice(i, 1);
            continue;
          }
        }
      }

      if (ep.life <= 0) {
        this.enemyProjectiles.splice(i, 1);
      }
    }
  }

  handleKill(enemy, player, particles, renderer) {
    this.kills++;
    this.nanites += enemy.nanites;
    this.addScore(enemy.points);

    // Nanite Vampirism Perk
    if (player.perks.vampire > 0) {
      player.heal(5 * player.perks.vampire, 10 * player.perks.vampire);
    }
  }

  checkCircleRect(cx, cy, cr, rect) {
    const halfW = rect.w / 2;
    const halfH = rect.h / 2;
    const closestX = Math.max(rect.x - halfW, Math.min(cx, rect.x + halfW));
    const closestY = Math.max(rect.y - halfH, Math.min(cy, rect.y + halfH));
    const dx = cx - closestX;
    const dy = cy - closestY;
    return (dx * dx + dy * dy) < (cr * cr);
  }

  distPointToSegment(px, py, x1, y1, x2, y2) {
    const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
    if (l2 === 0) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
  }

  drawProjectiles(ctx) {
    // 1. Player Projectiles
    for (const p of this.playerProjectiles) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.angle);
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 8;

      if (p.isVoidSlash) {
        // High-velocity crescent spatial wave
        ctx.strokeStyle = '#b8a9c9';
        ctx.lineWidth = 6;
        ctx.shadowColor = '#e5c97b';
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
        ctx.strokeStyle = '#f5ebe0';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      } else if (p.isExplosive) {
        ctx.beginPath();
        ctx.arc(0, 0, p.radius, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Bullet capsule tracer
        ctx.fillRect(-8, -p.radius / 2, 16, p.radius);
      }
      ctx.restore();
    }

    // 2. Enemy Projectiles
    for (const ep of this.enemyProjectiles) {
      ctx.save();
      ctx.translate(ep.x, ep.y);
      ctx.rotate(ep.angle);
      ctx.fillStyle = ep.color;
      ctx.shadowColor = ep.color;
      ctx.shadowBlur = 8;
      ctx.fillRect(-6, -ep.radius / 2, 12, ep.radius);
      ctx.restore();
    }
  }
}

window.CombatEngine = CombatEngine;
