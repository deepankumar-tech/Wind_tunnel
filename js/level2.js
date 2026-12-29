/**
 * Level 2 (Sector 02 — Turbine Core) Wind Tunnel Environment.
 * Features narrow passages, moving blockers, 3 fan bays, and a recessed target zone,
 * all within a single-screen normalized (0..1) layout.
 */
export class Level2Environment {
  constructor() {
    this.time = 0;

    this.startArea = { x: 0.04, y: 0.64, w: 0.10, h: 0.18 };
    this.targetArea = { x: 0.86, y: 0.12, w: 0.10, h: 0.16 };

    this.fanBays = [
      { id: 'FAN BAY 01', x: 0.17, y: 0.76, w: 0.10, h: 0.11 },
      { id: 'FAN BAY 02', x: 0.44, y: 0.68, w: 0.10, h: 0.11 },
      { id: 'FAN BAY 03', x: 0.71, y: 0.76, w: 0.10, h: 0.11 },
    ];

    this.platforms = [
      { x: 0.03, y: 0.82, w: 0.13, h: 0.03 }, // Start deck
      { x: 0.24, y: 0.56, w: 0.14, h: 0.03 }, // Lower-mid step
      { x: 0.50, y: 0.42, w: 0.15, h: 0.03 }, // Center bridge
      { x: 0.84, y: 0.28, w: 0.13, h: 0.03 }, // Target ledge
    ];

    // Static obstacles creating tighter passages
    this.obstacles = [
      { x: 0.34, y: 0.08, w: 0.035, h: 0.35 }, // Upper-left baffle (tighter)
      { x: 0.34, y: 0.54, w: 0.035, h: 0.18 }, // Lower-left narrow gate
      { x: 0.62, y: 0.08, w: 0.035, h: 0.25 }, // Upper-mid baffle (tighter)
      { x: 0.76, y: 0.32, w: 0.035, h: 0.36 }, // Right-side divider
    ];

    // Faster moving blockers (both horizontal and vertical, smooth & predictable)
    this.movingBlockers = [
      { axis: 'y', baseX: 0.46, baseY: 0.20, w: 0.035, h: 0.16, x: 0.46, y: 0.20, amp: 0.12, speed: 2.3, phase: 0 },
      { axis: 'y', baseX: 0.70, baseY: 0.36, w: 0.035, h: 0.15, x: 0.70, y: 0.36, amp: 0.14, speed: 2.8, phase: Math.PI },
      { axis: 'x', baseX: 0.44, baseY: 0.50, w: 0.10, h: 0.035, x: 0.44, y: 0.50, amp: 0.10, speed: 2.1, phase: Math.PI * 0.5 },
      { axis: 'x', baseX: 0.78, baseY: 0.22, w: 0.08, h: 0.03, x: 0.78, y: 0.22, amp: 0.06, speed: 2.5, phase: 0 },
    ];

    this.flowParticles = Array.from({ length: 42 }, (_, i) => ({
      progress: i / 42,
      laneOffset: ((i % 6) - 2.5) * 0.03,
      speed: 0.24 + (i % 4) * 0.05,
      length: 30 + (i % 3) * 14,
    }));

    this.successParticles = [];
    this.successRingRadius = 0;
    this.successActive = false;
  }

  getColliders() {
    return [...this.platforms, ...this.obstacles, ...this.movingBlockers];
  }

  triggerSuccess(x, y) {
    this.successActive = true;
    this.successRingRadius = 10;
    this.successParticles = Array.from({ length: 24 }, (_, i) => {
      const angle = (Math.PI * 2 * i) / 24;
      const speed = 90 + Math.random() * 140;
      return { x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1.0 };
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

    // Smooth, predictable sinusoidal oscillation along X or Y
    for (const mb of this.movingBlockers) {
      const offset = Math.sin(this.time * mb.speed + mb.phase) * mb.amp;
      if (mb.axis === 'x') {
        mb.x = mb.baseX + offset;
      } else {
        mb.y = mb.baseY + offset;
      }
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

  isBallInTarget(ball, width, height) {
    const topWall = Math.max(36, height * 0.12);
    const playableH = height - topWall * 2;
    const tx = this.targetArea.x * width;
    const ty = topWall + this.targetArea.y * playableH;
    const tw = this.targetArea.w * width;
    const th = this.targetArea.h * playableH;

    return ball.x >= tx && ball.x <= tx + tw && ball.y >= ty && ball.y <= ty + th;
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
    this.#drawObstacles(ctx, toPx, this.obstacles, '#f59e0b');
    this.#drawBlockerTracks(ctx, toPx);
    this.#drawObstacles(ctx, toPx, this.movingBlockers, '#ef4444');
    this.#drawStartArea(ctx, toPx);
    this.#drawTargetArea(ctx, toPx);
    this.#drawSuccessAnimation(ctx, toPx);
  }

  #drawStartArea(ctx, toPx) {
    const r = toPx(this.startArea.x, this.startArea.y, this.startArea.w, this.startArea.h);
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 3);
    ctx.save();
    ctx.fillStyle = `rgba(56, 189, 248, ${0.1 + pulse * 0.08})`;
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
    ctx.beginPath();
    ctx.arc(r.x + r.w / 2, r.y + r.h / 2, 12 + pulse * 5, 0, Math.PI * 2);
    ctx.strokeStyle = `rgba(52, 211, 153, ${0.45 - pulse * 0.2})`;
    ctx.stroke();
    ctx.fillStyle = '#34d399';
    ctx.font = 'bold 11px Consolas, monospace';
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
      ctx.font = '10px Consolas, monospace';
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
      ctx.fillStyle = '#64748b';
      ctx.fillRect(r.x, r.y, r.w, 3);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
    ctx.restore();
  }

  #drawBlockerTracks(ctx, toPx) {
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(239, 68, 68, 0.3)';
    ctx.lineWidth = 1.5;
    for (const mb of this.movingBlockers) {
      if (mb.axis === 'x') {
        const start = toPx(mb.baseX - mb.amp + mb.w / 2, mb.baseY + mb.h / 2);
        const end = toPx(mb.baseX + mb.amp + mb.w / 2, mb.baseY + mb.h / 2);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      } else {
        const start = toPx(mb.baseX + mb.w / 2, mb.baseY - mb.amp + mb.h / 2);
        const end = toPx(mb.baseX + mb.w / 2, mb.baseY + mb.amp + mb.h / 2);
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  #drawObstacles(ctx, toPx, list, borderColor) {
    ctx.save();
    for (const obs of list) {
      const r = toPx(obs.x, obs.y, obs.w, obs.h);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(r.x, r.y, r.w, r.h);
      ctx.strokeStyle = borderColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(r.x, r.y, r.w, r.h);
    }
    ctx.restore();
  }

  #drawAirflowEffects(ctx, width, topWall, playableH) {
    ctx.save();
    for (const p of this.flowParticles) {
      const t = p.progress;
      const x = (0.08 + t * 0.84) * width;
      const baseNy = 0.65 - t * 0.45 + Math.sin(t * Math.PI * 3) * 0.05;
      const y = topWall + (baseNy + p.laneOffset) * playableH;
      ctx.strokeStyle = 'rgba(125, 211, 252, 0.28)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + p.length, y - 5);
      ctx.stroke();
    }
    ctx.restore();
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
}
