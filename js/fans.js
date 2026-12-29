/**
 * Controllable industrial wind fans with directional airflow particles
 * and aerodynamic force application on lightweight objects.
 */
export class FanManager {
  constructor() {
    this.fans = [];
    this.selectedIndex = 0;
    this.isDragging = false;
  }

  /**
   * Initialize fans from Level 1 fan bay definitions.
   * @param {Array} fanBays
   */
  initFromBays(fanBays) {
    this.fans = fanBays.map((bay, idx) => ({
      id: bay.id,
      bay: { ...bay },
      nx: bay.x + bay.w / 2,
      ny: bay.y + bay.h / 2,
      radius: 22,
      angle: idx === 0 ? -Math.PI * 0.26 : -Math.PI * 0.22, // aimed smoothly toward target
      strength: 1.35, // 0.3 .. 2.0
      bladePhase: Math.random() * Math.PI * 2,
      range: 320,
      coneHalfAngle: 0.50,
      particles: Array.from({ length: 22 }, () => ({
        t: Math.random(),
        offset: (Math.random() - 0.5) * 2,
        speed: 0.7 + Math.random() * 0.6,
      })),
    }));
    this.selectedIndex = 0;
  }

  getSelectedFan() {
    return this.fans[this.selectedIndex] || null;
  }

  adjustStrength(delta) {
    const fan = this.getSelectedFan();
    if (!fan) return;
    fan.strength = Math.max(0.3, Math.min(2.0, +(fan.strength + delta).toFixed(2)));
  }

  rotateSelected(deltaAngle) {
    const fan = this.getSelectedFan();
    if (!fan) return;
    fan.angle += deltaAngle;
  }

  handlePointerDown(px, py, width, height) {
    const topWall = Math.max(36, height * 0.12);
    const playableH = height - topWall * 2;

    for (let i = 0; i < this.fans.length; i++) {
      const f = this.fans[i];
      const fx = f.nx * width;
      const fy = topWall + f.ny * playableH;
      const dist = Math.hypot(px - fx, py - fy);
      if (dist <= f.radius + 24) {
        this.selectedIndex = i;
        this.isDragging = true;
        return true;
      }
    }
    return false;
  }

  handlePointerMove(px, py, width, height) {
    if (!this.isDragging) return;
    const fan = this.getSelectedFan();
    if (!fan) return;

    const topWall = Math.max(36, height * 0.12);
    const playableH = height - topWall * 2;

    // Convert pointer position to normalized coordinates and clamp within permitted fan bay
    const rawNx = px / width;
    const rawNy = (py - topWall) / playableH;

    const padX = Math.min(0.02, fan.bay.w * 0.2);
    const padY = Math.min(0.02, fan.bay.h * 0.2);

    fan.nx = Math.max(fan.bay.x + padX, Math.min(fan.bay.x + fan.bay.w - padX, rawNx));
    fan.ny = Math.max(fan.bay.y + padY, Math.min(fan.bay.y + fan.bay.h - padY, rawNy));
  }

  handlePointerUp() {
    this.isDragging = false;
  }

  /**
   * Update fan blades, airflow particles, and apply wind force to all lightweight objects.
   */
  update(dt, width, height, balls = []) {
    const topWall = Math.max(36, height * 0.12);
    const playableH = height - topWall * 2;

    for (const fan of this.fans) {
      fan.bladePhase += dt * (6 + fan.strength * 10);

      for (const p of fan.particles) {
        p.t += dt * p.speed * (0.7 + fan.strength * 0.8);
        if (p.t >= 1) {
          p.t = 0;
          p.offset = (Math.random() - 0.5) * 2;
        }
      }

      const fx = fan.nx * width;
      const fy = topWall + fan.ny * playableH;
      for (const ball of balls) {
        this.#applyWindForce(fan, fx, fy, ball, dt);
      }
    }
  }

