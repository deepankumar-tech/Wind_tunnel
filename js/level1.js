/**
 * Level 1 (Sector 01 — Intake) Wind Tunnel Environment.
 * Uses normalized (0..1) coordinates so all elements stay visible on one screen.
 */
export class Level1Environment {
  constructor() {
    this.time = 0;

    // Normalized layout definitions (relative to playable tunnel area)
    this.startArea = { x: 0.05, y: 0.62, w: 0.11, h: 0.18 };
    this.targetArea = { x: 0.78, y: 0.20, w: 0.16, h: 0.26 };

    this.fanBays = [
      { id: 'FAN BAY 01', x: 0.21, y: 0.72, w: 0.11, h: 0.12 },
      { id: 'FAN BAY 02', x: 0.52, y: 0.72, w: 0.11, h: 0.12 },
    ];

    this.platforms = [
      { x: 0.04, y: 0.80, w: 0.14, h: 0.03 }, // Start deck
      { x: 0.28, y: 0.56, w: 0.18, h: 0.03 }, // Mid-left step
      { x: 0.54, y: 0.44, w: 0.18, h: 0.03 }, // Mid-right step
      { x: 0.82, y: 0.42, w: 0.14, h: 0.03 }, // Target deck
    ];

    this.obstacles = [
      { x: 0.44, y: 0.10, w: 0.035, h: 0.16, label: 'BAFFLE A' },
      { x: 0.66, y: 0.62, w: 0.035, h: 0.22, label: 'BAFFLE B' },
    ];

    // Airflow stream particles
    this.flowParticles = Array.from({ length: 36 }, (_, i) => ({
      progress: i / 36,
      laneOffset: ((i % 6) - 2.5) * 0.035,
      speed: 0.18 + (i % 4) * 0.04,
      length: 28 + (i % 3) * 14,
    }));

    // Success animation state
    this.successParticles = [];
    this.successRingRadius = 0;
    this.successActive = false;
  }

  triggerSuccess(x, y) {
    this.successActive = true;
    this.successRingRadius = 10;
    this.successParticles = Array.from({ length: 24 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 24;
      const speed = 90 + Math.random() * 140;
      return {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 1.0,
      };
    });
  }

  resetSuccess() {
    this.successActive = false;
    this.successParticles = [];
    this.successRingRadius = 0;
  }

  update(dt) {
    this.time += dt;
    for (const p of this.flowParticles) {
      p.progress = (p.progress + p.speed * dt) % 1;
    }

    if (this.successActive) {
      this.successRingRadius += 160 * dt;
      for (const sp of this.successParticles) {
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.life = Math.max(0, sp.life - dt * 1.1);
      }
    }
  }

  /**
   * Check if the lightweight ball has reached the TARGET zone.
   */
  isBallInTarget(ball, width, height) {
    const topWall = Math.max(36, height * 0.12);
    const playableH = height - topWall * 2;
    const tx = this.targetArea.x * width;
    const ty = topWall + this.targetArea.y * playableH;
    const tw = this.targetArea.w * width;
    const th = this.targetArea.h * playableH;

    return (
      ball.x >= tx &&
      ball.x <= tx + tw &&
      ball.y >= ty &&
      ball.y <= ty + th
    );
  }

  render(ctx, width, height) {
    const topWall = Math.max(36, height * 0.12);
    const playableH = height - topWall * 2;

    const toPx = (nx, ny, nw = 0, nh = 0) => ({
      x: nx * width,
      y: topWall + ny * playableH,
      w: nw * width,
      h: nh * playableH,
    });

    this.#drawAirflowEffects(ctx, width, topWall, playableH);
    this.#drawFanBays(ctx, toPx);
    this.#drawPlatforms(ctx, toPx);
    this.#drawObstacles(ctx, toPx);
    this.#drawStartArea(ctx, toPx);
    this.#drawTargetArea(ctx, toPx);
    this.#drawSuccessAnimation(ctx, toPx);
  }

