// Snapshot of nwa-population.csv for offline browsing.
const csv = `year,residents,net_migration,net_domestic_migration,net_international_migration
2015,492646,,,
2016,504921,,,
2017,516889,,,
2018,526668,,,
2019,536748,,,
2020,549908,,,
2021,562819,10979,10399,580
2022,578071,12325,9329,2996
2023,591086,10073,7515,2558
2024,607433,13274,7263,6011
2025,622177,11696,8741,2955`;

const data = csv.split('\n').slice(1).map(line => {
  const [year, population, net, domestic, international] = line.split(',');
  return {
    year: Number(year),
    population: Number(population),
    migration: net === '' ? null : Number(net),
    domestic: domestic === '' ? null : Number(domestic),
    international: international === '' ? null : Number(international)
  };
});

const $ = id => document.getElementById(id);
const format = new Intl.NumberFormat('en-US');
const signed = new Intl.NumberFormat('en-US', { signDisplay: 'exceptZero' });
const canvas = $('chart');
const context = canvas.getContext('2d');
const slider = $('year');
const play = $('play');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const metricButtons = [...document.querySelectorAll('[data-metric]')];
const metrics = {
  population: {
    title: 'A growing Northwest Arkansas',
    description: 'Estimated residents on July 1 each year',
    axis: 'Residents',
    ticks: [450000, 500000, 550000, 600000, 650000],
    type: 'line'
  },
  migration: {
    title: 'Moving to Northwest Arkansas',
    description: 'People arriving minus people leaving in the 12 months ending June 30',
    axis: 'Net migrants',
    ticks: [0, 4000, 8000, 12000, 16000],
    type: 'bars'
  }
};

let metric = 'population';
let series = data;
let selected = series.length - 1;
let reveal = selected;
let frame = null;
let plot;

function updateReadout() {
  const row = series[selected];
  const previous = series[selected - 1];
  $('readout-year').textContent = row.year;
  $('readout-value').textContent = metric === 'population' ? format.format(row.population) : signed.format(row.migration);
  $('readout-detail').textContent = metric === 'migration'
    ? `${signed.format(row.domestic)} domestic · ${signed.format(row.international)} international`
    : previous ? `${signed.format(row.population - previous.population)} residents since ${previous.year}` : 'First year in the series';
  slider.value = row.year;
  slider.setAttribute('aria-valuetext', `${row.year}, ${format.format(row[metric])} ${metric === 'population' ? 'residents' : 'net migrants'}`);
}

function draw() {
  if (!context) return;
  const { width, height } = canvas.getBoundingClientRect();
  if (!width || !height) return;
  const ratio = window.devicePixelRatio || 1;
  const pixelsWide = Math.round(width * ratio);
  const pixelsHigh = Math.round(height * ratio);
  if (canvas.width !== pixelsWide || canvas.height !== pixelsHigh) {
    canvas.width = pixelsWide;
    canvas.height = pixelsHigh;
  }

  context.setTransform(ratio, 0, 0, ratio, 0, 0);
  context.clearRect(0, 0, width, height);
  const { ticks, axis, type } = metrics[metric];
  const bars = type === 'bars';
  const left = 50;
  const right = width - 24;
  const top = 33;
  const bottom = height - 44;
  const step = (right - left) / (series.length - (bars ? 0 : 1));
  const x = index => left + (index + (bars ? .5 : 0)) * step;
  const y = value => bottom - (value - ticks[0]) / (ticks.at(-1) - ticks[0]) * (bottom - top);
  const points = series.map((row, i) => [x(i), y(row[metric])]);
  plot = { first: x(0), step };

  context.font = '12px ui-monospace, monospace';
  context.fillStyle = '#c3dace';
  context.textAlign = 'left';
  context.fillText(axis, 0, 17);
  context.textAlign = 'right';
  for (const tick of ticks) {
    const lineY = y(tick);
    context.fillText(tick ? `${tick / 1000}k` : '0', left - 10, lineY + 4);
    context.strokeStyle = '#3e5c50';
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(left, lineY);
    context.lineTo(right, lineY);
    context.stroke();
  }

  context.textAlign = 'center';
  const labelEvery = Math.max(1, Math.ceil(48 / step));
  series.forEach((row, i) => {
    if (i === series.length - 1 || (i % labelEvery === 0 && series.length - 1 - i >= labelEvery)) {
      context.fillText(row.year, x(i), bottom + 20);
    }
  });
  context.fillText('Year', (left + right) / 2, bottom + 38);

  const [cursorX, cursorY] = points[selected];
  context.strokeStyle = '#93bca6';
  context.setLineDash([4, 5]);
  context.beginPath();
  context.moveTo(cursorX, top);
  context.lineTo(cursorX, bottom);
  context.stroke();
  context.setLineDash([]);

  if (bars) {
    const barWidth = Math.min(86, step * .63);
    points.forEach(([px, py], i) => {
      const fraction = Math.max(0, Math.min(1, reveal - i + 1));
      const barHeight = (bottom - py) * fraction;
      if (!barHeight) return;
      context.fillStyle = i === selected ? '#c9f686' : '#548d70';
      context.beginPath();
      context.roundRect(px - barWidth / 2, bottom - barHeight, barWidth, barHeight, [4, 4, 0, 0]);
      context.fill();
    });
    return;
  }

  const last = Math.floor(reveal);
  const visible = points.slice(0, last + 1);
  if (last < points.length - 1) {
    const [px, py] = points[last];
    const [nextX, nextY] = points[last + 1];
    const fraction = reveal - last;
    visible.push([px + (nextX - px) * fraction, py + (nextY - py) * fraction]);
  }

  const line = new Path2D();
  visible.forEach(([px, py], i) => i === 0 ? line.moveTo(px, py) : line.lineTo(px, py));
  const fill = new Path2D(line);
  fill.lineTo(visible.at(-1)[0], bottom);
  fill.lineTo(left, bottom);
  fill.closePath();
  const gradient = context.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, '#a7e98470');
  gradient.addColorStop(1, '#a7e98403');
  context.fillStyle = gradient;
  context.fill(fill);
  context.strokeStyle = '#c9f686';
  context.lineWidth = 3;
  context.lineJoin = 'round';
  context.stroke(line);
  for (const [px, py] of points.slice(0, last + 1)) {
    context.fillStyle = '#c9f686';
    context.beginPath();
    context.arc(px, py, 2.6, 0, 2 * Math.PI);
    context.fill();
  }
  if (selected <= reveal) {
    context.fillStyle = '#122b24';
    context.beginPath();
    context.arc(cursorX, cursorY, 6, 0, 2 * Math.PI);
    context.fill();
    context.stroke();
  }
}

