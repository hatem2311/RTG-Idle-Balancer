(function (root) {
  'use strict';

  const suffixes = ['', 'K', 'M', 'B', 'T'];
  const day = 86400;
  const hour = 3600;
  const minute = 60;

  function formatNumber(value) {
    if (Math.abs(value) > 1e12) {
      const [mantissa, exponent] = value.toExponential(2).split('e');
      return `${Number(mantissa)}e${exponent}`;
    }

    let suffix = 0;
    let rounded = Number(value.toPrecision(3));
    while (Math.abs(rounded) >= 1000 && suffix < suffixes.length - 1) {
      value /= 1000;
      suffix++;
      rounded = Number(value.toPrecision(3));
    }
    return `${rounded}${suffixes[suffix]}`;
  }

  function formatTime(seconds) {
    if (seconds > 0 && seconds < 1) return `${formatNumber(seconds)}s`;
    const granularity = seconds >= day ? hour : seconds >= hour ? minute : 1;
    const wholeSeconds = Math.round(seconds / granularity) * granularity;
    for (const [size, unit, nextSize, nextUnit] of [
      [day, 'd', hour, 'h'], [hour, 'h', minute, 'm'], [minute, 'm', 1, 's'],
    ]) {
      if (wholeSeconds < size) continue;
      const major = Math.floor(wholeSeconds / size);
      const minor = Math.floor(wholeSeconds % size / nextSize);
      return minor ? `${major}${unit} ${minor}${nextUnit}` : `${major}${unit}`;
    }
    return `${wholeSeconds}s`;
  }

  const format = { formatNumber, formatTime };
  if (typeof module === 'object' && module.exports) module.exports = format;
  else root.IdleBalancerFormat = format;
})(globalThis);
