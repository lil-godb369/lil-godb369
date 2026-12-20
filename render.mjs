import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { CONFIG } from './config.ts';

const CARDS_DIR = path.resolve('cards');
const DATA_DIR = path.resolve('data');
fs.mkdirSync(CARDS_DIR, { recursive: true });

const MONO = "'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
const SANS = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function fmtNum(n) {
  return Number(n || 0).toLocaleString('en-US');
}

function wrapText(text, maxChars, maxLines = 2) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (next.length <= maxChars) {
      cur = next;
    } else {
      if (cur) lines.push(cur);
      cur = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  const usedWords = lines.join(' ').split(/\s+/).filter(Boolean).length;
  const remaining = words.slice(usedWords).join(' ');
  if (remaining) {
    let last = remaining;
    if (last.length > maxChars) last = last.slice(0, maxChars - 1).trimEnd() + '…';
    lines.push(last);
  }
  return lines.slice(0, maxLines);
}

/** 5x7 pixel bitmap font for the hero banner name */
const FONT_5X7 = {
  A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
  B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
  C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
  D: ['11100', '10010', '10001', '10001', '10001', '10010', '11100'],
  E: ['11111', '10000', '10000', '11110', '10000', '10000', '11111'],
  F: ['11111', '10000', '10000', '11110', '10000', '10000', '10000'],
  G: ['01110', '10001', '10000', '10111', '10001', '10001', '01110'],
  H: ['10001', '10001', '10001', '11111', '10001', '10001', '10001'],
  I: ['11111', '00100', '00100', '00100', '00100', '00100', '11111'],
  J: ['00111', '00010', '00010', '00010', '10010', '10010', '01100'],
  K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
  L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'],
  M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
  N: ['10001', '11001', '10101', '10011', '10001', '10001', '10001'],
  O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
  P: ['11110', '10001', '10001', '11110', '10000', '10000', '10000'],
  Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
  R: ['11110', '10001', '10001', '11110', '10100', '10010', '10001'],
  S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
  T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'],
  U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
  V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
  W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
  X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
  Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
  Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'],
  0: ['01110', '10011', '10101', '10101', '11001', '10001', '01110'],
  1: ['00100', '01100', '00100', '00100', '00100', '00100', '01110'],
  2: ['01110', '10001', '00001', '00110', '01000', '10000', '11111'],
  3: ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
  4: ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
  5: ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
  6: ['01110', '10000', '11110', '10001', '10001', '10001', '01110'],
  7: ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
  8: ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
  9: ['01110', '10001', '10001', '01111', '00001', '00010', '11100'],
  '-': ['00000', '00000', '00000', '11111', '00000', '00000', '00000'],
  '_': ['00000', '00000', '00000', '00000', '00000', '00000', '11111'],
  ' ': ['00', '00', '00', '00', '00', '00', '00'],
};

const LANG_COLORS = {
  Python: '#3776AB',
  TypeScript: '#3178C6',
  JavaScript: '#EAB308',
  CSS: '#6366F1',
  HTML: '#E34F26',
  Shell: '#4EAA25',
  PLpgSQL: '#336791',
  Batchfile: '#9CA3AF',
  Dockerfile: '#2496ED',
  VBScript: '#94A3B8',
  Other: '#A98F8B',
};

function hashSeed(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function loadAvatarGrid() {
  const avatarFile = path.resolve(CONFIG.avatarPath);
  const gridFile = path.join(DATA_DIR, 'avatar-grid.json');
  const size = CONFIG.avatarGridSize;

  if (fs.existsSync(avatarFile)) {
    try {
      execFileSync('python', [path.resolve('avatar_grid.py'), avatarFile, String(size), gridFile], {
        stdio: 'pipe',
      });
    } catch {
      // ignore if Python/Pillow is unavailable; fall back to cached grid or procedural mosaic
    }
  }

  if (fs.existsSync(gridFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(gridFile, 'utf8'));
      if (Array.isArray(parsed.grid) && parsed.grid.length > 0) return parsed;
    } catch {
      // fallback below
    }
  }

  // Fallback geometric mosaic if no avatar image is available
  const grid = [];
  for (let y = 0; y < size; y++) {
    const row = [];
    for (let x = 0; x < size; x++) {
      const dx = (x - (size - 1) / 2) / (size / 2);
      const dy = (y - (size - 1) / 2) / (size / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);
      const r = hashSeed(x, y);
      let lvl = 0;
      if (dist < 0.35) lvl = r > 0.3 ? 4 : 3;
      else if (dist < 0.62) lvl = r > 0.45 ? 3 : 2;
      else if (dist < 0.88) lvl = r > 0.55 ? 2 : 1;
      else lvl = r > 0.7 ? 1 : 0;
      row.push(lvl);
    }
    grid.push(row);
  }
  return { size, grid };
}