  #applyWindForce(fan, fx, fy, ball, dt) {
    const dx = ball.x - fx;
    const dy = ball.y - fy;
    const dist = Math.hypot(dx, dy);

    if (dist > fan.range || dist < 1) return;

    const angleToBall = Math.atan2(dy, dx);
    let angleDiff = angleToBall - fan.angle;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;

    if (Math.abs(angleDiff) > fan.coneHalfAngle) return;

    const radialFalloff = 1 - dist / fan.range;
    const angularFalloff = 1 - Math.abs(angleDiff) / fan.coneHalfAngle;
    const forceMag = (2600 * fan.strength * radialFalloff * (0.45 + 0.55 * angularFalloff)) / (ball.mass || 1);

    ball.vx += Math.cos(fan.angle) * forceMag * dt;
    ball.vy += Math.sin(fan.angle) * forceMag * dt;
    ball.omega += (angleDiff * 0.8) * dt;
  }

  render(ctx, width, height) {
    const topWall = Math.max(36, height * 0.12);
    const playableH = height - topWall * 2;

    for (let i = 0; i < this.fans.length; i++) {
      const fan = this.fans[i];
      const fx = fan.nx * width;
      const fy = topWall + fan.ny * playableH;
      const isSelected = i === this.selectedIndex;

      this.#drawAirflowCone(ctx, fan, fx, fy);
      this.#drawFanUnit(ctx, fan, fx, fy, isSelected);
    }
  }

  #drawAirflowCone(ctx, fan, fx, fy) {
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(fan.angle);

    // Subtle directional cone
    const grad = ctx.createLinearGradient(0, 0, fan.range, 0);
    grad.addColorStop(0, `rgba(56, 189, 248, ${0.14 * fan.strength})`);
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, fan.range, -fan.coneHalfAngle, fan.coneHalfAngle);
    ctx.closePath();
    ctx.fill();

    // Animated airflow particles
    for (const p of fan.particles) {
      const dist = p.t * fan.range;
      const spread = dist * Math.tan(fan.coneHalfAngle) * 0.85 * p.offset;
      const alpha = (1 - p.t) * 0.65;

      ctx.strokeStyle = `rgba(186, 230, 253, ${alpha})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(dist, spread);
      ctx.lineTo(dist + 14 + fan.strength * 8, spread);
      ctx.stroke();
    }

    ctx.restore();
  }

  #drawFanUnit(ctx, fan, fx, fy, isSelected) {
    ctx.save();
    ctx.translate(fx, fy);

    // Glowing fan aura
    const aura = ctx.createRadialGradient(0, 0, fan.radius * 0.4, 0, 0, fan.radius * 1.9);
    aura.addColorStop(0, isSelected ? 'rgba(251, 191, 36, 0.28)' : 'rgba(56, 189, 248, 0.2)');
    aura.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, fan.radius * 1.9, 0, Math.PI * 2);
    ctx.fill();

    // Selection ring
    if (isSelected) {
      ctx.beginPath();
      ctx.arc(0, 0, fan.radius + 7, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Fan housing
    ctx.beginPath();
    ctx.arc(0, 0, fan.radius, 0, Math.PI * 2);
    ctx.fillStyle = '#0f172a';
    ctx.fill();
    ctx.strokeStyle = isSelected ? '#fbbf24' : '#475569';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Spinning blades
    ctx.save();
    ctx.rotate(fan.bladePhase);
    ctx.fillStyle = '#38bdf8';
    for (let b = 0; b < 3; b++) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.beginPath();
      ctx.ellipse(8, 0, 8, 3.5, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Direction nozzle indicator
    ctx.save();
    ctx.rotate(fan.angle);
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(fan.radius + 6, 0);
    ctx.lineTo(fan.radius - 2, -5);
    ctx.lineTo(fan.radius - 2, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Strength label
    ctx.fillStyle = '#e2e8f0';
    ctx.font = '10px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.round(fan.strength * 100)}%`, 0, fan.radius + 18);

    ctx.restore();
  }
}
