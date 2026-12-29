/**
 * Lightweight aerodynamic ball with 2D physics:
 * gravity, acceleration, velocity, air drag, friction, bouncing, and AABB collisions.
 */
export class LightweightBall {
  constructor() {
    this.radius = 14;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.ax = 0;
    this.ay = 0;

    this.gravity = 980;       // px/s^2
    this.restitution = 0.72;  // bounce factor
    this.floorFriction = 0.96;
    this.airDrag = 0.998;
  }

  /**
   * Place the ball in the Level 1 starting area with an initial gentle launch impulse.
   */
  spawn(width, height) {
    const topWall = Math.max(36, height * 0.12);
    const playableH = height - topWall * 2;

    this.x = 0.105 * width;
    this.y = topWall + 0.68 * playableH;
    this.vx = 180;
    this.vy = -260;
    this.ax = 0;
    this.ay = this.gravity;
  }

  /**
   * Step physics simulation using semi-implicit Euler integration.
   * @param {number} dt Delta time in seconds
   * @param {number} width Viewport width
   * @param {number} height Viewport height
   * @param {Array} colliders Normalized AABB colliders (platforms + obstacles)
   */
  update(dt, width, height, colliders = []) {
    const topWall = Math.max(36, height * 0.12);
    const bottomWall = height - topWall;
    const playableH = height - topWall * 2;

    // Apply gravity + subtle horizontal wind-tunnel acceleration
    this.ax = 45;
    this.ay = this.gravity;

    // Integrate velocity & position
    this.vx = (this.vx + this.ax * dt) * this.airDrag;
    this.vy = (this.vy + this.ay * dt) * this.airDrag;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Left & Right wall collisions
    if (this.x - this.radius < 0) {
      this.x = this.radius;
      this.vx = Math.abs(this.vx) * this.restitution;
    } else if (this.x + this.radius > width) {
      this.x = width - this.radius;
      this.vx = -Math.abs(this.vx) * this.restitution;
    }

    // Ceiling & Floor collisions
    if (this.y - this.radius < topWall) {
      this.y = topWall + this.radius;
      this.vy = Math.abs(this.vy) * this.restitution;
    } else if (this.y + this.radius > bottomWall) {
      this.y = bottomWall - this.radius;
      if (Math.abs(this.vy) > 40) {
        this.vy = -Math.abs(this.vy) * this.restitution;
      } else {
        this.vy = 0;
      }
      this.vx *= this.floorFriction;
    }

    // Collide with Level 1 platforms & obstacles
    for (const box of colliders) {
      const rx = box.x * width;
      const ry = topWall + box.y * playableH;
      const rw = box.w * width;
      const rh = box.h * playableH;

      this.#resolveCircleAABB(rx, ry, rw, rh);
    }
  }

  #resolveCircleAABB(rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(this.x, rx + rw));
    const closestY = Math.max(ry, Math.min(this.y, ry + rh));

    const dx = this.x - closestX;
    const dy = this.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= this.radius * this.radius) return;

    const dist = Math.sqrt(distSq) || 0.001;
    const overlap = this.radius - dist;
    const nx = dx / dist;
    const ny = dy / dist;

    // Push ball out of collider
    this.x += nx * overlap;
    this.y += ny * overlap;

    // Reflect velocity along collision normal
    const dot = this.vx * nx + this.vy * ny;
    if (dot < 0) {
      this.vx -= (1 + this.restitution) * dot * nx;
      this.vy -= (1 + this.restitution) * dot * ny;

      // Apply surface friction when resting/rolling on top
      if (ny < -0.5) {
        this.vx *= this.floorFriction;
      }
    }
  }

  render(ctx) {
    ctx.save();

    // Outer aerodynamic glow
    const glow = ctx.createRadialGradient(
      this.x,
      this.y,
      this.radius * 0.3,
      this.x,
      this.y,
      this.radius * 1.8
    );
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius * 1.8, 0, Math.PI * 2);
    ctx.fill();

    // Sphere body
    const bodyGrad = ctx.createRadialGradient(
      this.x - this.radius * 0.35,
      this.y - this.radius * 0.35,
      2,
      this.x,
      this.y,
      this.radius
    );
    bodyGrad.addColorStop(0, '#f8fafc');
    bodyGrad.addColorStop(0.45, '#38bdf8');
    bodyGrad.addColorStop(1, '#0369a1');

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(224, 242, 254, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }
}