function svgShell(width, height, t, mode, body, defsExtra = '', styleExtra = '') {
  const glowOpacity = mode === 'dark' ? '0.28' : '0.12';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none" role="img">
  <defs>
    <radialGradient id="glow-${mode}" cx="14%" cy="18%" r="65%">
      <stop offset="0%" stop-color="${t.accent}" stop-opacity="${glowOpacity}"/>
      <stop offset="100%" stop-color="${t.card}" stop-opacity="0"/>
    </radialGradient>
    ${defsExtra}
  </defs>
  <style>
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.35; }
    }
    @keyframes cursorBlink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0; }
    }
    @keyframes wave {
      0%, 100% { opacity: 0.55; }
      50% { opacity: 1; }
    }
    @keyframes barRise {
      from { transform: scaleY(0.15); opacity: 0.4; }
      to { transform: scaleY(1); opacity: 1; }
    }
    @keyframes scan {
      0%, 100% { opacity: 0.35; }
      45% { opacity: 1; }
      70% { opacity: 0.65; }
    }
    @keyframes streakGlow {
      0%, 100% { stroke-opacity: 1; }
      50% { stroke-opacity: 0.35; }
    }
    @media (prefers-reduced-motion: reduce) {
      * { animation: none !important; }
    }
    .pulse { animation: pulse 2s ease-in-out infinite; }
    .cursor { animation: cursorBlink 1.1s steps(1) infinite; }
    .streak { animation: streakGlow 2.4s ease-in-out infinite; }
    ${styleExtra}
  </style>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" fill="${t.card}" stroke="${t.border}" stroke-width="1.5"/>
  <rect x="0.75" y="0.75" width="${width - 1.5}" height="${height - 1.5}" rx="14" fill="url(#glow-${mode})"/>
  ${body}
