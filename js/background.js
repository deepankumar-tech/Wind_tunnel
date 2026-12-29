/**
 * Dark industrial wind tunnel background renderer.
 * Renders structural ribs, hazard trim, overhead lighting, and animated airflow streaks.
 */
export class WindTunnelBackground {
  constructor() {
    this.streaks = [];
    this.scrollOffset = 0;
    this.baseWindSpeed = 420; // pixels per second
  }

  /**
   * Initialize or re-seed airflow streaks for the current viewport size.
   * @param {number} width
   * @param {number} height
   */
  resize(width, height) {
    const streakCount = Math.max(24, Math.floor((width * height) / 28000));
    this.streaks = Array.from({ length: streakCount }, () =>
      this.#createStreak(width, height, true)
    );
  }

  #createStreak(width, height, randomX = false) {
    const margin = height * 0.14;
    const usableHeight = Math.max(40, height - margin * 2);
    return {
      x: randomX ? Math.random() * width : width + Math.random() * 120,
      y: margin + Math.random() * usableHeight,
      length: 40 + Math.random() * 110,
      speedMultiplier: 0.75 + Math.random() * 0.8,
      alpha: 0.06 + Math.random() * 0.14,
      thickness: Math.random() < 0.3 ? 2 : 1,
    };
  }

  /**
   * Advance background animation.
   * @param {number} dt Delta time in seconds
   * @param {number} width
   * @param {number} height
   */
  update(dt, width, height) {
    const ribSpacing = 140;
    this.scrollOffset = (this.scrollOffset + this.baseWindSpeed * 0.35 * dt) % ribSpacing;

    for (let i = 0; i < this.streaks.length; i++) {
      const s = this.streaks[i];
      s.x -= this.baseWindSpeed * s.speedMultiplier * dt;
      if (s.x + s.length < 0) {
        this.streaks[i] = this.#createStreak(width, height, false);
      }
    }
  }

  /**
   * Render the dark industrial wind tunnel background.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} width
   * @param {number} height
   */
  render(ctx, width, height) {
    this.#drawBackdrop(ctx, width, height);
    this.#drawStructuralRibs(ctx, width, height);
    this.#drawTunnelWalls(ctx, width, height);
    this.#drawAirflowStreaks(ctx);
    this.#drawVignette(ctx, width, height);
  }

  #drawBackdrop(ctx, width, height) {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#090c10');
    grad.addColorStop(0.18, '#121821');
    grad.addColorStop(0.5, '#18202c');
    grad.addColorStop(0.82, '#121821');
    grad.addColorStop(1, '#090c10');

    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  #drawStructuralRibs(ctx, width, height) {
    const ribSpacing = 140;
    const ribWidth = 18;
    const wallHeight = height * 0.12;

    ctx.save();
    for (let x = -this.scrollOffset; x < width + ribSpacing; x += ribSpacing) {
      // Vertical steel pillar
      ctx.fillStyle = 'rgba(10, 14, 20, 0.55)';
      ctx.fillRect(x, wallHeight, ribWidth, height - wallHeight * 2);

      // Subtle metallic edge highlight
      ctx.fillStyle = 'rgba(148, 163, 184, 0.06)';
      ctx.fillRect(x, wallHeight, 2, height - wallHeight * 2);

      // Overhead industrial light fixture between ribs
      const lightX = x + ribSpacing * 0.5;
      const lightGrad = ctx.createRadialGradient(
        lightX,
        wallHeight,
        2,
        lightX,
        wallHeight + 40,
        110
      );
      lightGrad.addColorStop(0, 'rgba(125, 211, 252, 0.12)');
      lightGrad.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ctx.fillStyle = lightGrad;
      ctx.fillRect(lightX - 110, wallHeight, 220, 150);
    }
    ctx.restore();
  }

  #drawTunnelWalls(ctx, width, height) {
    const wallHeight = Math.max(36, height * 0.12);

    // Top & bottom dark steel plates
    ctx.fillStyle = '#0d1117';
    ctx.fillRect(0, 0, width, wallHeight);
    ctx.fillRect(0, height - wallHeight, width, wallHeight);

    // Metallic trim lines
    ctx.strokeStyle = '#2a3441';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, wallHeight);
    ctx.lineTo(width, wallHeight);
    ctx.moveTo(0, height - wallHeight);
    ctx.lineTo(width, height - wallHeight);
    ctx.stroke();

    // Subtle industrial hazard/rivet accents along the inner edges
    const step = 48;
    ctx.fillStyle = '#334155';
    for (let x = 16; x < width; x += step) {
      ctx.fillRect(x, wallHeight - 8, 4, 4);
      ctx.fillRect(x, height - wallHeight + 4, 4, 4);
    }
  }

  #drawAirflowStreaks(ctx) {
    ctx.save();
    for (let i = 0; i < this.streaks.length; i++) {
      const s = this.streaks[i];
      ctx.strokeStyle = `rgba(186, 230, 253, ${s.alpha})`;
      ctx.lineWidth = s.thickness;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x + s.length, s.y);
      ctx.stroke();
    }
    ctx.restore();
  }

  #drawVignette(ctx, width, height) {
    const vignette = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      Math.min(width, height) * 0.3,
      width * 0.5,
      height * 0.5,
      Math.max(width, height) * 0.75
    );
    vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vignette.addColorStop(1, 'rgba(0, 0, 0, 0.55)');

    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);
  }
}
