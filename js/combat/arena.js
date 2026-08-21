/**
 * ASTRAL SANCTUARY & CELESTIAL ARENA (PHASE 5)
 * Generates the sacred celestial battleground, Ancient Astral Monoliths,
 * Runic Spires, Ethereal Shrines, and Starlight Relic pickups.
 */
class Arena {
  constructor() {
    this.bounds = {
      minX: -950,
      minY: -950,
      maxX: 950,
      maxY: 950
    };

    this.obstacles = [];
    this.barrels = []; // Ethereal Shrines
    this.pickups = []; // Celestial Relics
    this.ambientMotes = [];

    this.generateMap();
    this.initAmbientMotes();
  }

  initAmbientMotes() {
    this.ambientMotes = [];
    for (let i = 0; i < 45; i++) {
      this.ambientMotes.push({
        x: this.bounds.minX + Math.random() * (this.bounds.maxX - this.bounds.minX),
        y: this.bounds.minY + Math.random() * (this.bounds.maxY - this.bounds.minY),
        vx: (Math.random() - 0.5) * 15,
        vy: -15 - Math.random() * 20,
        radius: 1.0 + Math.random() * 1.8,
        color: Math.random() < 0.6 ? '#e5c97b' : '#b8a9c9',
        alpha: 0.2 + Math.random() * 0.4,
        pulse: Math.random() * Math.PI * 2
      });
    }
  }

  generateMap() {
    this.obstacles = [];
    this.barrels = [];
    this.pickups = [];

    // 8 Symmetrical Ancient Astral Monoliths (Runic Stone Barriers)
    const monolithOffsets = [
      { x: -400, y: -400, w: 140, h: 42, isRunic: true },
      { x: 400, y: -400, w: 140, h: 42, isRunic: true },
      { x: -400, y: 400, w: 140, h: 42, isRunic: true },
      { x: 400, y: 400, w: 140, h: 42, isRunic: true },
      { x: -550, y: 0, w: 42, h: 180, isRunic: false },
      { x: 550, y: 0, w: 42, h: 180, isRunic: false },
      { x: 0, y: -550, w: 180, h: 42, isRunic: false },
      { x: 0, y: 550, w: 180, h: 42, isRunic: false }
    ];

    for (const b of monolithOffsets) {
      this.obstacles.push({
        x: b.x,
        y: b.y,
        w: b.w,
        h: b.h,
        isRunic: b.isRunic,
        color: '#1a0118',
        borderColor: '#D9C1A7',
        isSolid: true
      });
    }

    // 4 Corner Sanctum Spires (Weathered celestial obelisks)
    const spires = [
      { x: -700, y: -700 }, { x: 700, y: -700 },
      { x: -700, y: 700 }, { x: 700, y: 700 }
    ];
    for (const p of spires) {
      this.obstacles.push({
        x: p.x,
        y: p.y,
        w: 92,
        h: 92,
        isRunic: true,
        color: '#260223',
        borderColor: '#e5c97b',
        isSolid: true
      });
    }

    // Ethereal Astral Shrines (Sacred burst nodes)
    const shrineCoords = [
      { x: -300, y: -300 }, { x: 300, y: -300 },
      { x: -300, y: 300 }, { x: 300, y: 300 },
      { x: 0, y: -350 }, { x: 0, y: 350 },
      { x: -450, y: -150 }, { x: 450, y: 150 }
    ];

    for (const sc of shrineCoords) {
      this.spawnBarrel(sc.x, sc.y);
    }
  }

  spawnBarrel(x, y) {
    this.barrels.push({
      x,
      y,
      radius: 18,
      hp: 25,
      maxHp: 25,
      flash: 0,
      exploded: false,
      blastRadius: 180,
      damage: 160,
      floatOffset: Math.random() * Math.PI * 2
    });
  }

  spawnPickup(x, y, type = 'nanite') {
    this.pickups.push({
      x,
      y,
      type,
      radius: 14,
      life: 25.0,
      bobTimer: Math.random() * Math.PI * 2
    });
  }

