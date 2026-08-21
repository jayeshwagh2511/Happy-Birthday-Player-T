/**
 * PARTICLE & VISUAL EFFECTS SYSTEM
 * Manages high-performance combat VFX: sparks, blood splatters, shell casings, shockwaves, laser beams, and ghost trails.
 */
class ParticleSystem {
  constructor() {
    this.particles = [];
    this.beams = [];
    this.shockwaves = [];
    this.ghosts = [];
    this.maxParticles = 600;
  }

  createSparks(x, y, count = 10, color = '#ffe600', speed = 250, spread = Math.PI * 2, baseAngle = 0) {
    for (let i = 0; i < count; i++) {
      const angle = baseAngle + (Math.random() - 0.5) * spread;
      const vel = (0.3 + Math.random() * 0.7) * speed;
      this.particles.push({
        type: 'spark',
        x,
        y,
        vx: Math.cos(angle) * vel,
        vy: Math.sin(angle) * vel,
        size: 1.5 + Math.random() * 2,
        color,
        life: 0.15 + Math.random() * 0.25,
        maxLife: 0.4,
        gravity: 180
      });
    }
  }

  createBloodSplatter(x, y, count = 8, color = '#ff0055', dirAngle = null) {
    for (let i = 0; i < count; i++) {
      const angle = dirAngle !== null ? dirAngle + (Math.random() - 0.5) * 1.4 : Math.random() * Math.PI * 2;
      const speed = 80 + Math.random() * 200;
      this.particles.push({
        type: 'blood',
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: 2 + Math.random() * 3,
        color,
        life: 0.2 + Math.random() * 0.3,
        maxLife: 0.5,
        gravity: 300
      });
    }
  }

  createShellCasing(x, y, angle) {
    const ejectAngle = angle + Math.PI / 2 + (Math.random() - 0.5) * 0.4;
    const speed = 120 + Math.random() * 80;
    this.particles.push({
      type: 'shell',
      x,
      y,
      vx: Math.cos(ejectAngle) * speed,
      vy: Math.sin(ejectAngle) * speed,
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 25,
      width: 6,
      height: 2.5,
      color: '#ffd700',
      life: 0.8,
      maxLife: 0.8,
      bounced: 0,
      gravity: 500
    });
  }