  #drawSuccessAnimation(ctx, toPx) {
    if (!this.successActive) return;
    const r = toPx(this.targetArea.x, this.targetArea.y, this.targetArea.w, this.targetArea.h);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;

    ctx.save();
    if (this.successRingRadius < 180) {
      ctx.beginPath();
      ctx.arc(cx, cy, this.successRingRadius, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(52, 211, 153, ${Math.max(0, 1 - this.successRingRadius / 180)})`;
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    for (const sp of this.successParticles) {
      if (sp.life <= 0) continue;
      ctx.fillStyle = `rgba(52, 211, 153, ${sp.life})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  #drawStartArea(ctx, toPx) {
    const r = toPx(this.startArea.x, this.startArea.y, this.startArea.w, this.startArea.h);
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 3);

    ctx.save();
    ctx.fillStyle = `rgba(56, 189, 248, ${0.10 + pulse * 0.08})`;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)';
    ctx.lineWidth = 2;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeRect(r.x, r.y, r.w, r.h);

    ctx.fillStyle = '#38bdf8';
    ctx.font = 'bold 12px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('START', r.x + r.w / 2, r.y + r.h / 2 + 4);
    ctx.restore();
  }

  #drawTargetArea(ctx, toPx) {
    const r = toPx(this.targetArea.x, this.targetArea.y, this.targetArea.w, this.targetArea.h);
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 4);

    ctx.save();
    ctx.fillStyle = `rgba(16, 185, 129, ${0.12 + pulse * 0.1})`;
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.85)';
    ctx.lineWidth = 2;
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeRect(r.x, r.y, r.w, r.h);

    // Beacon ring
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 14 + pulse * 5, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(52, 211, 153, ${0.45 - pulse * 0.2})`;
    ctx.stroke();

    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 12px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('TARGET', r.x + r.w / 2, r.y + r.h / 2 + 4);
    ctx.restore();
  }

  #drawFanBays(ctx, toPx) {
    ctx.save();
    for (const bay of this.fanBays) {
      const r = toPx(bay.x, bay.y, bay.w, bay.h);
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)';
      ctx.lineWidth = 1.5;
      ctx.fillStyle = 'rgba(245, 158, 11, 0.06)';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeRect(r.x, r.y, r.w, r.h);

      ctx.setLineDash([]);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '11px Consolas, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(bay.id, r.x + r.w / 2, r.y + r.h / 2 + 4);
    }
    ctx.restore();
  }

  #drawPlatforms(ctx, toPx) {
    ctx.save();
    for (const plat of this.platforms) {
      const r = toPx(plat.x, plat.y, plat.w, plat.h);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(r.x, r.y, r.w, r.h);

      // Top metallic highlight
      ctx.fillStyle = '#64748b';
      ctx.fillRect(r.x, r.y, r.w, 3);

      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
    ctx.restore();
  }

  #drawObstacles(ctx, toPx) {
    ctx.save();
    for (const obs of this.obstacles) {
      const r = toPx(obs.x, obs.y, obs.w, obs.h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(r.x, r.y, r.w, r.h);

      // Hazard border
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x, r.y, r.w, r.h);

      // Caution stripe accent
      ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
      ctx.fillRect(r.x + 3, r.y + 4, r.w - 6, 10);
      ctx.fillRect(r.x + 3, r.y + r.h - 14, r.w - 6, 10);
    }
    ctx.restore();
  }

  #drawAirflowEffects(ctx, width, topWall, playableH) {
    ctx.save();
    for (const p of this.flowParticles) {
      const t = p.progress;
      const x = (0.1 + t * 0.8) * width;
      // Gentle S-curve airflow path from lower-left start toward upper-right target
      const baseNy = 0.68 - t * 0.36 + Math.sin(t * Math.PI * 2) * 0.06;
      const y = topWall + (baseNy + p.laneOffset) * playableH;

      ctx.strokeStyle = 'rgba(125, 211, 252, 0.32)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + p.length, y - 4);
      ctx.stroke();
    }
    ctx.restore();
  }
}
