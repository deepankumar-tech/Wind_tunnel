import { WindTunnelBackground } from './background.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false });

const background = new WindTunnelBackground();

let viewportWidth = 0;
let viewportHeight = 0;
let lastTimestamp = 0;

/**
 * Resize the canvas to match the viewport with devicePixelRatio scaling
 * for crisp rendering on high-DPI displays.
 */
function handleResize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewportWidth = window.innerWidth;
  viewportHeight = window.innerHeight;

  canvas.width = Math.floor(viewportWidth * dpr);
  canvas.height = Math.floor(viewportHeight * dpr);
  canvas.style.width = `${viewportWidth}px`;
  canvas.style.height = `${viewportHeight}px`;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  background.resize(viewportWidth, viewportHeight);
}

/**
 * Update game state.
 * @param {number} dt Delta time in seconds
 */
function update(dt) {
  background.update(dt, viewportWidth, viewportHeight);
}

/**
 * Render the current frame.
 */
function render() {
  background.render(ctx, viewportWidth, viewportHeight);
}

/**
 * Main 60fps game loop driven by requestAnimationFrame.
 * @param {number} timestamp
 */
function gameLoop(timestamp) {
  if (!lastTimestamp) {
    lastTimestamp = timestamp;
  }

  // Clamp delta time to avoid huge jumps when switching tabs
  const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
  lastTimestamp = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

window.addEventListener('resize', handleResize);
handleResize();
requestAnimationFrame(gameLoop);
