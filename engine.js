(function (root) {
  'use strict';

  const levelCap = 1000;
  const deadline = 30 * 24 * 60 * 60;
  const milestoneLevels = [25, 50, 100];

  function simulate(settings) {
    const { baseCost, growthRate, productionPerLevel, bigGoal, milestones } = settings;
    const rows = [];
    let time = 0;
    let production = 0;
    let milestoneMultiplier = 1;
    let cost = baseCost;
    let currency = cost;
    let totalEarned = 0;

    function finish(stopReason, terminalTime, terminalTotalEarned) {
      return {
        rows, stopReason, goalReached: stopReason === 'goal',
        terminalTime, terminalTotalEarned, finalLevel: rows.length,
      };
    }

    for (let level = 1; ; level++) {
      currency -= cost;
      if (milestones && milestoneLevels.includes(level)) milestoneMultiplier *= 2;
      const previousProduction = production;
      production = level * productionPerLevel * milestoneMultiplier;
      const payback = cost / (production - previousProduction);
      const nextCost = baseCost * growthRate ** level;
      const timeToNextUpgrade = level === levelCap ? null : nextCost / production;
      const row = { level, cost, production, time, currency, totalEarned, timeToNextUpgrade, payback, theoretical: false };
      rows.push(row);

      if (level === levelCap) return finish('level-cap', time, totalEarned);

      const currencyNeeded = nextCost - currency;
      const purchaseTime = time + currencyNeeded / production;
      const earnedAtPurchase = totalEarned + currencyNeeded;
      const earnedAtDeadline = totalEarned + production * (deadline - time);
      // Compare cumulative earnings so a goal at either event wins the tie.
      if (bigGoal <= earnedAtPurchase && bigGoal <= earnedAtDeadline) {
        row.theoretical = true;
        const goalTime = time + (bigGoal - totalEarned) / production;
        return finish('goal', Math.min(goalTime, deadline, purchaseTime), bigGoal);
      }
      if (deadline <= purchaseTime) {
        row.theoretical = true;
        return finish('deadline', deadline, earnedAtDeadline);
      }

      time = purchaseTime;
      totalEarned = earnedAtPurchase;
      currency = nextCost;
      cost = nextCost;
    }
  }

  function samplePace({ rows, terminalTime, terminalTotalEarned }) {
    const required = new Map();
    const intervalPoints = [];
    const samplesPerInterval = 8;
    const pointCap = 2000;

    for (let i = 0; i < rows.length; i++) {
      const { time, totalEarned, production } = rows[i];
      if (time > 0) required.set(time, { time, totalEarned });

      const end = rows[i + 1]?.time ?? terminalTime;
      if (end <= time) continue;
      // The endpoints already come from purchases or the terminal point.
      const firstSample = time === 0 ? 0 : 1;
      const subdivisions = samplesPerInterval - 1;
      for (let sample = firstSample; sample < subdivisions; sample++) {
        const fraction = sample / subdivisions;
        const sampleTime = time === 0
          ? end * 10 ** (3 * (fraction - 1))
          : time + (end - time) * fraction;
        if (sampleTime > time && sampleTime < end) {
          intervalPoints.push({ time: sampleTime, totalEarned: totalEarned + production * (sampleTime - time) });
        }
      }
    }

    required.set(terminalTime, { time: terminalTime, totalEarned: terminalTotalEarned });
    const count = Math.min(pointCap - required.size, intervalPoints.length);
    for (let i = 0; i < count; i++) {
      const index = Math.floor(i * intervalPoints.length / count);
      const point = intervalPoints[index];
      required.set(point.time, point);
    }

    return [...required.values()].sort((a, b) => a.time - b.time);
  }

  const engine = { simulate, samplePace };
  if (typeof module === 'object' && module.exports) module.exports = engine;
  else root.IdleBalancerEngine = engine;
})(globalThis);
