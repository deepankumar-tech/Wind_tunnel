import { WindTunnelBackground } from './background.js';
import { SoundManager } from './audio.js';
import { Level1Environment } from './level1.js';
import { Level2Environment } from './level2.js';
import { PhysicsWorld } from './physics.js';
import { FanManager } from './fans.js';
import { Level1Tutorial } from './tutorial.js';
import { ScoreManager } from './score.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false });

const background = new WindTunnelBackground();
const sound = new SoundManager();
const level1 = new Level1Environment();
const level2 = new Level2Environment();
const physics = new PhysicsWorld();
const fans = new FanManager();
const tutorial = new Level1Tutorial();
const scoreManager = new ScoreManager();

let activeLevel = level1;

// UI Elements
const mainMenu = document.getElementById('mainMenu');
const hudOverlay = document.getElementById('hudOverlay');
const controlsHud = document.getElementById('controlsHud');
const sectorBadge = document.getElementById('sectorBadge');
const hudScoreBadge = document.getElementById('hudScoreBadge');
const timerBadge = document.getElementById('timerBadge');
const objectStatusBadge = document.getElementById('objectStatusBadge');
const fanStatusBadge = document.getElementById('fanStatusBadge');
const selectedSectorLabel = document.getElementById('selectedSectorLabel');

const playBtn = document.getElementById('playBtn');
const levelSelectBtn = document.getElementById('levelSelectBtn');
const howToPlayBtn = document.getElementById('howToPlayBtn');
const soundBtn = document.getElementById('soundBtn');
const soundState = document.getElementById('soundState');
const menuBtn = document.getElementById('menuBtn');
const pauseBtn = document.getElementById('pauseBtn');
const autoplayBtn = document.getElementById('autoplayBtn');
const hudRestartBtn = document.getElementById('hudRestartBtn');
const skipTutorialBtn = document.getElementById('skipTutorialBtn');
const tutorialBanner = document.getElementById('tutorialBanner');

const rotateLeftBtn = document.getElementById('rotateLeftBtn');
const rotateRightBtn = document.getElementById('rotateRightBtn');
const powerDownBtn = document.getElementById('powerDownBtn');
const powerUpBtn = document.getElementById('powerUpBtn');
const resetBallBtn = document.getElementById('resetBallBtn');

const levelSelectModal = document.getElementById('levelSelectModal');
const closeLevelModal = document.getElementById('closeLevelModal');
const launchSelectedBtn = document.getElementById('launchSelectedBtn');
const levelCards = document.querySelectorAll('.level-card');

const howToPlayModal = document.getElementById('howToPlayModal');
const closeHowToModal = document.getElementById('closeHowToModal');
const closeHowToConfirm = document.getElementById('closeHowToConfirm');

const levelCompleteModal = document.getElementById('levelCompleteModal');
const completionScore = document.getElementById('completionScore');
const bestScoreDisplay = document.getElementById('bestScoreDisplay');
const scoreBreakdown = document.getElementById('scoreBreakdown');
const nextLevelBtn = document.getElementById('nextLevelBtn');
const replayBtn = document.getElementById('replayBtn');
const completeMenuBtn = document.getElementById('completeMenuBtn');

const levelFailedModal = document.getElementById('levelFailedModal');
const failedScore = document.getElementById('failedScore');
const retryBtn = document.getElementById('retryBtn');
const failMenuBtn = document.getElementById('failMenuBtn');

const pauseModal = document.getElementById('pauseModal');
const resumeBtn = document.getElementById('resumeBtn');
const pauseRestartBtn = document.getElementById('pauseRestartBtn');
const pauseMenuBtn = document.getElementById('pauseMenuBtn');

const LEVEL2_TIME_LIMIT = 45; // seconds (challenging but fair)

let viewportWidth = 0;
let viewportHeight = 0;
let lastTimestamp = 0;
let selectedSector = 'SECTOR 01 — INTAKE';
let isPlaying = false;
let isPaused = false;
let isAutoplay = false;
let levelCompleted = false;
let levelFailed = false;
let level2TimeRemaining = LEVEL2_TIME_LIMIT;
let resetsUsed = 0;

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

