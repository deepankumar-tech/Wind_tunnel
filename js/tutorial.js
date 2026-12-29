/**
 * Interactive 5-step visual tutorial for Level 1.
 * Draws animated pointer arrows and short instructions, and can be skipped anytime.
 */
export class Level1Tutorial {
  constructor() {
    this.active = true;
    this.step = 0; // 0..4
    this.time = 0;
    this.steps = [
      '1/5: Click or tap a FAN to select it.',
      '2/5: Use ↺ / ↻ buttons or Q / E to change fan direction.',
      '3/5: Airflow particles push objects in the cone. Use +/- or Wheel for power.',
      '4/5: Drag a fan inside its bay to redirect the lightweight objects!',
      '5/5: Guide any object into the green TARGET zone!',
    ];
  }

  reset() {
    this.active = true;
    this.step = 0;
    this.time = 0;
  }

  skip() {
    this.active = false;
  }

  onFanSelected() {
    if (this.active && this.step === 0) this.step = 1;
  }

  onFanRotated() {
    if (this.active && this.step === 1) this.step = 2;
  }

  onPowerAdjusted() {
    if (this.active && this.step === 2) this.step = 3;
  }

  onFanDragged() {
    if (this.active && this.step === 3) this.step = 4;
  }

  getInstruction() {
    if (!this.active) {
      return 'TRAINING: Aim & move the 2 fans to guide an object into the green TARGET zone.';
    }
    return this.steps[this.step] || this.steps[4];
  }

  update(dt) {
    if (!this.active) return;
    this.time += dt;
  }

  render(ctx, width, height, fans, level1) {
    if (!this.active) return;

    const topWall = Math.max(36, height * 0.12);
    const playableH = height - topWall * 2;
    const bounce = Math.sin(this.time * 5) * 8;

    const selectedFan = fans.getSelectedFan();

    if (this.step === 0 && fans.fans[0]) {
      const fx = fans.fans[0].nx * width;
      const fy = topWall + fans.fans[0].ny * playableH;
      this.#drawArrow(ctx, fx, fy - 75 + bounce, fx, fy - 34, '#fbbf24');
    } else if (this.step === 1 && selectedFan) {
      const fx = selectedFan.nx * width;
      const fy = topWall + selectedFan.ny * playableH;
      this.#drawArrow(ctx, fx + 55, fy - 45 + bounce, fx + 28, fy - 18, '#38bdf8');
    } else if (this.step === 2 && selectedFan) {
      const fx = selectedFan.nx * width;
      const fy = topWall + selectedFan.ny * playableH;
      const tx = fx + Math.cos(selectedFan.angle) * 110;
      const ty = fy + Math.sin(selectedFan.angle) * 110;
      this.#drawArrow(ctx, tx, ty - 45 + bounce, tx, ty - 10, '#38bdf8');
    } else if (this.step === 3 && selectedFan) {
      const fx = selectedFan.nx * width;
      const fy = topWall + selectedFan.ny * playableH;
      this.#drawArrow(ctx, fx - 55, fy - 40 + bounce, fx - 20, fy - 12, '#fbbf24');
    } else if (this.step === 4) {
      const tx = (level1.targetArea.x + level1.targetArea.w / 2) * width;
      const ty = topWall + level1.targetArea.y * playableH;
      this.#drawArrow(ctx, tx, ty - 55 + bounce, tx, ty - 12, '#34d399');
    }
  }

  #drawArrow(ctx, x1, y1, x2, y2, color) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const headLen = 12;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}
