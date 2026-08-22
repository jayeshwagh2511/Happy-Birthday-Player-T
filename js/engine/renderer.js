/**
 * RENDERER & CAMERA ENGINE
 * Manages viewport transforms, screen shake, theme lighting, floor decals, floating text, and minimap.
 */
class Renderer {
  constructor(canvas, minimapCanvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.minimapCanvas = minimapCanvas;
    this.minimapCtx = minimapCanvas ? minimapCanvas.getContext('2d') : null;

    // Viewport dimensions
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.resizeCanvas();

    // Camera state
    this.camera = {
      x: 0,
      y: 0,
      zoom: 1.0,
      targetZoom: 1.0,
      viewportWidth: this.width,
      viewportHeight: this.height,
      shake: 0,
      shakeAngle: 0
    };

    // Hit-stop freeze frame timer
    this.freezeTimer = 0;

    // Floor decals (blood, scorch marks, shell casings)
    this.decals = [];
    this.maxDecals = 350;

    // Floating combat numbers
    this.damageTexts = [];

    // Lighting emitters queue
    this.lights = [];

    const onViewportChange = () => {
      this.resizeCanvas();
      if (typeof requestAnimationFrame === 'function') {
        requestAnimationFrame(() => this.resizeCanvas());
      }
      setTimeout(() => this.resizeCanvas(), 100);
    };

    window.addEventListener('resize', onViewportChange);
    window.addEventListener('fullscreenchange', onViewportChange);
    window.addEventListener('webkitfullscreenchange', onViewportChange);
    window.addEventListener('mozfullscreenchange', onViewportChange);
    window.addEventListener('MSFullscreenChange', onViewportChange);
    window.addEventListener('orientationchange', onViewportChange);
  }

