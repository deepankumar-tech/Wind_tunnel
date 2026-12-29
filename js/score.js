/**
 * Complete scoring system with redirect points, speed bonus,
 * fan efficiency bonus, localStorage best-score tracking, and duplication guard.
 */
export class ScoreManager {
  constructor() {
    this.elapsedTime = 0;
    this.fanAdjustments = 0;
    this.resetsUsed = 0;
    this.scoredThisRun = false;
  }

  resetRun() {
    this.elapsedTime = 0;
    this.fanAdjustments = 0;
    this.resetsUsed = 0;
    this.scoredThisRun = false;
  }

  update(dt) {
    if (!this.scoredThisRun) {
      this.elapsedTime += dt;
    }
  }

  recordFanAdjustment() {
    this.fanAdjustments += 1;
  }

  recordReset() {
    this.resetsUsed += 1;
  }

  getBestScore(sectorKey) {
    try {
      const raw = localStorage.getItem(`windTunnel_best_${sectorKey}`);
      return raw ? parseInt(raw, 10) || 0 : 0;
    } catch {
      return 0;
    }
  }

  /**
   * Calculate final score once per run (prevents score duplication).
   */
  finalizeLevel(sectorKey, { isLevel2 = false, timeRemaining = 0, tutorialBonus = false } = {}) {
    if (this.scoredThisRun) return null;
    this.scoredThisRun = true;

    const redirectPoints = 1000;
    const speedBonus = isLevel2
      ? Math.max(0, Math.round(timeRemaining * 15))
      : Math.max(0, Math.round((60 - this.elapsedTime) * 8));
    const efficiencyBonus = Math.max(0, 300 - this.fanAdjustments * 8 - this.resetsUsed * 100);
    const extraBonus = tutorialBonus ? 250 : 0;

    const total = redirectPoints + speedBonus + efficiencyBonus + extraBonus;

    let best = this.getBestScore(sectorKey);
    if (total > best) {
      best = total;
      try {
        localStorage.setItem(`windTunnel_best_${sectorKey}`, String(best));
      } catch {
        // Ignore storage quota errors
      }
    }

    return {
      redirectPoints,
      speedBonus,
      efficiencyBonus,
      total,
      best,
    };
  }
}
