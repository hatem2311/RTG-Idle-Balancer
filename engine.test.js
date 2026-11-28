const assert = require('node:assert/strict');
const { test } = require('node:test');
const { simulate, samplePace } = require('./engine');

const defaults = {
  version: 1, baseCost: 10, growthRate: 1.15,
  productionPerLevel: 1, bigGoal: 1e6, milestones: false,
};

function close(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= Math.abs(expected) * tolerance,
    `expected ${actual} to be close to ${expected}`);
}

test('Cost and Time to next upgrade match the closed forms', () => {
  const { rows } = simulate(defaults);
  assert.ok(rows.length > 1);
  for (const { level, cost, timeToNextUpgrade } of rows) {
    close(cost, 10 * 1.15 ** (level - 1));
    close(timeToNextUpgrade, 10 * 1.15 ** level / level);
  }
});

test('the starting grant leaves zero Currency and Total earned', () => {
  const { rows } = simulate(defaults);
  assert.equal(rows[0].time, 0);
  assert.equal(rows[0].currency, 0);
  assert.equal(rows[0].totalEarned, 0);
  let spentSinceGrant = 0;
  for (const row of rows.slice(1)) {
    spentSinceGrant += row.cost;
    close(row.totalEarned, spentSinceGrant);
  }
});

test('Big goal crosses mid-interval and wins a tie with a purchase', () => {
  for (const bigGoal of [5, 11.5]) {
    const result = simulate({ ...defaults, bigGoal });
    assert.equal(result.stopReason, 'goal');
    assert.equal(result.goalReached, true);
    assert.equal(result.terminalTime, bigGoal);
    assert.equal(result.terminalTotalEarned, bigGoal);
    assert.equal(result.finalLevel, 1);
    assert.equal(result.rows[0].theoretical, true);
  }
});

test('Milestones double Production, count toward Payback, and drop the wall', () => {
  const { rows } = simulate({
    ...defaults, baseCost: 1, growthRate: 1.01, bigGoal: 500, milestones: true,
  });
  assert.equal(rows[23].production, 24);
  assert.equal(rows[24].production, 50);
  close(rows[24].payback, 1.01 ** 24 / 26);
  for (const [level, production] of [[25, 50], [50, 200], [100, 800]]) {
    assert.equal(rows[level - 1].production, production);
    assert.ok(rows[level - 1].timeToNextUpgrade < rows[level - 2].timeToNextUpgrade);
  }
});

test('all stop reasons report the terminal result with goal, deadline, purchase tie priority', () => {
  const deadline = 30 * 24 * 60 * 60;
  const slow = { ...defaults, baseCost: 1000, growthRate: 1.30, productionPerLevel: 0.1, bigGoal: 1e12 };
  const timedOut = simulate(slow);
  assert.equal(timedOut.stopReason, 'deadline');
  assert.equal(timedOut.goalReached, false);
  assert.equal(timedOut.terminalTime, deadline);
  assert.equal(timedOut.finalLevel, 28);
  const last = timedOut.rows.at(-1);
  close(timedOut.terminalTotalEarned, last.totalEarned + 2.8 * (deadline - last.time));
  assert.equal(last.theoretical, true);

  const atDeadline = { ...defaults, baseCost: deadline / 1.25, growthRate: 1.25, bigGoal: 1e12 };
  assert.equal(simulate(atDeadline).stopReason, 'deadline');
  assert.equal(simulate(atDeadline).finalLevel, 1);
  const goalAtDeadline = simulate({ ...atDeadline, bigGoal: deadline });
  assert.equal(goalAtDeadline.stopReason, 'goal');
  assert.equal(goalAtDeadline.terminalTime, deadline);
  assert.equal(goalAtDeadline.terminalTotalEarned, deadline);

  const deadlineTie = simulate({
    ...defaults, baseCost: 1, growthRate: 1.02, productionPerLevel: 0.1,
    bigGoal: 183507465.75320944,
  });
  assert.equal(deadlineTie.stopReason, 'goal');
  assert.equal(deadlineTie.terminalTime, deadline);

  const capped = simulate({
    ...defaults, baseCost: 1, growthRate: 1.01, productionPerLevel: 100, bigGoal: 1e12,
  });
  assert.equal(capped.stopReason, 'level-cap');
  assert.equal(capped.goalReached, false);
  assert.equal(capped.finalLevel, 1000);
  assert.ok(capped.terminalTime > 0 && capped.terminalTime < 60);
  assert.equal(capped.terminalTime, capped.rows.at(-1).time);
  close(capped.terminalTotalEarned, (1.01 ** 1000 - 1.01) / 0.01);
  assert.equal(capped.rows.at(-1).timeToNextUpgrade, null);
  assert.equal(capped.rows.at(-1).theoretical, false);
});

test('pace samples span short runs and thinning preserves every purchase and the terminal point', () => {
  const shortRun = simulate({ ...defaults, baseCost: 1000, growthRate: 1.30, bigGoal: 1000 });
  const shortPace = samplePace(shortRun);
  assert.equal(shortPace.length, 8);
  for (let i = 0; i < shortPace.length; i++) {
    close(shortPace[i].time, 10 ** (3 * i / 7));
    close(shortPace[i].totalEarned, shortPace[i].time);
  }
  assert.deepEqual(shortPace.at(-1), { time: shortRun.terminalTime, totalEarned: 1000 });

  const normalRun = simulate(defaults);
  const normalPace = samplePace(normalRun);
  const start = normalRun.rows[1].time;
  const end = normalRun.rows[2].time;
  const interval = normalPace.filter(point => point.time >= start && point.time <= end);
  assert.equal(interval.length, 8);
  interval.forEach((point, i) => close(point.time, start + (end - start) * i / 7));

  const longRun = simulate({
    ...defaults, baseCost: 1, growthRate: 1.01, productionPerLevel: 100, bigGoal: 1e12,
  });
  const longPace = samplePace(longRun);
  assert.equal(longPace.length, 2000);
  const byTime = new Map(longPace.map(point => [point.time, point.totalEarned]));
  assert.equal(byTime.size, longPace.length);
  assert.ok(longPace.every((point, i) => point.totalEarned > 0
    && point.time > (i === 0 ? 0 : longPace[i - 1].time)));
  for (const row of longRun.rows.slice(1)) assert.equal(byTime.get(row.time), row.totalEarned);
  assert.deepEqual(longPace.at(-1), {
    time: longRun.terminalTime, totalEarned: longRun.terminalTotalEarned,
  });
});

test('default settings reach 1M at Level 68 in about 4h 39m', () => {
  const result = simulate(defaults);
  assert.equal(result.stopReason, 'goal');
  assert.equal(result.finalLevel, 68);
  assert.equal(result.terminalTotalEarned, 1e6);
  close(result.terminalTime, 4 * 3600 + 39 * 60, 0.003);
});