  resizeCanvas() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = this.width;
    this.canvas.height = this.height;
    if (this.camera) {
      this.camera.viewportWidth = this.width;
      this.camera.viewportHeight = this.height;
    }
  }

  triggerShake(intensity = 8) {
    if (window.saveManager) {
      const settings = window.saveManager.loadSettings();
      if (settings.screenShake === false) return;
    }
    this.camera.shake = Math.min(this.camera.shake + intensity, 25);
    this.camera.shakeAngle = Math.random() * Math.PI * 2;
  }

  triggerFreeze(ms = 30) {
    this.freezeTimer = ms / 1000;
  }

  addDecal(type, x, y, radius = 16, color = null, angle = 0) {
    const t = window.Theme || {};
    const defaultColor = color || (type === 'blood' ? (t.mutedRed || '#b84a5a') : 'rgba(20, 4, 20, 0.7)');
    
    this.decals.push({
      type,
      x,
      y,
      radius,
      color: defaultColor,
      angle,
      alpha: 0.85,
      scale: 0.8 + Math.random() * 0.4
    });
    if (this.decals.length > this.maxDecals) {
      this.decals.shift();
    }
  }

  addDamageText(text, x, y, isCrit = false, color = null) {
    const t = window.Theme || {};
    const textColor = color || (isCrit ? (t.softGold || '#e5c97b') : (t.secondary || '#D9C1A7'));

    this.damageTexts.push({
      text,
      x: x + (Math.random() * 20 - 10),
      y: y - 10,
      vx: (Math.random() * 2 - 1) * 30,
      vy: -90 - Math.random() * 40,
      isCrit,
      color: textColor,
      life: 0.75,
      maxLife: 0.75,
      scale: isCrit ? 1.3 : 1.0
    });
  }

  addLight(x, y, radius, color, intensity = 0.5) {
    this.lights.push({ x, y, radius, color, intensity });
  }

  update(dt, targetX, targetY) {
    // Process freeze frames
    if (this.freezeTimer > 0) {
      this.freezeTimer -= dt;
      return false;
    }

    // Camera follow player with smooth lerp
    const lerpSpeed = 8.0;
    this.camera.x += (targetX - this.camera.x) * Math.min(1, dt * lerpSpeed);
    this.camera.y += (targetY - this.camera.y) * Math.min(1, dt * lerpSpeed);

    // Zoom lerp
    this.camera.zoom += (this.camera.targetZoom - this.camera.zoom) * Math.min(1, dt * 6);

    // Shake decay
    if (this.camera.shake > 0) {
      this.camera.shake -= dt * 30;
      if (this.camera.shake < 0) this.camera.shake = 0;
    }

    // Update floating damage texts
    for (let i = this.damageTexts.length - 1; i >= 0; i--) {
      const dtObj = this.damageTexts[i];
      dtObj.life -= dt;
      dtObj.x += dtObj.vx * dt;
      dtObj.y += dtObj.vy * dt;
      dtObj.vy += 120 * dt; // gravity
      if (dtObj.life <= 0) {
        this.damageTexts.splice(i, 1);
      }
    }

    return true;
  }

  beginRender() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);
    this.lights = [];

    ctx.save();
    // Center of viewport
    ctx.translate(this.width / 2, this.height / 2);

    // Camera shake
    if (this.camera.shake > 0) {
      const sx = Math.cos(this.camera.shakeAngle) * this.camera.shake;
      const sy = Math.sin(this.camera.shakeAngle) * this.camera.shake;
      ctx.translate(sx, sy);
    }

    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);
  }

  endRender() {
    this.renderLights();
    this.renderDamageTexts();
    this.ctx.restore();
  }

  renderFloor(arena) {
    const ctx = this.ctx;
    const { minX, minY, maxX, maxY } = arena.bounds;
    const t = window.Theme || {};

    // Dark plum background
    ctx.fillStyle = t.bgDark || '#0e040f';
    ctx.fillRect(minX, minY, maxX - minX, maxY - minY);

    // Grid lines in warm oatmeal / gold tint
    ctx.strokeStyle = t.gridLine || 'rgba(217, 193, 167, 0.07)';
    ctx.lineWidth = 1;
    const gridSize = 80;

    const startX = Math.floor(minX / gridSize) * gridSize;
    const startY = Math.floor(minY / gridSize) * gridSize;

    ctx.beginPath();
    for (let x = startX; x <= maxX; x += gridSize) {
      ctx.moveTo(x, minY);
      ctx.lineTo(x, maxY);
    }
    for (let y = startY; y <= maxY; y += gridSize) {
      ctx.moveTo(minX, y);
      ctx.lineTo(maxX, y);
    }
    ctx.stroke();

    // Central Celestial Rings
    ctx.strokeStyle = t.arenaRingInner || 'rgba(217, 193, 167, 0.16)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 260, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = t.arenaRingOuter || 'rgba(184, 169, 201, 0.16)';
    ctx.beginPath();
    ctx.arc(0, 0, 520, 0, Math.PI * 2);
    ctx.stroke();

    // Floor decals (blood, scorch)
    this.renderDecals();

    // Arena boundary forcefield glow
    ctx.strokeStyle = t.arenaBorder || '#D9C1A7';
    ctx.lineWidth = 3;
    ctx.shadowColor = t.arenaBorder || '#D9C1A7';
    ctx.shadowBlur = 12;
    ctx.strokeRect(minX, minY, maxX - minX, maxY - minY);
    ctx.shadowBlur = 0;
  }

  renderDecals() {
    const ctx = this.ctx;
    for (let i = 0; i < this.decals.length; i++) {
      const d = this.decals[i];
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(d.angle);
      ctx.globalAlpha = d.alpha;

      if (d.type === 'blood') {
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, d.radius * d.scale, d.radius * 0.6 * d.scale, 0, 0, Math.PI * 2);
        ctx.fill();
        // Droplets
        ctx.beginPath();
        ctx.arc(d.radius * 0.8, d.radius * 0.3, d.radius * 0.2, 0, Math.PI * 2);
        ctx.arc(-d.radius * 0.6, -d.radius * 0.5, d.radius * 0.25, 0, Math.PI * 2);
        ctx.fill();
      } else if (d.type === 'scorch') {
        ctx.fillStyle = 'rgba(18, 4, 18, 0.7)';
        ctx.beginPath();
        ctx.arc(0, 0, d.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(217, 193, 167, 0.2)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1.0;
  }

  renderLights() {
    const ctx = this.ctx;
    if (this.lights.length === 0) return;

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < this.lights.length; i++) {
      const l = this.lights[i];
      const grad = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.radius);
      grad.addColorStop(0, l.color);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = grad;
      ctx.globalAlpha = l.intensity;
      ctx.beginPath();
      ctx.arc(l.x, l.y, l.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  renderDamageTexts() {
    const ctx = this.ctx;
    const t = window.Theme || {};

    for (let i = 0; i < this.damageTexts.length; i++) {
      const dt = this.damageTexts[i];
      const alpha = Math.min(1, dt.life / (dt.maxLife * 0.3));
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(dt.x, dt.y);

      if (dt.isCrit) {
        ctx.font = '800 16px Cinzel, Georgia, serif';
        ctx.fillStyle = t.softGold || '#e5c97b';
        ctx.shadowColor = t.softGold || '#e5c97b';
        ctx.shadowBlur = 8;
        ctx.fillText(`CRIT ${dt.text}`, 0, 0);
      } else {
        ctx.font = 'bold 13px Rajdhani, sans-serif';
        ctx.fillStyle = dt.color || (t.secondary || '#D9C1A7');
        ctx.fillText(dt.text, 0, 0);
      }
      ctx.restore();
    }
  }

  renderMinimap(player, enemies, boss, arena) {
    if (!this.minimapCtx) return;
    const mctx = this.minimapCtx;
    const w = this.minimapCanvas.width;
    const h = this.minimapCanvas.height;
    const t = window.Theme || {};

    mctx.clearRect(0, 0, w, h);

    // Arena map bounds
    const arenaW = arena.bounds.maxX - arena.bounds.minX;
    const arenaH = arena.bounds.maxY - arena.bounds.minY;
    const scaleX = w / arenaW;
    const scaleY = h / arenaH;

    const toMapX = (wx) => (wx - arena.bounds.minX) * scaleX;
    const toMapY = (wy) => (wy - arena.bounds.minY) * scaleY;

    // Obstacles
    mctx.fillStyle = t.minimapObstacle || 'rgba(51, 2, 47, 0.65)';
    for (const obs of arena.obstacles) {
      mctx.fillRect(toMapX(obs.x - obs.w / 2), toMapY(obs.y - obs.h / 2), obs.w * scaleX, obs.h * scaleY);
    }

    // Enemies
    mctx.fillStyle = t.minimapEnemy || '#b84a5a';
    for (const enemy of enemies) {
      if (enemy.isDead) continue;
      mctx.beginPath();
      mctx.arc(toMapX(enemy.x), toMapY(enemy.y), 2.5, 0, Math.PI * 2);
      mctx.fill();
    }

    // Bosses
    const bossesList = Array.isArray(boss) ? boss : (boss ? [boss] : []);
    mctx.fillStyle = t.minimapBoss || '#e5c97b';
    mctx.shadowColor = t.minimapBoss || '#e5c97b';
    mctx.shadowBlur = 4;
    for (const b of bossesList) {
      if (b && !b.isDead) {
        mctx.beginPath();
        mctx.arc(toMapX(b.x), toMapY(b.y), 5, 0, Math.PI * 2);
        mctx.fill();
      }
    }
    mctx.shadowBlur = 0;

    // Player
    if (player && !player.isDead) {
      mctx.fillStyle = t.minimapPlayer || '#D9C1A7';
      mctx.shadowColor = t.minimapPlayer || '#D9C1A7';
      mctx.shadowBlur = 6;
      mctx.beginPath();
      mctx.arc(toMapX(player.x), toMapY(player.y), 3.5, 0, Math.PI * 2);
      mctx.fill();

      // Heading line
      mctx.strokeStyle = t.minimapPlayer || '#D9C1A7';
      mctx.lineWidth = 1.5;
      mctx.beginPath();
      mctx.moveTo(toMapX(player.x), toMapY(player.y));
      mctx.lineTo(toMapX(player.x + Math.cos(player.angle) * 80), toMapY(player.y + Math.sin(player.angle) * 80));
      mctx.stroke();
      mctx.shadowBlur = 0;
    }
  }
}

window.Renderer = Renderer;