</svg>
`;
}

function terminalHeader(cmd, rightText, width, t) {
  return `
  <g font-family="${MONO}" font-size="12.5">
    <circle cx="24" cy="24" r="4" fill="${t.squares[4]}"/>
    <circle cx="38" cy="24" r="4" fill="${t.squares[2]}"/>
    <circle cx="52" cy="24" r="4" fill="${t.squares[1]}"/>
    <text x="68" y="28.5" fill="${t.accent}" font-weight="700">$</text>
    <text x="80" y="28.5" fill="${t.text}" font-weight="600">${esc(cmd)}</text>
    ${rightText ? `<text x="${width - 22}" y="28.5" fill="${t.textMuted}" font-size="11.5" text-anchor="end">${esc(rightText)}</text>` : ''}
    <line x1="18" y1="42" x2="${width - 18}" y2="42" stroke="${t.border}" stroke-width="1"/>
  </g>`;
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
  ];
}

function rgbToHex(r, g, b) {
  return '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function buildRamp(stops, count) {
  if (count <= stops.length) return stops.slice(0, count);
  const out = [];
  for (let i = 0; i < count; i++) {
    const pos = (i / (count - 1)) * (stops.length - 1);
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const a = hexToRgb(stops[idx]);
    const b = hexToRgb(stops[Math.min(stops.length - 1, idx + 1)]);
    out.push(rgbToHex(a[0] + (b[0] - a[0]) * frac, a[1] + (b[1] - a[1]) * frac, a[2] + (b[2] - a[2]) * frac));
  }
  return out;
}

function renderHero(t, mode, data, avatarGrid) {
  const W = 850;
  const H = 228;

  // Avatar pixel mosaic on the left
  const gridN = avatarGrid.size;
  const targetBox = 168;
  const gap = gridN >= 30 ? 0.65 : 1.2;
  const cell = (targetBox - (gridN - 1) * gap) / gridN;
  const mosaicSize = gridN * cell + (gridN - 1) * gap;
  const mx = 28;
  const my = 30;
  const levels = avatarGrid.levels || t.squares.length;
  const ramp = buildRamp(t.squares, levels);

  let mosaicRects = '';
  for (let y = 0; y < gridN; y++) {
    for (let x = 0; x < gridN; x++) {
      const lvl = Math.min(levels - 1, Math.max(0, avatarGrid.grid[y][x]));
      const rx = (mx + x * (cell + gap)).toFixed(2);
      const ry = (my + y * (cell + gap)).toFixed(2);
      const opacity = lvl === 0 ? (mode === 'dark' ? '0.6' : '0.85') : '1';
      mosaicRects += `<rect x="${rx}" y="${ry}" width="${cell.toFixed(2)}" height="${cell.toFixed(2)}" rx="${gridN >= 30 ? '0.9' : '1.4'}" fill="${ramp[lvl]}" fill-opacity="${opacity}"/>`;
    }
  }

  // Pixel-grid dot-matrix display name on the right
  const rawName = String(CONFIG.displayName || CONFIG.username).toUpperCase();
  const chars = [...rawName].map((ch) => FONT_5X7[ch] || FONT_5X7[' ']);
  const cols = chars.reduce((acc, g, i) => acc + g[0].length + (i < chars.length - 1 ? 1 : 0), 0);
  const nameStartX = 240;
  const availW = W - nameStartX - 30;
  const pGap = 2.4;
  const pCell = Math.min(10.5, Math.floor(((availW - (cols - 1) * pGap) / cols) * 10) / 10);
  const totalNameW = cols * pCell + (cols - 1) * pGap;
  const nameTop = 62;

  let nameRects = '';
  let colOffset = 0;
  // Build background matrix first for contribution-graph look
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < cols; c++) {
      const x = (nameStartX + c * (pCell + pGap)).toFixed(1);
      const y = (nameTop + r * (pCell + pGap)).toFixed(1);
      nameRects += `<rect x="${x}" y="${y}" width="${pCell}" height="${pCell}" rx="2" fill="${t.squares[0]}" fill-opacity="${mode === 'dark' ? '0.7' : '0.75'}"/>`;
    }
  }
  for (let ci = 0; ci < chars.length; ci++) {
    const glyph = chars[ci];
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < glyph[r].length; c++) {
        if (glyph[r][c] === '1') {
          const x = (nameStartX + (colOffset + c) * (pCell + pGap)).toFixed(1);
          const y = (nameTop + r * (pCell + pGap)).toFixed(1);
          const lvl = r <= 2 ? 4 : r <= 4 ? 3 : hashSeed(colOffset + c, r) > 0.35 ? 4 : 3;
          const delay = ((colOffset + c) * 0.08).toFixed(2);
          nameRects += `<rect x="${x}" y="${y}" width="${pCell}" height="${pCell}" rx="2" fill="${t.squares[lvl]}" style="animation: wave 3.6s ease-in-out ${delay}s infinite;"/>`;
        }
      }
    }
    colOffset += glyph[0].length + 1;
  }

  const nameBottom = nameTop + 7 * (pCell + pGap);
  const metaY = Math.max(158, nameBottom + 24);

  const body = `
  <g font-family="${MONO}" font-size="11.5" fill="${t.textMuted}">
    <text x="${nameStartX}" y="38">~/github/<tspan fill="${t.accent}" font-weight="700">${esc(CONFIG.username)}</tspan>  <tspan fill="${t.textDim}">— profile.readme</tspan></text>
    <rect x="${W - 118}" y="22" width="90" height="22" rx="11" fill="${t.chipBg}" stroke="${t.chipBorder}" stroke-width="1"/>
    <circle cx="${W - 103}" cy="33" r="3.5" fill="${t.accent}" class="pulse"/>
    <text x="${W - 94}" y="37" fill="${t.chipText}" font-size="10.5" font-weight="600">ONLINE</text>
  </g>
  <rect x="${mx - 8}" y="${my - 8}" width="${mosaicSize + 16}" height="${mosaicSize + 16}" rx="12" fill="${t.cardAlt}" stroke="${t.borderStrong}" stroke-width="1.2"/>
  ${mosaicRects}
  ${nameRects}
  <text x="${nameStartX}" y="${metaY}" font-family="${SANS}" font-size="15" font-weight="500" fill="${t.text}">${esc(CONFIG.subtitle)}</text>
  <g font-family="${MONO}" font-size="12" fill="${t.textMuted}">
    <circle cx="${nameStartX + 4}" cy="${metaY + 22}" r="3.5" fill="${t.accent}"/>
    <text x="${nameStartX + 14}" y="${metaY + 26}">${esc(data.user.location || CONFIG.location)}<tspan fill="${t.textDim}">  ·  </tspan>${fmtNum(data.stats.repos)} public repos<tspan fill="${t.textDim}">  ·  </tspan>${fmtNum(data.contributions.total)} contributions (1y)</text>
  </g>
  ${totalNameW > 0 ? '' : ''}
