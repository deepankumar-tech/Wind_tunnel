import { WindTunnelBackground } from './background.js';
import { SoundManager } from './audio.js';
import { Level1Environment } from './level1.js';
import { LightweightBall } from './physics.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false });

const background = new WindTunnelBackground();
const sound = new SoundManager();
const level1 = new Level1Environment();
const ball = new LightweightBall();

// UI Elements
const mainMenu = document.getElementById('mainMenu');
const hudOverlay = document.getElementById('hudOverlay');
const sectorBadge = document.getElementById('sectorBadge');
const selectedSectorLabel = document.getElementById('selectedSectorLabel');

const playBtn = document.getElementById('playBtn');
const levelSelectBtn = document.getElementById('levelSelectBtn');
const howToPlayBtn = document.getElementById('howToPlayBtn');
const soundBtn = document.getElementById('soundBtn');
const soundState = document.getElementById('soundState');
const menuBtn = document.getElementById('menuBtn');

const levelSelectModal = document.getElementById('levelSelectModal');
const closeLevelModal = document.getElementById('closeLevelModal');
const launchSelectedBtn = document.getElementById('launchSelectedBtn');
const levelCards = document.querySelectorAll('.level-card');

const howToPlayModal = document.getElementById('howToPlayModal');
const closeHowToModal = document.getElementById('closeHowToModal');
const closeHowToConfirm = document.getElementById('closeHowToConfirm');

let viewportWidth = 0;
let viewportHeight = 0;
let lastTimestamp = 0;
let selectedSector = 'SECTOR 01 — INTAKE';
let isPlaying = false;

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

function startGame() {
  sound.playClick();
  isPlaying = true;
  ball.spawn(viewportWidth, viewportHeight);
  mainMenu.classList.add('hidden');
  levelSelectModal.classList.add('hidden');
  hudOverlay.classList.remove('hidden');
  sectorBadge.textContent = `${selectedSector.split(' — ')[0]} // 60 FPS`;
}

function returnToMenu() {
  sound.playClick();
  isPlaying = false;
  hudOverlay.classList.add('hidden');
  mainMenu.classList.remove('hidden');
}

// Button Event Listeners
playBtn.addEventListener('click', startGame);
menuBtn.addEventListener('click', returnToMenu);

levelSelectBtn.addEventListener('click', () => {
  sound.playClick();
  levelSelectModal.classList.remove('hidden');
});

closeLevelModal.addEventListener('click', () => {
  sound.playClick();
  levelSelectModal.classList.add('hidden');
});

launchSelectedBtn.addEventListener('click', startGame);

levelCards.forEach((card) => {
  card.addEventListener('click', () => {
    sound.playClick();
    levelCards.forEach((c) => c.classList.remove('active'));
    card.classList.add('active');

    selectedSector = card.dataset.sector;
    background.baseWindSpeed = Number(card.dataset.speed) || 420;
    selectedSectorLabel.textContent = selectedSector;
  });
});

howToPlayBtn.addEventListener('click', () => {
  sound.playClick();
  howToPlayModal.classList.remove('hidden');
});

const closeHowTo = () => {
  sound.playClick();
  howToPlayModal.classList.add('hidden');
};

closeHowToModal.addEventListener('click', closeHowTo);
closeHowToConfirm.addEventListener('click', closeHowTo);

soundBtn.addEventListener('click', () => {
  const isEnabled = sound.toggle();
  soundState.textContent = isEnabled ? 'ON' : 'OFF';
  soundBtn.setAttribute('aria-pressed', String(isEnabled));
  soundBtn.classList.toggle('muted', !isEnabled);
});

// Subtle hover sound for all menu/modal buttons
document.querySelectorAll('.btn, .level-card, .hud-btn').forEach((el) => {
  el.addEventListener('mouseenter', () => sound.playHover());
});

// Main 60fps Game Loop
function update(dt) {
  background.update(dt, viewportWidth, viewportHeight);
  if (isPlaying) {
    level1.update(dt);
    ball.update(dt, viewportWidth, viewportHeight, [
      ...level1.platforms,
      ...level1.obstacles,
    ]);
  }
}

function render() {
  background.render(ctx, viewportWidth, viewportHeight);
  if (isPlaying) {
    level1.render(ctx, viewportWidth, viewportHeight);
    ball.render(ctx);
  }
}

function gameLoop(timestamp) {
  if (!lastTimestamp) {
    lastTimestamp = timestamp;
  }

  const dt = Math.min((timestamp - lastTimestamp) / 1000, 0.05);
  lastTimestamp = timestamp;

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

window.addEventListener('resize', handleResize);
handleResize();
requestAnimationFrame(gameLoop);