  spawnHealthCapsules(count = 2) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 120 + Math.random() * 380;
      this.pickups.push({
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        type: 'health_capsule',
        radius: 20,
        life: 999.0,
        bobTimer: Math.random() * Math.PI * 2
      });
    }
  }

  checkPlayerPickups(player, particles, renderer) {
    if (!player || player.isDead) return;

    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      const dist = Math.hypot(player.x - p.x, player.y - p.y);

      if (dist < player.radius + p.radius) {
        if (p.type === 'health_capsule') {
          player.heal(50, 50);
          if (particles) {
            particles.createShockwave(p.x, p.y, 80, '#7ea172', 0.35, 5);
            particles.createSparks(p.x, p.y, 28, '#e5c97b', 280);
          }
          if (renderer) {
            renderer.addDamageText('+50 HP & SHIELD!', player.x, player.y - 30, true, '#7ea172');
          }
          if (window.soundEngine) {
            window.soundEngine.playLevelUp();
          }
        } else if (p.type === 'medkit') {
          player.heal(35, 20);
          if (particles) particles.createSparks(p.x, p.y, 14, '#7ea172', 200);
          if (renderer) renderer.addDamageText('+35 HP', player.x, player.y - 25, true, '#7ea172');
          if (window.soundEngine) window.soundEngine.playLevelUp();
        } else if (p.type === 'nanite') {
          if (particles) particles.createSparks(p.x, p.y, 8, '#e5c97b', 160);
          if (window.soundEngine) window.soundEngine.playLevelUp();
        }
        this.pickups.splice(i, 1);
      }
    }
  }

  update(dt, particles, renderer, onExplosionDamage) {
    // 1. Update Floating Ambient Starlight Motes
    for (const mote of this.ambientMotes) {
      mote.x += mote.vx * dt;
      mote.y += mote.vy * dt;
      mote.pulse += dt * 3;

      if (mote.y < this.bounds.minY) {
        mote.y = this.bounds.maxY;
        mote.x = this.bounds.minX + Math.random() * (this.bounds.maxX - this.bounds.minX);
      }
    }

    // 2. Update Ethereal Astral Shrines
    for (let i = this.barrels.length - 1; i >= 0; i--) {
      const b = this.barrels[i];
      b.floatOffset += dt * 2.5;
      if (b.flash > 0) b.flash -= dt;

      if (b.hp <= 0 && !b.exploded) {
        b.exploded = true;
        if (particles) {
          particles.createShockwave(b.x, b.y, b.blastRadius, '#e5c97b', 0.45, 6);
          particles.createSparks(b.x, b.y, 35, '#b8a9c9', 360);
          particles.createSparks(b.x, b.y, 25, '#D9C1A7', 280);
        }
        if (renderer) {
          renderer.triggerShake(7);
          renderer.addDecal('scorch', b.x, b.y, b.blastRadius * 0.45);
        }
        if (window.soundEngine) {
          window.soundEngine.playExplosion();
        }

        if (onExplosionDamage) {
          onExplosionDamage(b.x, b.y, b.blastRadius, b.damage);
        }

        // Drop starlight crystal pickup
        if (Math.random() < 0.8) {
          this.spawnPickup(b.x, b.y, Math.random() < 0.4 ? 'medkit' : 'nanite');
        }

        this.barrels.splice(i, 1);
      }
    }

    // 3. Update Pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      p.bobTimer += dt * 4;

      if (p.life <= 0) {
        this.pickups.splice(i, 1);
      }
    }
  }

  resolveEntityMovement(entity, radius) {
    // 1. Boundary Clamping
    const pad = radius;
    if (entity.x - pad < this.bounds.minX) {
      entity.x = this.bounds.minX + pad;
      entity.vx = 0;
    }
    if (entity.x + pad > this.bounds.maxX) {
      entity.x = this.bounds.maxX - pad;
      entity.vx = 0;
    }
    if (entity.y - pad < this.bounds.minY) {
      entity.y = this.bounds.minY + pad;
      entity.vy = 0;
    }
    if (entity.y + pad > this.bounds.maxY) {
      entity.y = this.bounds.maxY - pad;
      entity.vy = 0;
    }

    // 2. Obstacle Collisions
    for (const obs of this.obstacles) {
      const halfW = obs.w / 2;
      const halfH = obs.h / 2;

      const closestX = Math.max(obs.x - halfW, Math.min(entity.x, obs.x + halfW));
      const closestY = Math.max(obs.y - halfH, Math.min(entity.y, obs.y + halfH));

      const dx = entity.x - closestX;
      const dy = entity.y - closestY;
      const distSq = dx * dx + dy * dy;

      if (distSq < radius * radius && distSq > 0) {
        const dist = Math.sqrt(distSq);
        const overlap = radius - dist;
        const nx = dx / dist;
        const ny = dy / dist;

        entity.x += nx * overlap;
        entity.y += ny * overlap;

        const dot = entity.vx * nx + entity.vy * ny;
        if (dot < 0) {
          entity.vx -= dot * nx;
          entity.vy -= dot * ny;
        }
      }
    }
  }

  isRayBlocked(x1, y1, x2, y2) {
    for (const obs of this.obstacles) {
      if (this.lineIntersectsRect(x1, y1, x2, y2, obs)) {
        return true;
      }
    }
    return false;
  }

  lineIntersectsRect(x1, y1, x2, y2, rect) {
    const rx = rect.x - rect.w / 2;
    const ry = rect.y - rect.h / 2;
    const rw = rect.w;
    const rh = rect.h;

    return (
      this.lineIntersectsLine(x1, y1, x2, y2, rx, ry, rx + rw, ry) ||
      this.lineIntersectsLine(x1, y1, x2, y2, rx + rw, ry, rx + rw, ry + rh) ||
      this.lineIntersectsLine(x1, y1, x2, y2, rx + rw, ry + rh, rx, ry + rh) ||
      this.lineIntersectsLine(x1, y1, x2, y2, rx, ry + rh, rx, ry)
    );
  }

  lineIntersectsLine(x1, y1, x2, y2, x3, y3, x4, y4) {
    const uA = ((x4 - x3) * (y1 - y3) - (y4 - y3) * (x1 - x3)) / ((y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1));
    const uB = ((x2 - x1) * (y1 - y3) - (y2 - y1) * (x1 - x3)) / ((y4 - y3) * (x2 - x1) - (x4 - x3) * (y2 - y1));
    return uA >= 0 && uA <= 1 && uB >= 0 && uB <= 1;
  }

  draw(ctx) {
    // 1. Draw Ambient Floating Starlight Motes
    for (const mote of this.ambientMotes) {
      ctx.save();
      ctx.globalAlpha = mote.alpha * (0.7 + Math.sin(mote.pulse) * 0.3);
      ctx.fillStyle = mote.color;
      ctx.beginPath();
      ctx.arc(mote.x, mote.y, mote.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Draw Ancient Astral Monoliths & Sanctum Spires
    for (const obs of this.obstacles) {
      const halfW = obs.w / 2;
      const halfH = obs.h / 2;

      ctx.save();
      ctx.translate(obs.x, obs.y);

      // Monolith Shadow
      ctx.fillStyle = 'rgba(10, 1, 10, 0.6)';
      ctx.fillRect(-halfW + 6, -halfH + 6, obs.w, obs.h);

      // Monolith Stone Body
      ctx.fillStyle = obs.color;
      ctx.fillRect(-halfW, -halfH, obs.w, obs.h);

      // Celestial Gold / Oatmeal Bevel Border
      ctx.strokeStyle = obs.borderColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(-halfW, -halfH, obs.w, obs.h);

      // Engraved Celestial Runes
      if (obs.isRunic) {
        ctx.strokeStyle = 'rgba(229, 201, 123, 0.45)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        // Cross runic mandala
        ctx.moveTo(-halfW + 10, 0);
        ctx.lineTo(halfW - 10, 0);
        ctx.moveTo(0, -halfH + 10);
        ctx.lineTo(0, halfH - 10);
        ctx.stroke();

        ctx.fillStyle = '#e5c97b';
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
    }

    // 3. Draw Ethereal Astral Shrines
    for (const b of this.barrels) {
      const floatY = Math.sin(b.floatOffset) * 3;
      ctx.save();
      ctx.translate(b.x, b.y + floatY);

      if (b.flash > 0) {
        ctx.fillStyle = '#ffffff';
      } else {
        // Obsidian altar base
        ctx.fillStyle = '#1c011a';
      }
      ctx.beginPath();
      ctx.arc(0, 0, b.radius, 0, Math.PI * 2);
      ctx.fill();

      // Glowing Runic Crystal Core
      ctx.fillStyle = '#e5c97b';
      ctx.shadowColor = '#e5c97b';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.moveTo(0, -b.radius * 0.7);
      ctx.lineTo(b.radius * 0.6, 0);
      ctx.lineTo(0, b.radius * 0.7);
      ctx.lineTo(-b.radius * 0.6, 0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#D9C1A7';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.shadowBlur = 0;

      ctx.restore();
    }

    // 4. Draw Starlight Relic Pickups
    for (const p of this.pickups) {
      const bobY = Math.sin(p.bobTimer) * 4;
      ctx.save();
      ctx.translate(p.x, p.y + bobY);

      if (p.type === 'health_capsule') {
        // Nano-Health Stim Capsule (Glowing Green/Gold Capsule with Medical Cross)
        ctx.fillStyle = '#1c031c';
        ctx.strokeStyle = '#7ea172';
        ctx.lineWidth = 2.5;
        ctx.shadowColor = '#7ea172';
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.ellipse(0, 0, 14, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Glowing Medical Cross
        ctx.fillStyle = '#7ea172';
        ctx.fillRect(-2.5, -6, 5, 12);
        ctx.fillRect(-6, -2.5, 12, 5);

        // Holographic Rotating Ring
        ctx.strokeStyle = 'rgba(229, 201, 123, 0.7)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 0, 19, 7, p.bobTimer * 0.8, 0, Math.PI * 2);
        ctx.stroke();
      } else if (p.type === 'nanite') {
        // Starlight Diamond Shard
        ctx.fillStyle = '#e5c97b';
        ctx.shadowColor = '#e5c97b';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(7, 0);
        ctx.lineTo(0, 9);
        ctx.lineTo(-7, 0);
        ctx.closePath();
        ctx.fill();
      } else if (p.type === 'medkit') {
        // Celestial Health Lotus
        ctx.fillStyle = '#b84a5a';
        ctx.shadowColor = '#b84a5a';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f5ebe0';
        ctx.fillRect(-2, -5, 4, 10);
        ctx.fillRect(-5, -2, 10, 4);
      } else {
        // Aegis Shield Relic
        ctx.fillStyle = '#b8a9c9';
        ctx.shadowColor = '#b8a9c9';
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ctx.restore();
    }
  }
}

window.Arena = Arena;