function stopPlayback() {
  if (frame !== null) cancelAnimationFrame(frame);
  frame = null;
  play.firstElementChild.textContent = '▶';
  play.lastElementChild.textContent = 'Play';
}

function selectYear(index) {
  stopPlayback();
  selected = Math.min(series.length - 1, Math.max(0, index));
  reveal = series.length - 1;
  updateReadout();
  draw();
}

function startPlayback() {
  stopPlayback();
  play.firstElementChild.textContent = 'Ⅱ';
  play.lastElementChild.textContent = 'Pause';
  const start = performance.now();
  const duration = series.length * 590;

  function advance(now) {
    const position = Math.min(series.length - 1, Math.max(0, (now - start) / duration * series.length - .4));
    const next = Math.floor(position);
    if (next !== selected) {
      selected = next;
      updateReadout();
    }
    reveal = reducedMotion.matches ? series.length - 1 : position;
    draw();
    if (position === series.length - 1) {
      stopPlayback();
      return;
    }
    frame = requestAnimationFrame(advance);
  }

  advance(start);
}

function changeMetric(nextMetric) {
  metric = nextMetric;
  series = data.filter(row => row[metric] !== null);
  const first = series[0].year;
  const last = series.at(-1).year;
  for (const button of metricButtons) {
    button.setAttribute('aria-pressed', String(button.dataset.metric === metric));
  }
  $('chart-title').textContent = metrics[metric].title;
  $('chart-description').textContent = metrics[metric].description;
  canvas.setAttribute('aria-label', `${metrics[metric].axis} in Northwest Arkansas, ${first} to ${last}. Annual values are in the data table below.`);
  slider.min = first;
  slider.max = last;
  $('range-label').textContent = `${first}–${last}`;
  selectYear(series.length - 1);
}

for (const button of metricButtons) {
  button.addEventListener('click', () => changeMetric(button.dataset.metric));
}
slider.addEventListener('input', () => selectYear(Number(slider.value) - series[0].year));
play.addEventListener('click', () => {
  if (frame === null) {
    startPlayback();
  } else {
    selectYear(selected);
  }
});
canvas.addEventListener('pointerdown', event => {
  if (!plot) return;
  const x = event.clientX - canvas.getBoundingClientRect().left;
  selectYear(Math.round((x - plot.first) / plot.step));
});
canvas.addEventListener('pointermove', event => {
  if (!plot || event.pointerType !== 'mouse' || frame !== null) return;
  const x = event.clientX - canvas.getBoundingClientRect().left;
  selectYear(Math.round((x - plot.first) / plot.step));
});

const table = $('data-table');
const body = table.querySelector('tbody');
for (const row of data) {
  const tr = body.insertRow();
  const th = document.createElement('th');
  th.scope = 'row';
  th.textContent = row.year;
  tr.append(th);
  for (const key of ['population', 'migration', 'domestic', 'international']) {
    tr.insertCell().textContent = row[key] === null ? '—' : format.format(row[key]);
  }
}
table.hidden = false;

changeMetric(metric);
new ResizeObserver(draw).observe(canvas);