function updateHudStatus() {
  const fan = fans.getSelectedFan();
  if (fan) {
    fanStatusBadge.textContent = `FAN ${fans.selectedIndex + 1}: ${Math.round(fan.strength * 100)}%`;
  }
  if (levelCompleted) {
    objectStatusBadge.textContent = 'OBJ: TARGET REACHED';
  } else if (levelFailed) {
    objectStatusBadge.textContent = 'OBJ: TIME EXPIRED';
  } else if (isPaused) {
    objectStatusBadge.textContent = 'OBJ: PAUSED';
  } else {
    objectStatusBadge.textContent = `OBJ: ${physics.balls.length} ACTIVE`;
  }
}

function startGame() {
  sound.playClick();
  isPlaying = true;
  isPaused = false;
  pauseBtn.textContent = 'PAUSE';
  levelCompleted = false;
  levelFailed = false;
  resetsUsed = 0;
  scoreManager.resetRun();

  activeLevel = selectedSector.startsWith('SECTOR 02') ? level2 : level1;
  activeLevel.resetSuccess();

  if (activeLevel === level1) {
    physics.setDifficulty('beginner');
    tutorial.reset();
    skipTutorialBtn.classList.remove('hidden');
    timerBadge.classList.add('hidden');
  } else {
    physics.setDifficulty('standard');
    tutorial.skip();
    skipTutorialBtn.classList.add('hidden');
    level2TimeRemaining = LEVEL2_TIME_LIMIT;
    timerBadge.textContent = `TIME: ${Math.ceil(level2TimeRemaining)}s`;
    timerBadge.classList.remove('hidden', 'warning');
  }

  tutorialBanner.textContent =
    activeLevel === level2
      ? 'SECTOR 02: Navigate narrow passages & moving blockers before time runs out!'
      : tutorial.getInstruction();

  fans.initFromBays(activeLevel.fanBays);
  physics.spawnAll(viewportWidth, viewportHeight);
  sound.startWind();
  mainMenu.classList.add('hidden');
  levelSelectModal.classList.add('hidden');
  levelCompleteModal.classList.add('hidden');
  levelFailedModal.classList.add('hidden');
  pauseModal.classList.add('hidden');
  hudOverlay.classList.remove('hidden');
  controlsHud.classList.remove('hidden');
  sectorBadge.textContent = selectedSector.split(' — ')[0];
  hudScoreBadge.textContent = `BEST: ${scoreManager.getBestScore(selectedSector.split(' — ')[0])}`;
  updateHudStatus();
}

