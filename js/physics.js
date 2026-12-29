/**
 * Lightweight aerodynamic objects with 2D physics:
 * gravity, wind resistance, rotation, sub-stepped collisions, and anti-stuck wall clamping.
 */
export class LightweightBall {
  constructor({ radius = 13, mass = 1.0, color = '#38bdf8', offsetX = 0, offsetY = 0 } = {}) {
    this.radius = radius;
    this.mass = mass;
    this.color = color;
    this.offsetX = offsetX;
    this.offsetY = offsetY;

    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
    this.ax = 0;
    this.ay = 0;

    this.angle = 0;
    this.omega = 0; // angular velocity (rad/s)
    this.trail = [];

    this.gravity = 960;
    this.restitution = 0.74;
    this.floorFriction = 0.96;
    this.airResistance = 0.0018;
  }

  spawn(width, height, index = 0) {
    const topWall = Math.max(36, height * 0.12);
    const playableH = height - topWall * 2;

    this.x = (0.09 + this.offsetX) * width;
    this.y = topWall + (0.65 + this.offsetY) * playableH;
    this.vx = 150 + index * 25;
    this.vy = -220 - index * 30;
    this.angle = 0;
    this.omega = 2.5;
    this.trail = [];
  }

  step(dt, width, height, colliders) {
    const topWall = Math.max(36, height * 0.12);
    const bottomWall = height - topWall;
    const playableH = height - topWall * 2;

    // Gravity + subtle tunnel breeze
    this.ax = 35 / this.mass;
    this.ay = this.gravity;

    // Wind resistance (quadratic-like damping)
    const speed = Math.hypot(this.vx, this.vy);
    const dragFactor = Math.max(0.9, 1 - (this.airResistance * speed * dt) / this.mass);

    this.vx = (this.vx + this.ax * dt) * dragFactor;
    this.vy = (this.vy + this.ay * dt) * dragFactor;

    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Record lightweight movement trail
    this.trail.push({ x: this.x, y: this.y });
    if (this.trail.length > 10) {
      this.trail.shift();
    }

    // Update rotation
    this.angle += this.omega * dt;
    this.omega *= 0.992;

    // Collide with Level 1 platforms & obstacles
    for (const box of colliders) {
      const rx = box.x * width;
      const ry = topWall + box.y * playableH;
      const rw = box.w * width;
      const rh = box.h * playableH;
      this.#resolveCircleAABB(rx, ry, rw, rh);
    }

    // Strict wall & floor clamping to prevent ever getting stuck inside walls
    if (this.x - this.radius < 0) {
      this.x = this.radius;
      this.vx = Math.abs(this.vx) * this.restitution;
    } else if (this.x + this.radius > width) {
      this.x = width - this.radius;
      this.vx = -Math.abs(this.vx) * this.restitution;
    }

    if (this.y - this.radius < topWall) {
      this.y = topWall + this.radius;
      this.vy = Math.abs(this.vy) * this.restitution;
    } else if (this.y + this.radius > bottomWall) {
      this.y = bottomWall - this.radius;
      if (Math.abs(this.vy) > 35) {
        this.vy = -Math.abs(this.vy) * this.restitution;
      } else {
        this.vy = 0;
      }
      this.vx *= this.floorFriction;
      this.omega = this.vx / this.radius;
    }
  }

  #resolveCircleAABB(rx, ry, rw, rh) {
    const closestX = Math.max(rx, Math.min(this.x, rx + rw));
    const closestY = Math.max(ry, Math.min(this.y, ry + rh));