  createSmokePuff(x, y, count = 4, color = 'rgba(200, 220, 255, 0.4)') {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 15 + Math.random() * 30;
      this.particles.push({
        type: 'smoke',
        x: x + (Math.random() - 0.5) * 10,
        y: y + (Math.random() - 0.5) * 10,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 15,
        size: 8 + Math.random() * 12,
        growth: 20 + Math.random() * 15,
        color,
        life: 0.4 + Math.random() * 0.3,
        maxLife: 0.7
      });
    }
  }

  createMuzzleFlash(x, y, angle, color = '#00f3ff', size = 20) {
    this.particles.push({
      type: 'muzzle',
      x,
      y,
      angle,
      color,
      size,
      life: 0.06,
      maxLife: 0.06
    });
  }

  createLaserBeam(x1, y1, x2, y2, color = '#00f3ff', width = 6, duration = 0.2) {
    this.beams.push({
      x1,
      y1,
      x2,
      y2,
      color,
      width,
      life: duration,
      maxLife: duration
    });
  }

  createShockwave(x, y, maxRadius = 80, color = '#D9C1A7', duration = 0.35, lineWidth = 3) {
    this.shockwaves.push({
      x,
      y,
      radius: 0,
      maxRadius,
      color,
      lineWidth,
      life: duration,
      maxLife: duration
    });
  }

  createChronosRing(x, y, maxRadius = 360, duration = 0.6) {
    this.shockwaves.push({
      x,
      y,
      radius: 0,
      maxRadius,
      color: '#e5c97b',
      lineWidth: 4,
      life: duration,
      maxLife: duration
    });
    this.createSparks(x, y, 16, '#b8a9c9', 240);
  }

  createPhantomBlink(x, y) {
    this.createShockwave(x, y, 45, '#e5c97b', 0.22, 3);
    this.createSparks(x, y, 12, '#33022F', 180);
    this.createSparks(x, y, 10, '#f5ebe0', 220);
  }

  createVoidTrail(x, y, angle) {
    this.particles.push({
      type: 'spark',
      x: x + (Math.random() - 0.5) * 8,
      y: y + (Math.random() - 0.5) * 8,
      vx: -Math.cos(angle) * (60 + Math.random() * 80),
      vy: -Math.sin(angle) * (60 + Math.random() * 80),
      size: 2.5,
      color: '#b8a9c9',
      life: 0.18,
      maxLife: 0.18
    });
  }

  createGhostTrail(x, y, angle, color = '#b8a9c9') {
    this.ghosts.push({
      x,
      y,
      angle,
      color,
      life: 0.22,
      maxLife: 0.22
    });
  }

  createLightningArc(x1, y1, x2, y2, color = '#e5c97b', segments = 5) {
    const points = [{ x: x1, y: y1 }];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);

    for (let i = 1; i < segments; i++) {
      const t = i / segments;
      const px = x1 + dx * t + (Math.random() - 0.5) * (dist * 0.25);
      const py = y1 + dy * t + (Math.random() - 0.5) * (dist * 0.25);
      points.push({ x: px, y: py });
    }
    points.push({ x: x2, y: y2 });

    this.beams.push({
      points,
      color,
      width: 3,
      life: 0.15,
      maxLife: 0.15
    });
  }

  update(dt, renderer) {
    // 1. Regular particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;

      if (p.life <= 0) {
        if (p.type === 'blood' && renderer) {
          renderer.addDecal('blood', p.x, p.y, p.size * 2, p.color, Math.random() * Math.PI * 2);
        }
        this.particles.splice(i, 1);
        continue;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (p.gravity) {
        p.vy += p.gravity * dt;
      }

      if (p.type === 'smoke') {
        p.size += p.growth * dt;
      }

      if (p.type === 'shell') {
        p.rotation += p.rotSpeed * dt;
      }
    }

    // 2. Beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.beams.splice(i, 1);
      }
    }

    // 3. Shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life -= dt;
      const progress = 1 - sw.life / sw.maxLife;
      sw.radius = sw.maxRadius * Math.sin(progress * Math.PI / 2);
      if (sw.life <= 0) {
        this.shockwaves.splice(i, 1);
      }
    }

    // 4. Ghost trails
    for (let i = this.ghosts.length - 1; i >= 0; i--) {
      const g = this.ghosts[i];
      g.life -= dt;
      if (g.life <= 0) {
        this.ghosts.splice(i, 1);
      }
    }
  }

  draw(ctx) {
    // 1. Ghost trails
    for (let i = 0; i < this.ghosts.length; i++) {
      const g = this.ghosts[i];
      const alpha = g.life / g.maxLife * 0.4;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(g.x, g.y);
      ctx.rotate(g.angle);
      ctx.fillStyle = g.color;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Beams / Lightning
    for (let i = 0; i < this.beams.length; i++) {
      const b = this.beams[i];
      const alpha = b.life / b.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = b.color;
      ctx.lineWidth = b.width;
      ctx.shadowColor = b.color;
      ctx.shadowBlur = 12;

      if (b.points) {
        ctx.beginPath();
        ctx.moveTo(b.points[0].x, b.points[0].y);
        for (let j = 1; j < b.points.length; j++) {
          ctx.lineTo(b.points[j].x, b.points[j].y);
        }
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        // Core white line
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = b.width * 0.4;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Shockwaves
    for (let i = 0; i < this.shockwaves.length; i++) {
      const sw = this.shockwaves[i];
      const alpha = sw.life / sw.maxLife;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = sw.color;
      ctx.lineWidth = sw.lineWidth * alpha;
      ctx.shadowColor = sw.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Particles (Additive for sparks, normal for blood/smoke)
    ctx.save();
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      const alpha = p.life / p.maxLife;
      ctx.globalAlpha = alpha;

      if (p.type === 'spark') {
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 6;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
      } else if (p.type === 'blood') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'shell') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rotation);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.width / 2, -p.height / 2, p.width, p.height);
        ctx.restore();
      } else if (p.type === 'smoke') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.type === 'muzzle') {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.ellipse(p.size * 0.8, 0, p.size, p.size * 0.4, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();
  }
}

window.ParticleSystem = ParticleSystem;
