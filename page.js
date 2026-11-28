(function () {
  'use strict';

  const { simulate, samplePace } = IdleBalancerEngine;
  const { formatNumber, formatTime } = IdleBalancerFormat;
  const byId = id => document.getElementById(id);
  const storageKey = 'rtg-idle-balancer.settings';
  const defaults = {
    version: 1, baseCost: 10, growthRate: 1.15,
    productionPerLevel: 1, bigGoal: 1e6, milestones: false,
  };
  const sliders = [
    { key: 'baseCost', id: 'base-cost', display: value => String(value) },
    { key: 'growthRate', id: 'growth-rate', display: value => Number(value.toFixed(2)) === value ? value.toFixed(2) : String(value) },
    { key: 'productionPerLevel', id: 'production-per-level', display: value => `${value}/s` },
    { key: 'bigGoal', id: 'big-goal', display: formatNumber, logarithmic: true },
  ].map(slider => ({
    ...slider, input: byId(slider.id), output: byId(`${slider.id}-value`),
  }));
  const milestones = byId('milestones');
  const levelDetails = byId('level-details');
  const levelRows = byId('level-rows');
  const tableExact = byId('table-exact');
  const costLinear = byId('cost-linear');
  const paceLinear = byId('pace-linear');
  const copyStatus = byId('copy-status');
  const copyFallback = byId('copy-fallback');
  const exactNumber = new Intl.NumberFormat('en', { maximumFractionDigits: 20 });
  const rangeKeys = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End']);

  let settings = readSettings();
  let ghostSettings;
  let rangeEdit;
  let framePending = false;
  let currentRun;
  let ghostRun;
  let tableRun;
  let charts = [];

  function readSettings() {
    const restored = { ...defaults };
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey));
      if (saved?.version !== defaults.version) return restored;

      for (const { key, input, logarithmic } of sliders) {
        const value = saved[key];
        const min = logarithmic ? 10 ** Number(input.min) : Number(input.min);
        const max = logarithmic ? 10 ** Number(input.max) : Number(input.max);
        if (Number.isFinite(value) && value >= min && value <= max) restored[key] = value;
      }
      if (typeof saved.milestones === 'boolean') restored.milestones = saved.milestones;
    } catch {
      // File URLs and privacy settings can make storage unavailable.
    }
    return restored;
  }

  function saveSettings() {
    try {
      localStorage.setItem(storageKey, JSON.stringify(settings));
    } catch {
      // The tool still works for the current session.
    }
  }

  function writeSliderValue({ key, input, output, display, logarithmic }) {
    const value = settings[key];
    const compact = display(value);
    output.textContent = compact;
    if (logarithmic) {
      const exact = exactNumber.format(value);
      if (Number(value.toPrecision(3)) !== value) {
        const detail = document.createElement('small');
        detail.textContent = ` (${exact})`;
        output.append(detail);
      }
      input.setAttribute('aria-valuetext', `${exact} Currency`);
    } else {
      input.setAttribute('aria-valuetext', compact);
    }
  }

  function syncControls() {
    for (const slider of sliders) {
      const { key, input, logarithmic } = slider;
      input.valueAsNumber = logarithmic ? Math.log10(settings[key]) : settings[key];
      writeSliderValue(slider);
    }
    milestones.checked = settings.milestones;
  }

  function scheduleRender() {
    if (framePending) return;
    framePending = true;
    requestAnimationFrame(() => {
      framePending = false;
      render();
    });
  }

  function beginRangeEdit(input, pointerId, key) {
    if (rangeEdit?.input === input && rangeEdit.pointerId === pointerId) {
      if (key) rangeEdit.keys.add(key);
      return;
    }
    finishRangeEdit();
    rangeEdit = { input, pointerId, keys: new Set(key ? [key] : []), before: settings };
  }

  function finishRangeEdit() {
    if (!rangeEdit) return;
    if (rangeEdit.before !== settings) saveSettings();
    rangeEdit = undefined;
  }

  for (const slider of sliders) {
    const { input, key, logarithmic } = slider;
    input.addEventListener('pointerdown', event => {
      if (event.isPrimary && event.button === 0) beginRangeEdit(input, event.pointerId);
    });
    input.addEventListener('keydown', event => {
      if (rangeKeys.has(event.key)) beginRangeEdit(input, undefined, event.key);
    });
    input.addEventListener('keyup', event => {
      if (rangeEdit?.input !== input || !rangeEdit.keys.delete(event.key)) return;
      if (rangeEdit.keys.size === 0) finishRangeEdit();
    });
    input.addEventListener('blur', () => {
      if (rangeEdit?.input === input) finishRangeEdit();
    });
    input.addEventListener('input', () => {
      const value = logarithmic ? Math.round(10 ** input.valueAsNumber) : input.valueAsNumber;
      if (value === settings[key]) return;
      if (rangeEdit?.input === input) {
        ghostSettings = rangeEdit.before;
      } else {
        finishRangeEdit();
        ghostSettings = settings;
      }
      settings = { ...settings, [key]: value };
      if (!rangeEdit) saveSettings();
      scheduleRender();
    });
  }

  for (const type of ['pointerup', 'pointercancel']) {
    window.addEventListener(type, event => {
      if (rangeEdit?.pointerId === event.pointerId) finishRangeEdit();
    });
  }
  window.addEventListener('blur', finishRangeEdit);

  function commitEdit(nextSettings) {
    finishRangeEdit();
    ghostSettings = settings;
    settings = nextSettings;
    saveSettings();
    syncControls();
    scheduleRender();
  }

  milestones.addEventListener('change', () => commitEdit({ ...settings, milestones: milestones.checked }));
  byId('reset').addEventListener('click', () => commitEdit({ ...defaults }));
  byId('copy').addEventListener('click', async () => {
    const json = JSON.stringify(settings, null, 2);
    copyFallback.hidden = true;
    try {
      await navigator.clipboard.writeText(json);
      copyStatus.textContent = 'Settings copied.';
      return;
    } catch {
      // Some browsers block the Clipboard API on a local file.
    }

    copyFallback.value = json;
    copyFallback.hidden = false;
    copyFallback.focus();
    copyFallback.select();
    let copied = false;
    try {
      copied = document.execCommand('copy');
    } catch {
      // Leave the selected JSON available for manual copying.
    }
    copyFallback.hidden = copied;
    if (copied) byId('copy').focus();
    copyStatus.textContent = copied ? 'Settings copied.' : 'Copy the selected settings JSON.';
  });

  function axis(type, title, format) {
    return {
      type,
      title: { display: true, text: title, color: '#c3d1df' },
      ticks: { color: '#aab9c9', maxTicksLimit: 7, ...format },
      grid: { color: '#2e3b4e' },
    };
  }

  function makeChart(id, x, y, format, metrics) {
    const lines = metrics.map(({ label, color }) => line(label, color, false));
    const ghostLines = metrics.map(({ label, color }) => line(label, color, true));
    const chart = new Chart(byId(id), {
      type: 'line',
      data: { datasets: [...lines] },
      options: {
        animation: false,
        maintainAspectRatio: false,
        parsing: false,
        interaction: { mode: 'nearest', intersect: false },
        plugins: {
          legend: { labels: { color: '#c3d1df', boxWidth: 18, boxHeight: 6 }, onClick: null },
          tooltip: { callbacks: {
            label: ({ dataset, raw }) => `${dataset.label}: ${format(raw.y)}${raw.theoretical ? ' (theoretical)' : ''}`,
          } },
        },
        scales: { x, y },
      },
    });
    charts.push({ chart, metrics, lines, ghostLines });
  }

  function showChartError() {
    for (const { chart } of charts) chart.destroy();
    charts = [];
    byId('chart-error').hidden = false;
    byId('charts').classList.add('unavailable');
  }

  function initCharts() {
    if (typeof Chart !== 'function') {
      showChartError();
      return;
    }
    const levelAxis = () => axis('linear', 'Level', { precision: 0 });
    const numberTicks = { callback: formatNumber };
    try {
      makeChart('cost-chart', levelAxis(),
        axis('logarithmic', 'Cost (Currency) / Production (Currency/s)', numberTicks), formatNumber, [
          { key: 'cost', label: 'Cost', color: '#ffb36a' },
          { key: 'production', label: 'Production', color: '#62dfbd' },
        ]);
      makeChart('wall-chart', levelAxis(),
        axis('linear', 'Time to next upgrade (seconds)', { callback: formatTime }), formatTime, [
          { key: 'timeToNextUpgrade', label: 'Time to next upgrade', color: '#ffb36a' },
        ]);
      makeChart('pace-chart', axis('linear', 'Elapsed time (seconds)', { callback: formatTime }),
        axis('logarithmic', 'Total earned (Currency)', numberTicks), formatNumber, [
          { key: 'pace', label: 'Total earned', color: '#62dfbd' },
        ]);
    } catch {
      showChartError();
    }
  }

  function makeRun(runSettings) {
    const result = simulate(runSettings);
    const run = { settings: runSettings, result };
    if (charts.length) {
      run.series = {
        cost: result.rows.map(row => ({ x: row.level, y: row.cost })),
        production: result.rows.map(row => ({ x: row.level, y: row.production })),
        timeToNextUpgrade: result.rows.filter(row => row.timeToNextUpgrade !== null).map(row => ({
          x: row.level, y: row.timeToNextUpgrade, theoretical: row.theoretical,
        })),
        pace: samplePace(result).map(point => ({ x: point.time, y: point.totalEarned })),
      };
    }
    return run;
  }

  function line(label, color, ghost) {
    const lineColor = ghost ? `${color}77` : color;
    return {
      label: ghost ? `Previous ${label}` : label,
      data: [],
      borderColor: lineColor,
      backgroundColor: lineColor,
      borderWidth: ghost ? 1.5 : 2,
      borderDash: ghost ? [5, 4] : [],
      pointRadius: ({ dataset, raw }) => dataset.data.length === 1 || raw?.theoretical ? 3 : 0,
      order: ghost ? 1 : 0,
    };
  }

  function updateCharts(runChanged) {
    const [cost, , pace] = charts;
    const costType = costLinear.checked ? 'linear' : 'logarithmic';
    const paceType = paceLinear.checked ? 'linear' : 'logarithmic';
    const costScaleChanged = cost.chart.options.scales.y.type !== costType;
    const paceScaleChanged = pace.chart.options.scales.y.type !== paceType;
    if (!runChanged && !costScaleChanged && !paceScaleChanged) return;
    if (costScaleChanged) cost.chart.options.scales.y.type = costType;
    if (paceScaleChanged) pace.chart.options.scales.y.type = paceType;

    for (const { chart, metrics, lines, ghostLines } of charts) {
      if (runChanged) {
        metrics.forEach(({ key }, i) => {
          lines[i].data = currentRun.series[key];
          if (ghostRun) ghostLines[i].data = ghostRun.series[key];
        });
        if (ghostRun && chart.data.datasets.length === lines.length) {
          chart.data.datasets.push(...ghostLines);
        }
      }
      chart.update('none');
    }
  }

  function renderTable(rows) {
    const number = tableExact.checked ? value => exactNumber.format(value) : formatNumber;
    const time = tableExact.checked ? value => `${exactNumber.format(value)}s` : formatTime;
    const fragment = document.createDocumentFragment();
    for (const row of rows) {
      const tr = document.createElement('tr');
      const nextUpgrade = row.timeToNextUpgrade === null ? '' : time(row.timeToNextUpgrade);
      const values = [
        row.level, number(row.cost), `${number(row.production)}/s`, number(row.totalEarned),
        row.theoretical ? `${nextUpgrade} (theoretical)` : nextUpgrade, time(row.payback),
      ];
      for (const value of values) {
        const cell = tr.insertCell();
        cell.textContent = value;
      }
      fragment.append(tr);
    }
    levelRows.replaceChildren(fragment);
  }

  function render() {
    const runChanged = currentRun?.settings !== settings;
    if (ghostSettings && ghostRun?.settings !== ghostSettings) {
      ghostRun = currentRun?.settings === ghostSettings ? currentRun : makeRun(ghostSettings);
    }
    if (runChanged) {
      currentRun = makeRun(settings);
      const result = currentRun.result;
      const stopLabels = { deadline: 'Not reached within 30 days', 'level-cap': 'Level cap reached' };
      byId('headline').textContent = result.goalReached ? formatTime(result.terminalTime) : stopLabels[result.stopReason];
      byId('final-level').textContent = result.finalLevel;
      byId('total-earned').textContent = formatNumber(result.terminalTotalEarned);
      for (const slider of sliders) writeSliderValue(slider);
    }
    if (levelDetails.open && tableRun !== currentRun) {
      renderTable(currentRun.result.rows);
      tableRun = currentRun;
    }
    if (charts.length) {
      try {
        updateCharts(runChanged);
      } catch {
        showChartError();
      }
    }
  }

  for (const toggle of [costLinear, paceLinear]) toggle.addEventListener('change', scheduleRender);
  tableExact.addEventListener('change', () => {
    tableRun = undefined;
    scheduleRender();
  });
  levelDetails.addEventListener('toggle', () => {
    if (levelDetails.open) scheduleRender();
    else {
      levelRows.replaceChildren();
      tableRun = undefined;
    }
  });

  syncControls();
  initCharts();
  render();
})();