    const dx = this.x - closestX;
    const dy = this.y - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq >= this.radius * this.radius) return;

    let dist = Math.sqrt(distSq);
    let nx = 0;
    let ny = -1;

    if (dist > 0.0001) {
      nx = dx / dist;
      ny = dy / dist;
    } else {
      // Center is inside AABB: push out along shallowest axis
      const leftPen = this.x - rx;
      const rightPen = rx + rw - this.x;
      const topPen = this.y - ry;
      const bottomPen = ry + rh - this.y;
      const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);
      if (minPen === leftPen) { nx = -1; ny = 0; }
      else if (minPen === rightPen) { nx = 1; ny = 0; }
      else if (minPen === topPen) { nx = 0; ny = -1; }
      else { nx = 0; ny = 1; }
      dist = 0;
    }

    const overlap = this.radius - dist;
    this.x += nx * overlap;
    this.y += ny * overlap;

    const dot = this.vx * nx + this.vy * ny;
    if (dot < 0) {
      this.vx -= (1 + this.restitution) * dot * nx;
      this.vy -= (1 + this.restitution) * dot * ny;

      if (ny < -0.5) {
        this.vx *= this.floorFriction;
        this.omega = this.vx / this.radius;
      }
    }
  }

  render(ctx) {
    // Fading movement trail
    if (this.trail.length > 1) {
      ctx.save();
      for (let i = 0; i < this.trail.length; i++) {
        const pt = this.trail[i];
        const ratio = (i + 1) / this.trail.length;
        ctx.fillStyle = this.color;
        ctx.globalAlpha = ratio * 0.22;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, this.radius * ratio * 0.75, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(this.x, this.y);

    // Subtle glow
    const glow = ctx.createRadialGradient(0, 0, this.radius * 0.2, 0, 0, this.radius * 1.7);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, this.radius * 1.7, 0, Math.PI * 2);
    ctx.fill();

    // Rotating sphere body
    ctx.rotate(this.angle);
    ctx.beginPath();
    ctx.arc(0, 0, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color;
    ctx.fill();
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Rotation indicator seam
    ctx.beginPath();
    ctx.moveTo(-this.radius * 0.65, 0);
    ctx.lineTo(this.radius * 0.65, 0);
    ctx.moveTo(0, -this.radius * 0.65);
    ctx.lineTo(0, this.radius * 0.65);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.restore();
  }
}

/**
 * Manages multiple lightweight objects with sub-stepped physics and ball-to-ball collisions.
 */
export class PhysicsWorld {
  constructor() {
    this.balls = [
      new LightweightBall({ radius: 13, mass: 0.9, color: '#38bdf8', offsetX: 0, offsetY: 0 }),
      new LightweightBall({ radius: 11, mass: 0.75, color: '#a78bfa', offsetX: 0.025, offsetY: -0.05 }),
      new LightweightBall({ radius: 15, mass: 1.15, color: '#fb923c', offsetX: -0.02, offsetY: -0.04 }),
    ];
  }

  spawnAll(width, height) {
    this.balls.forEach((b, i) => b.spawn(width, height, i));
  }

  setDifficulty(mode) {
    const isBeginner = mode === 'beginner';
    for (const ball of this.balls) {
      ball.gravity = isBeginner ? 820 : 960;
      ball.restitution = isBeginner ? 0.78 : 0.74;
    }
  }

  update(dt, width, height, colliders = []) {
    const subSteps = 2;
    const subDt = dt / subSteps;

    for (let s = 0; s < subSteps; s++) {
      for (const ball of this.balls) {
        ball.step(subDt, width, height, colliders);
      }
      this.#resolveBallCollisions();
    }
  }

  #resolveBallCollisions() {
    for (let i = 0; i < this.balls.length; i++) {
      for (let j = i + 1; j < this.balls.length; j++) {
        const a = this.balls[i];
        const b = this.balls[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = a.radius + b.radius;
        const distSq = dx * dx + dy * dy;

        if (distSq >= minDist * minDist || distSq === 0) continue;

        const dist = Math.sqrt(distSq);
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) * 0.5;

        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const rvx = b.vx - a.vx;
        const rvy = b.vy - a.vy;
        const velAlongNormal = rvx * nx + rvy * ny;
        if (velAlongNormal > 0) continue;

        const e = Math.min(a.restitution, b.restitution);
        const impulse = (-(1 + e) * velAlongNormal) / (1 / a.mass + 1 / b.mass);

        a.vx -= (impulse / a.mass) * nx;
        a.vy -= (impulse / a.mass) * ny;
        b.vx += (impulse / b.mass) * nx;
        b.vy += (impulse / b.mass) * ny;
      }
    }
  }

  render(ctx) {
    for (const ball of this.balls) {
      ball.render(ctx);
    }
  }
}
