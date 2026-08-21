/**
 * BASE ENEMY ENTITY & AI STATE MACHINE
 * Plum / Oatmeal / Lavender themed shadow entities with health bars, obstacle avoidance, and hit reaction.
 */
class BaseEnemy {
  constructor(x, y, config) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.radius = config.radius || 18;
    this.maxHp = config.maxHp || 60;
    this.hp = this.maxHp;
    this.speed = config.speed || 160;
    this.damage = config.damage || 15;
    this.points = config.points || 100;
    this.nanites = config.nanites || 1;
    this.color = config.color || '#b8a9c9';
    this.type = config.type || 'swarmer';

    this.angle = Math.random() * Math.PI * 2;
    this.state = 'CHASE';
    this.stateTimer = 0;
    this.attackCooldown = config.attackCooldown || 1.5;
    this.attackTimer = Math.random() * this.attackCooldown;

    this.hitFlash = 0;
    this.isDead = false;
    this.staggerTimer = 0;
    this.walkCycle = Math.random() * 10;
    this.showHealthTimer = 0;
  }

  takeDamage(amount, knockbackAngle = null, knockbackForce = 0, particles, renderer, bulletAngle = null) {
    if (this.isDead) return false;

    this.hp -= amount;
    this.hitFlash = 0.12;
    this.showHealthTimer = 3.0;

    // Apply knockback
    if (knockbackAngle !== null && knockbackForce > 0) {
      this.vx += Math.cos(knockbackAngle) * knockbackForce;
      this.vy += Math.sin(knockbackAngle) * knockbackForce;
      this.staggerTimer = 0.15;
    }

    if (particles) {
      particles.createBloodSplatter(this.x, this.y, 6, '#b84a5a', knockbackAngle);
      particles.createSparks(this.x, this.y, 5, '#e5c97b', 240);
    }

    if (this.hp <= 0) {
      this.hp = 0;
      this.die(particles, renderer);
      return true;
    }
    return false;
  }

  die(particles, renderer) {
    this.isDead = true;
    if (particles) {
      particles.createShockwave(this.x, this.y, 40, '#b8a9c9', 0.25, 3);
      particles.createSparks(this.x, this.y, 18, '#e5c97b', 280);
      particles.createBloodSplatter(this.x, this.y, 16, '#33022F');
    }
    if (renderer) {
      renderer.addDecal('blood', this.x, this.y, this.radius * 1.5);
    }
    if (window.soundEngine) {
      window.soundEngine.playEnemyDeath();
    }
  }

  update(dt, player, arena, particles, renderer, enemyProjectiles) {
    if (this.isDead) return;

    if (this.hitFlash > 0) this.hitFlash -= dt;
    if (this.showHealthTimer > 0) this.showHealthTimer -= dt;
    if (this.staggerTimer > 0) this.staggerTimer -= dt;
    this.walkCycle += dt * 8;

    if (this.staggerTimer <= 0) {
      this.updateAI(dt, player, arena, particles, renderer, enemyProjectiles);
    }

    // Apply friction and speed caps
    this.vx *= Math.max(0, 1 - dt * 3.5);
    this.vy *= Math.max(0, 1 - dt * 3.5);

    // Apply movement
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Resolve Obstacle Collisions
    arena.resolveEntityMovement(this, this.radius);

    // Melee touch attack on Player
    if (player && !player.isDead) {
      const dist = Math.hypot(player.x - this.x, player.y - this.y);
      if (dist < this.radius + player.radius) {
        if (this.type === 'swarmer' || this.type === 'stalker') {
          player.takeDamage(this.damage, particles, renderer);
        }
      }
    }
  }

  updateAI(dt, player, arena, particles, renderer, enemyProjectiles) {
    // Implemented in subclasses
  }

  draw(ctx) {
    if (this.isDead) return;

    ctx.save();
    ctx.translate(this.x, this.y);

    // Hit Flash
    if (this.hitFlash > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#e5c97b';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(0, 0, this.radius + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    } else {
      this.renderBody(ctx);
    }

    ctx.restore();

    // Floating Health Bar
    if (this.showHealthTimer > 0 && this.hp < this.maxHp) {
      this.drawHealthBar(ctx);
    }
  }

  drawHealthBar(ctx) {
    const bw = this.radius * 2.2;
    const bh = 4;
    const bx = this.x - bw / 2;
    const by = this.y - this.radius - 12;
    const ratio = Math.max(0, this.hp / this.maxHp);

    ctx.fillStyle = 'rgba(14, 2, 14, 0.8)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);

    ctx.fillStyle = '#b84a5a';
    ctx.fillRect(bx, by, bw * ratio, bh);
  }

  renderBody(ctx) {
    // Implemented in subclasses
  }
}

window.BaseEnemy = BaseEnemy;
