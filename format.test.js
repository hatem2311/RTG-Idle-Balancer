const assert = require('node:assert/strict');
const { test } = require('node:test');
const { formatNumber, formatTime } = require('./format');

test('formatting keeps Currency and durations readable', () => {
  for (const [value, expected] of [
    [0, '0'], [0.1, '0.1'], [1200, '1.2K'], [3400000, '3.4M'],
    [999950, '1M'], [1e9, '1B'], [1e12, '1T'], [1.2e13, '1.2e+13'],
  ]) assert.equal(formatNumber(value), expected);

  for (const [seconds, expected] of [
    [0, '0s'], [0.01, '0.01s'], [45, '45s'], [750, '12m 30s'],
    [4980, '1h 23m'], [16716.63, '4h 39m'], [187200, '2d 4h'],
  ]) assert.equal(formatTime(seconds), expected);
});