`;
  return svgShell(W, H, t, mode, body);
}

function renderGitLog(t, mode) {
  const W = 850;
  const entries = CONFIG.gitLog;
  const rowH = 34;
  const startY = 66;
  const H = startY + entries.length * rowH + 18;
  const railX = 34;

  let rows = `<line x1="${railX}" y1="${startY}" x2="${railX}" y2="${startY + (entries.length - 1) * rowH}" stroke="${t.squares[2]}" stroke-width="2"/>`;

  entries.forEach((e, i) => {
    const y = startY + i * rowH;
    const isHead = i === 0;
    const sqSize = isHead ? 10 : 8;
    const nodeFill = isHead ? t.squares[4] : t.squares[3 - Math.min(2, Math.floor(i / 2))];
    const nodeStroke = isHead ? t.streakOutline : t.card;

    rows += `
    <g font-family="${MONO}" font-size="12.5">
      <rect x="${railX - sqSize / 2}" y="${y - sqSize / 2 - 4}" width="${sqSize}" height="${sqSize}" rx="2" fill="${nodeFill}" stroke="${nodeStroke}" stroke-width="1.2" class="${isHead ? 'pulse' : ''}"/>
      <text x="58" y="${y}" fill="${t.accent}" font-weight="600">${esc(e.hash)}</text>
      ${e.branch ? `<rect x="122" y="${y - 13}" width="102" height="19" rx="5" fill="${t.chipBg}" stroke="${t.borderStrong}" stroke-width="1"/><text x="173" y="${y}" fill="${t.accent}" font-size="10.5" font-weight="700" text-anchor="middle">${esc(e.branch)}</text>` : ''}
      <text x="${e.branch ? 236 : 128}" y="${y}" fill="${t.textMuted}" font-weight="700">${esc(e.type)}:</text>
      <text x="${(e.branch ? 236 : 128) + (e.type.length + 1) * 7.8 + 6}" y="${y}" fill="${t.text}">${esc(e.message)}</text>
    </g>`;
  });

  const body = terminalHeader('git log --graph --oneline', 'main', W, t) + rows;
  return svgShell(W, H, t, mode, body);
}

function renderStack(t, mode) {
  const W = 850;
  const items = CONFIG.stack;
  const cols = 7;
  const rowsCount = Math.ceil(items.length / cols);
  const padX = 22;
  const gapX = 11;
  const gapY = 11;
  const tileW = (W - padX * 2 - gapX * (cols - 1)) / cols;
  const tileH = 62;
  const startY = 58;
  const H = startY + rowsCount * tileH + (rowsCount - 1) * gapY + 22;

  let tiles = '';
  items.forEach((item, idx) => {
    const c = idx % cols;
    const r = Math.floor(idx / cols);
    const x = padX + c * (tileW + gapX);
    const y = startY + r * (tileH + gapY);
    const lvl = 2 + ((idx * 3 + r) % 3);
    const badgeFill = mode === 'dark' ? '#241210' : '#FFFFFF';

    tiles += `
    <g>
      <rect x="${x.toFixed(1)}" y="${y}" width="${tileW.toFixed(1)}" height="${tileH}" rx="10" fill="${t.cardAlt}" stroke="${t.borderStrong}" stroke-width="1"/>
      <rect x="${(x + tileW / 2 - 15).toFixed(1)}" y="${y + 10}" width="30" height="24" rx="6" fill="${badgeFill}" stroke="${t.squares[lvl]}" stroke-width="1.4" style="animation: wave 4s ease-in-out ${(idx * 0.16).toFixed(2)}s infinite;"/>
      <text x="${(x + tileW / 2).toFixed(1)}" y="${y + 26.5}" font-family="${MONO}" font-size="11" font-weight="700" fill="${t.squares[lvl]}" text-anchor="middle">${esc(item.short)}</text>
      <text x="${(x + tileW / 2).toFixed(1)}" y="${y + 50}" font-family="${SANS}" font-size="11" font-weight="600" fill="${t.text}" text-anchor="middle">${esc(item.label)}</text>
    </g>`;
  });

  const body = terminalHeader('ls stack/', `${items.length} tools`, W, t) + tiles;
  return svgShell(W, H, t, mode, body);
}

function renderStats(t, mode, data) {
  const W = 418;
  const H = 224;
  const items = [
    { label: 'commits', value: data.stats.commits },
    { label: 'PRs', value: data.stats.prs },
    { label: 'issues', value: data.stats.issues },
    { label: 'stars', value: data.stats.stars },
    { label: 'repos', value: data.stats.repos },
  ];

  const maxVal = Math.max(1, ...items.map((i) => i.value));
  const maxBlocks = 9;
  const blockH = 9;
  const blockGap = 3.5;
  const blockW = 34;
  const baseLineY = 178;
  const colStep = (W - 60) / items.length;

  let bars = '';
  items.forEach((item, idx) => {
    const cx = 30 + colStep * idx + colStep / 2;
    const x = cx - blockW / 2;
    const filled = item.value === 0 ? 0 : Math.max(1, Math.round((item.value / maxVal) * maxBlocks));

    for (let b = 0; b < maxBlocks; b++) {
      const by = baseLineY - (b + 1) * (blockH + blockGap);
      let fill = t.squares[0];
      if (b < filled) {
        const ratio = b / Math.max(1, maxBlocks - 1);
        const lvl = ratio < 0.25 ? 1 : ratio < 0.5 ? 2 : ratio < 0.78 ? 3 : 4;
        fill = t.squares[lvl];
      }
      const anim = b < filled ? ` style="animation: scan 2.8s ease-in-out ${((idx * 0.25) + (b * 0.08)).toFixed(2)}s infinite;"` : '';
      bars += `<rect x="${x.toFixed(1)}" y="${by.toFixed(1)}" width="${blockW}" height="${blockH}" rx="2.2" fill="${fill}" fill-opacity="${b < filled ? '1' : '0.45'}"${anim}/>`;
    }

    const valY = baseLineY - Math.max(filled, 0.5) * (blockH + blockGap) - 8;
    bars += `
    <text x="${cx.toFixed(1)}" y="${Math.max(60, valY).toFixed(1)}" font-family="${MONO}" font-size="12" font-weight="700" fill="${t.text}" text-anchor="middle">${fmtNum(item.value)}</text>
    <text x="${cx.toFixed(1)}" y="${baseLineY + 18}" font-family="${MONO}" font-size="11" fill="${t.textMuted}" text-anchor="middle">${esc(item.label)}</text>`;
  });

  const body = terminalHeader('git stats', '1 year', W, t) + bars;
  return svgShell(W, H, t, mode, body);
}

function renderLanguages(t, mode, data) {
  const W = 418;
  const H = 224;

  const rawEntries = Object.entries(data.languagesBytes || {})
    .sort((a, b) => b[1] - a[1]);
  const totalBytes = Math.max(1, rawEntries.reduce((s, [, v]) => s + v, 0));

  const top = rawEntries.slice(0, 5).map(([name, bytes]) => ({
    name,
    bytes,
    pct: (bytes / totalBytes) * 100,
  }));
  const restBytes = rawEntries.slice(5).reduce((s, [, v]) => s + v, 0);
  if (restBytes > 0) {
    top.push({ name: 'Other', bytes: restBytes, pct: (restBytes / totalBytes) * 100 });
  }

  // Assign theme-harmonized shades so the waffle matches the video's cohesive red-orange look
  const palette = mode === 'dark'
    ? ['#FF5A3E', '#E1141A', '#B53828', '#80221C', '#5A2212', '#3B1B19']
    : ['#BA281B', '#E7491A', '#E08A6D', '#C96B52', '#F0B29F', '#D8C0BA'];

  // 10x10 waffle chart (100 squares)
  const counts = top.map((l) => Math.floor(l.pct));
  let assigned = counts.reduce((a, b) => a + b, 0);
  let i = 0;
  while (assigned < 100 && counts.length > 0) {
    counts[i % counts.length] += 1;
    assigned += 1;
    i += 1;
  }

  const cells = [];
  counts.forEach((cnt, idx) => {
    for (let k = 0; k < cnt; k++) cells.push(palette[idx % palette.length]);
  });

  const wx = 24;
  const wy = 62;
  const cSize = 11.2;
  const cGap = 2.4;
  let waffle = '';
  for (let r = 0; r < 10; r++) {
    for (let c = 0; c < 10; c++) {
      const color = cells[r * 10 + c] || t.squares[0];
      const wDelay = ((r + c) * 0.1).toFixed(2);
      waffle += `<rect x="${(wx + c * (cSize + cGap)).toFixed(1)}" y="${(wy + r * (cSize + cGap)).toFixed(1)}" width="${cSize}" height="${cSize}" rx="2.2" fill="${color}" style="animation: scan 4.2s ease-in-out ${wDelay}s infinite;"/>`;
    }
  }

  let legend = '';
  const lx = 180;
  top.forEach((lang, idx) => {
    const ly = 72 + idx * 22;
    const color = palette[idx % palette.length];
    legend += `
    <g font-family="${MONO}" font-size="11.5">
      <rect x="${lx}" y="${ly - 9}" width="10" height="10" rx="2" fill="${color}"/>
      <text x="${lx + 16}" y="${ly}" fill="${t.text}">${esc(lang.name)}</text>
      <text x="${W - 22}" y="${ly}" fill="${t.textMuted}" font-weight="600" text-anchor="end">${lang.pct.toFixed(1)}%</text>
    </g>`;
  });

  const body = terminalHeader('cloc --languages', `${rawEntries.length} langs`, W, t) + waffle + legend;
  return svgShell(W, H, t, mode, body);
}

function renderContributions(t, mode, data) {
  const W = 850;
  const H = 228;
  const c = data.contributions || { total: 0, days: [], currentStreak: 0, longestStreak: 0, longestStart: '', longestEnd: '' };

  const days = c.days || [];
  const cell = 9.2;
  const gap = 2.4;
  const gx = 24;
  const gy = 80;

  // Group into columns of 7 starting from the first Sunday (or padded)
  const padded = [];
  if (days.length > 0) {
    const firstDow = new Date(days[0].date + 'T00:00:00Z').getUTCDay();
    for (let p = 0; p < firstDow; p++) padded.push(null);
    for (const d of days) padded.push(d);
  }
  const weeks = Math.ceil(padded.length / 7);
  const startWeek = Math.max(0, weeks - 52);

  let squares = '';
  let monthLabels = '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  let lastMonth = -1;
  let lastMonthX = -999;

  for (let w = startWeek; w < weeks; w++) {
    const col = w - startWeek;
    const x = gx + col * (cell + gap);
    // Month label on top row (skip labels that would collide with the previous one)
    const sample = padded[w * 7] || padded[w * 7 + 3] || padded[w * 7 + 6];
    if (sample) {
      const m = new Date(sample.date + 'T00:00:00Z').getUTCMonth();
      if (m !== lastMonth && x - lastMonthX >= 30) {
        monthLabels += `<text x="${x.toFixed(1)}" y="${gy - 10}" font-family="${MONO}" font-size="10.5" fill="${t.textMuted}">${months[m]}</text>`;
        lastMonth = m;
        lastMonthX = x;
      }
    }
    for (let r = 0; r < 7; r++) {
      const d = padded[w * 7 + r];
      if (!d) continue;
      const y = gy + r * (cell + gap);
      const lvl = Math.min(4, Math.max(0, d.level || 0));
      const inLongest =
        c.longestStreak >= 2 &&
        c.longestStart &&
        c.longestEnd &&
        d.date >= c.longestStart &&
        d.date <= c.longestEnd;
      const stroke = inLongest ? ` stroke="${t.streakOutline}" stroke-width="1.35" class="streak"` : '';
      squares += `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${cell}" height="${cell}" rx="2" fill="${t.squares[lvl]}"${stroke}/>`;
    }
  }

  // Right stats summary panel
  const sx = 648;
  const sw = W - sx - 22;
  const panel = `
  <rect x="${sx}" y="58" width="${sw}" height="144" rx="10" fill="${t.cardAlt}" stroke="${t.borderStrong}" stroke-width="1"/>
  <g font-family="${MONO}">
    <text x="${sx + 16}" y="80" font-size="10.5" fill="${t.textMuted}">Total contributions</text>
    <text x="${sx + 16}" y="102" font-size="22" font-weight="700" fill="${t.accent}">${fmtNum(c.total)}</text>
    <line x1="${sx + 16}" y1="114" x2="${sx + sw - 16}" y2="114" stroke="${t.border}" stroke-width="1"/>
    <text x="${sx + 16}" y="134" font-size="10.5" fill="${t.textMuted}">Current streak</text>
    <text x="${sx + sw - 16}" y="134" font-size="12" font-weight="700" fill="${t.text}" text-anchor="end">${fmtNum(c.currentStreak)} days</text>
    <text x="${sx + 16}" y="160" font-size="10.5" fill="${t.textMuted}">Longest streak</text>
    <text x="${sx + sw - 16}" y="160" font-size="12" font-weight="700" fill="${t.text}" text-anchor="end">${fmtNum(c.longestStreak)} days</text>
    <text x="${sx + 16}" y="186" font-size="9.5" fill="${t.textDim}">outlined = longest streak</text>
  </g>`;

  // Bottom legend under heatmap
  let legend = `<g font-family="${MONO}" font-size="10.5" fill="${t.textMuted}"><text x="${gx}" y="192">Less</text>`;
  for (let l = 0; l < 5; l++) {
    legend += `<rect x="${gx + 34 + l * 13}" y="183" width="9.5" height="9.5" rx="2" fill="${t.squares[l]}"/>`;
  }
  legend += `<text x="${gx + 104}" y="192">More</text></g>`;

  const body =
    terminalHeader('git log --since="1 year ago"', `${fmtNum(c.total)} contributions`, W, t) +
    monthLabels +
    squares +
    legend +
    panel;
  return svgShell(W, H, t, mode, body);
}