function returnToMenu() {
  sound.playClick();
  sound.stopWind();
  isPlaying = false;
  levelCompleted = false;
  levelFailed = false;
  hudOverlay.classList.add('hidden');
  controlsHud.classList.add('hidden');
  levelCompleteModal.classList.add('hidden');
  levelFailedModal.classList.add('hidden');
  pauseModal.classList.add('hidden');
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

function runAutoplay(dt) {
  if (!isAutoplay || fans.fans.length === 0 || physics.balls.length === 0) return;

  const topWall = Math.max(36, viewportHeight * 0.12);
  const playableH = viewportHeight - topWall * 2;
  const targetX = (activeLevel.targetArea.x + activeLevel.targetArea.w / 2) * viewportWidth;
  const targetY = topWall + (activeLevel.targetArea.y + activeLevel.targetArea.h / 2) * playableH;

  // Pick the ball closest to the target
  let leadBall = physics.balls[0];
  let bestDist = Infinity;
  for (const b of physics.balls) {
    const d = Math.hypot(targetX - b.x, targetY - b.y);
    if (d < bestDist) {
      bestDist = d;
      leadBall = b;
    }
  }

  // Actively position fans within their bays and aim to push the lead ball into TARGET
  fans.fans.forEach((fan, idx) => {
    const padX = Math.min(0.02, fan.bay.w * 0.2);
    const desiredNx = Math.max(
      fan.bay.x + padX,
      Math.min(fan.bay.x + fan.bay.w - padX, leadBall.x / viewportWidth)
    );
    fan.nx += (desiredNx - fan.nx) * Math.min(1, dt * 5);

    const fx = fan.nx * viewportWidth;
    const fy = topWall + fan.ny * playableH;

    // Aim toward the lead ball if it's nearby, otherwise toward the target
    const distToBall = Math.hypot(leadBall.x - fx, leadBall.y - fy);
    const aimX = distToBall < fan.range ? (leadBall.x * 0.4 + targetX * 0.6) : targetX;
    const aimY = distToBall < fan.range ? (leadBall.y * 0.3 + targetY * 0.7) - 30 : targetY - 30;

    const desiredAngle = Math.atan2(aimY - fy, aimX - fx);
    fan.angle += (desiredAngle - fan.angle) * Math.min(1, dt * 6);
    fan.strength = 1.85;

    if (distToBall < fan.range) {
      fans.selectedIndex = idx;
    }
  });
}

// Main 60fps Game Loop
function update(dt) {
  background.update(dt, viewportWidth, viewportHeight);
  if (isPlaying && !isPaused && !levelCompleted && !levelFailed) {
    activeLevel.update(dt);
    tutorial.update(dt);
    scoreManager.update(dt);
    runAutoplay(dt);
    fans.update(dt, viewportWidth, viewportHeight, physics.balls);
    const activeFan = fans.getSelectedFan();
    if (activeFan) {
      sound.setWindIntensity(activeFan.strength);
    }
    updateHudStatus();

    if (activeLevel === level2) {
      level2TimeRemaining = Math.max(0, level2TimeRemaining - dt);
      const secs = Math.ceil(level2TimeRemaining);
      timerBadge.textContent = `TIME: ${secs}s`;
      timerBadge.classList.toggle('warning', secs <= 10);

      if (level2TimeRemaining <= 0) {
        levelFailed = true;
        sound.playClick();
        failedScore.textContent = '0';
        levelFailedModal.classList.remove('hidden');
        return;
      }
    }

    const colliders = activeLevel.getColliders
      ? activeLevel.getColliders()
      : [...activeLevel.platforms, ...activeLevel.obstacles];

    physics.update(dt, viewportWidth, viewportHeight, colliders);

    const hitBall = physics.balls.find((b) => activeLevel.isBallInTarget(b, viewportWidth, viewportHeight));
    if (hitBall) {
      levelCompleted = true;
      sound.playClick();
      activeLevel.triggerSuccess(hitBall.x, hitBall.y);
      const sectorKey = selectedSector.split(' — ')[0];
      const result = scoreManager.finalizeLevel(sectorKey, {
        isLevel2: activeLevel === level2,
        timeRemaining: level2TimeRemaining,
        tutorialBonus: tutorial.active,
      });
      if (result) {
        completionScore.textContent = String(result.total);
        bestScoreDisplay.textContent = String(result.best);
        scoreBreakdown.textContent = `Redirect: +${result.redirectPoints} | Speed: +${result.speedBonus} | Efficiency: +${result.efficiencyBonus}`;
      }
      levelCompleteModal.classList.remove('hidden');
    }
  } else if (isPlaying && levelCompleted) {
    activeLevel.update(dt);
  }
}

function render() {
  background.render(ctx, viewportWidth, viewportHeight);
  if (isPlaying) {
    activeLevel.render(ctx, viewportWidth, viewportHeight);
    fans.render(ctx, viewportWidth, viewportHeight);
    physics.render(ctx);
    tutorial.render(ctx, viewportWidth, viewportHeight, fans, activeLevel);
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

function togglePause() {
  if (!isPlaying || levelCompleted || levelFailed) return;
  sound.playClick();
  isPaused = !isPaused;
  if (isPaused) {
    sound.stopWind();
  } else {
    sound.startWind();
  }
  pauseBtn.textContent = isPaused ? 'RESUME' : 'PAUSE';
  pauseModal.classList.toggle('hidden', !isPaused);
  updateHudStatus();
}

autoplayBtn.addEventListener('click', () => {
  sound.playClick();
  isAutoplay = !isAutoplay;
  autoplayBtn.textContent = isAutoplay ? 'AUTOPLAY: ON' : 'AUTOPLAY: OFF';
});

pauseBtn.addEventListener('click', togglePause);
resumeBtn.addEventListener('click', togglePause);
pauseRestartBtn.addEventListener('click', startGame);
pauseMenuBtn.addEventListener('click', returnToMenu);

hudRestartBtn.addEventListener('click', startGame);

skipTutorialBtn.addEventListener('click', () => {
  sound.playClick();
  tutorial.skip();
  tutorialBanner.textContent = tutorial.getInstruction();
  skipTutorialBtn.classList.add('hidden');
});

// On-screen direction, power, and reset buttons
rotateLeftBtn.addEventListener('click', () => {
  sound.playClick();
  fans.rotateSelected(-0.18);
  scoreManager.recordFanAdjustment();
  tutorial.onFanRotated();
  tutorialBanner.textContent = tutorial.getInstruction();
});

rotateRightBtn.addEventListener('click', () => {
  sound.playClick();
  fans.rotateSelected(0.18);
  scoreManager.recordFanAdjustment();
  tutorial.onFanRotated();
  tutorialBanner.textContent = tutorial.getInstruction();
});

powerDownBtn.addEventListener('click', () => {
  sound.playClick();
  fans.adjustStrength(-0.15);
  scoreManager.recordFanAdjustment();
  tutorial.onPowerAdjusted();
  tutorialBanner.textContent = tutorial.getInstruction();
});

powerUpBtn.addEventListener('click', () => {
  sound.playClick();
  fans.adjustStrength(0.15);
  scoreManager.recordFanAdjustment();
  tutorial.onPowerAdjusted();
  tutorialBanner.textContent = tutorial.getInstruction();
});

resetBallBtn.addEventListener('click', () => {
  sound.playClick();
  resetsUsed += 1;
  scoreManager.recordReset();
  levelCompleted = false;
  activeLevel.resetSuccess();
  levelCompleteModal.classList.add('hidden');
  physics.spawnAll(viewportWidth, viewportHeight);
});

nextLevelBtn.addEventListener('click', () => {
  selectedSector = 'SECTOR 02 — TURBINE CORE';
  background.baseWindSpeed = 620;
  selectedSectorLabel.textContent = selectedSector;
  startGame();
});

replayBtn.addEventListener('click', startGame);
completeMenuBtn.addEventListener('click', returnToMenu);
retryBtn.addEventListener('click', startGame);
failMenuBtn.addEventListener('click', returnToMenu);

// Fan Controls: Click/Tap to select, Drag to position in bay, Wheel or +/- for power, Q/E to rotate
canvas.addEventListener('pointerdown', (e) => {
  if (!isPlaying || isPaused || levelCompleted || levelFailed) return;
  if (fans.handlePointerDown(e.clientX, e.clientY, viewportWidth, viewportHeight)) {
    tutorial.onFanSelected();
    tutorialBanner.textContent = tutorial.getInstruction();
  }
});

window.addEventListener('pointermove', (e) => {
  if (!isPlaying || isPaused || levelCompleted || levelFailed) return;
  if (fans.isDragging) {
    fans.handlePointerMove(e.clientX, e.clientY, viewportWidth, viewportHeight);
    tutorial.onFanDragged();
    tutorialBanner.textContent = tutorial.getInstruction();
  }
});

window.addEventListener('pointerup', () => {
  fans.handlePointerUp();
});

window.addEventListener('pointercancel', () => {
  fans.handlePointerUp();
});

canvas.addEventListener(
  'wheel',
  (e) => {
    if (!isPlaying) return;
    e.preventDefault();
    fans.adjustStrength(e.deltaY < 0 ? 0.1 : -0.1);
    tutorial.onPowerAdjusted();
    tutorialBanner.textContent = tutorial.getInstruction();
  },
  { passive: false }
);

window.addEventListener('keydown', (e) => {
  if (!isPlaying) return;
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    togglePause();
    return;
  }
  if (isPaused || levelCompleted || levelFailed) return;
  if (e.key === 'q' || e.key === 'Q' || e.key === 'ArrowLeft') {
    fans.rotateSelected(-0.12);
    tutorial.onFanRotated();
  } else if (e.key === 'e' || e.key === 'E' || e.key === 'ArrowRight') {
    fans.rotateSelected(0.12);
    tutorial.onFanRotated();
  } else if (e.key === '+' || e.key === '=' || e.key === 'ArrowUp') {
    fans.adjustStrength(0.1);
    tutorial.onPowerAdjusted();
  } else if (e.key === '-' || e.key === '_' || e.key === 'ArrowDown') {
    fans.adjustStrength(-0.1);
    tutorial.onPowerAdjusted();
  } else if (e.key === 'r' || e.key === 'R') {
    levelCompleted = false;
    levelCompleteModal.classList.add('hidden');
    physics.spawnAll(viewportWidth, viewportHeight);
  }
  tutorialBanner.textContent = tutorial.getInstruction();
});