function renderProjects(t, mode, data) {
  const W = 850;
  const H = 266;
  const padX = 22;
  const gapX = 14;
  const gapY = 14;
  const cardW = (W - padX * 2 - gapX) / 2;
  const cardH = 92;
  const startY = 58;

  const repoByName = new Map((data.repos || []).map((r) => [r.name.toLowerCase(), r]));
  const items = CONFIG.featuredProjects.slice(0, 4).map((fp) => {
    const live = repoByName.get(fp.name.toLowerCase());
    return {
      name: live?.name || fp.name,
      description: fp.description || live?.description || 'Public GitHub repository',
      language: fp.language || live?.language || 'Code',
      tags: fp.tags || [],
      stars: live?.stars ?? 0,
      forks: live?.forks ?? 0,
    };
  });

  let cards = '';
  items.forEach((p, idx) => {
    const c = idx % 2;
    const r = Math.floor(idx / 2);
    const x = padX + c * (cardW + gapX);
    const y = startY + r * (cardH + gapY);
    const descLines = wrapText(p.description, 52, 2);
    const langColor = LANG_COLORS[p.language] || t.accent;

    let tagsSvg = '';
    let tx = x + 14;
    const ty = y + 66;
    p.tags.slice(0, 3).forEach((tag) => {
      const tw = tag.length * 6.4 + 14;
      tagsSvg += `<rect x="${tx.toFixed(1)}" y="${ty}" width="${tw.toFixed(1)}" height="18" rx="5" fill="${t.chipBg}" stroke="${t.chipBorder}" stroke-width="0.9"/>`;
      tagsSvg += `<text x="${(tx + tw / 2).toFixed(1)}" y="${ty + 12.5}" font-family="${MONO}" font-size="9.5" font-weight="600" fill="${t.chipText}" text-anchor="middle">${esc(tag)}</text>`;
      tx += tw + 6;
    });

    cards += `
    <g>
      <rect x="${x.toFixed(1)}" y="${y}" width="${cardW.toFixed(1)}" height="${cardH}" rx="10" fill="${t.cardAlt}" stroke="${t.borderStrong}" stroke-width="1"/>
      <rect x="${x.toFixed(1)}" y="${y + 14}" width="3" height="16" rx="1.5" fill="${t.accent}" style="animation: pulse 2.6s ease-in-out ${(idx * 0.45).toFixed(2)}s infinite;"/>
      <text x="${(x + 14).toFixed(1)}" y="${y + 25}" font-family="${MONO}" font-size="13" font-weight="700" fill="${t.text}">${esc(p.name)}</text>
      <text x="${(x + cardW - 14).toFixed(1)}" y="${y + 24}" font-family="${MONO}" font-size="10.5" fill="${t.textMuted}" text-anchor="end">★ ${fmtNum(p.stars)}</text>
      <text x="${(x + 14).toFixed(1)}" y="${y + 42}" font-family="${SANS}" font-size="11.2" fill="${t.textMuted}">${esc(descLines[0] || '')}</text>
      ${descLines[1] ? `<text x="${(x + 14).toFixed(1)}" y="${y + 56}" font-family="${SANS}" font-size="11.2" fill="${t.textMuted}">${esc(descLines[1])}</text>` : ''}
      ${tagsSvg}
      <circle cx="${(x + cardW - 76).toFixed(1)}" cy="${y + 75}" r="4" fill="${langColor}"/>
      <text x="${(x + cardW - 67).toFixed(1)}" y="${y + 79}" font-family="${MONO}" font-size="10" fill="${t.textMuted}">${esc(p.language)}</text>
    </g>`;
  });

  const body = terminalHeader('ls projects/', `${items.length} featured`, W, t) + cards;
  return svgShell(W, H, t, mode, body);
}

function renderFooter(t, mode) {
  const W = 850;
  const H = 128;
  const socials = CONFIG.socials.slice(0, 4);
  const padX = 22;
  const gap = 12;
  const btnW = (W - padX * 2 - gap * (socials.length - 1)) / socials.length;

  let btns = '';
  socials.forEach((s, i) => {
    const x = padX + i * (btnW + gap);
    btns += `
    <g font-family="${MONO}">
      <rect x="${x.toFixed(1)}" y="18" width="${btnW.toFixed(1)}" height="44" rx="10" fill="${t.cardAlt}" stroke="${t.borderStrong}" stroke-width="1"/>
      <text x="${(x + 16).toFixed(1)}" y="38" font-size="12" font-weight="700" fill="${t.text}">${esc(s.label)}</text>
      <text x="${(x + 16).toFixed(1)}" y="53" font-size="10.2" fill="${t.textMuted}">${esc(s.handle)}</text>
      <text x="${(x + btnW - 14).toFixed(1)}" y="44" font-size="13" fill="${t.accent}" text-anchor="end">↗</text>
    </g>`;
  });

  // Bottom terminal push bar
  const barY = 78;
  let squares = '';
  const sqStartX = 236;
  const sqCount = 34;
  for (let i = 0; i < sqCount; i++) {
    const lvl = i < 4 ? 1 : i < 10 ? 2 : i < 20 ? 3 : 4;
    const fDelay = (i * 0.06).toFixed(2);
    squares += `<rect x="${(sqStartX + i * 11.4).toFixed(1)}" y="${barY + 12}" width="8.2" height="8.2" rx="1.8" fill="${t.squares[lvl]}" style="animation: scan 2.2s ease-in-out ${fDelay}s infinite;"/>`;
  }

  const bar = `
  <g font-family="${MONO}" font-size="11.5">
    <rect x="${padX}" y="${barY}" width="${W - padX * 2}" height="32" rx="8" fill="${t.cardAlt}" stroke="${t.border}" stroke-width="1"/>
    <text x="${padX + 14}" y="${barY + 20}" fill="${t.accent}" font-weight="700">${esc(CONFIG.footerCommand)}</text>
    ${squares}
    <text x="${W - padX - 24}" y="${barY + 20}" fill="${t.textMuted}" font-size="11" text-anchor="end">${esc(CONFIG.footerStatus)}</text>
    <rect x="${W - padX - 19}" y="${barY + 10}" width="6" height="12" rx="1" fill="${t.accent}" class="cursor"/>
  </g>`;

  return svgShell(W, H, t, mode, btns + bar);
}

function writeCard(name, svg) {
  const out = path.join(CARDS_DIR, name);
  fs.writeFileSync(out, svg, 'utf8');
}

function main() {
  const profilePath = path.join(DATA_DIR, 'profile.json');
  if (!fs.existsSync(profilePath)) {
    throw new Error('data/profile.json not found. Run `npm run fetch` first.');
  }
  const data = JSON.parse(fs.readFileSync(profilePath, 'utf8'));
  const avatarGrid = loadAvatarGrid();

  for (const mode of ['light', 'dark']) {
    const t = CONFIG.themes[mode];
    writeCard(`hero-${mode}.svg`, renderHero(t, mode, data, avatarGrid));
    writeCard(`git-log-${mode}.svg`, renderGitLog(t, mode));
    writeCard(`stack-${mode}.svg`, renderStack(t, mode));
    writeCard(`stats-${mode}.svg`, renderStats(t, mode, data));
    writeCard(`languages-${mode}.svg`, renderLanguages(t, mode, data));
    writeCard(`contributions-${mode}.svg`, renderContributions(t, mode, data));
    writeCard(`projects-${mode}.svg`, renderProjects(t, mode, data));
    writeCard(`footer-${mode}.svg`, renderFooter(t, mode));
  }

  console.log(`Rendered 16 SVG cards (8 light + 8 dark) into cards/`);
}

main();
