/* ==========================================================================
   art.js — every pixel in this game is drawn with code.
   Style target (METRO): dim industrial cartoon — heavy ink outlines, cold
   blue-grey structures, yellow-black warning accents, teal terminal glow.
   Tokens per docs/metro-visual-design.md §1; silhouettes per §3.
   ========================================================================== */
'use strict';

const OUTLINE = '#150c07';
// METRO-PLAYER: 夜班处置员工装色板（取代原作皮肤色变量, 全局已无 FLESH 引用）
const SUIT = '#4A5E6E';     // 工装主色（蓝灰，介于 structure.mid/hi）
const SUIT_HI = '#6B8392';  // 工装高光
const SUIT_SH = '#2E4051';  // 工装阴影
const BLOOD = '#a3121b';
const BLOOD_DK = '#5d0a10';
const BLOOD_LT = '#d92c2c';

/* METRO (METRO-009 §1): palette tokens — semantic, non-reassignable.
   HEX 必须与 docs/metro-visual-design.md §1 完全一致；语义不可挪用
   (fault.red 只表故障/伤害, screen.teal 只表终端/可用, warning.yellow 只表警示/交互)。 */
const METRO_PALETTE = {
  space:     { platform: '#263747', tunnel: '#1B2A38', equipment: '#111F2C', control: '#0A141F' },
  structure: { mid: '#344B5A', hi: '#58717C' },
  warning:   { yellow: '#F2C94C', black: '#111820' },
  fault:     { red: '#E04A4A', redDark: '#8F2F3A' },
  screen:    { teal: '#43D6C5', tealDark: '#167C7C' },
  ink:       { strong: '#070D13', soft: '#50616B' },
  text:      { primary: '#DCE8E5', secondary: '#91A8AD', alert: '#FFD166' },
};

/* Floor / wall palettes per chapter.
   注: 下面 basement..chest 这一组是早期兼容 theme 字典, 当前 CHAPTERS 已全部
   切到 platform/tunnel/equipment/control 四个 metro region theme (见下方 METRO 块);
   旧条目仅作 fallback (dungeon.js genTheme 兜底 + renderTitle 背景色), 其 name 字段
   不再被任何代码读取, 玩家可见章节名以 dungeon.js CHAPTERS[].label 为准。
   `flesh: true` swaps the baked floor over to the organic look (no tile grid). */
const THEMES = {
  basement: {
    name: 'THE BASEMENT',
    floorA: '#6e5c40', floorB: '#63523a', grout: '#4a3c28',
    wallFace: '#33281a', wallTop: '#4d3d26', wallDark: '#150e07',
    grime: 'rgba(24,15,7,0.58)', accent: '#94805a', fog: 'rgba(20,12,6,0.55)',
    stain: '#4a1a12',
  },
  cellar: {
    name: 'THE CELLAR',
    floorA: '#7a6a4c', floorB: '#6a5a3e', grout: '#514330',
    wallFace: '#3b3020', wallTop: '#57472c', wallDark: '#191108',
    grime: 'rgba(30,20,10,0.5)', accent: '#a89373', fog: 'rgba(26,18,9,0.5)',
    stain: '#4a2416', cobweb: true,
  },
  caves: {
    name: 'THE CAVES',
    floorA: '#565c4a', floorB: '#4c5241', grout: '#363b2c',
    wallFace: '#262c1d', wallTop: '#3d4630', wallDark: '#0d1108',
    grime: 'rgba(14,20,10,0.58)', accent: '#7f8c66', fog: 'rgba(12,18,10,0.6)',
    stain: '#3a2410',
  },
  catacombs: {
    name: 'THE CATACOMBS',
    floorA: '#4e5058', floorB: '#45474f', grout: '#33353c',
    wallFace: '#232630', wallTop: '#383c48', wallDark: '#0a0b0f',
    grime: 'rgba(10,12,18,0.6)', accent: '#8d92a2', fog: 'rgba(8,10,16,0.62)',
    stain: '#3a1c1c', bones: true,
  },
  depths: {
    name: 'THE DEPTHS',
    floorA: '#474050', floorB: '#3e3846', grout: '#302a38',
    wallFace: '#221c2b', wallTop: '#352c42', wallDark: '#0b0810',
    grime: 'rgba(12,7,18,0.6)', accent: '#77678a', fog: 'rgba(10,6,16,0.65)',
    stain: '#3d1424',
  },
  necropolis: {
    name: 'THE NECROPOLIS',
    floorA: '#4a3038', floorB: '#412a31', grout: '#301f26',
    wallFace: '#241419', wallTop: '#3a2028', wallDark: '#0d0507',
    grime: 'rgba(16,5,8,0.62)', accent: '#8a5060', fog: 'rgba(14,4,7,0.66)',
    stain: '#57101a', bones: true,
  },
  womb: {
    name: 'THE WOMB',
    floorA: '#8e2f34', floorB: '#7d272d', grout: '#5c161c',
    wallFace: '#54141a', wallTop: '#7a2128', wallDark: '#28060a',
    grime: 'rgba(40,4,8,0.5)', accent: '#d4636a', fog: 'rgba(46,4,10,0.5)',
    stain: '#3f0a10', flesh: true,
  },
  utero: {
    name: 'THE UTERO',
    floorA: '#6d2a34', floorB: '#5f232c', grout: '#45141b',
    wallFace: '#3d1017', wallTop: '#5c1c24', wallDark: '#1c0407',
    grime: 'rgba(30,3,7,0.56)', accent: '#b9535f', fog: 'rgba(34,3,8,0.56)',
    stain: '#33070d', flesh: true,
  },
  bluewomb: {
    name: '???',
    floorA: '#2c5a72', floorB: '#265066', grout: '#183a4c',
    wallFace: '#153244', wallTop: '#22506a', wallDark: '#061620',
    grime: 'rgba(4,18,28,0.55)', accent: '#66c2dd', fog: 'rgba(4,20,32,0.55)',
    stain: '#123c50', flesh: true, glow: '#8fe6ff',
  },
  sheol: {
    name: 'SHEOL',
    floorA: '#2e2622', floorB: '#28211d', grout: '#1a1512',
    wallFace: '#171110', wallTop: '#2b201c', wallDark: '#060403',
    grime: 'rgba(8,3,2,0.68)', accent: '#a4402c', fog: 'rgba(10,2,2,0.7)',
    stain: '#5a0f0a', ember: true,
  },
  cathedral: {
    name: 'THE CATHEDRAL',
    floorA: '#b9b4a4', floorB: '#a9a495', grout: '#8a8577',
    wallFace: '#6f6a5c', wallTop: '#948e7e', wallDark: '#3a362e',
    grime: 'rgba(60,56,44,0.34)', accent: '#f0e6c0', fog: 'rgba(70,66,52,0.3)',
    stain: '#8a7a58', holy: true,
  },
  chest: {
    name: 'THE CHEST',
    floorA: '#8a6a38', floorB: '#7a5c2f', grout: '#5b4322',
    wallFace: '#4a3517', wallTop: '#6d5024', wallDark: '#1e1408',
    grime: 'rgba(28,18,4,0.5)', accent: '#e0bb5a', fog: 'rgba(30,20,5,0.5)',
    stain: '#4a2a10', holy: true,
  },
  /* METRO (METRO-009 §2): four differentiated region themes replacing the
     early chapter palettes above. `region` 字段触发 bakeFloor/drawWalls/
     drawVignette 的 metro 分支; 颜色派生自 METRO_PALETTE, 语义见
     metro-visual-design.md §1。 */
  platform: {
    name: '站台层', region: 'platform',
    floorA: METRO_PALETTE.space.platform, floorB: '#2F4150', grout: METRO_PALETTE.ink.strong,
    wallFace: METRO_PALETTE.structure.mid, wallTop: METRO_PALETTE.structure.hi, wallDark: METRO_PALETTE.ink.strong,
    grime: 'rgba(7,13,19,0.55)', accent: METRO_PALETTE.screen.teal,
    fog: 'rgba(38,55,71,0.50)', stain: METRO_PALETTE.warning.yellow,
  },
  tunnel: {
    name: '封锁隧道', region: 'tunnel',
    floorA: METRO_PALETTE.space.tunnel, floorB: '#243340', grout: METRO_PALETTE.ink.strong,
    wallFace: '#26343F', wallTop: METRO_PALETTE.structure.mid, wallDark: METRO_PALETTE.ink.strong,
    grime: 'rgba(7,13,19,0.62)', accent: METRO_PALETTE.screen.tealDark,
    fog: 'rgba(27,42,56,0.56)', stain: METRO_PALETTE.warning.yellow,
  },
  equipment: {
    name: '信号设备区', region: 'equipment',
    floorA: METRO_PALETTE.space.equipment, floorB: '#1A2A38', grout: METRO_PALETTE.ink.strong,
    wallFace: '#1F2E3A', wallTop: METRO_PALETTE.structure.mid, wallDark: METRO_PALETTE.ink.strong,
    grime: 'rgba(7,13,19,0.66)', accent: METRO_PALETTE.screen.teal,
    fog: 'rgba(17,31,44,0.60)', stain: METRO_PALETTE.warning.yellow,
  },
  control: {
    name: '控制中心', region: 'control',
    floorA: METRO_PALETTE.space.control, floorB: '#14222F', grout: METRO_PALETTE.ink.strong,
    wallFace: '#15242F', wallTop: '#243646', wallDark: METRO_PALETTE.ink.strong,
    grime: 'rgba(7,13,19,0.72)', accent: METRO_PALETTE.screen.teal,
    fog: 'rgba(10,20,31,0.66)', stain: METRO_PALETTE.fault.red,
  },
};

/* ---------- primitive helpers ---------- */
function oval(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
}
function inkFill(ctx, fill, lw = 3, stroke = OUTLINE) {
  ctx.fillStyle = fill; ctx.fill();
  if (lw > 0) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); }
}
function blob(ctx, x, y, r, seedR, points = 9, amp = 0.32) {
  const pts = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * TAU;
    const rr = r * (1 - amp * 0.5 + amp * ((Math.sin(a * 3 + seedR) + Math.sin(a * 5 - seedR * 2)) * 0.5 + 0.5));
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  // Smooth the silhouette with midpoint quadratics so shapes read as organic
  // lumps rather than faceted polygons.
  ctx.beginPath();
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let m = mid(pts[points - 1], pts[0]);
  ctx.moveTo(m[0], m[1]);
  for (let i = 0; i < points; i++) {
    const next = mid(pts[i], pts[(i + 1) % points]);
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], next[0], next[1]);
  }
  ctx.closePath();
}
/** Soft top-down highlight used on nearly every body part. */
function sheen(ctx, x, y, rx, ry, strength = 0.35) {
  const g = ctx.createRadialGradient(x - rx * 0.3, y - ry * 0.45, rx * 0.1, x, y, rx * 1.15);
  g.addColorStop(0, `rgba(255,255,255,${strength})`);
  g.addColorStop(0.55, 'rgba(255,255,255,0)');
  g.addColorStop(1, 'rgba(0,0,0,0.28)');
  ctx.fillStyle = g;
  oval(ctx, x, y, rx, ry); ctx.fill();
}

/* METRO-009 §2: 黄黑 45° 警示带(条纹从左下到右上)。 */
function drawHazardBand(c, x, y, w, h) {
  const P = METRO_PALETTE;
  c.save();
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = P.warning.black; c.fillRect(x, y, w, h);
  c.translate(x, y); c.rotate(Math.PI / 4);
  const step = Math.max(6, h * 2);
  c.fillStyle = P.warning.yellow;
  for (let sx = -w; sx < w * 2; sx += step) c.fillRect(sx, -h * 3, step / 2, h * 8);
  c.restore();
}

/* METRO-009 §2: 六边形模块(扁平顶, 用于 equipment 地板)。 */
function drawHex(c, cx, cy, r, fill, stroke) {
  c.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 6 + i * Math.PI / 3;
    const px = cx + Math.cos(a) * r, py = cy + Math.sin(a) * r;
    i ? c.lineTo(px, py) : c.moveTo(px, py);
  }
  c.closePath();
  c.fillStyle = fill; c.fill();
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = 1; c.stroke(); }
}

/* METRO-009 §2: 四区域地板烘焙。仅用确定性 rng; 静态粒子, 动画粒子属 METRO-012。
   不使用血液/肉体/砖石; 受击反馈由 entities.js 几何闪白处理(不在本函数)。 */
function drawMetroFloor(c, rng, T) {
  const P = METRO_PALETTE;
  const W = IN_COLS * TILE, H = IN_ROWS * TILE;
  c.fillStyle = T.grout; c.fillRect(0, 0, VIEW_W, VIEW_H);
  c.fillStyle = T.floorA; c.fillRect(IN_X0, IN_Y0, W, H);

  if (T.region === 'platform') {
    for (let row = 0; row < IN_ROWS; row++) {
      const y = IN_Y0 + row * TILE;
      c.fillStyle = (row % 2) ? T.floorB : T.floorA;
      c.fillRect(IN_X0, y + 1, W, TILE - 2);
      c.fillStyle = 'rgba(0,0,0,0.22)'; c.fillRect(IN_X0, y, W, 1.5);
    }
    drawHazardBand(c, IN_X0, IN_Y0 - 6, W, 5);
    drawHazardBand(c, IN_X0, IN_Y1 + 1, W, 5);
    c.fillStyle = 'rgba(220,232,229,0.5)';
    for (let i = 0; i < IN_COLS; i++) c.fillRect(IN_X0 + i * TILE + TILE / 2 - 1, IN_Y0 + 5, 2, 8);
    const lg = c.createLinearGradient(0, IN_Y0, 0, IN_Y0 + 60);
    lg.addColorStop(0, 'rgba(180,220,225,0.16)'); lg.addColorStop(1, 'rgba(180,220,225,0)');
    c.fillStyle = lg; c.fillRect(IN_X0, IN_Y0, W, 60);
    for (let i = 0; i < 22; i++) {
      c.globalAlpha = rng.range(0.10, 0.26);
      c.fillStyle = rng.chance(0.5) ? P.text.secondary : P.warning.yellow;
      c.fillRect(rng.range(IN_X0, IN_X1 - 20), rng.range(IN_Y0 + 12, IN_Y1 - 12), rng.range(4, 9), 1.6);
    }
    c.globalAlpha = 1;
  } else if (T.region === 'tunnel') {
    const tracks = 3;
    for (let t = 0; t < tracks; t++) {
      const x = IN_X0 + (t + 1) * (W / (tracks + 1));
      c.fillStyle = 'rgba(0,0,0,0.36)'; c.fillRect(x - 9, IN_Y0, 18, H);
      c.fillStyle = P.structure.hi; c.fillRect(x - 8, IN_Y0, 2, H); c.fillRect(x + 6, IN_Y0, 2, H);
    }
    c.fillStyle = 'rgba(0,0,0,0.28)';
    for (let y = IN_Y0 + 10; y < IN_Y1; y += 26) c.fillRect(IN_X0 + 4, y, W - 8, 5);
    const ag = c.createRadialGradient(VIEW_W / 2, IN_Y0 - 40, 40, VIEW_W / 2, IN_Y0 + 60, H * 0.7);
    ag.addColorStop(0, 'rgba(22,124,124,0.14)'); ag.addColorStop(1, 'rgba(7,13,19,0)');
    c.fillStyle = ag; c.fillRect(IN_X0, IN_Y0, W, H);
    for (let i = 0; i < 18; i++) {
      const x = rng.range(IN_X0 + 10, IN_X1 - 10), y = rng.range(IN_Y0 + 10, IN_Y1 - 10);
      c.globalAlpha = rng.range(0.08, 0.22);
      const r = rng.range(8, 18);
      const eg = c.createRadialGradient(x, y, 1, x, y, r);
      eg.addColorStop(0, rng.chance(0.4) ? P.warning.yellow : P.screen.teal);
      eg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = eg; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  } else if (T.region === 'equipment') {
    const hexR = 22;
    let rowIdx = 0;
    for (let hy = IN_Y0; hy < IN_Y1; hy += hexR * 1.5, rowIdx++) {
      const odd = rowIdx % 2;
      for (let hx = IN_X0 - (odd ? hexR : 0); hx < IN_X1 + hexR; hx += hexR * 2) {
        drawHex(c, hx, hy + hexR * 0.5, hexR - 1, T.floorB, 'rgba(0,0,0,0.28)');
      }
    }
    c.fillStyle = 'rgba(67,214,197,0.5)';
    for (let i = 0; i < 26; i++) c.fillRect(rng.range(IN_X0 + 14, IN_X1 - 14), rng.range(IN_Y0 + 14, IN_Y1 - 14), 2, 2);
    for (let i = 0; i < 6; i++) {
      const x = rng.range(IN_X0 + 30, IN_X1 - 30), y = rng.range(IN_Y0 + 30, IN_Y1 - 30);
      const r = rng.range(24, 50);
      const eg = c.createRadialGradient(x, y, 2, x, y, r);
      eg.addColorStop(0, 'rgba(67,214,197,0.16)'); eg.addColorStop(1, 'rgba(67,214,197,0)');
      c.fillStyle = eg; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
    for (let i = 0; i < 16; i++) {
      c.globalAlpha = rng.range(0.18, 0.36);
      c.fillStyle = rng.chance(0.5) ? P.warning.yellow : P.text.primary;
      c.fillRect(rng.range(IN_X0 + 10, IN_X1 - 10), rng.range(IN_Y0 + 10, IN_Y1 - 10), rng.range(2, 4), rng.range(2, 5));
    }
    c.globalAlpha = 1;
  } else if (T.region === 'control') {
    c.strokeStyle = 'rgba(67,214,197,0.14)'; c.lineWidth = 1;
    for (let x = IN_X0; x <= IN_X1; x += TILE) { c.beginPath(); c.moveTo(x, IN_Y0); c.lineTo(x, IN_Y1); c.stroke(); }
    for (let y = IN_Y0; y <= IN_Y1; y += TILE) { c.beginPath(); c.moveTo(IN_X0, y); c.lineTo(IN_X1, y); c.stroke(); }
    for (let i = 0; i < 3; i++) {
      const y = IN_Y0 + (i + 1) * (H / 4) - 14;
      c.fillStyle = 'rgba(20,34,47,0.85)'; c.fillRect(IN_X0 + 20, y, W - 40, 28);
      c.fillStyle = 'rgba(67,214,197,0.5)'; c.fillRect(IN_X0 + 20, y, W - 40, 1.5);
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = rng.chance(0.78) ? P.screen.teal : (rng.chance(0.5) ? P.warning.yellow : P.fault.red);
      c.fillRect(rng.range(IN_X0 + 24, IN_X1 - 24), rng.range(IN_Y0 + 24, IN_Y1 - 24), 2, 2);
    }
    for (let i = 0; i < 30; i++) {
      c.globalAlpha = rng.range(0.10, 0.26);
      c.fillStyle = rng.chance(0.7) ? P.screen.teal : P.fault.red;
      c.fillRect(rng.range(IN_X0, IN_X1), rng.range(IN_Y0, IN_Y1), rng.range(4, 12), 1);
    }
    c.globalAlpha = 1;
  }

  // 通用大块斑驳 + 角落暗角(区域 grime)
  for (let i = 0; i < 22; i++) {
    const x = rng.range(IN_X0, IN_X1), y = rng.range(IN_Y0, IN_Y1);
    const r = rng.range(40, 120);
    const g2 = c.createRadialGradient(x, y, 2, x, y, r);
    g2.addColorStop(0, 'rgba(7,13,19,0.16)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  const cg = c.createRadialGradient(VIEW_W / 2, VIEW_H / 2, H * 0.2, VIEW_W / 2, VIEW_H / 2, H * 0.8);
  cg.addColorStop(0, 'rgba(0,0,0,0)'); cg.addColorStop(1, T.grime);
  c.fillStyle = cg; c.fillRect(0, 0, VIEW_W, VIEW_H);
}

/* ==========================================================================
   ROOM FLOOR — baked once per room into an offscreen canvas
   ========================================================================== */
function bakeFloor(room, theme) {
  const cv = document.createElement('canvas');
  cv.width = VIEW_W; cv.height = VIEW_H;
  const c = cv.getContext('2d');
  const rng = makeRng(room.seed ^ 0x9e3779b9);
  const T = theme;

  // METRO-009 §2: region 主题触发 metro 地板, 提前返回跳过早期 flesh/stone/blood 逻辑。
  if (T.region) { drawMetroFloor(c, rng, T); return cv; }

  c.fillStyle = T.grout;
  c.fillRect(0, 0, VIEW_W, VIEW_H);

  if (T.flesh) {
    // flesh 主题: no masonry at all. A membrane of overlapping
    // fleshy lobes with veins crawling across it.
    c.fillStyle = T.floorA;
    c.fillRect(IN_X0, IN_Y0, IN_COLS * TILE, IN_ROWS * TILE);
    for (let i = 0; i < 90; i++) {
      const x = rng.range(IN_X0 - 20, IN_X1 + 20), y = rng.range(IN_Y0 - 20, IN_Y1 + 20);
      c.globalAlpha = rng.range(0.12, 0.3);
      c.fillStyle = rng.chance(0.5) ? T.floorB : T.accent;
      blob(c, x, y, rng.range(22, 62), rng.range(0, 6), 9, 0.35); c.fill();
    }
    c.globalAlpha = 1;
    // veins
    for (let i = 0; i < 26; i++) {
      c.strokeStyle = `rgba(${T.glow ? '150,230,255' : '60,8,14'},${rng.range(0.14, 0.34)})`;
      c.lineWidth = rng.range(1.4, 4);
      c.beginPath();
      let px = rng.range(IN_X0, IN_X1), py = rng.range(IN_Y0, IN_Y1);
      c.moveTo(px, py);
      for (let s = 0; s < 5; s++) {
        const nx = px + rng.range(-60, 60), ny = py + rng.range(-46, 46);
        c.quadraticCurveTo(px + rng.range(-24, 24), py + rng.range(-24, 24), nx, ny);
        px = nx; py = ny;
      }
      c.stroke();
    }
    // pores
    for (let i = 0; i < 40; i++) {
      const x = rng.range(IN_X0 + 8, IN_X1 - 8), y = rng.range(IN_Y0 + 8, IN_Y1 - 8);
      c.fillStyle = `rgba(0,0,0,${rng.range(0.12, 0.3)})`;
      c.beginPath(); c.ellipse(x, y, rng.range(2, 6), rng.range(1.5, 4), rng.range(0, 3), 0, TAU); c.fill();
    }
  } else {
    // Stone tiles, each slightly different so the floor reads as hand-painted.
    for (let cy = 0; cy < IN_ROWS; cy++) {
      for (let cx = 0; cx < IN_COLS; cx++) {
        const x = IN_X0 + cx * TILE, y = IN_Y0 + cy * TILE;
        const base = rng.chance(0.5) ? T.floorA : T.floorB;
        c.fillStyle = base;
        c.fillRect(x + 1, y + 1, TILE - 1.5, TILE - 1.5);

        // very soft bevel — the grid should be felt, not counted
        c.fillStyle = 'rgba(255,240,210,0.045)';
        c.fillRect(x + 1, y + 1, TILE - 1.5, 2);
        c.fillStyle = 'rgba(0,0,0,0.1)';
        c.fillRect(x + 1, y + TILE - 2.5, TILE - 1.5, 2);

        // speckle grit
        for (let i = 0; i < 20; i++) {
          c.fillStyle = rng.chance(0.55) ? 'rgba(0,0,0,0.15)' : 'rgba(255,240,210,0.06)';
          const s = rng.range(1, 3.2);
          c.fillRect(x + rng.range(2, TILE - 4), y + rng.range(2, TILE - 4), s, s);
        }
        // occasional crack
        if (rng.chance(0.2)) {
          c.strokeStyle = 'rgba(0,0,0,0.26)'; c.lineWidth = 1.4;
          c.beginPath();
          let px = x + rng.range(8, TILE - 8), py = y + rng.range(8, TILE - 8);
          c.moveTo(px, py);
          for (let s = 0; s < 3; s++) { px += rng.range(-16, 16); py += rng.range(-16, 16); c.lineTo(px, py); }
          c.stroke();
        }
      }
    }
  }

  // Chapter garnish baked straight into the floor.
  if (T.bones) {
    // Scattered bone litter. Kept small and faint: it is floor texture, not
    // set dressing that competes with the enemies standing on it.
    for (let i = 0; i < 14; i++) {
      const x = rng.range(IN_X0 + 30, IN_X1 - 30), y = rng.range(IN_Y0 + 30, IN_Y1 - 30);
      c.save();
      c.translate(x, y); c.rotate(rng.range(0, TAU));
      c.globalAlpha = rng.range(0.1, 0.22);
      c.fillStyle = '#cfc9b2';
      const L = rng.range(5, 10);
      c.fillRect(-L, -1, L * 2, 2);
      for (const sd of [-1, 1]) {
        c.beginPath(); c.arc(sd * L, -1.4, 1.6, 0, TAU); c.fill();
        c.beginPath(); c.arc(sd * L, 1.4, 1.6, 0, TAU); c.fill();
      }
      c.restore();
    }
    c.globalAlpha = 1;
  }
  if (T.ember) {
    for (let i = 0; i < 16; i++) {
      const x = rng.range(IN_X0 + 20, IN_X1 - 20), y = rng.range(IN_Y0 + 20, IN_Y1 - 20);
      const r = rng.range(10, 30);
      const eg = c.createRadialGradient(x, y, 1, x, y, r);
      eg.addColorStop(0, `rgba(255,120,40,${rng.range(0.1, 0.26)})`);
      eg.addColorStop(1, 'rgba(255,80,20,0)');
      c.fillStyle = eg;
      c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    }
  }
  if (T.holy) {
    // faint tiled cross / marble veining
    c.strokeStyle = 'rgba(255,250,230,0.12)'; c.lineWidth = 1.6;
    for (let i = 0; i < 18; i++) {
      c.beginPath();
      let px = rng.range(IN_X0, IN_X1), py = rng.range(IN_Y0, IN_Y1);
      c.moveTo(px, py);
      for (let s = 0; s < 4; s++) { px += rng.range(-50, 50); py += rng.range(-34, 34); c.lineTo(px, py); }
      c.stroke();
    }
    const hg = c.createRadialGradient(VIEW_W / 2, IN_Y0 + 40, 10, VIEW_W / 2, IN_Y0 + 40, 320);
    hg.addColorStop(0, 'rgba(255,240,190,0.16)');
    hg.addColorStop(1, 'rgba(255,240,190,0)');
    c.fillStyle = hg;
    c.fillRect(IN_X0, IN_Y0, IN_COLS * TILE, IN_ROWS * TILE);
  }

  // Large-scale mottling breaks up the tile grid into organic patches.
  for (let i = 0; i < 26; i++) {
    const x = rng.range(IN_X0, IN_X1), y = rng.range(IN_Y0, IN_Y1);
    const r = rng.range(40, 130);
    const g2 = c.createRadialGradient(x, y, 2, x, y, r);
    const dark = rng.chance(0.6);
    g2.addColorStop(0, dark ? 'rgba(20,12,6,0.17)' : 'rgba(255,238,205,0.06)');
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g2;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }

  // Grime pooling in the corners of the room.
  const g = c.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.2, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.8);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, T.grime);
  c.fillStyle = g;
  c.fillRect(0, 0, VIEW_W, VIEW_H);

  // Old dried blood stains, so rooms never look sterile.
  for (let i = 0; i < 6; i++) {
    const x = rng.range(IN_X0 + 40, IN_X1 - 40), y = rng.range(IN_Y0 + 40, IN_Y1 - 40);
    c.globalAlpha = rng.range(0.12, 0.3);
    c.fillStyle = rng.chance(0.5) ? BLOOD_DK : T.stain;
    blob(c, x, y, rng.range(18, 46), rng.range(0, 6)); c.fill();
    // a few splatter dots around each stain
    for (let j = 0; j < 6; j++) {
      const a = rng.range(0, TAU), d = rng.range(20, 64);
      c.beginPath();
      c.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, rng.range(1.5, 5), 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
  }
  return cv;
}

/* ==========================================================================
   WALLS + DOORS
   ========================================================================== */
/* METRO-009 §2: 四区域墙体轮廓。横向长条/弧形拱顶/设备柜阶梯/服务器柜剪影。
   不使用砖石/肉膜/蛛网; 危险标记用黄黑警示带 + fault.red 故障灯。 */
function drawMetroWall(ctx, rng, T) {
  const P = METRO_PALETTE;
  ctx.fillStyle = T.wallFace;
  ctx.fillRect(0, 0, VIEW_W, IN_Y0);
  ctx.fillRect(0, IN_Y1, VIEW_W, VIEW_H - IN_Y1);
  ctx.fillRect(0, 0, IN_X0, VIEW_H);
  ctx.fillRect(IN_X1, 0, VIEW_W - IN_X1, VIEW_H);

  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, VIEW_W, IN_Y0); ctx.clip();

  if (T.region === 'platform') {
    ctx.fillStyle = T.wallTop;
    for (let bx = 0; bx < VIEW_W; bx += 120) ctx.fillRect(bx + 4, 8, 110, 14);
    for (let i = 0; i < 6; i++) {
      const x = 80 + i * 140;
      ctx.fillStyle = 'rgba(180,220,225,0.7)'; ctx.fillRect(x, 26, 60, 3);
      const lg = ctx.createLinearGradient(0, 26, 0, IN_Y0);
      lg.addColorStop(0, 'rgba(180,220,225,0.18)'); lg.addColorStop(1, 'rgba(180,220,225,0)');
      ctx.fillStyle = lg; ctx.fillRect(x - 6, 26, 72, IN_Y0 - 26);
    }
  } else if (T.region === 'tunnel') {
    ctx.strokeStyle = T.wallTop; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, IN_Y0 - 4);
    ctx.quadraticCurveTo(VIEW_W / 2, 6, VIEW_W, IN_Y0 - 4);
    ctx.stroke();
    for (let i = 0; i < 3; i++) {
      const y0 = 18 + i * 8;
      ctx.strokeStyle = i === 1 ? P.warning.yellow : P.structure.hi;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, y0);
      for (let x = 0; x < VIEW_W; x += 60) ctx.quadraticCurveTo(x + 15, y0 - 3, x + 60, y0);
      ctx.stroke();
    }
    ctx.fillStyle = P.structure.mid;
    for (let x = 80; x < VIEW_W; x += 140) ctx.fillRect(x - 4, 14, 8, 8);
  } else if (T.region === 'equipment') {
    for (let bx = 0; bx < VIEW_W; bx += 90) {
      const h = 18 + (bx % 3) * 8;
      ctx.fillStyle = T.wallTop; ctx.fillRect(bx + 4, IN_Y0 - h, 82, h);
      ctx.fillStyle = P.structure.hi; ctx.fillRect(bx + 4, IN_Y0 - h, 82, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.4)';
      for (let s = 0; s < 4; s++) ctx.fillRect(bx + 10 + s * 18, IN_Y0 - h + 6, 12, 2);
      if ((bx / 90) % 2 === 0) { ctx.fillStyle = P.fault.red; ctx.fillRect(bx + 70, IN_Y0 - h + 8, 3, 3); }
    }
    drawHazardBand(ctx, 0, IN_Y0 - 4, VIEW_W, 3);
  } else if (T.region === 'control') {
    for (let bx = 0; bx < VIEW_W; bx += 70) {
      ctx.fillStyle = T.wallTop; ctx.fillRect(bx + 4, 6, 60, IN_Y0 - 12);
      for (let r = 0; r < 4; r++) {
        ctx.fillStyle = rng.chance(0.7) ? P.screen.teal : P.fault.red;
        ctx.fillRect(bx + 10, 12 + r * 8, 3, 3);
      }
      ctx.fillStyle = 'rgba(67,214,197,0.22)'; ctx.fillRect(bx + 22, 12, 36, IN_Y0 - 22);
    }
    for (let i = 0; i < 3; i++) {
      const x = 120 + i * 260;
      ctx.fillStyle = 'rgba(22,124,124,0.6)'; ctx.fillRect(x, 4, 80, 10);
    }
  }
  ctx.restore();

  // 通用顶高光 + 内边框 + 投影
  ctx.fillStyle = T.wallTop; ctx.fillRect(0, 0, VIEW_W, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(IN_X0 - 10, IN_Y0 - 12, IN_COLS * TILE + 20, 14);
  ctx.lineWidth = 9; ctx.strokeStyle = T.wallDark;
  ctx.strokeRect(IN_X0 - 4.5, IN_Y0 - 4.5, IN_COLS * TILE + 9, IN_ROWS * TILE + 9);
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(180,220,225,0.10)';
  ctx.strokeRect(IN_X0 - 0.5, IN_Y0 - 0.5, IN_COLS * TILE + 1, IN_ROWS * TILE + 1);

  const sg = ctx.createLinearGradient(0, IN_Y0, 0, IN_Y0 + 44);
  sg.addColorStop(0, 'rgba(0,0,0,0.42)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg; ctx.fillRect(IN_X0, IN_Y0, IN_COLS * TILE, 44);
  const sl = ctx.createLinearGradient(IN_X0, 0, IN_X0 + 34, 0);
  sl.addColorStop(0, 'rgba(0,0,0,0.34)'); sl.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sl; ctx.fillRect(IN_X0, IN_Y0, 34, IN_ROWS * TILE);
  const sr = ctx.createLinearGradient(IN_X1, 0, IN_X1 - 34, 0);
  sr.addColorStop(0, 'rgba(0,0,0,0.34)'); sr.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sr; ctx.fillRect(IN_X1 - 34, IN_Y0, 34, IN_ROWS * TILE);
  const sb = ctx.createLinearGradient(0, IN_Y1, 0, IN_Y1 - 26);
  sb.addColorStop(0, 'rgba(0,0,0,0.3)'); sb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sb; ctx.fillRect(IN_X0, IN_Y1 - 26, IN_COLS * TILE, 26);
}

function drawWalls(ctx, room, theme) {
  const T = theme;
  const rng = makeRng(room.seed ^ 0x1234567);

  // METRO-009 §2: region 主题触发 metro 墙体, 提前返回跳过早期 brick/flesh/bone 逻辑。
  if (T.region) { drawMetroWall(ctx, rng, T); return; }

  // Base wall band around the room.
  ctx.fillStyle = T.wallFace;
  ctx.fillRect(0, 0, VIEW_W, IN_Y0);
  ctx.fillRect(0, IN_Y1, VIEW_W, VIEW_H - IN_Y1);
  ctx.fillRect(0, 0, IN_X0, VIEW_H);
  ctx.fillRect(IN_X1, 0, VIEW_W - IN_X1, VIEW_H);

  // Brick courses on the top wall (that is the one you read as "vertical").
  // flesh 主题无 masonry, 直接走 membrane 路径。
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, VIEW_W, IN_Y0); ctx.clip();
  if (!T.flesh) {
    for (let row = 0; row < 2; row++) {
      const y = row * 30;
      for (let bx = (row % 2) * -28; bx < VIEW_W; bx += 56) {
        ctx.fillStyle = rng.chance(0.5) ? T.wallFace : T.wallTop;
        ctx.fillRect(bx + 2, y + 2, 52, 26);
        ctx.fillStyle = 'rgba(255,240,210,0.045)';
        ctx.fillRect(bx + 2, y + 2, 52, 3);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(bx + 2, y + 25, 52, 3);
      }
    }
  }
  // grime + dried blood running down the back wall
  for (let i = 0; i < 8; i++) {
    const x = rng.range(20, VIEW_W - 20);
    ctx.globalAlpha = rng.range(0.12, 0.3);
    ctx.fillStyle = rng.chance(0.55) ? T.stain : '#000';
    blob(ctx, x, rng.range(4, IN_Y0 - 4), rng.range(8, 22), rng.range(0, 6), 8);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  // cobwebs in the top corners (stone chapters only — flesh walls have veins,
  // and a cobwebbed cathedral just reads as a mistake)
  if (!T.flesh && !T.holy) {
    for (const sd of [0, 1]) {
      const cxw = sd ? VIEW_W : 0;
      ctx.strokeStyle = 'rgba(230,225,210,0.14)'; ctx.lineWidth = 1.2;
      for (let i = 1; i <= (T.cobweb ? 7 : 4); i++) {
        ctx.beginPath();
        ctx.moveTo(cxw + (sd ? -i * 13 : i * 13), 0);
        ctx.quadraticCurveTo(cxw + (sd ? -i * 8 : i * 8), i * 8, cxw, i * 13);
        ctx.stroke();
      }
    }
  }
  if (T.flesh) {
    // pulsing membrane instead of brick courses
    for (let i = 0; i < 22; i++) {
      ctx.globalAlpha = rng.range(0.16, 0.4);
      ctx.fillStyle = rng.chance(0.5) ? T.wallTop : T.accent;
      blob(ctx, rng.range(0, VIEW_W), rng.range(0, IN_Y0), rng.range(12, 34), rng.range(0, 6), 9, 0.36);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  if (T.bones) {
    // skulls embedded in the back wall
    for (let i = 0; i < 7; i++) {
      const x = rng.range(40, VIEW_W - 40), y = rng.range(12, IN_Y0 - 14);
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = '#cdc7b0';
      oval(ctx, x, y, 9, 10); ctx.fill();
      ctx.fillStyle = '#191512';
      oval(ctx, x - 3.4, y - 1, 2.6, 3); ctx.fill();
      oval(ctx, x + 3.4, y - 1, 2.6, 3); ctx.fill();
      ctx.fillRect(x - 2, y + 5, 4, 3);
      ctx.globalAlpha = 1;
    }
  }
  if (T.holy) {
    // stained-glass arches glowing on the back wall
    for (let i = 0; i < 5; i++) {
      const x = 90 + i * 180;
      const gg = ctx.createLinearGradient(x, 4, x, IN_Y0 - 6);
      gg.addColorStop(0, 'rgba(255,236,170,0.4)');
      gg.addColorStop(1, 'rgba(180,150,90,0.08)');
      ctx.fillStyle = gg;
      ctx.beginPath();
      ctx.moveTo(x - 15, IN_Y0 - 6); ctx.lineTo(x - 15, 22);
      ctx.quadraticCurveTo(x, -6, x + 15, 22);
      ctx.lineTo(x + 15, IN_Y0 - 6); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(40,34,24,0.6)'; ctx.lineWidth = 2.4; ctx.stroke();
    }
  }
  ctx.restore();

  // Top highlight strip + heavy dark shadow where wall meets floor.
  ctx.fillStyle = T.wallTop;
  ctx.fillRect(0, 0, VIEW_W, 5);
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(IN_X0 - 10, IN_Y0 - 12, IN_COLS * TILE + 20, 14);
  // inner border lip
  ctx.lineWidth = 9; ctx.strokeStyle = T.wallDark;
  ctx.strokeRect(IN_X0 - 4.5, IN_Y0 - 4.5, IN_COLS * TILE + 9, IN_ROWS * TILE + 9);
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,240,210,0.07)';
  ctx.strokeRect(IN_X0 - 0.5, IN_Y0 - 0.5, IN_COLS * TILE + 1, IN_ROWS * TILE + 1);

  // Cast shadow from the walls onto the floor.
  const sg = ctx.createLinearGradient(0, IN_Y0, 0, IN_Y0 + 44);
  sg.addColorStop(0, 'rgba(0,0,0,0.42)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sg; ctx.fillRect(IN_X0, IN_Y0, IN_COLS * TILE, 44);
  const sl = ctx.createLinearGradient(IN_X0, 0, IN_X0 + 34, 0);
  sl.addColorStop(0, 'rgba(0,0,0,0.34)'); sl.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sl; ctx.fillRect(IN_X0, IN_Y0, 34, IN_ROWS * TILE);
  const sr = ctx.createLinearGradient(IN_X1, 0, IN_X1 - 34, 0);
  sr.addColorStop(0, 'rgba(0,0,0,0.34)'); sr.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sr; ctx.fillRect(IN_X1 - 34, IN_Y0, 34, IN_ROWS * TILE);
  const sb = ctx.createLinearGradient(0, IN_Y1, 0, IN_Y1 - 26);
  sb.addColorStop(0, 'rgba(0,0,0,0.3)'); sb.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sb; ctx.fillRect(IN_X0, IN_Y1 - 26, IN_COLS * TILE, 26);
}

/** Door frame + the two swinging slabs. */
function drawDoor(ctx, dir, kind, open, theme) {
  const p = doorPos(dir);
  const horiz = dir === 'up' || dir === 'down';
  const W = 92, D = TILE;   // opening width, wall depth

  ctx.save();
  ctx.translate(p.x, p.y);
  // Rotate so that we always author the door as if it were on the TOP wall.
  const rot = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[dir];
  ctx.rotate(rot);
  // local space: opening spans x in [-W/2, W/2], wall occupies y in [-D, 0]

  const frame = { normal: '#5b4a30', boss: '#4a2a2a', treasure: '#7d6528', shop: '#2f4a55', secret: '#3a3a44' }[kind] || '#5b4a30';
  const slab = { normal: '#8a6f42', boss: '#8f2f2f', treasure: '#c9a83c', shop: '#3f7f92', secret: '#5a5a68' }[kind] || '#8a6f42';

  // Carved opening: a corridor receding into darkness, not a flat black hole.
  const void_ = ctx.createLinearGradient(0, -D - 2, 0, 6);
  void_.addColorStop(0, '#0d0906');
  void_.addColorStop(0.55, '#1c1409');
  void_.addColorStop(1, '#332614');
  ctx.fillStyle = void_;
  ctx.fillRect(-W / 2, -D - 2, W, D + 4);
  // suggestion of floor tiles continuing through the gap
  ctx.strokeStyle = 'rgba(255,240,210,0.07)'; ctx.lineWidth = 1.5;
  for (let i = 1; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-W / 2 + i * 8, -D + i * 6);
    ctx.lineTo(W / 2 - i * 8, -D + i * 6);
    ctx.stroke();
  }
  // arched top of the doorway
  ctx.fillStyle = frame;
  ctx.beginPath();
  ctx.moveTo(-W / 2 - 2, -D - 2);
  ctx.quadraticCurveTo(0, -D + 16, W / 2 + 2, -D - 2);
  ctx.lineTo(W / 2 + 2, -D - 8);
  ctx.lineTo(-W / 2 - 2, -D - 8);
  ctx.closePath();
  inkFill(ctx, frame, 2.6);

  // stone frame
  ctx.fillStyle = frame;
  ctx.fillRect(-W / 2 - 14, -D - 2, 14, D + 6);
  ctx.fillRect(W / 2, -D - 2, 14, D + 6);
  ctx.fillStyle = 'rgba(255,240,210,0.12)';
  ctx.fillRect(-W / 2 - 14, -D - 2, 14, 4);
  ctx.fillRect(W / 2, -D - 2, 14, 4);
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 3;
  ctx.strokeRect(-W / 2 - 14, -D - 2, 14, D + 6);
  ctx.strokeRect(W / 2, -D - 2, 14, D + 6);
  // brick detail on the jambs
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.6;
  for (let i = 1; i < 3; i++) {
    const y = -D - 2 + i * (D + 6) / 3;
    ctx.beginPath(); ctx.moveTo(-W / 2 - 14, y); ctx.lineTo(-W / 2, y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W / 2, y); ctx.lineTo(W / 2 + 14, y); ctx.stroke();
  }

  if (open) {
    // Slabs retracted into the frame; a lit threshold on the floor.
    ctx.fillStyle = slab;
    ctx.globalAlpha = 0.92;
    ctx.beginPath(); ctx.rect(-W / 2, -D - 2, 9, D + 4); inkFill(ctx, slab, 2);
    ctx.beginPath(); ctx.rect(W / 2 - 9, -D - 2, 9, D + 4); inkFill(ctx, slab, 2);
    ctx.globalAlpha = 1;
    // warm light spilling onto the floor from the room we came from
    const g = ctx.createLinearGradient(0, -D, 0, 22);
    g.addColorStop(0, 'rgba(0,0,0,0.55)');
    g.addColorStop(0.45, 'rgba(120,90,50,0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(-W / 2 + 9, -D, W - 18, D + 22);
    // threshold stone
    ctx.fillStyle = 'rgba(150,128,88,0.35)';
    ctx.fillRect(-W / 2 + 9, -3, W - 18, 5);
  } else {
    // Two closed slabs meeting in the middle.
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * W / 4, -D / 2);
      ctx.fillStyle = slab;
      ctx.beginPath();
      ctx.rect(-W / 4 + 2, -D / 2 - 2, W / 2 - 4, D + 4);
      inkFill(ctx, slab, 3);
      // planks
      ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(i * 14, -D / 2); ctx.lineTo(i * 14, D / 2); ctx.stroke();
      }
      ctx.restore();
    }
    // Ornament in the middle of the closed door
    ctx.save();
    ctx.translate(0, -D / 2);
    if (kind === 'boss') {
      // little skull
      ctx.fillStyle = '#e8e0cf';
      oval(ctx, 0, -2, 11, 12); inkFill(ctx, '#e8e0cf', 2.5);
      ctx.fillStyle = OUTLINE;
      oval(ctx, -4, -3, 3, 4); ctx.fill();
      oval(ctx, 4, -3, 3, 4); ctx.fill();
      ctx.fillRect(-5, 5, 10, 5);
      ctx.strokeStyle = '#8f2f2f'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-5, 6.5); ctx.lineTo(5, 6.5); ctx.stroke();
    } else if (kind === 'treasure') {
      ctx.fillStyle = '#ffe98a';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5 : 11;
        const px = Math.cos(a) * r, py = Math.sin(a) * r;
        i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
      }
      ctx.closePath(); inkFill(ctx, '#ffe98a', 2.5);
    } else if (kind === 'shop') {
      // a fat coin so the shop door reads at a glance on any wall
      oval(ctx, 0, 0, 9, 9);
      inkFill(ctx, '#e7c351', 2.5);
      ctx.fillStyle = '#8a6a20';
      ctx.font = 'bold 11px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('$', 0, 4);
    } else {
      ctx.fillStyle = '#3a2c1a';
      oval(ctx, 0, 0, 7, 7); inkFill(ctx, '#3a2c1a', 2.5);
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      oval(ctx, -2, -2, 2.5, 2.5); ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

/* ==========================================================================
   PLAYER — 夜班处置员（鸭舌检修帽 / 护目镜 / 工装连体服 / 反光条 / 工靴）
   ========================================================================== */
const PLAYER_ART_SCALE = 1.16;   // purely visual: keeps the hitbox honest
function drawPlayer(ctx, p) {
  const s = (p.visScale || 1) * PLAYER_ART_SCALE;
  const bob = Math.sin(p.animT * 11) * (p.moving ? 2.4 : 0.9) * s;
  const squash = 1 + Math.sin(p.animT * 11) * (p.moving ? 0.045 : 0.015);
  const faceDir = p.headDir;
  // HOVER_RIG lifts the operator clear off the floor
  const lift = p.flags.float ? 14 + Math.sin(p.animT * 1.8) * 3 : 0;
  const x = p.x, y = p.y + bob - lift;
  const P = METRO_PALETTE;

  ctx.save();
  if (p.invuln > 0 && Math.floor(p.invuln * 18) % 2 === 0) ctx.globalAlpha = 0.42;

  // ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.36)';
  oval(ctx, p.x, p.y + 20 * s, 17 * s, 7 * s); ctx.fill();

  // GRAVITY_BOOTS hover halo of teal dust
  if (p.flags.flight) {
    ctx.fillStyle = 'rgba(67,214,197,0.22)';
    oval(ctx, p.x, p.y + 16 * s, 20 * s, 8 * s); ctx.fill();
  }

  ctx.translate(x, y);
  ctx.scale(s, s);

  // ANOMALY_SIGIL: red fault aura around the operator
  if (p.flags.aura) {
    const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 44);
    g.addColorStop(0, 'rgba(224,74,74,0.34)');
    g.addColorStop(1, 'rgba(224,74,74,0)');
    ctx.fillStyle = g;
    oval(ctx, 0, 0, 44, 44); ctx.fill();
  }
  // SIGNATURE_TAG: a red tag stamped on the floor beneath the operator
  if (p.flags.mark) {
    ctx.save();
    ctx.rotate(p.animT * 0.6);
    ctx.strokeStyle = `rgba(224,74,74,${0.4 + Math.sin(p.animT * 3) * 0.18})`;
    ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * 18, Math.sin(a) * 12);
      ctx.lineTo(Math.cos(a) * 34, Math.sin(a) * 22);
      ctx.stroke();
    }
    ctx.fillStyle = `rgba(224,74,74,${0.3 + Math.sin(p.animT * 3) * 0.12})`;
    ctx.font = 'bold 8px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('SIG', 0, 18);
    ctx.restore();
  }
  // KINETIC_SHIELD bubble
  if (p.shieldUp) {
    const g = ctx.createRadialGradient(0, -10, 8, 0, -10, 34);
    g.addColorStop(0, 'rgba(67,214,197,0.05)');
    g.addColorStop(0.75, 'rgba(67,214,197,0.16)');
    g.addColorStop(1, 'rgba(67,214,197,0.4)');
    ctx.fillStyle = g;
    oval(ctx, 0, -10, 32, 34); ctx.fill();
    ctx.strokeStyle = `rgba(67,214,197,${0.5 + Math.sin(p.animT * 3) * 0.2})`;
    ctx.lineWidth = 2;
    oval(ctx, 0, -10, 32, 34); ctx.stroke();
  }

  // ---- legs ---- work pants + reflective ankle band + steel-toe boots
  const step = Math.sin(p.animT * 13) * (p.moving ? 5 : 0);
  for (const sd of [-1, 1]) {
    ctx.save();
    ctx.translate(sd * 6, 14);
    ctx.rotate(sd * step * 0.03);
    // trouser leg
    ctx.beginPath(); ctx.rect(-3.4, -6, 6.8, 11);
    inkFill(ctx, SUIT_SH, 2.2, P.ink.strong);
    // hi-vis reflective ankle band
    ctx.fillStyle = P.warning.yellow;
    ctx.fillRect(-3.4, 1.5, 6.8, 2);
    // steel-toe boot
    ctx.beginPath(); ctx.rect(-4.2, 4, 8.4, 5);
    inkFill(ctx, P.ink.strong, 1.8, P.ink.strong);
    // toe cap highlight
    ctx.fillStyle = P.structure.hi;
    ctx.fillRect(-4.2, 4, 8.4, 1.4);
    ctx.restore();
  }

  // ---- torso ---- work suit + V reflective stripes + tool belt
  ctx.beginPath(); ctx.rect(-9, -1, 18, 16);
  inkFill(ctx, SUIT, 2.6, P.ink.strong);
  // V-shaped hi-vis reflective stripes
  ctx.strokeStyle = P.warning.yellow; ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-7, 4); ctx.lineTo(0, 9); ctx.lineTo(7, 4);
  ctx.moveTo(-7, 8); ctx.lineTo(0, 13); ctx.lineTo(7, 8);
  ctx.stroke();
  // tool belt
  ctx.fillStyle = P.ink.strong;
  ctx.fillRect(-9, 12, 18, 3);
  // belt pouches
  ctx.fillStyle = P.structure.mid;
  ctx.fillRect(-7, 12.5, 3.5, 3);
  ctx.fillRect(3.5, 12.5, 3.5, 3);
  // pouch clasp lights
  ctx.fillStyle = P.screen.teal;
  ctx.fillRect(-5.8, 13.2, 1, 1.6);
  ctx.fillRect(4.7, 13.2, 1, 1.6);

  // ---- GRAVITY_BOOTS thruster fins (flight aura visual) ----
  if (p.flags.flight) {
    const flap = Math.sin(p.animT * 20) * 0.5;
    for (const sd of [-1, 1]) {
      ctx.save();
      ctx.translate(sd * 11, 4);
      ctx.rotate(sd * (0.5 + flap));
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(sd * 16, -14, sd * 24, 2);
      ctx.quadraticCurveTo(sd * 14, 4, sd * 16, 12);
      ctx.quadraticCurveTo(sd * 8, 6, 0, 0);
      inkFill(ctx, P.screen.tealDark, 2.2, P.ink.strong);
      // teal exhaust glow
      ctx.fillStyle = `rgba(67,214,197,${0.5 + Math.abs(flap) * 0.3})`;
      ctx.beginPath();
      ctx.ellipse(sd * 14, 14, 4, 6, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }

  // ---- head ---- neck + jaw base + hard hat + crown highlight
  const hy = -12;
  // neck (short, shadowed)
  ctx.fillStyle = SUIT_SH;
  ctx.fillRect(-4, hy + 9, 8, 5);
  // jaw / lower-face base (covered by respirator from front)
  ctx.beginPath(); ctx.ellipse(0, hy + 2, 13, 12 / squash, 0, 0, TAU);
  inkFill(ctx, SUIT_HI, 2.6, P.ink.strong);
  // hard hat brim (yellow flat ellipse)
  ctx.beginPath(); ctx.ellipse(0, hy - 4, 16, 3.2, 0, 0, TAU);
  inkFill(ctx, P.warning.yellow, 2.4, P.ink.strong);
  // hard hat crown (above the brim)
  ctx.beginPath(); ctx.ellipse(0, hy - 4, 13, 10 / squash, 0, Math.PI, TAU);
  inkFill(ctx, P.warning.yellow, 2.4, P.ink.strong);
  // crown ridge highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.42)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.ellipse(0, hy - 5, 9, 6, 0, Math.PI + 0.3, TAU - 0.3); ctx.stroke();
  // TOXIN_TAGS: hazard pips on hard hat (spots flag visual)
  if (p.flags.spots) {
    ctx.fillStyle = P.fault.red;
    for (const o of [[-7, -8, 2], [5, -9, 1.8], [8, -4, 1.6], [-4, -5, 1.5]]) {
      ctx.beginPath(); ctx.arc(o[0], hy + o[1], o[2], 0, TAU); ctx.fill();
    }
  }

  if (faceDir === 'up') {
    // Back view: hat rear emblem + chin strap + backpack antenna, no face.
    const g = ctx.createRadialGradient(0, hy - 6, 3, 0, hy + 4, 18);
    g.addColorStop(0, 'rgba(255,255,255,0.26)');
    g.addColorStop(0.6, 'rgba(0,0,0,0)');
    g.addColorStop(1, 'rgba(0,0,0,0.32)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(0, hy - 4, 13, 10, 0, 0, TAU); ctx.fill();
    // hat rear emblem (warning disk with sigil)
    ctx.fillStyle = P.ink.strong;
    ctx.beginPath(); ctx.arc(0, hy - 5, 3.2, 0, TAU); ctx.fill();
    ctx.fillStyle = P.warning.black;
    ctx.font = 'bold 6px ui-monospace, Menlo, monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('A', 0, hy - 5);
    // chin strap (rear arc)
    ctx.strokeStyle = P.ink.strong; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-10, hy - 2); ctx.quadraticCurveTo(0, hy + 8, 10, hy - 2);
    ctx.stroke();
    // backpack antenna (so it isn't a featureless shell)
    ctx.strokeStyle = P.structure.hi; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(8, hy - 8); ctx.lineTo(12, hy - 16); ctx.stroke();
    ctx.fillStyle = P.screen.teal;
    ctx.beginPath(); ctx.arc(12, hy - 16, 1.4, 0, TAU); ctx.fill();
  } else {
    const ex = faceDir === 'left' ? -4 : faceDir === 'right' ? 4 : 0;
    // industrial goggles (teal glass; fault red when brimstone-armed)
    const goggleGlass = p.flags.brimstone ? P.fault.red : P.screen.teal;
    for (const sd of [-1, 1]) {
      ctx.save();
      ctx.translate(sd * 5.5 + ex * 0.5, hy - 1);
      // goggle frame
      ctx.beginPath(); ctx.ellipse(0, 0, 5, 4.4, 0, 0, TAU);
      inkFill(ctx, P.ink.strong, 1.6, P.ink.strong);
      // lens
      ctx.fillStyle = goggleGlass;
      ctx.beginPath(); ctx.ellipse(0, 0, 3.6, 3, 0, 0, TAU); ctx.fill();
      // lens highlight
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath(); ctx.ellipse(-1, -1, 1.3, 1, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
    // goggle bridge strap
    ctx.strokeStyle = P.ink.strong; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-1 + ex * 0.5, hy - 1); ctx.lineTo(1 + ex * 0.5, hy - 1); ctx.stroke();
    // respirator mask (lower face)
    ctx.beginPath(); ctx.rect(-7 + ex * 0.3, hy + 4, 14, 8);
    inkFill(ctx, P.ink.strong, 1.8, P.ink.strong);
    // filter cartridge (center, glowing)
    ctx.fillStyle = P.structure.mid;
    ctx.beginPath(); ctx.arc(ex * 0.3, hy + 8, 2.4, 0, TAU); ctx.fill();
    ctx.fillStyle = goggleGlass;
    ctx.beginPath(); ctx.arc(ex * 0.3, hy + 8, 1.2, 0, TAU); ctx.fill();
    // FLASHLIGHT cone — lateral facing only
    if (faceDir === 'left' || faceDir === 'right') {
      const fx = faceDir === 'right' ? 1 : -1;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.32 + Math.sin(p.animT * 6) * 0.06;
      const fg = ctx.createRadialGradient(fx * 26, hy + 2, 2, fx * 26, hy + 2, 22);
      fg.addColorStop(0, 'rgba(255,235,180,0.5)');
      fg.addColorStop(1, 'rgba(255,235,180,0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(fx * 8, hy);
      ctx.lineTo(fx * 44, hy - 14);
      ctx.lineTo(fx * 44, hy + 14);
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  // ---- RESONANCE_RING: teal scan halo (halo flag visual) ----
  if (p.flags.halo) {
    ctx.strokeStyle = P.screen.teal; ctx.lineWidth = 3.4;
    ctx.shadowColor = P.screen.teal; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.ellipse(0, hy - 23, 13, 4.5, 0, 0, TAU); ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.restore();

  // ---- ORBITAL_DRONE: escort drone with sweeping rotor (orbital familiar) ----
  if (p.flags.orbital) {
    for (let i = 0; i < p.flags.orbital; i++) {
      const a = p.orbitA + (i / p.flags.orbital) * TAU;
      const ox = p.x + Math.cos(a) * 44, oy = p.y + Math.sin(a) * 30;
      ctx.save();
      ctx.translate(ox, oy);
      ctx.rotate(a * 2);
      // drone chassis (square with cut corners)
      ctx.beginPath();
      ctx.moveTo(-8, -3); ctx.lineTo(-3, -8); ctx.lineTo(8, -3);
      ctx.lineTo(3, 8); ctx.lineTo(-8, 3); ctx.closePath();
      inkFill(ctx, P.structure.mid, 2, P.ink.strong);
      // status light
      ctx.fillStyle = P.screen.teal;
      ctx.beginPath(); ctx.arc(0, 0, 2, 0, TAU); ctx.fill();
      // rotor sweep
      const rs = Math.sin(p.animT * 18 + i) * 0.8;
      ctx.strokeStyle = `rgba(67,214,197,${0.4 + Math.abs(rs) * 0.4})`; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(0, -9, 7, 1.6, rs * 0.5, 0, TAU); ctx.stroke();
      ctx.restore();
    }
  }

  // Hit feedback: a red fault rim that hugs the new silhouette.
  if (p.hitFlash > 0) {
    const a = Math.min(1, p.hitFlash * 4.5);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.strokeStyle = `rgba(255,70,70,${a})`;
    ctx.lineWidth = 4;
    ctx.shadowColor = '#ff3333'; ctx.shadowBlur = 14 * a;
    oval(ctx, 0, -8, 17, 15); ctx.stroke();   // head + hat
    oval(ctx, 0, 8, 12, 11); ctx.stroke();     // torso
    ctx.shadowBlur = 0;
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = `rgba(200,40,40,${a * 0.35})`;
    oval(ctx, 0, -8, 16, 14); ctx.fill();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

/* ==========================================================================
   ENEMIES
   ========================================================================== */
/** Brother Bobby / Sister Maggy: a floating head that shoots for you. */
function drawFamiliar(ctx, fam) {
  const pink = fam.slot % 2 === 1;
  shadowUnder(ctx, fam.x, fam.y + 16, 9, 0.26);
  ctx.save();
  ctx.translate(fam.x, fam.y);
  oval(ctx, 0, 11, 6, 5);
  inkFill(ctx, pink ? '#e0a2b8' : '#8fb8d8', 2.4);
  oval(ctx, 0, 0, 11, 11);
  inkFill(ctx, pink ? '#e0a2b8' : '#8fb8d8', 3);
  sheen(ctx, 0, -2, 11, 11, 0.3);
  if (pink) {
    ctx.fillStyle = '#b8455f';
    ctx.beginPath(); ctx.arc(0, -2, 11, Math.PI, TAU); ctx.fill();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, -2, 11, Math.PI, TAU); ctx.stroke();
  }
  for (const sd of [-1, 1]) {
    oval(ctx, sd * 3.6, pink ? 1 : -1, 2.2, 3);
    inkFill(ctx, OUTLINE, 0);
  }
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-3, 6); ctx.quadraticCurveTo(0, 8.5, 3, 6); ctx.stroke();
  // it cries too, of course
  ctx.fillStyle = 'rgba(160,205,235,0.8)';
  oval(ctx, -3.6, 5 + Math.sin(fam.t * 3) * 1.5, 1.4, 2.4); ctx.fill();
  ctx.restore();
}

function enemyFlash(ctx, e, drawBody) {
  ctx.save();
  drawBody();
  if (e.hitFlash > 0) {
    const a = Math.min(1, e.hitFlash * 6.5);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a * 0.5;
    ctx.fillStyle = '#ffffff';                      // METRO-011 §3: 几何闪白(非血红)
    oval(ctx, e.x, e.y, e.r * 1.02, e.r * 1.02); ctx.fill();
    ctx.globalAlpha = a;
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = METRO_PALETTE.fault.red;      // §3: fault.red 断续轮廓
    ctx.lineWidth = 3; ctx.setLineDash([4, 3]);
    ctx.shadowColor = METRO_PALETTE.fault.red; ctx.shadowBlur = 12 * a;
    oval(ctx, e.x, e.y, e.r * 1.05, e.r * 1.05); ctx.stroke();
    ctx.setLineDash([]); ctx.shadowBlur = 0;
  }
  ctx.restore();
}

function shadowUnder(ctx, x, y, rx, alpha = 0.34) {
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  oval(ctx, x, y, rx, rx * 0.4); ctx.fill();
}

/* Enemy art is authored at a fixed reference radius and then scaled, so
   tuning an enemy's hitbox never desyncs its face from its body. */
function enemyScale(ctx, e, refR) {
  const k = e.r / refR;
  ctx.scale(k, k);
  return refR;
}

/* --- Gaper: 失控双足信号寄生体(摇摆步态, 替代肉块张嘴) --- */
function drawGaper(ctx, e) {
  const wob = Math.sin(e.animT * 9) * 3;
  const sq = 1 + Math.sin(e.animT * 9) * 0.06;
  const P = METRO_PALETTE;
  shadowUnder(ctx, e.x, e.y + e.r * 0.85, e.r * 0.9);
  ctx.save();
  ctx.translate(e.x, e.y + wob * 0.3);
  const R = enemyScale(ctx, e, 17);
  // 机械节段双足(替代 stubby legs)
  for (const sd of [-1, 1]) {
    ctx.fillStyle = P.structure.mid;
    ctx.fillRect(sd * 5 - 2.5, R * 0.5, 5, R * 0.34 + Math.sin(e.animT * 9 + sd * 2) * 2);
    ctx.fillStyle = P.ink.strong;
    ctx.fillRect(sd * 5 - 3, R * 0.82, 6, 3);
  }
  // 主体: 直角机械舱(替代 pale lump)
  ctx.save();
  ctx.scale(1 / sq, sq);
  ctx.fillStyle = e.variant === 'flaming' ? P.fault.redDark : P.space.equipment;
  ctx.fillRect(-R * 0.78, -R, R * 1.56, R * 1.9);
  ctx.lineWidth = 2.4; ctx.strokeStyle = P.ink.strong;
  ctx.strokeRect(-R * 0.78, -R, R * 1.56, R * 1.9);
  ctx.strokeStyle = P.ink.soft; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-R * 0.78, 0); ctx.lineTo(R * 0.78, 0); ctx.stroke();
  ctx.fillStyle = P.structure.hi;
  for (const bx of [-1, 1]) for (const by of [-1, 1]) ctx.fillRect(bx * R * 0.6 - 1, by * R * 0.72 - 1, 2, 2);
  ctx.restore();
  // 扫描眼(替代血眼+血泪): screen.teal 横扫
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.55, -R * 0.46, R * 1.1, R * 0.3);
  ctx.fillStyle = P.screen.teal;
  const scan = Math.sin(e.animT * 4) * 0.5 + 0.5;
  ctx.fillRect(-R * 0.5 + scan * R * 0.62, -R * 0.4, R * 0.3, R * 0.2);
  // 故障嘴(替代血嘴): 黄黑警示条
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.42, R * 0.22, R * 0.84, 3.4);
  ctx.fillStyle = P.warning.yellow;
  for (let bx = -R * 0.42; bx < R * 0.42; bx += 5) ctx.fillRect(bx, R * 0.22, 2.5, 3.4);
  ctx.restore();
}

/* --- Pooter: 悬浮信号破坏者(反重力环+扫描槽, 替代飞行肉头) --- */
function drawPooter(ctx, e) {
  const fly = Math.sin(e.animT * 5) * 4;
  const P = METRO_PALETTE;
  shadowUnder(ctx, e.x, e.y + e.r * 1.5, e.r * 0.75, 0.28);
  ctx.save();
  ctx.translate(e.x, e.y + fly);
  const R = enemyScale(ctx, e, 16);
  // 反重力悬浮环(替代扑翼): 双层冷青椭圆
  ctx.globalAlpha = 0.5 + Math.sin(e.animT * 8) * 0.12;
  ctx.strokeStyle = P.screen.teal; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, R * 1.18, R * 0.5, 0, 0, TAU); ctx.stroke();
  ctx.globalAlpha = 0.25; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(0, 0, R * 1.35, R * 0.62, 0, 0, TAU); ctx.stroke();
  ctx.globalAlpha = 1;
  // 主体: 六角信号舱(替代肉头)
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU - Math.PI / 2;
    const px = Math.cos(a) * R, py = Math.sin(a) * R * 0.92;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = P.space.equipment; ctx.fill();
  ctx.lineWidth = 2.4; ctx.strokeStyle = P.ink.strong; ctx.stroke();
  ctx.strokeStyle = P.ink.soft; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-R * 0.7, 0); ctx.lineTo(R * 0.7, 0); ctx.stroke();
  // 扫描槽(替代独眼追踪): 长条屏幕
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.7, -R * 0.42, R * 1.4, R * 0.34);
  ctx.fillStyle = P.screen.teal;
  const look = norm(e.aimX || 0, e.aimY || 1);
  ctx.fillRect(-R * 0.3 + look.x * R * 0.3, -R * 0.36, R * 0.5, R * 0.22);
  // 故障喷口(替代血嘴): 黄黑警示环
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.34, R * 0.36, R * 0.68, 4);
  ctx.fillStyle = P.warning.yellow;
  for (let bx = -R * 0.34; bx < R * 0.34; bx += 4) ctx.fillRect(bx, R * 0.36, 2, 4);
  // 蓄力故障灯
  if (e.tell > 0) {
    ctx.globalAlpha = 0.5 + Math.sin(e.animT * 30) * 0.3;
    ctx.fillStyle = P.fault.red;
    ctx.shadowColor = P.fault.red; ctx.shadowBlur = 8;
    oval(ctx, 0, R * 0.6, 4.5, 3.4); ctx.fill();
    ctx.shadowBlur = 0; ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/* --- Horf: 固定式故障投影炮塔(替代墙肉头) --- */
function drawHorf(ctx, e) {
  const P = METRO_PALETTE;
  shadowUnder(ctx, e.x, e.y + e.r * 0.9, e.r * 0.95);
  const puff = e.tell > 0 ? 1 + (1 - e.tell / 0.55) * 0.18 : 1;
  ctx.save();
  ctx.translate(e.x, e.y);
  const R = enemyScale(ctx, e, 18);
  ctx.scale(puff, 2 - puff);
  // 底座支架(替代肉底座)
  ctx.fillStyle = P.structure.mid;
  ctx.fillRect(-R * 0.95, R * 0.5, R * 1.9, R * 0.4);
  ctx.fillStyle = P.ink.strong;
  for (const bx of [-0.7, 0.7]) ctx.fillRect(bx * R, R * 0.62, 4, R * 0.28);
  // 主体: 矩形投影仪(替代肉头)
  ctx.fillStyle = P.space.equipment;
  ctx.fillRect(-R, -R * 0.9, R * 2, R * 1.7);
  ctx.lineWidth = 2.6; ctx.strokeStyle = P.ink.strong;
  ctx.strokeRect(-R, -R * 0.9, R * 2, R * 1.7);
  // 散热栅(替代血管)
  ctx.strokeStyle = P.ink.soft; ctx.lineWidth = 1.2;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath(); ctx.moveTo(-R * 0.7, i * R * 0.2); ctx.lineTo(R * 0.7, i * R * 0.2); ctx.stroke();
  }
  // 双扫描眼(替代怒目): 青绿屏幕
  for (const sd of [-1, 1]) {
    ctx.fillStyle = P.warning.black;
    ctx.fillRect(sd * R * 0.55 - R * 0.22, -R * 0.5, R * 0.44, R * 0.34);
    ctx.fillStyle = P.screen.teal;
    ctx.fillRect(sd * R * 0.55 - R * 0.16, -R * 0.42, R * 0.32, R * 0.18);
  }
  // 发射口(替代血嘴): 蓄力变红
  const mo = e.tell > 0 ? R * 0.34 : R * 0.18;
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.32, R * 0.16, R * 0.64, mo);
  if (e.tell > 0) {
    ctx.fillStyle = P.fault.red;
    ctx.shadowColor = P.fault.red; ctx.shadowBlur = 12;
    ctx.fillRect(-R * 0.22, R * 0.2, R * 0.44, mo - 6);
    ctx.shadowBlur = 0;
  } else {
    ctx.fillStyle = P.fault.redDark;
    ctx.fillRect(-R * 0.22, R * 0.2, R * 0.44, mo - 6);
  }
  ctx.restore();
}

/* --- Attack Fly: 微型信号裂解体(替代飞行虫) --- */
function drawFly(ctx, e) {
  const P = METRO_PALETTE;
  shadowUnder(ctx, e.x, e.y + 12, 6, 0.24);
  ctx.save();
  ctx.translate(e.x, e.y);
  const R = enemyScale(ctx, e, 9);
  const flap = Math.sin(e.animT * 55) * 0.8;
  // 错位尾迹(替代翅膀): 双层半透冷青
  ctx.globalAlpha = 0.4;
  ctx.strokeStyle = P.screen.teal; ctx.lineWidth = 1.2;
  for (const sd of [-1, 1]) {
    ctx.save(); ctx.translate(sd * 6, -2); ctx.rotate(sd * flap * 0.5);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sd * 10, 0); ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // 主体: 钻石信号体(替代肉虫)
  ctx.beginPath();
  ctx.moveTo(0, -R); ctx.lineTo(R, 0); ctx.lineTo(0, R); ctx.lineTo(-R, 0); ctx.closePath();
  ctx.fillStyle = P.space.control; ctx.fill();
  ctx.lineWidth = 1.8; ctx.strokeStyle = P.ink.strong; ctx.stroke();
  // 故障核心
  ctx.fillStyle = P.fault.red;
  ctx.shadowColor = P.fault.red; ctx.shadowBlur = 4;
  ctx.fillRect(-1.8, -1.8, 3.6, 3.6);
  ctx.shadowBlur = 0;
  ctx.fillStyle = P.screen.teal;
  ctx.fillRect(-0.8, -2.8, 1.6, 1.2);
  // 扫描触角(替代下颚)
  ctx.strokeStyle = P.screen.teal; ctx.lineWidth = 1.2;
  for (const sd of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(sd * 2, R * 0.4); ctx.lineTo(sd * 3.6, R * 0.9); ctx.stroke();
  }
  ctx.restore();
}

/* --- Clotty: 四向故障中继盒(替代四向肉团) --- */
function drawClotty(ctx, e) {
  const P = METRO_PALETTE;
  const hop = Math.max(0, Math.sin(e.animT * 5)) * 6;
  shadowUnder(ctx, e.x, e.y + e.r * 0.9, e.r * (1 - hop * 0.02));
  ctx.save();
  ctx.translate(e.x, e.y - hop);
  const R = enemyScale(ctx, e, 19);
  const sq = 1 + hop * 0.012;
  // 主体: 方形中继盒(替代肉团)
  ctx.save();
  ctx.scale(sq, 2 - sq);
  ctx.fillStyle = P.structure.mid;
  ctx.fillRect(-R, -R, R * 2, R * 2);
  ctx.lineWidth = 2.6; ctx.strokeStyle = P.ink.strong;
  ctx.strokeRect(-R, -R, R * 2, R * 2);
  // 散热孔(替代肉滴)
  ctx.fillStyle = P.ink.strong;
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) ctx.fillRect(x * R * 0.5 - 1.5, y * R * 0.5 - 1.5, 3, 3);
  // 角螺栓
  ctx.fillStyle = P.structure.hi;
  for (const bx of [-1, 1]) for (const by of [-1, 1]) ctx.fillRect(bx * R * 0.82 - 1.5, by * R * 0.82 - 1.5, 3, 3);
  // 中央扫描屏(替代双眼)
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.42, -R * 0.3, R * 0.84, R * 0.4);
  ctx.fillStyle = P.screen.teal;
  ctx.fillRect(-R * 0.36, -R * 0.24, R * 0.72, R * 0.28);
  ctx.fillStyle = P.screen.tealDark;
  ctx.fillRect(-R * 0.36, -R * 0.1, R * 0.72, 1.6);
  ctx.restore();
  // 四向发射口: 蓄力变红
  if (e.tell > 0) {
    ctx.fillStyle = P.fault.red;
    ctx.shadowColor = P.fault.red; ctx.shadowBlur = 10;
    for (const d of DIRS) {
      const v = DIR_VEC[d];
      ctx.fillRect(v.x * R * 0.95 - 3, v.y * R * 0.95 - 3 + (v.y > 0 ? 2 : 0), 6, 6);
    }
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

/* --- Boom Fly: 自爆式故障电池(替代自爆苍蝇) --- */
function drawBoomFly(ctx, e) {
  const P = METRO_PALETTE;
  shadowUnder(ctx, e.x, e.y + e.r * 1.2, e.r * 0.7, 0.26);
  ctx.save();
  ctx.translate(e.x, e.y + Math.sin(e.animT * 4) * 3);
  const R = enemyScale(ctx, e, 14);
  const flap = Math.sin(e.animT * 48) * 0.7;
  // 错位尾迹(替代翅膀)
  ctx.globalAlpha = 0.45;
  ctx.strokeStyle = P.fault.redDark; ctx.lineWidth = 1.4;
  for (const sd of [-1, 1]) {
    ctx.save(); ctx.translate(sd * 9, -3); ctx.rotate(sd * flap * 0.4);
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sd * 12, 0); ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  // 主体: 警示电池盒(替代肉虫)
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R, -R * 0.95, R * 2, R * 1.9);
  ctx.lineWidth = 2.4; ctx.strokeStyle = P.ink.strong;
  ctx.strokeRect(-R, -R * 0.95, R * 2, R * 1.9);
  // 黄黑警示条
  ctx.fillStyle = P.warning.yellow;
  for (let i = -2; i <= 2; i++) ctx.fillRect(i * R * 0.4 - R * 0.16, -R * 0.95, R * 0.16, R * 1.9);
  // 闪烁保险丝(替代燃烧引信)
  ctx.strokeStyle = P.structure.hi; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -R); ctx.quadraticCurveTo(5, -R - 7, 1, -R - 12); ctx.stroke();
  ctx.fillStyle = P.fault.red;
  ctx.shadowColor = P.fault.red; ctx.shadowBlur = 8;
  ctx.fillRect(-1.6, -R - 14, 3.2, 3.4);
  ctx.shadowBlur = 0;
  // 故障灯双眼(替代苍蝇眼)
  for (const sd of [-1, 1]) {
    ctx.fillStyle = P.warning.black;
    ctx.fillRect(sd * 5 - 2.4, -3.4, 4.8, 4.8);
    ctx.fillStyle = P.fault.red;
    ctx.fillRect(sd * 5 - 1.6, -2.6, 3.2, 3.2);
  }
  ctx.restore();
}

/* --- Hopper: 弹簧蓄力机甲(替代肉青蛙) --- */
function drawHopper(ctx, e) {
  const P = METRO_PALETTE;
  const air = e.airH || 0;
  shadowUnder(ctx, e.x, e.y + e.r * 0.9, e.r * (0.9 - air * 0.004), 0.32);
  ctx.save();
  ctx.translate(e.x, e.y - air);
  const R = enemyScale(ctx, e, 16);
  const crouch = e.tell > 0 ? 1.25 : 1;
  // 弹簧腿(替代肉后腿)
  ctx.strokeStyle = P.structure.hi; ctx.lineWidth = 2; ctx.lineCap = 'round';
  for (const sd of [-1, 1]) {
    ctx.save();
    ctx.translate(sd * R * 0.78, R * 0.34);
    ctx.rotate(sd * (air > 4 ? -0.9 : -0.25));
    const seg = 3;
    ctx.beginPath();
    for (let s = 0; s <= seg; s++) {
      const px = (s % 2 ? 2 : -2) * sd * 0.8;
      const py = s * 5;
      if (s === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.fillStyle = P.ink.strong;
    ctx.fillRect(-3, seg * 5 - 1, 6, 3);
    ctx.restore();
  }
  // 主体: 机械跳跳舱(替代肉青蛙头)
  ctx.save();
  ctx.scale(crouch, 2 - crouch);
  ctx.fillStyle = P.structure.mid;
  ctx.fillRect(-R, -R * 0.85, R * 2, R * 1.7);
  ctx.lineWidth = 2.6; ctx.strokeStyle = P.ink.strong;
  ctx.strokeRect(-R, -R * 0.85, R * 2, R * 1.7);
  // 蓄力警示条(替代蛙眼突起)
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.7, -R * 0.62, R * 1.4, R * 0.3);
  ctx.fillStyle = e.tell > 0 ? P.fault.red : P.warning.yellow;
  if (e.tell > 0) { ctx.shadowColor = P.fault.red; ctx.shadowBlur = 6; }
  ctx.fillRect(-R * 0.64, -R * 0.58, R * 1.28, R * 0.22);
  ctx.shadowBlur = 0;
  // 扫描口(替代大嘴)
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.7, R * 0.1, R * 1.4, R * 0.3);
  ctx.fillStyle = P.screen.teal;
  const scan = (Math.sin(e.animT * 6) * 0.5 + 0.5);
  ctx.fillRect(-R * 0.62 + scan * R * 0.9, R * 0.14, R * 0.34, R * 0.22);
  ctx.restore();
  ctx.restore();
}

/* --- Maw: 悬挂式信号裂解体(替代肉嘴+触手) --- */
function drawMaw(ctx, e) {
  const bob = Math.sin(e.animT * 3.4) * 5;
  const P = METRO_PALETTE;
  shadowUnder(ctx, e.x, e.y + e.r * 1.5, e.r * 0.7, 0.26);
  ctx.save();
  ctx.translate(e.x, e.y + bob);
  const R = enemyScale(ctx, e, 18);
  // 电缆束(替代肉触手)
  ctx.strokeStyle = P.structure.hi; ctx.lineWidth = 3; ctx.lineCap = 'round';
  for (const sd of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.moveTo(sd * 6, R * 0.6);
    ctx.quadraticCurveTo(sd * 10 + Math.sin(e.animT * 4 + sd) * 5, R * 1.1, sd * 6, R * 1.5);
    ctx.stroke();
    ctx.strokeStyle = P.screen.teal; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sd * 6, R * 0.6);
    ctx.quadraticCurveTo(sd * 10 + Math.sin(e.animT * 4 + sd) * 5, R * 1.1, sd * 6, R * 1.5);
    ctx.stroke();
    ctx.strokeStyle = P.structure.hi; ctx.lineWidth = 3;
  }
  // 主体: 八角信号裂解体(替代肉头)
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU;
    const px = Math.cos(a) * R, py = Math.sin(a) * R * 0.92;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = P.space.equipment; ctx.fill();
  ctx.lineWidth = 2.6; ctx.strokeStyle = P.ink.strong; ctx.stroke();
  // 中央裂解口(替代牙齿环): 扫描扇形
  const open = e.tell > 0 ? 1 + (1 - e.tell / 0.7) * 0.7 : 1;
  ctx.save();
  ctx.scale(open, open);
  ctx.fillStyle = P.warning.black;
  oval(ctx, 0, 1, R * 0.62, R * 0.5); ctx.fill();
  ctx.fillStyle = e.tell > 0 ? P.fault.red : P.screen.tealDark;
  if (e.tell > 0) { ctx.shadowColor = P.fault.red; ctx.shadowBlur = 10; }
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + e.animT;
    ctx.save();
    ctx.translate(Math.cos(a) * R * 0.38, 1 + Math.sin(a) * R * 0.3);
    ctx.fillRect(-1.2, -3, 2.4, 6);
    ctx.restore();
  }
  ctx.shadowBlur = 0;
  if (e.tell > 0) {
    ctx.fillStyle = `rgba(224,74,74,${0.5 + Math.sin(e.animT * 26) * 0.3})`;
    oval(ctx, 0, 1, R * 0.3, R * 0.24); ctx.fill();
  }
  ctx.restore();
  ctx.restore();
}

/* --- Globin: 重启式故障机甲(替代黏液人; 倒地变碎片) --- */
function drawGlobin(ctx, e) {
  const down = e.downed > 0;
  const P = METRO_PALETTE;
  shadowUnder(ctx, e.x, e.y + e.r * 0.85, e.r * 0.95, 0.32);
  ctx.save();
  ctx.translate(e.x, e.y);
  const R = enemyScale(ctx, e, 19);
  if (down) {
    // 倒地变散落碎片(替代黏液坑)
    ctx.fillStyle = P.ink.strong;
    ctx.fillRect(-R * 0.9, R * 0.5, R * 1.8, R * 0.4);
    ctx.fillStyle = P.structure.mid;
    for (const o of [[-0.6, 0.55], [-0.2, 0.7], [0.2, 0.55], [0.55, 0.7]]) {
      ctx.fillRect(o[0] * R, o[1] * R, R * 0.3, R * 0.22);
    }
    ctx.fillStyle = P.screen.teal;
    for (let i = 0; i < 4; i++) {
      const a = e.animT * 2 + i;
      ctx.fillRect(Math.cos(a) * R * 0.5 - 1, R * 0.55 + Math.sin(a) * 3 - 1, 2, 2);
    }
    ctx.restore();
    return;
  }
  const wob = Math.sin(e.animT * 6) * 2.4;
  // 机械臂(替代短粗手臂)
  for (const sd of [-1, 1]) {
    ctx.fillStyle = P.structure.mid;
    ctx.fillRect(sd * R * 1.05 - 3, 2 + Math.sin(e.animT * 6 + sd * 2) * 3, 6, R * 0.7);
    ctx.fillStyle = P.ink.strong;
    ctx.fillRect(sd * R * 1.05 - 4, R * 0.6, 8, 3);
  }
  // 主体: 立方机甲(替代黏液人)
  ctx.save();
  ctx.translate(0, wob * 0.3);
  ctx.fillStyle = P.space.equipment;
  ctx.fillRect(-R, -R, R * 2, R * 2);
  ctx.lineWidth = 2.8; ctx.strokeStyle = P.ink.strong;
  ctx.strokeRect(-R, -R, R * 2, R * 2);
  // 分层板(替代肉褶)
  ctx.strokeStyle = P.ink.soft; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-R, 0); ctx.lineTo(R, 0); ctx.stroke();
  // 信号灯眼(替代空洞眼)
  for (const sd of [-1, 1]) {
    ctx.fillStyle = P.warning.black;
    ctx.fillRect(sd * 7 - 3, -7, 6, 8);
    ctx.fillStyle = P.screen.teal;
    ctx.fillRect(sd * 7 - 2, -5, 4, 4);
  }
  // 故障拉链口(替代松弛嘴)
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.3, R * 0.4, R * 0.6, 4);
  ctx.fillStyle = P.fault.redDark;
  ctx.fillRect(-R * 0.3, R * 0.4, R * 0.6, 1.5);
  ctx.restore();
  ctx.restore();
}

/* --- Knight: 旋转护盾机甲(替代面具怪; 面板朝向受击方向) --- */
function drawKnight(ctx, e) {
  const P = METRO_PALETTE;
  shadowUnder(ctx, e.x, e.y + e.r * 0.9, e.r * 0.95, 0.36);
  ctx.save();
  ctx.translate(e.x, e.y);
  const R = enemyScale(ctx, e, 20);
  const face = norm(e.faceX || 0, e.faceY || 1);
  // 露出的核心(替代粉色身体)
  ctx.fillStyle = P.fault.redDark;
  ctx.fillRect(-R * 0.82, -R * 0.82, R * 1.64, R * 1.64);
  ctx.fillStyle = P.fault.red;
  ctx.fillRect(-R * 0.5, -R * 0.5, R, R);
  // 旋转护盾板(替代铁面具)
  ctx.save();
  ctx.rotate(Math.atan2(face.y, face.x) - Math.PI / 2);
  ctx.fillStyle = P.structure.hi;
  ctx.beginPath();
  ctx.moveTo(-R * 0.95, -R * 0.1);
  ctx.quadraticCurveTo(0, -R * 1.25, R * 0.95, -R * 0.1);
  ctx.quadraticCurveTo(0, R * 0.55, -R * 0.95, -R * 0.1);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 2.8; ctx.strokeStyle = P.ink.strong; ctx.stroke();
  // 警示边
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.95, -R * 0.16, R * 1.9, 4);
  ctx.fillStyle = P.warning.yellow;
  for (let bx = -R * 0.95; bx < R * 0.95; bx += 6) ctx.fillRect(bx, -R * 0.16, 3, 4);
  // 观察缝(替代眼缝)
  ctx.fillStyle = P.warning.black;
  for (const sd of [-1, 1]) {
    ctx.save(); ctx.translate(sd * R * 0.34, -R * 0.44); ctx.rotate(sd * 0.3);
    ctx.fillRect(-4, -2.4, 8, 4.8);
    ctx.restore();
  }
  ctx.fillStyle = P.screen.teal;
  for (const sd of [-1, 1]) {
    ctx.save(); ctx.translate(sd * R * 0.34, -R * 0.44); ctx.rotate(sd * 0.3);
    ctx.fillRect(-3, -1.4, 6, 2.8);
    ctx.restore();
  }
  // 螺栓(原作保留)
  ctx.fillStyle = P.ink.strong;
  for (const rx of [-0.7, -0.25, 0.25, 0.7]) { oval(ctx, rx * R, -R * 0.14, 1.8, 1.8); ctx.fill(); }
  ctx.restore();
  ctx.restore();
}

/* --- Vis: 故障激光发射台(替代开膛躯干) --- */
function drawVis(ctx, e) {
  const P = METRO_PALETTE;
  shadowUnder(ctx, e.x, e.y + e.r * 0.9, e.r, 0.36);
  ctx.save();
  ctx.translate(e.x, e.y);
  const R = enemyScale(ctx, e, 24);
  // 主体: 倾斜发射台(替代弓身躯干)
  ctx.fillStyle = P.structure.mid;
  ctx.beginPath();
  ctx.moveTo(-R, R * 0.5); ctx.lineTo(-R * 0.85, -R * 0.9);
  ctx.lineTo(R * 0.85, -R * 0.9); ctx.lineTo(R, R * 0.5);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = P.ink.strong; ctx.stroke();
  // 散热梁(替代肋骨)
  ctx.strokeStyle = P.ink.soft; ctx.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(0, -R * 0.25, R * (0.4 + i * 0.18), 0.35, Math.PI - 0.35);
    ctx.stroke();
  }
  // 故障指示灯(替代死鱼眼)
  for (const sd of [-1, 1]) {
    ctx.fillStyle = P.warning.black;
    ctx.fillRect(sd * 7 - 4, -R * 0.78, 8, 7);
    ctx.fillStyle = e.tell > 0 ? P.fault.red : P.warning.yellow;
    if (e.tell > 0) { ctx.shadowColor = P.fault.red; ctx.shadowBlur = 6; }
    ctx.fillRect(sd * 7 - 3, -R * 0.74, 6, 5);
    ctx.shadowBlur = 0;
  }
  // 激光发射口(替代开膛血口)
  const open = e.tell > 0 ? 0.4 + (1 - e.tell / 0.85) * 0.9 : 0.35;
  const look = norm(e.aimX || 0, e.aimY || 1);
  ctx.save();
  ctx.translate(look.x * R * 0.3, R * 0.3 + look.y * R * 0.2);
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.4 * open - 4, -R * 0.3 * open - 3, R * 0.8 * open + 8, R * 0.6 * open + 6);
  if (e.tell > 0) {
    const k = 1 - e.tell / 0.85;
    ctx.fillStyle = P.fault.red;
    ctx.shadowColor = P.fault.red; ctx.shadowBlur = 16 * k;
    ctx.fillRect(-R * 0.34 * k - 2, -R * 0.28 * k - 2, R * 0.68 * k + 4, R * 0.56 * k + 4);
    ctx.shadowBlur = 0;
  } else {
    ctx.fillStyle = P.fault.redDark;
    ctx.fillRect(-R * 0.2, -R * 0.15, R * 0.4, R * 0.3);
  }
  ctx.restore();
  ctx.restore();
}

/* ==========================================================================
   BOSSES
   ========================================================================== */
/* --- Monstro: 轨道维护车的悬浮压力罐(替代肉头怪; 高压蒸汽) --- */
function drawMonstro(ctx, e) {
  const P = METRO_PALETTE;
  const air = e.airH || 0;
  const sq = e.squash || 1;             // >1 = flattened (charging a jump)
  const R = e.r;
  shadowUnder(ctx, e.x, e.y + R * 0.8, R * (1 - air * 0.0022) * 0.95, 0.4);

  ctx.save();
  ctx.translate(e.x, e.y - air);
  ctx.scale(sq, 1 / sq);

  // 悬浮支架(替代小短腿)
  ctx.fillStyle = P.ink.strong;
  for (const sd of [-1, 1]) {
    ctx.fillRect(sd * R * 0.55 - 4, R * 0.7, 8, R * 0.18);
  }
  // 主体: 不对称压力罐(替代肉头)
  ctx.fillStyle = P.structure.mid;
  ctx.beginPath();
  ctx.moveTo(-R * 0.95, -R * 0.4);
  ctx.quadraticCurveTo(-R * 1.05, R * 0.4, -R * 0.7, R * 0.85);
  ctx.lineTo(R * 0.85, R * 0.9);
  ctx.quadraticCurveTo(R * 1.1, R * 0.2, R * 0.95, -R * 0.55);
  ctx.quadraticCurveTo(R * 0.5, -R * 0.95, -R * 0.4, -R * 0.92);
  ctx.quadraticCurveTo(-R * 0.85, -R * 0.8, -R * 0.95, -R * 0.4);
  ctx.closePath();
  ctx.lineWidth = 6; ctx.strokeStyle = P.ink.strong;
  ctx.fill(); ctx.stroke();
  // 外露管束(替代斑块+疤痕)
  ctx.strokeStyle = P.structure.hi; ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-R * 0.5, -R * 0.4); ctx.quadraticCurveTo(-R * 0.2, -R * 0.3, -R * 0.1, -R * 0.05); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(R * 0.4, -R * 0.2); ctx.quadraticCurveTo(R * 0.55, R * 0.1, R * 0.45, R * 0.4); ctx.stroke();
  // 警示带(替代缝合疤)
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.85, -R * 0.05, R * 1.7, 5);
  ctx.fillStyle = P.warning.yellow;
  for (let bx = -R * 0.85; bx < R * 0.85; bx += 7) ctx.fillRect(bx, -R * 0.05, 3.5, 5);
  // 阀门扫描仪表组(替代肉眼, 非对称: 左大主窗+右侧仪表灯柱)
  const look = norm(e.aimX || 0, e.aimY || 1);
  // 左: 单大主压力扫描窗
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.82 - R * 0.22, -R * 0.5, R * 0.44, R * 0.36);
  ctx.fillStyle = (e.mouth || 0) > 0.3 ? P.fault.red : P.screen.teal;
  if ((e.mouth || 0) > 0.3) { ctx.shadowColor = P.fault.red; ctx.shadowBlur = 6; }
  ctx.fillRect(-R * 0.82 - R * 0.18 + look.x * R * 0.04, -R * 0.46, R * 0.36, R * 0.28);
  ctx.shadowBlur = 0;
  // 右: 三段垂直仪表灯柱(非眼, 仪表组)
  for (let i = 0; i < 3; i++) {
    const lx = R * 0.5 + i * R * 0.16;
    ctx.fillStyle = P.warning.black;
    ctx.fillRect(lx - R * 0.05, -R * 0.5, R * 0.1, R * 0.36);
    const lit = ((Math.floor(e.animT * 4) + i) % 3) === 0;
    ctx.fillStyle = lit ? P.fault.red : P.screen.tealDark;
    ctx.fillRect(lx - R * 0.035, -R * 0.46, R * 0.07, R * 0.28);
  }
  // 单边警示灯眉(替代对称怒眉, 偏置左上)
  ctx.fillStyle = P.fault.redDark;
  ctx.fillRect(-R * 0.82 - R * 0.2, -R * 0.62, R * 0.4, 2);
  // 喷气阀口(替代血嘴): 高压蒸汽喷射
  const open = e.mouth || 0;
  const mh = R * (0.12 + open * 0.42);
  ctx.fillStyle = P.ink.strong;
  ctx.beginPath();
  ctx.ellipse(0, R * 0.34, R * (0.5 + open * 0.12), mh, 0, 0, TAU); ctx.fill();
  // 阀齿(机械卡口)
  ctx.fillStyle = P.structure.hi;
  const tw = R * 0.11;
  for (let i = -3; i <= 3; i++) {
    const tx = i * tw * 1.5;
    if (Math.abs(tx) > R * 0.44) continue;
    ctx.fillRect(tx - tw / 2, R * 0.34 - mh + 1, tw, 3);
    ctx.fillRect(tx - tw / 2, R * 0.34 + mh - 4, tw, 3);
  }
  // 蒸汽蓄能光(替代血沫): 青绿转红
  if (open > 0.3) {
    ctx.fillStyle = (e.mouth || 0) > 0.6 ? P.fault.red : P.screen.teal;
    ctx.shadowColor = (e.mouth || 0) > 0.6 ? P.fault.red : P.screen.teal;
    ctx.shadowBlur = 14;
    oval(ctx, 0, R * 0.34, R * 0.3 * open, mh * 0.6); ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

/* --- Duke: 失控站务清扫机(替代苍蝇王; 三段履带+机械臂+广播牌) --- */
function drawDuke(ctx, e) {
  const P = METRO_PALETTE;
  const R = e.r;
  const fly = Math.sin(e.animT * 3.2) * 6;
  shadowUnder(ctx, e.x, e.y + R * 1.15, R * 0.8, 0.34);
  ctx.save();
  ctx.translate(e.x, e.y + fly);
  const bloat = 1 + (e.mouth || 0) * 0.12;
  ctx.scale(bloat, bloat);

  // 环绕的信号裂解体(替代苍蝇群)
  const drawOrbitFly = (fx, fy, dim) => {
    ctx.globalAlpha = dim ? 0.45 : 1;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.fillStyle = P.space.control;
    ctx.beginPath();
    ctx.moveTo(0, -6); ctx.lineTo(6, 0); ctx.lineTo(0, 6); ctx.lineTo(-6, 0); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = P.ink.strong; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = P.fault.red;
    ctx.fillRect(-1.5, -1.5, 3, 3);
    ctx.restore();
    ctx.globalAlpha = 1;
  };
  for (let i = 0; i < 6; i++) {
    const a = e.animT * 2.2 + i * TAU / 6;
    const rr = R * 1.3;
    if (Math.sin(a) <= 0) drawOrbitFly(Math.cos(a) * rr, Math.sin(a) * rr * 0.5, true);
  }
  ctx.globalAlpha = 1;

  // 主体: 三段履带底盘(替代肉囊)
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R, -R, R * 2, R * 2);
  ctx.lineWidth = 5; ctx.strokeStyle = P.ink.strong;
  ctx.strokeRect(-R, -R, R * 2, R * 2);
  // 黄黑警示条
  ctx.fillStyle = P.warning.yellow;
  for (let i = -3; i <= 3; i++) ctx.fillRect(i * R * 0.3 - R * 0.12, -R, R * 0.12, R * 2);
  // 三段履带(替代肉瘤)
  for (let i = -1; i <= 1; i++) {
    ctx.fillStyle = P.structure.hi;
    ctx.fillRect(i * R * 0.55 - R * 0.22, R * 0.55, R * 0.44, R * 0.35);
    ctx.fillStyle = P.ink.strong;
    for (let t = 0; t < 4; t++) ctx.fillRect(i * R * 0.55 - R * 0.2 + t * R * 0.1, R * 0.58, R * 0.06, R * 0.28);
  }
  // 顶部故障广播牌(替代大眼)
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.85, -R * 0.85, R * 1.7, R * 0.36);
  ctx.fillStyle = P.fault.red;
  ctx.shadowColor = P.fault.red; ctx.shadowBlur = 8;
  const blink = Math.sin(e.animT * 8) > 0;
  if (blink) ctx.fillRect(-R * 0.78, -R * 0.78, R * 1.56, R * 0.22);
  ctx.shadowBlur = 0;
  // 广播字幕(替代怒眉)
  ctx.fillStyle = P.text.alert;
  ctx.font = `bold ${Math.floor(R * 0.18)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('FAULT', 0, -R * 0.62);
  // 伸缩机械臂扫描屏(替代双眼, 非对称: 单臂+右侧状态灯矩阵)
  const look = norm(e.aimX || 0, e.aimY || 1);
  // 左: 单机械臂扫描屏
  ctx.fillStyle = P.ink.strong;
  ctx.fillRect(-R * 0.55 - 2, -R * 0.4, 4, R * 0.5);
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.55 - R * 0.2, R * 0.05, R * 0.4, R * 0.3);
  ctx.fillStyle = P.screen.teal;
  ctx.fillRect(-R * 0.55 - R * 0.16 + look.x * R * 0.06, R * 0.1, R * 0.32, R * 0.2);
  // 右: 状态灯矩阵 2x3(非眼, 仪表)
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const lx = R * 0.42 + col * R * 0.16;
      const ly = R * 0.05 + row * R * 0.15;
      const idx = row * 3 + col;
      const lit = ((Math.floor(e.animT * 5) + idx) % 4) === 0;
      ctx.fillStyle = P.ink.strong;
      ctx.fillRect(lx - R * 0.06, ly, R * 0.12, R * 0.1);
      ctx.fillStyle = lit ? P.fault.red : P.screen.tealDark;
      if (lit) { ctx.shadowColor = P.fault.red; ctx.shadowBlur = 6; }
      ctx.fillRect(lx - R * 0.04, ly + 2, R * 0.08, R * 0.06);
      ctx.shadowBlur = 0;
    }
  }
  // 故障喷口(替代下垂肉嘴): 召唤裂解体时的发光带
  const open = 0.2 + (e.mouth || 0) * 0.8;
  ctx.fillStyle = P.ink.strong;
  ctx.fillRect(-R * 0.34, R * 0.36, R * 0.68, R * 0.1 + R * 0.22 * open);
  if (open > 0.5) {
    ctx.fillStyle = P.fault.red;
    ctx.shadowColor = P.fault.red; ctx.shadowBlur = 10;
    ctx.fillRect(-R * 0.26, R * 0.4, R * 0.52, R * 0.05 + R * 0.18 * open);
    ctx.shadowBlur = 0;
  }
  ctx.restore();

  // flies in front of the sack, so the swarm wraps around him
  ctx.save();
  ctx.translate(e.x, e.y + fly);
  for (let i = 0; i < 6; i++) {
    const a = e.animT * 2.2 + i * TAU / 6;
    const rr = R * 1.3;
    if (Math.sin(a) > 0) drawOrbitFly(Math.cos(a) * rr, Math.sin(a) * rr * 0.5, false);
  }
  ctx.restore();
}

/* --- shared: 多节行李/拖车节段(替代肉虫; Larry/Chub/Scolex 共用) --- */
function drawWormBody(ctx, e, opt) {
  const P = METRO_PALETTE;
  const segs = e.segs || [];
  const n = segs.length;
  for (let i = n - 1; i >= 0; i--) {
    const s = segs[i];
    const k = 1 - i / (n + 1);
    const rr = opt.r * (opt.taper ? 0.45 + k * 0.55 : 0.86);
    ctx.save();
    ctx.translate(s.x, s.y);
    shadowUnder(ctx, 0, rr * 0.8, rr * 0.85, 0.3);
    if (opt.armour) {
      // Scolex: 钻探列车的金属装甲节
      ctx.fillStyle = i % 2 ? P.structure.hi : P.structure.mid;
      ctx.fillRect(-rr, -rr * 0.78, rr * 2, rr * 1.56);
      ctx.lineWidth = 3; ctx.strokeStyle = P.ink.strong;
      ctx.strokeRect(-rr, -rr * 0.78, rr * 2, rr * 1.56);
      // 警示带
      ctx.fillStyle = P.warning.black;
      ctx.fillRect(-rr, -rr * 0.2, rr * 2, 3);
      ctx.fillStyle = P.warning.yellow;
      for (let bx = -rr; bx < rr; bx += 5) ctx.fillRect(bx, -rr * 0.2, 2.5, 3);
      // 侧灯
      for (const sd of [-1, 1]) {
        ctx.fillStyle = P.warning.black;
        ctx.fillRect(sd * rr * 0.78 - 2, -1.5, 4, 8);
        ctx.fillStyle = P.screen.teal;
        ctx.fillRect(sd * rr * 0.78 - 1.4, -0.6, 2.8, 3);
      }
    } else {
      // Larry/Chub: 行李箱节段(替代肉节)
      ctx.fillStyle = P.space.equipment;
      ctx.fillRect(-rr, -rr * 0.78, rr * 2, rr * 1.56);
      ctx.lineWidth = 3; ctx.strokeStyle = P.ink.strong;
      ctx.strokeRect(-rr, -rr * 0.78, rr * 2, rr * 1.56);
      // 节段连接磁吸接口
      ctx.fillStyle = P.structure.hi;
      ctx.fillRect(-rr - 2, -rr * 0.3, 4, rr * 0.6);
      ctx.fillRect(rr - 2, -rr * 0.3, 4, rr * 0.6);
      // 编号/状态屏(替代斑点)
      ctx.fillStyle = P.warning.black;
      ctx.fillRect(-rr * 0.36, -rr * 0.22, rr * 0.72, rr * 0.36);
      ctx.fillStyle = opt.spotColor === 'rgba(150,60,50,0.4)' ? P.fault.red : P.screen.teal;
      ctx.fillRect(-rr * 0.3, -rr * 0.16, rr * 0.6, rr * 0.24);
      ctx.fillStyle = P.warning.black;
      ctx.fillRect(-rr * 0.3, -rr * 0.05, rr * 0.6, 1.5);
      // 角螺栓
      ctx.fillStyle = P.ink.strong;
      for (const bx of [-1, 1]) for (const by of [-1, 1]) ctx.fillRect(bx * rr * 0.82 - 1.5, by * rr * 0.6 - 1.5, 3, 3);
    }
    ctx.restore();
  }
  // 脆弱尾接口(替代发光肉尾): 闪烁故障灯
  if (opt.glowTail && n) {
    const s = segs[n - 1];
    const pulse = 0.5 + Math.sin(e.animT * 8) * 0.5;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.fillStyle = P.fault.red;
    ctx.shadowColor = P.fault.red; ctx.shadowBlur = 18;
    ctx.fillRect(-opt.r * 0.34, -opt.r * 0.34, opt.r * 0.68, opt.r * 0.68);
    ctx.shadowBlur = 0;
    ctx.fillStyle = `rgba(255,${90 + pulse * 90},80,${0.55 + pulse * 0.4})`;
    ctx.fillRect(-opt.r * 0.22, -opt.r * 0.22, opt.r * 0.44, opt.r * 0.44);
    ctx.fillStyle = P.warning.black;
    ctx.fillRect(-opt.r * 0.12, -1, opt.r * 0.24, 2);
    ctx.restore();
  }
}

/* --- Larry: 多节行李输送带寄生体(替代肉虫) --- */
function drawLarry(ctx, e) {
  const P = METRO_PALETTE;
  drawWormBody(ctx, e, { r: e.r, color: P.structure.mid, spots: true, spotColor: 'rgba(70,30,20,0.4)' });
  const R = e.r;
  shadowUnder(ctx, e.x, e.y + R * 0.85, R * 0.95, 0.36);
  ctx.save();
  ctx.translate(e.x, e.y);
  const look = norm(e.aimX || 0, e.aimY || 1);
  // 头节: 行李牵引车(替代肉头)
  ctx.fillStyle = P.structure.mid;
  ctx.fillRect(-R, -R * 0.78, R * 2, R * 1.56);
  ctx.lineWidth = 4; ctx.strokeStyle = P.ink.strong;
  ctx.strokeRect(-R, -R * 0.78, R * 2, R * 1.56);
  // 警示条
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R, -R * 0.62, R * 2, 4);
  ctx.fillStyle = P.warning.yellow;
  for (let bx = -R; bx < R; bx += 6) ctx.fillRect(bx, -R * 0.62, 3, 4);
  // 三联扫描屏(替代对称双眼, 非对称: 左大屏+右上小屏+右下编号牌)
  // 左: 大主扫描屏
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.85, -R * 0.4, R * 0.6, R * 0.42);
  ctx.fillStyle = P.screen.teal;
  ctx.fillRect(-R * 0.81 + look.x * R * 0.06, -R * 0.36, R * 0.5, R * 0.34);
  // 扫描横线
  ctx.fillStyle = P.ink.strong;
  const sy = -R * 0.36 + ((e.animT * 30) % (R * 0.34));
  ctx.fillRect(-R * 0.81, sy, R * 0.5, 1.5);
  // 右上: 小扫描屏
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(R * 0.32, -R * 0.4, R * 0.32, R * 0.2);
  ctx.fillStyle = P.fault.redDark;
  ctx.fillRect(R * 0.35, -R * 0.37, R * 0.26, R * 0.14);
  // 右下: 编号牌(非眼, 标签)
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(R * 0.32, -R * 0.12, R * 0.32, R * 0.18);
  ctx.fillStyle = P.text.secondary;
  ctx.font = `${Math.floor(R * 0.12)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText('L-07', R * 0.48, 0);
  // 磁吸牵引口(替代血嘴): 闪烁
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.3, R * 0.32, R * 0.6, R * 0.28 + Math.sin(e.animT * 6) * R * 0.05);
  ctx.fillStyle = P.fault.redDark;
  ctx.fillRect(-R * 0.24, R * 0.36, R * 0.48, R * 0.2);
  ctx.fillStyle = P.fault.red;
  ctx.shadowColor = P.fault.red; ctx.shadowBlur = 4;
  ctx.fillRect(-R * 0.16, R * 0.4, R * 0.32, R * 0.12);
  ctx.shadowBlur = 0;
  ctx.restore();
}

/* --- Chub: 失控行李拖车(替代肉虫; 楔形防撞梁) --- */
function drawChub(ctx, e) {
  const P = METRO_PALETTE;
  drawWormBody(ctx, e, { r: e.r, color: P.structure.mid, spots: true, spotColor: 'rgba(150,60,50,0.4)' });
  const R = e.r;
  const chomp = e.state === 'chargeUp' || e.state === 'charge';
  shadowUnder(ctx, e.x, e.y + R * 0.85, R, 0.4);
  ctx.save();
  ctx.translate(e.x, e.y);
  const look = norm(e.aimX || 0, e.aimY || 1);
  // 楔形防撞车头(替代肉头)
  ctx.fillStyle = P.warning.black;
  ctx.beginPath();
  ctx.moveTo(R, 0);
  ctx.lineTo(R * 0.4, -R * 0.78);
  ctx.lineTo(-R, -R * 0.7);
  ctx.lineTo(-R, R * 0.7);
  ctx.lineTo(R * 0.4, R * 0.78);
  ctx.closePath(); ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = P.ink.strong; ctx.stroke();
  // 黄黑警示楔
  ctx.fillStyle = P.warning.yellow;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.moveTo(R * (0.95 - i * 0.12), 0);
    ctx.lineTo(R * (0.4 - i * 0.06), -R * 0.7);
    ctx.lineTo(R * (0.28 - i * 0.06), -R * 0.6);
    ctx.lineTo(R * (0.83 - i * 0.12), 0);
    ctx.closePath(); ctx.fill();
  }
  // 车头灯(替代肉眼): 蓄力变红
  for (const sd of [-1, 1]) {
    ctx.fillStyle = P.warning.black;
    ctx.fillRect(sd * R * 0.5 - R * 0.13, -R * 0.3, R * 0.26, R * 0.22);
    ctx.fillStyle = chomp ? P.fault.red : P.warning.yellow;
    if (chomp) { ctx.shadowColor = P.fault.red; ctx.shadowBlur = 8; }
    ctx.fillRect(sd * R * 0.5 - R * 0.1, -R * 0.27, R * 0.2, R * 0.16);
    ctx.shadowBlur = 0;
  }
  // 车钩口(替代血牙嘴)
  const open = chomp ? R * 0.3 : R * 0.12;
  ctx.fillStyle = P.ink.strong;
  ctx.fillRect(-R * 0.4, -open, R * 0.3, open * 2);
  ctx.fillStyle = P.fault.redDark;
  ctx.fillRect(-R * 0.36, -open + 3, R * 0.22, open * 2 - 6);
  ctx.restore();
}

/* --- Gurdy: 固定式旋转护罩检修炮塔(替代肉瘤墙) --- */
function drawGurdy(ctx, e) {
  const P = METRO_PALETTE;
  const R = e.r;
  shadowUnder(ctx, e.x, e.y + R * 0.8, R * 1.05, 0.4);
  ctx.save();
  ctx.translate(e.x, e.y);
  const breathe = 1 + Math.sin(e.animT * 2.2) * 0.03;
  ctx.scale(breathe, 2 - breathe);
  // 主体: 圆形基座(替代肉墙)
  ctx.fillStyle = P.structure.mid;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = P.ink.strong; ctx.stroke();
  // 旋转外圈护罩(替代肉瘤)
  const rr = makeRng(0x6d51);
  ctx.save();
  ctx.rotate(e.animT * 0.6);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    const bx = Math.cos(a) * R * 0.7, by = Math.sin(a) * R * 0.7;
    ctx.save(); ctx.translate(bx, by); ctx.rotate(a);
    ctx.fillStyle = i % 2 ? P.structure.hi : P.space.equipment;
    ctx.fillRect(-R * 0.12, -R * 0.1, R * 0.24, R * 0.2);
    ctx.strokeStyle = P.ink.strong; ctx.lineWidth = 1.6;
    ctx.strokeRect(-R * 0.12, -R * 0.1, R * 0.24, R * 0.2);
    // 状态灯
    ctx.fillStyle = rr.chance(0.35) ? P.fault.red : P.screen.teal;
    ctx.fillRect(-1.5, -1.5, 3, 3);
    ctx.restore();
  }
  ctx.restore();
  // 中央多孔喷口(替代脸)
  ctx.fillStyle = P.warning.black;
  ctx.beginPath(); ctx.arc(0, 0, R * 0.5, 0, TAU); ctx.fill();
  ctx.strokeStyle = P.ink.strong; ctx.lineWidth = 2.5; ctx.stroke();
  // 多孔炮口(替代眼嘴)
  const nozzles = [[0, -R * 0.28], [-R * 0.26, -R * 0.1], [R * 0.26, -R * 0.1],
                   [-R * 0.26, R * 0.14], [R * 0.26, R * 0.14], [0, R * 0.3]];
  for (const nz of nozzles) {
    ctx.fillStyle = P.ink.strong;
    ctx.fillRect(nz[0] - R * 0.07, nz[1] - R * 0.06, R * 0.14, R * 0.12);
    const lit = e.tell > 0 && (Math.sin(e.animT * 12 + nz[0]) > 0);
    ctx.fillStyle = lit ? P.fault.red : P.fault.redDark;
    if (lit) { ctx.shadowColor = P.fault.red; ctx.shadowBlur = 6; }
    ctx.fillRect(nz[0] - R * 0.05, nz[1] - R * 0.04, R * 0.1, R * 0.08);
    ctx.shadowBlur = 0;
  }
  // 中央蓄能灯(替代蓄力红光)
  if (e.tell > 0) {
    ctx.fillStyle = `rgba(224,74,74,${0.4 + Math.sin(e.animT * 24) * 0.35})`;
    ctx.shadowColor = P.fault.red; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(0, 0, R * 0.16, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

/* --- Monstro II: 重型维护压力机(替代灰肉怪; 双层机架+泄压阀) --- */
function drawMonstroII(ctx, e) {
  const P = METRO_PALETTE;
  const air = e.airH || 0;
  const sq = e.squash || 1;
  const R = e.r;
  shadowUnder(ctx, e.x, e.y + R * 0.8, R * (1 - air * 0.0022) * 0.95, 0.42);
  ctx.save();
  ctx.translate(e.x, e.y - air);
  ctx.scale(sq, 2 - sq);
  // 双层悬挂机架(替代灰肉头)
  ctx.fillStyle = P.structure.mid;
  ctx.fillRect(-R, -R, R * 2, R * 2);
  ctx.lineWidth = 5; ctx.strokeStyle = P.ink.strong;
  ctx.strokeRect(-R, -R, R * 2, R * 2);
  // 上层机架分隔
  ctx.fillStyle = P.space.equipment;
  ctx.fillRect(-R * 0.9, -R * 0.9, R * 1.8, R * 0.5);
  ctx.strokeRect(-R * 0.9, -R * 0.9, R * 1.8, R * 0.5);
  // 焊接缝(替代缝合疤)
  ctx.strokeStyle = P.ink.soft; ctx.lineWidth = 1.6;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.moveTo(i * R * 0.24, -R * 0.9); ctx.lineTo(i * R * 0.24, -R * 0.4);
    ctx.stroke();
  }
  // 四个泄压阀(替代双眼)
  const look = norm(e.aimX || 0, e.aimY || 1);
  for (const vx of [-1, 1]) for (const vy of [-1, 1]) {
    ctx.fillStyle = P.ink.strong;
    ctx.beginPath(); ctx.arc(vx * R * 0.5, vy * R * 0.45, R * 0.2, 0, TAU); ctx.fill();
    ctx.fillStyle = P.fault.redDark;
    ctx.beginPath(); ctx.arc(vx * R * 0.5, vy * R * 0.45, R * 0.14, 0, TAU); ctx.fill();
    ctx.fillStyle = P.fault.red;
    ctx.shadowColor = P.fault.red; ctx.shadowBlur = 4;
    ctx.beginPath(); ctx.arc(vx * R * 0.5 + look.x * R * 0.05, vy * R * 0.45 + look.y * R * 0.05, R * 0.08, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
  }
  // 中央压力口(替代血嘴+牙)
  const open = 0.14 + (e.mouth || 0) * 0.36;
  ctx.fillStyle = P.ink.strong;
  ctx.fillRect(-R * 0.46, R * 0.18 - R * open, R * 0.92, R * open * 2);
  // 压力齿(机械卡爪)
  ctx.fillStyle = P.structure.hi;
  for (let i = -3; i <= 3; i++) {
    ctx.fillRect(i * R * 0.26 - R * 0.05, R * 0.18 - R * open - 3, R * 0.1, 4);
    ctx.fillRect(i * R * 0.26 - R * 0.05, R * 0.18 + R * open - 1, R * 0.1, 4);
  }
  // brim 蓄力: 红色过载
  if (e.state === 'brimCharge' || e.state === 'brim') {
    const k = e.state === 'brim' ? 1 : 1 - (e.st || 0) / 0.9;
    ctx.fillStyle = P.fault.red;
    ctx.shadowColor = P.fault.red; ctx.shadowBlur = 22 * k;
    ctx.beginPath(); ctx.arc(0, R * 0.18, R * 0.28 * k + 3, 0, TAU); ctx.fill();
    ctx.shadowBlur = 0;
    // 红色网格锁定(§3)
    ctx.strokeStyle = `rgba(224,74,74,${0.6 * k})`;
    ctx.lineWidth = 1.4; ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.arc(0, R * 0.18, R * 0.7, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

/* --- Mom: 车门网络异常(替代肉腿踩踏; 多尺寸车门框) --- */
function drawMom(ctx, e) {
  const P = METRO_PALETTE;
  // Cap how far up the door is *drawn* so it never disappears into the top
  // wall — you have to be able to see what is about to land on you.
  const air = Math.min(e.airH || 0, Math.max(60, e.y - IN_Y0 - 30));
  const R = e.r;
  // 扫描定位影(替代肉腿阴影): 黄黑锁定框
  const sh = R * (1.05 - air * 0.0016);
  ctx.strokeStyle = P.fault.red;
  ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
  ctx.strokeRect(e.x - sh, e.y + R * 0.1 - sh * 0.42, sh * 2, sh * 0.84);
  ctx.setLineDash([]);
  ctx.fillStyle = `rgba(224,74,74,${0.18 + (1 - Math.min(1, air / 300)) * 0.3})`;
  ctx.fillRect(e.x - sh, e.y + R * 0.1 - sh * 0.42, sh * 2, sh * 0.84);

  ctx.save();
  ctx.translate(e.x, e.y - air);
  // 升降液压柱(替代肉腿)
  ctx.fillStyle = P.structure.hi;
  ctx.fillRect(-R * 0.32, -R * 8, R * 0.64, R * 8);
  ctx.fillStyle = P.ink.strong;
  for (let i = 0; i < 8; i++) ctx.fillRect(-R * 0.34, -R * (i + 1) + 2, R * 0.68, 3);
  // 车门框主体(替代肉脚)
  ctx.save();
  ctx.translate(0, R * 0.1);
  // 多尺寸叠加门框(§3)
  for (let fi = 0; fi < 3; fi++) {
    const k = 1 - fi * 0.18;
    ctx.fillStyle = fi === 0 ? P.warning.black : P.structure.mid;
    ctx.beginPath();
    ctx.moveTo(-R * 0.78 * k, -R * 0.34 * k);
    ctx.quadraticCurveTo(-R * 0.98 * k, R * 0.16 * k, -R * 0.42 * k, R * 0.72 * k);
    ctx.quadraticCurveTo(0, R * 1.02 * k, R * 0.42 * k, R * 0.72 * k);
    ctx.quadraticCurveTo(R * 0.98 * k, R * 0.16 * k, R * 0.78 * k, -R * 0.34 * k);
    ctx.quadraticCurveTo(0, -R * 0.72 * k, -R * 0.78 * k, -R * 0.34 * k);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = P.ink.strong; ctx.lineWidth = 3; ctx.stroke();
  }
  // 门内青绿噪点(替代脚背): 扫描线
  ctx.fillStyle = P.screen.tealDark;
  ctx.beginPath();
  ctx.moveTo(-R * 0.62, -R * 0.18);
  ctx.quadraticCurveTo(-R * 0.82, R * 0.16, -R * 0.32, R * 0.6);
  ctx.quadraticCurveTo(0, R * 0.86, R * 0.32, R * 0.6);
  ctx.quadraticCurveTo(R * 0.82, R * 0.16, R * 0.62, -R * 0.18);
  ctx.quadraticCurveTo(0, -R * 0.5, -R * 0.62, -R * 0.18);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = P.screen.teal; ctx.lineWidth = 1.4;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(-R * 0.55, i * R * 0.16); ctx.lineTo(R * 0.55, i * R * 0.16);
    ctx.stroke();
  }
  // 警示门梁(替代脚趾带)
  ctx.fillStyle = P.warning.yellow;
  ctx.fillRect(-R * 0.72, -R * 0.42, R * 1.44, R * 0.1);
  ctx.fillStyle = P.warning.black;
  for (let bx = -R * 0.72; bx < R * 0.72; bx += 8) ctx.fillRect(bx, -R * 0.42, 4, R * 0.1);
  ctx.restore();
  ctx.restore();

  // 门内多点扫描传感器阵列(替代门后肉眼/窥视眼)
  // 横向排开的多个矩形扫描节点, 整组按顺序点亮, 无中央追踪瞳孔
  if (e.eye) {
    ctx.save();
    ctx.translate(e.eye.x, e.eye.y);
    const alert = (e.aimX || e.aimY) ? 1 : 0;
    // 传感器支架
    ctx.fillStyle = P.warning.black;
    ctx.fillRect(-32, -8, 64, 16);
    ctx.strokeStyle = P.fault.red; ctx.lineWidth = 2; ctx.strokeRect(-32, -8, 64, 16);
    // 警示带
    ctx.fillStyle = P.warning.yellow;
    for (let bx = -30; bx < 30; bx += 6) ctx.fillRect(bx, -8, 3, 2);
    // 四路扫描节点(依次脉冲, 替代单个瞳孔)
    const nodes = 4;
    for (let i = 0; i < nodes; i++) {
      const nx = -24 + i * 16;
      const active = ((Math.floor(e.animT * 3) + i) % nodes) === 0;
      ctx.fillStyle = P.ink.strong;
      ctx.fillRect(nx - 5, -4, 10, 8);
      ctx.fillStyle = active ? P.fault.red : P.screen.tealDark;
      if (active) { ctx.shadowColor = P.fault.red; ctx.shadowBlur = 8; }
      ctx.fillRect(nx - 3, -2, 6, 4);
      ctx.shadowBlur = 0;
      if (alert && active) {
        ctx.fillStyle = P.fault.red;
        ctx.fillRect(nx - 1, -6, 2, 12);
      }
    }
    // 顶部状态读数(非眼部, 仪表文字)
    ctx.fillStyle = P.text.secondary;
    ctx.font = '7px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SCAN', 0, -12);
    ctx.restore();
  }
}

/* --- Scolex: 钻探列车(替代肉虫; 钻头车头, 仅尾接口可击毁) --- */
function drawScolex(ctx, e) {
  const P = METRO_PALETTE;
  if (e.buried) {
    // 地下位移的信号回声(替代翻土堆)
    ctx.save();
    ctx.globalAlpha = 0.7;
    ctx.strokeStyle = P.fault.red; ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    blob(ctx, e.x, e.y, e.r * 0.9, e.animT * 3, 9, 0.3); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = `rgba(224,74,74,${0.25 + Math.sin(e.animT * 6) * 0.15})`;
    blob(ctx, e.x, e.y, e.r * 0.9, e.animT * 3, 9, 0.3); ctx.fill();
    ctx.restore();
    return;
  }
  drawWormBody(ctx, e, { r: e.r, armour: true, glowTail: true });
  const R = e.r;
  shadowUnder(ctx, e.x, e.y + R * 0.8, R * 0.9, 0.36);
  ctx.save();
  ctx.translate(e.x, e.y);
  const ang = Math.atan2(e.vy || 0, e.vx || 1);
  ctx.rotate(ang);
  // 钻头车头(替代肉头)
  ctx.fillStyle = P.structure.hi;
  ctx.beginPath();
  ctx.moveTo(R * 1.15, 0);
  ctx.quadraticCurveTo(R * 0.3, -R * 0.95, -R * 0.7, -R * 0.7);
  ctx.lineTo(-R * 0.7, R * 0.7);
  ctx.quadraticCurveTo(R * 0.3, R * 0.95, R * 1.15, 0);
  ctx.closePath();
  ctx.lineWidth = 4.4; ctx.strokeStyle = P.ink.strong;
  ctx.fill(); ctx.stroke();
  // 钻头纹(替代钻头槽)
  ctx.strokeStyle = P.ink.strong; ctx.lineWidth = 2.4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo(R * (0.9 - i * 0.35), -R * (0.3 + i * 0.16));
    ctx.lineTo(R * (0.9 - i * 0.35), R * (0.3 + i * 0.16));
    ctx.stroke();
  }
  // 警示边
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.7, -R * 0.16, R * 0.3, R * 0.32);
  ctx.fillStyle = P.warning.yellow;
  for (let by = -R * 0.16; by < R * 0.16; by += 4) ctx.fillRect(-R * 0.7, by, R * 0.3, 2);
  // 故障扫描眼(替代肉眼)
  ctx.fillStyle = P.fault.red;
  ctx.shadowColor = P.fault.red; ctx.shadowBlur = 8;
  ctx.fillRect(-R * 0.34, -R * 0.1, R * 0.18, R * 0.2);
  ctx.shadowBlur = 0;
  ctx.restore();
}

/* --- MomsHeart: 控制中心脉冲电源模块(替代肉心; 四向散热+波形屏) --- */
function drawMomsHeart(ctx, e) {
  const P = METRO_PALETTE;
  const R = e.r;
  const beat = 1 + Math.sin(e.animT * (e.rage ? 7 : 4.4)) * 0.06;
  ctx.save();
  ctx.translate(e.x, e.y);
  // 悬挂电缆束(替代动脉)
  ctx.strokeStyle = P.structure.hi; ctx.lineWidth = R * 0.22; ctx.lineCap = 'round';
  for (const sd of [-1, 0, 1]) {
    ctx.beginPath();
    ctx.moveTo(sd * R * 0.4, -R * 0.6);
    ctx.quadraticCurveTo(sd * R * 0.8, -R * 1.6, sd * R * 0.5, -R * 3);
    ctx.stroke();
  }
  ctx.scale(beat, beat);
  // 主体: 电源模块(替代肉心)
  ctx.fillStyle = P.structure.mid;
  ctx.fillRect(-R, -R * 0.85, R * 2, R * 1.85);
  ctx.lineWidth = 5; ctx.strokeStyle = P.ink.strong;
  ctx.strokeRect(-R, -R * 0.85, R * 2, R * 1.85);
  // 四向散热片(替代血管)
  ctx.fillStyle = P.structure.hi;
  for (const sd of [-1, 1]) {
    ctx.fillRect(sd * R * 1.05, -R * 0.5, R * 0.18, R * 1.2);
  }
  ctx.fillRect(-R * 0.8, -R * 1.05, R * 1.6, R * 0.18);
  ctx.fillRect(-R * 0.8, R * 0.9, R * 1.6, R * 0.18);
  // 警示带
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.9, -R * 0.7, R * 1.8, 5);
  ctx.fillStyle = P.warning.yellow;
  for (let bx = -R * 0.9; bx < R * 0.9; bx += 7) ctx.fillRect(bx, -R * 0.7, 3.5, 5);
  // 中央跳动波形屏(替代肉眼)
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.7, -R * 0.4, R * 1.4, R * 0.8);
  ctx.fillStyle = e.rage ? P.fault.red : P.screen.teal;
  if (e.rage) { ctx.shadowColor = P.fault.red; ctx.shadowBlur = 10; }
  // 跳动波形(随危险等级振幅)
  const amp = (e.rage ? 0.3 : 0.15) * R * beat;
  ctx.beginPath();
  ctx.moveTo(-R * 0.6, 0);
  for (let x = -R * 0.6; x <= R * 0.6; x += 4) {
    const phase = (x / R) * 6 + e.animT * (e.rage ? 8 : 4);
    const y = Math.sin(phase) * amp - Math.abs(Math.sin(phase * 0.5)) * amp * 0.6;
    ctx.lineTo(x, y);
  }
  ctx.lineWidth = 2.4; ctx.strokeStyle = e.rage ? P.fault.red : P.screen.teal; ctx.stroke();
  ctx.shadowBlur = 0;
  // 状态文字
  ctx.fillStyle = P.text.secondary;
  ctx.font = `${Math.floor(R * 0.14)}px ui-monospace, monospace`;
  ctx.textAlign = 'center';
  ctx.fillText(e.rage ? 'OVERLOAD' : 'PULSE', 0, R * 0.62);
  ctx.restore();
}

/* --- Hush: 广播回声投影(替代灰胚胎; 多层扬声器+错位字幕) --- */
function drawHush(ctx, e) {
  const P = METRO_PALETTE;
  const R = e.r;
  const drift = Math.sin(e.animT * 1.6) * 4;
  shadowUnder(ctx, e.x, e.y + R * 0.95, R * 1.05, 0.3);
  ctx.save();
  ctx.translate(e.x, e.y + drift);
  // 冷光晕(原作保留, 改青绿)
  const gg = ctx.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 1.7);
  gg.addColorStop(0, 'rgba(67,214,197,0.22)');
  gg.addColorStop(1, 'rgba(67,214,197,0)');
  ctx.fillStyle = gg;
  ctx.beginPath(); ctx.arc(0, 0, R * 1.7, 0, TAU); ctx.fill();

  // —— 广播回声投影: 垂直堆叠的水平扬声器格栅阵列(替代颅骨/肉胚)
  // 非对称: 上窄下宽的梯形投影柱, 整体左偏移
  const skew = Math.sin(e.animT * 1.2) * R * 0.06;
  ctx.save();
  ctx.translate(skew, 0);
  // 投影柱外壳(深蓝灰)
  ctx.fillStyle = P.space.equipment;
  ctx.beginPath();
  ctx.moveTo(-R * 0.7, -R * 1.05);
  ctx.lineTo(R * 0.78, -R * 1.0);
  ctx.lineTo(R * 0.96, R * 1.0);
  ctx.lineTo(-R * 0.88, R * 1.05);
  ctx.closePath();
  ctx.lineWidth = 5; ctx.strokeStyle = P.ink.strong;
  ctx.fill(); ctx.stroke();
  // 警示边框(仅顶部)
  ctx.fillStyle = P.warning.black;
  ctx.fillRect(-R * 0.74, -R * 1.08, R * 1.52, R * 0.1);
  ctx.fillStyle = P.warning.yellow;
  for (let bx = -R * 0.74; bx < R * 0.74; bx += 7) ctx.fillRect(bx, -R * 1.08, 3.5, R * 0.1);
  // 水平扬声器格栅条(5 条, 每条非对称错位)
  const rows = 5;
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1);
    const cy = -R * 0.85 + t * R * 1.7;
    const halfW = R * (0.6 + t * 0.28);
    const off = Math.sin(e.animT * 2.4 + i * 1.3) * R * 0.05;
    // 暗腔背景
    ctx.fillStyle = P.ink.strong;
    ctx.fillRect(-halfW + off, cy - R * 0.12, halfW * 2, R * 0.24);
    // 喇叭锥齿(每条数量不同 → 非对称阵列, 非眼/口)
    const teeth = 6 + i;
    ctx.fillStyle = P.structure.mid;
    for (let k = 0; k < teeth; k++) {
      const tx = -halfW + off + (k + 0.5) * (halfW * 2 / teeth);
      ctx.fillRect(tx - 2, cy - R * 0.09, 4, R * 0.18);
    }
    // 振膜辉光(呼吸, 但不构成"瞳孔")
    const pulse = 0.4 + Math.sin(e.animT * 3 + i * 0.9) * 0.35;
    ctx.globalAlpha = pulse * 0.7;
    ctx.fillStyle = (e.mouth || 0) > 0.5 ? P.fault.red : P.screen.teal;
    ctx.fillRect(-halfW + off + 3, cy - 1.5, halfW * 2 - 6, 3);
    ctx.globalAlpha = 1;
  }
  ctx.restore();

  // —— 顶部偏置发射节点(替代"额头第三眼"): 单个左上故障灯, 非对称
  ctx.fillStyle = P.fault.red;
  ctx.shadowColor = P.fault.red; ctx.shadowBlur = 14;
  ctx.fillRect(-R * 0.6, -R * 1.18, R * 0.18, R * 0.12);
  ctx.shadowBlur = 0;

  // —— 非对称扇形扫描波束(从左上发射节点向右下扫, 替代对称双眼视野)
  const sweep = (Math.sin(e.animT * 1.4) + 1) * 0.5; // 0..1
  ctx.save();
  ctx.translate(-R * 0.51, -R * 1.12);
  ctx.rotate(-0.5 + sweep * 1.1);
  ctx.globalAlpha = 0.32;
  const beam = ctx.createLinearGradient(0, 0, R * 2.4, 0);
  beam.addColorStop(0, 'rgba(67,214,197,0.55)');
  beam.addColorStop(1, 'rgba(67,214,197,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(R * 2.4, -R * 0.5);
  ctx.lineTo(R * 2.4, R * 0.5);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.restore();

  // —— 错位字幕层级(替代下垂嘴/口): 多点散落字符块, 非中央口
  ctx.font = `bold ${Math.floor(R * 0.14)}px ui-monospace, monospace`;
  const glyphs = ['SIG', 'LOST', '07', 'ERR', '--'];
  const slots = [
    { x: -R * 0.5, y: R * 1.32, a: 0.7 },
    { x: R * 0.55, y: R * 0.2, a: 0.55 },
    { x: R * 0.35, y: -R * 1.32, a: 0.5 },
    { x: -R * 0.78, y: -R * 0.1, a: 0.45 },
    { x: R * 0.05, y: R * 0.78, a: 0.6 },
  ];
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    // 用 animT 做确定性切换, 不引入 Math.random
    const ch = glyphs[(i + (Math.sin(e.animT * 2 + i) > 0 ? 0 : 1)) % glyphs.length];
    const jit = Math.sin(e.animT * 9 + i * 2.1) * R * 0.03;
    ctx.globalAlpha = s.a * (0.6 + Math.sin(e.animT * 4 + i) * 0.3);
    ctx.fillStyle = i % 2 ? P.text.alert : P.screen.teal;
    ctx.textAlign = 'center';
    ctx.fillText(ch, s.x + jit, s.y);
  }
  ctx.globalAlpha = 1;

  // —— 信号撕裂条(屏幕级故障, 替代流泪线): 水平错位条带, 非垂直泪痕
  const tear = Math.abs(Math.sin(e.animT * 0.7));
  if (tear > 0.4) {
    ctx.globalAlpha = (tear - 0.4) * 1.6;
    ctx.fillStyle = P.fault.red;
    const ty = -R * 0.3 + Math.sin(e.animT * 1.1) * R * 0.6;
    ctx.fillRect(-R * 0.9, ty, R * 1.8, 3);
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}

/* --- drawSatan: 末班主机(内部函数名沿用) — 三相 escalating 末班核心 --- */
function drawSatan(ctx, e) {
  const R = e.r;
  const air = e.airH || 0;
  if (air > 4) {
    ctx.fillStyle = `rgba(0,0,0,${0.2 + (1 - Math.min(1, air / 320)) * 0.34})`;
    oval(ctx, e.x, e.y + R * 0.6, R * 0.9, R * 0.36); ctx.fill();
  } else {
    shadowUnder(ctx, e.x, e.y + R * 0.85, R, 0.42);
  }
  ctx.save();
  ctx.translate(e.x, e.y - air);
  // hooved legs
  for (const sd of [-1, 1]) {
    ctx.save();
    ctx.translate(sd * R * 0.42, R * 0.7);
    ctx.strokeStyle = '#2e2320'; ctx.lineWidth = R * 0.2; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sd * R * 0.2, R * 0.3, sd * R * 0.05, R * 0.6); ctx.stroke();
    ctx.fillStyle = '#141010';
    oval(ctx, sd * R * 0.05, R * 0.66, R * 0.15, R * 0.1); ctx.fill();
    ctx.restore();
  }
  // torso
  blob(ctx, 0, 0, R * 0.92, 1.4, 12, 0.12);
  inkFill(ctx, '#5b4038', 5);
  sheen(ctx, 0, -R * 0.25, R * 0.9, R * 0.9, 0.22);
  // ribs / pecs
  ctx.strokeStyle = 'rgba(20,10,8,0.5)'; ctx.lineWidth = 3;
  for (const sd of [-1, 1]) {
    ctx.beginPath();
    ctx.arc(sd * R * 0.3, -R * 0.15, R * 0.28, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }
  // arms held wide; palms glow when he is about to fire
  for (const sd of [-1, 1]) {
    ctx.save();
    ctx.translate(sd * R * 0.78, -R * 0.28);
    ctx.rotate(sd * 0.55);
    // upper arm
    ctx.strokeStyle = '#4e3630'; ctx.lineWidth = R * 0.26; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sd * R * 0.22, R * 0.55); ctx.stroke();
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = R * 0.3;
    ctx.globalCompositeOperation = 'destination-over';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sd * R * 0.22, R * 0.55); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    // claw
    ctx.translate(sd * R * 0.24, R * 0.6);
    oval(ctx, 0, 0, R * 0.2, R * 0.22);
    inkFill(ctx, '#59402f', 3.6);
    ctx.strokeStyle = '#d8cdb4'; ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * R * 0.1, R * 0.14);
      ctx.lineTo(i * R * 0.13, R * 0.3);
      ctx.stroke();
    }
    if (e.tell > 0) {
      ctx.fillStyle = `rgba(255,70,50,${0.4 + Math.sin(e.animT * 22) * 0.35})`;
      ctx.shadowColor = '#ff3020'; ctx.shadowBlur = 18;
      oval(ctx, 0, 0, R * 0.15, R * 0.15); ctx.fill();
      ctx.shadowBlur = 0;
    }
    ctx.restore();
  }
  // goat head
  ctx.save();
  ctx.translate(0, -R * 0.82);
  const look = norm(e.aimX || 0, e.aimY || 1);
  // big curled horns, behind the skull
  for (const sd of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(sd * R * 0.26, -R * 0.16);
    ctx.quadraticCurveTo(sd * R * 1.25, -R * 0.95, sd * R * 1.05, -R * 0.05);
    ctx.quadraticCurveTo(sd * R * 0.95, -R * 0.44, sd * R * 0.7, -R * 0.32);
    ctx.quadraticCurveTo(sd * R * 0.82, -R * 0.14, sd * R * 0.2, -R * 0.02);
    ctx.closePath();
    inkFill(ctx, '#d8cdb4', 3.6);
    ctx.strokeStyle = 'rgba(90,70,50,0.4)'; ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i++) {
      ctx.beginPath();
      ctx.moveTo(sd * R * (0.3 + i * 0.2), -R * (0.1 + i * 0.14));
      ctx.lineTo(sd * R * (0.42 + i * 0.2), -R * (0.02 + i * 0.1));
      ctx.stroke();
    }
  }
  // skull + snout
  blob(ctx, 0, 0, R * 0.42, 2.1, 10, 0.1);
  inkFill(ctx, '#6a4c40', 4);
  oval(ctx, 0, R * 0.3, R * 0.24, R * 0.2);
  inkFill(ctx, '#7d5b4a', 3.4);
  ctx.fillStyle = OUTLINE;
  for (const sd of [-1, 1]) { oval(ctx, sd * R * 0.09, R * 0.28, R * 0.04, R * 0.05); ctx.fill(); }
  // glowing slit eyes
  ctx.fillStyle = `rgba(255,${60 + Math.sin(e.animT * 3) * 40},40,0.95)`;
  ctx.shadowColor = '#ff4020'; ctx.shadowBlur = 12;
  for (const sd of [-1, 1]) {
    ctx.save();
    ctx.translate(sd * R * 0.18 + look.x * R * 0.03, -R * 0.08 + look.y * R * 0.03);
    ctx.rotate(sd * 0.35);
    ctx.fillRect(-R * 0.1, -R * 0.04, R * 0.2, R * 0.08);
    ctx.restore();
  }
  ctx.shadowBlur = 0;
  ctx.restore();
  ctx.restore();
}

/* --- shared silhouette for the two final bosses (信号源 / 末班幽灵); 内部 draw
       函数名 drawIsaacLike/drawIsaacBoss/drawBlueBaby 沿用, 仅作兼容键 --- */
function drawIsaacLike(ctx, e, col) {
  const R = e.r;
  shadowUnder(ctx, e.x, e.y + R * 0.9, R * 0.85, 0.36);
  ctx.save();
  ctx.translate(e.x, e.y - (e.airH || 0));
  // angel wings in the final phase
  if (e.winged) {
    for (const sd of [-1, 1]) {
      ctx.save();
      ctx.translate(sd * R * 0.6, -R * 0.1);
      const flap = Math.sin(e.animT * 5) * 0.25;
      ctx.rotate(sd * (0.3 + flap));
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(sd * R * (0.6 + i * 0.16), -R * (0.5 - i * 0.18), sd * R * (0.5 + i * 0.2), R * (0.1 + i * 0.16));
        ctx.quadraticCurveTo(sd * R * 0.35, R * 0.05, 0, 0);
        ctx.closePath();
        inkFill(ctx, i % 2 ? col.wingA : col.wingB, 2.6);
      }
      ctx.restore();
    }
  }
  // small body, kept low enough that the head does not swallow it
  for (const sd of [-1, 1]) {
    oval(ctx, sd * R * 0.3, R * 1.14, R * 0.12, R * 0.18);
    inkFill(ctx, col.legs || col.skin, 3);
  }
  oval(ctx, 0, R * 0.92, R * 0.36, R * 0.3);
  inkFill(ctx, col.skin, 4);
  for (const sd of [-1, 1]) {
    oval(ctx, sd * R * 0.5, R * 0.9, R * 0.13, R * 0.21);
    inkFill(ctx, col.skin, 3);
  }
  // the enormous head
  oval(ctx, 0, 0, R * 0.78, R * 0.76);
  inkFill(ctx, col.skin, 5);
  sheen(ctx, 0, -R * 0.2, R * 0.8, R * 0.78, 0.3);
  const look = norm(e.aimX || 0, e.aimY || 1);
  if (col.stitched) {
    // ??? has his eyes sewn shut
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (const sd of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(sd * R * 0.34 - R * 0.16, -R * 0.06);
      ctx.lineTo(sd * R * 0.34 + R * 0.16, -R * 0.06);
      ctx.stroke();
      for (let i = -1; i <= 1; i++) {
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(sd * R * 0.34 + i * R * 0.11, -R * 0.13);
        ctx.lineTo(sd * R * 0.34 + i * R * 0.11, R * 0.01);
        ctx.stroke();
      }
      ctx.lineWidth = 4;
    }
  } else {
    for (const sd of [-1, 1]) {
      oval(ctx, sd * R * 0.32, -R * 0.06, R * 0.15, R * 0.18);
      inkFill(ctx, '#f7f0e2', 3.2);
      oval(ctx, sd * R * 0.32 + look.x * R * 0.05, -R * 0.06 + look.y * R * 0.06, R * 0.07, R * 0.08);
      inkFill(ctx, col.iris, 0);
    }
  }
  // permanent tears
  ctx.fillStyle = col.tear;
  for (const sd of [-1, 1]) {
    const tl = R * (0.1 + Math.sin(e.animT * 2.4 + sd) * 0.03);
    oval(ctx, sd * R * 0.32, R * 0.2, R * 0.05, tl); ctx.fill();
  }
  // downturned mouth
  ctx.strokeStyle = OUTLINE; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-R * 0.18, R * 0.42);
  ctx.quadraticCurveTo(0, R * 0.34 + (e.mouth || 0) * R * 0.22, R * 0.18, R * 0.42);
  ctx.stroke();
  // halo
  if (col.halo) {
    ctx.strokeStyle = `rgba(255,232,150,${0.7 + Math.sin(e.animT * 3) * 0.2})`;
    ctx.lineWidth = 5;
    ctx.shadowColor = '#ffe98a'; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.ellipse(0, -R * 1.05, R * 0.45, R * 0.16, 0, 0, TAU); ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

function drawIsaacBoss(ctx, e) {
  drawIsaacLike(ctx, e, {
    skin: '#f0dcbe', iris: '#3d6f9e', tear: 'rgba(160,205,235,0.85)',
    wingA: '#fdf7e6', wingB: '#ddd2ba', halo: true,
  });
}

function drawBlueBaby(ctx, e) {
  drawIsaacLike(ctx, e, {
    skin: '#93a8bd', iris: '#0e1418', tear: 'rgba(90,120,150,0.9)',
    wingA: '#c9d8e6', wingB: '#8fa3b8', stitched: true, halo: false,
  });
  // sickly aura, so 末班幽灵 never reads as a plain recolor of 信号源
  ctx.save();
  const g = ctx.createRadialGradient(e.x, e.y, e.r * 0.6, e.x, e.y, e.r * 1.6);
  g.addColorStop(0, 'rgba(80,150,190,0.16)');
  g.addColorStop(1, 'rgba(80,150,190,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.6, 0, TAU); ctx.fill();
  ctx.restore();
}

/* ==========================================================================
   PROJECTILES
   ========================================================================== */
function drawTear(ctx, t) {
  // METRO-013: 玩家射弹从原作 teardrop 改为机械信号弹(矩形弹体+青绿发光核心+尾迹)
  const r = t.r;
  const P = METRO_PALETTE;
  ctx.save();
  ctx.translate(t.x, t.y - (t.h || 0));
  // 地面投影(保留飞行感)
  if (t.h) {
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    oval(ctx, 0, t.h, r * 0.8, r * 0.35); ctx.fill();
  }
  const ang = Math.atan2(t.vy, t.vx);
  ctx.rotate(ang);
  const enemy = !!t.enemy;
  const core = enemy ? P.fault.red : (t.color || P.screen.teal);
  const coreDark = enemy ? P.fault.redDark : P.screen.tealDark;
  // 尾迹光带
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = core;
  ctx.fillRect(-r * 2.4, -r * 0.4, r * 2.2, r * 0.8);
  ctx.globalAlpha = 1;
  // 弹体: 胶囊形机械外壳
  ctx.fillStyle = enemy ? P.fault.redDark : P.ink.strong;
  ctx.beginPath();
  ctx.moveTo(-r * 1.1, -r * 0.7);
  ctx.lineTo(r * 0.9, -r * 0.7);
  ctx.lineTo(r * 1.3, 0);
  ctx.lineTo(r * 0.9, r * 0.7);
  ctx.lineTo(-r * 1.1, r * 0.7);
  ctx.closePath();
  ctx.lineWidth = 1.6; ctx.strokeStyle = P.ink.strong;
  ctx.fill(); ctx.stroke();
  // 弹体分隔(机械接口)
  ctx.strokeStyle = enemy ? P.fault.redDark : P.structure.hi;
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(-r * 0.4, -r * 0.6); ctx.lineTo(-r * 0.4, r * 0.6); ctx.stroke();
  // 发光核心(信号弹头)
  ctx.fillStyle = core;
  ctx.shadowColor = core; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.arc(r * 0.55, 0, r * 0.42, 0, TAU); ctx.fill();
  ctx.shadowBlur = 0;
  // 高光
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath(); ctx.arc(r * 0.45, -r * 0.12, r * 0.18, 0, TAU); ctx.fill();
  ctx.restore();
}

function drawLaser(ctx, l) {
  const len = l.len, w = l.w;
  ctx.save();
  ctx.translate(l.x, l.y);
  ctx.rotate(Math.atan2(l.dy, l.dx));
  // Enemy beams are violet so a screen full of red never hides one from you.
  const c = l.enemy
    ? { edge: 'rgba(200,120,255,0.25)', mid: '#8e23c8', core: '#f6e0ff', glow: '#c04bff' }
    : { edge: 'rgba(255,120,120,0.25)', mid: '#d61f2a', core: '#ffdede', glow: '#ff3b3b' };
  const g = ctx.createLinearGradient(0, -w, 0, w);
  g.addColorStop(0, c.edge);
  g.addColorStop(0.35, c.mid);
  g.addColorStop(0.5, c.core);
  g.addColorStop(0.65, c.mid);
  g.addColorStop(1, c.edge);
  ctx.fillStyle = g;
  ctx.shadowColor = c.glow; ctx.shadowBlur = 18;
  ctx.beginPath();
  ctx.moveTo(0, -w);
  ctx.lineTo(len, -w * 0.72);
  ctx.lineTo(len, w * 0.72);
  ctx.lineTo(0, w);
  ctx.closePath(); ctx.fill();
  ctx.shadowBlur = 0;
  // muzzle flare
  ctx.fillStyle = l.enemy ? 'rgba(240,215,255,0.85)' : 'rgba(255,225,225,0.85)';
  oval(ctx, 0, 0, w * 1.1, w * 1.3); ctx.fill();
  ctx.restore();
}

/* ==========================================================================
   PROPS / PICKUPS
   ========================================================================== */
function drawRock(ctx, o, theme) {
  const x = o.x, y = o.y, r = o.r;
  shadowUnder(ctx, x, y + r * 0.78, r * 0.95, 0.38);
  ctx.save();
  ctx.translate(x, y);
  // squat, rounded boulder — wider than tall so it reads as top-down
  ctx.save();
  ctx.scale(1, 0.9);
  blob(ctx, 0, 0, r, o.seed, 11, 0.2);
  inkFill(ctx, theme.accent, 3.4);
  // top-lit cap
  const g = ctx.createLinearGradient(0, -r, 0, r * 0.8);
  g.addColorStop(0, 'rgba(255,246,220,0.3)');
  g.addColorStop(0.42, 'rgba(255,246,220,0.03)');
  g.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = g;
  blob(ctx, 0, 0, r, o.seed, 11, 0.2); ctx.fill();
  ctx.restore();
  // a couple of chiselled facet lines for texture
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.42, -r * 0.1);
  ctx.lineTo(-r * 0.08, -r * 0.44);
  ctx.lineTo(r * 0.3, -r * 0.12);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,220,0.14)'; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-r * 0.5, r * 0.2); ctx.lineTo(r * 0.18, r * 0.32);
  ctx.stroke();
  ctx.restore();
}

function drawPoop(ctx, o) {
  const x = o.x, y = o.y, r = o.r;
  const st = o.hp / o.maxHp;
  shadowUnder(ctx, x, y + r * 0.8, r * 0.85, 0.3);
  ctx.save();
  ctx.translate(x, y);
  const tiers = st > 0.66 ? 3 : st > 0.33 ? 2 : 1;
  for (let i = 0; i < tiers; i++) {
    const rr = r * (1 - i * 0.22);
    blob(ctx, 0, r * 0.45 - i * r * 0.42, rr, o.seed + i, 9);
    inkFill(ctx, ['#6b4a2a', '#7a5732', '#8a6440'][i], 2.8);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  oval(ctx, -r * 0.25, -r * 0.35, r * 0.22, r * 0.14); ctx.fill();
  ctx.restore();
}

function drawPit(ctx, o, theme) {
  ctx.save();
  // broken stone rim, lit from above
  blob(ctx, o.x, o.y + 2, o.r * 1.1, o.seed, 12, 0.22);
  inkFill(ctx, theme.accent, 0);
  const rim = ctx.createLinearGradient(0, o.y - o.r, 0, o.y + o.r);
  rim.addColorStop(0, 'rgba(255,246,220,0.22)');
  rim.addColorStop(0.5, 'rgba(0,0,0,0.15)');
  rim.addColorStop(1, 'rgba(0,0,0,0.4)');
  ctx.fillStyle = rim;
  blob(ctx, o.x, o.y + 2, o.r * 1.1, o.seed, 12, 0.22); ctx.fill();

  // the hole itself: never pure black, it fades into warm dark
  blob(ctx, o.x, o.y, o.r * 0.92, o.seed + 1.3, 12, 0.2);
  const g = ctx.createRadialGradient(o.x, o.y + o.r * 0.35, 2, o.x, o.y, o.r);
  g.addColorStop(0, '#080604');
  g.addColorStop(0.6, '#0f0b07');
  g.addColorStop(1, '#241a10');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 3;
  ctx.stroke();
  // inner lip catching the light at the top edge
  ctx.strokeStyle = 'rgba(255,246,220,0.12)'; ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(o.x, o.y, o.r * 0.84, Math.PI * 1.12, Math.PI * 1.88);
  ctx.stroke();
  ctx.restore();
}

function drawSpikes(ctx, o) {
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.fillRect(-o.r, -o.r * 0.55, o.r * 2, o.r * 1.5);
  const up = o.up;
  for (let i = -1; i <= 1; i++) {
    for (let j = -1; j <= 1; j += 2) {
      const bx = i * o.r * 0.6, by = j * o.r * 0.35;
      const h = up ? o.r * 0.85 : o.r * 0.18;
      ctx.beginPath();
      ctx.moveTo(bx - 6, by + 4);
      ctx.lineTo(bx, by + 4 - h);
      ctx.lineTo(bx + 6, by + 4);
      ctx.closePath();
      inkFill(ctx, up ? '#cfd4d8' : '#8a8f94', 2);
      if (up) {
        ctx.fillStyle = 'rgba(160,20,30,0.5)';
        ctx.beginPath();
        ctx.moveTo(bx - 2, by + 4 - h * 0.55); ctx.lineTo(bx, by + 4 - h); ctx.lineTo(bx + 2, by + 4 - h * 0.55);
        ctx.closePath(); ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawHeartPickup(ctx, o, t) {
  // METRO-013: 拾取从原作红心改为信号采集模块(同心圆波纹+青绿核心+警示带)
  const P = METRO_PALETTE;
  const bob = Math.sin(t * 4 + o.x) * 2.5;
  shadowUnder(ctx, o.x, o.y + 11, 11, 0.32);
  ctx.save();
  ctx.translate(o.x, o.y + bob);
  // 模块外壳(六边/圆角矩形)
  ctx.fillStyle = o.kind === 'half' ? P.structure.mid : P.ink.strong;
  ctx.beginPath();
  ctx.moveTo(-9, -7); ctx.lineTo(7, -10); ctx.lineTo(11, 0);
  ctx.lineTo(7, 10); ctx.lineTo(-9, 7); ctx.closePath();
  ctx.lineWidth = 2; ctx.strokeStyle = P.ink.strong;
  ctx.fill(); ctx.stroke();
  // 警示边
  ctx.fillStyle = P.warning.yellow;
  ctx.fillRect(-9, -8.4, 3, 16);
  ctx.fillStyle = P.warning.black;
  for (let by = -8.4; by < 7.6; by += 3) ctx.fillRect(-9, by, 3, 1.5);
  // 信号采集同心圆波纹(扩散)
  const phase = (t * 1.6) % 1;
  for (let i = 0; i < 2; i++) {
    const k = (phase + i * 0.5) % 1;
    ctx.globalAlpha = (1 - k) * 0.7;
    ctx.strokeStyle = o.kind === 'half' ? P.text.alert : P.screen.teal;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(0, 0, 3 + k * 8, 0, TAU); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // 核心(信号灯)
  const coreCol = o.kind === 'half' ? P.text.alert : P.screen.teal;
  ctx.fillStyle = coreCol;
  ctx.shadowColor = coreCol; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, TAU); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath(); ctx.arc(-0.8, -1, 1.2, 0, TAU); ctx.fill();
  ctx.restore();
}

function heartPath(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.85);
  ctx.bezierCurveTo(x - s * 1.5, y - s * 0.3, x - s * 0.75, y - s * 1.2, x, y - s * 0.35);
  ctx.bezierCurveTo(x + s * 0.75, y - s * 1.2, x + s * 1.5, y - s * 0.3, x, y + s * 0.85);
  ctx.closePath();
}

function drawCoin(ctx, o, t) {
  const spin = Math.abs(Math.cos(t * 3 + o.x * 0.1));
  const bob = Math.sin(t * 4 + o.y) * 2;
  shadowUnder(ctx, o.x, o.y + 10, 8, 0.26);
  ctx.save();
  ctx.translate(o.x, o.y + bob);
  oval(ctx, 0, 0, 8 * Math.max(0.22, spin), 9);
  inkFill(ctx, '#e7c351', 2.4);
  if (spin > 0.55) {
    ctx.fillStyle = '#b8952e';
    oval(ctx, 0, 0, 4.4 * spin, 5); ctx.fill();
    ctx.fillStyle = '#fff3bd';
    oval(ctx, -1.6 * spin, -2.4, 1.6 * spin, 2); ctx.fill();
  }
  ctx.restore();
}

function drawPedestal(ctx, o, t, item) {
  const bob = Math.sin(t * 2.6) * 3.5;
  shadowUnder(ctx, o.x, o.y + 24, 25, 0.4);
  ctx.save();
  ctx.translate(o.x, o.y);
  // stone plinth
  oval(ctx, 0, 20, 24, 10);
  inkFill(ctx, '#7b6a48', 3.2);
  ctx.fillStyle = '#6d5f42';
  ctx.beginPath();
  ctx.moveTo(-16, 18); ctx.lineTo(16, 18); ctx.lineTo(11, 0); ctx.lineTo(-11, 0); ctx.closePath();
  inkFill(ctx, '#63563c', 3.2);
  ctx.fillStyle = 'rgba(255,246,220,0.14)';
  ctx.fillRect(-13, 2, 4, 14);
  oval(ctx, 0, 0, 15, 6.5);
  inkFill(ctx, '#a08d64', 3.2);
  // holy glow rising off the plinth
  const g = ctx.createRadialGradient(0, -20 + bob, 3, 0, -20 + bob, 44);
  g.addColorStop(0, 'rgba(255,242,186,0.55)');
  g.addColorStop(0.5, 'rgba(255,230,150,0.16)');
  g.addColorStop(1, 'rgba(255,240,180,0)');
  ctx.fillStyle = g;
  oval(ctx, 0, -20 + bob, 44, 40); ctx.fill();
  if (item && item.icon) {
    ctx.save();
    ctx.translate(0, -22 + bob);
    ctx.scale(1.45, 1.45);
    item.icon(ctx, 1.45);
    ctx.restore();
  }
  ctx.restore();
}

/** A shop stall: pedestal, the goods, and a price tag that turns red when
    you cannot afford it. */
function drawShopItem(ctx, o, t, item, coins) {
  const bob = Math.sin(t * 2.6 + o.x * 0.01) * 3;
  shadowUnder(ctx, o.x, o.y + 22, 23, 0.38);
  ctx.save();
  ctx.translate(o.x, o.y);
  // low wooden stall
  ctx.beginPath();
  ctx.moveTo(-19, 18); ctx.lineTo(19, 18); ctx.lineTo(14, 2); ctx.lineTo(-14, 2); ctx.closePath();
  inkFill(ctx, o.sold ? '#4b422f' : '#6a5433', 3.2);
  oval(ctx, 0, 2, 17, 6.5);
  inkFill(ctx, o.sold ? '#6b5f47' : '#96794a', 3.2);
  ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 1.6;
  for (const bx of [-8, 0, 8]) {
    ctx.beginPath(); ctx.moveTo(bx, 4); ctx.lineTo(bx * 0.75, 17); ctx.stroke();
  }

  if (o.sold) {
    ctx.fillStyle = 'rgba(200,190,160,0.4)';
    ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SOLD', 0, -8);
    ctx.restore();
    return;
  }

  const glow = ctx.createRadialGradient(0, -18 + bob, 3, 0, -18 + bob, 40);
  glow.addColorStop(0, 'rgba(255,235,160,0.4)');
  glow.addColorStop(1, 'rgba(255,235,160,0)');
  ctx.fillStyle = glow;
  oval(ctx, 0, -18 + bob, 40, 36); ctx.fill();

  ctx.save();
  ctx.translate(0, -20 + bob);
  if (o.offer === 'heart') {
    ctx.scale(1.5, 1.5);
    heartPath(ctx, 0, 0, 8);
    inkFill(ctx, '#e0303f', 2.4);
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    oval(ctx, -2.8, -3, 2, 1.4); ctx.fill();
  } else if (item && item.icon) {
    ctx.scale(1.35, 1.35);
    item.icon(ctx, 1.35);
  }
  ctx.restore();

  // price tag
  const afford = coins === undefined || coins >= o.price;
  ctx.font = 'bold 13px "Trebuchet MS", sans-serif';
  ctx.textAlign = 'center';
  const label = '¢ ' + o.price;
  const w = ctx.measureText(label).width + 14;
  ctx.fillStyle = 'rgba(12,8,5,0.8)';
  roundRect(ctx, -w / 2, 20, w, 18, 5); ctx.fill();
  ctx.strokeStyle = afford ? 'rgba(231,195,81,0.7)' : 'rgba(200,70,60,0.7)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, -w / 2, 20, w, 18, 5); ctx.stroke();
  ctx.fillStyle = afford ? '#e7c351' : '#c8504a';
  ctx.fillText(label, 0, 33);
  ctx.restore();
}

function drawChest(ctx, o, t) {
  shadowUnder(ctx, o.x, o.y + 14, 19, 0.34);
  ctx.save();
  ctx.translate(o.x, o.y);
  const lid = o.opened ? -0.9 : Math.sin(t * 2) * 0.03;
  const gold = o.kind === 'gold';
  // body
  ctx.beginPath();
  ctx.rect(-18, -2, 36, 18);
  inkFill(ctx, gold ? '#c9a83c' : '#8a6a3e', 3);
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(-18, 10, 36, 6);
  // lid
  ctx.save();
  ctx.translate(0, -2);
  ctx.rotate(lid);
  ctx.beginPath();
  ctx.moveTo(-18, 0);
  ctx.lineTo(-18, -9);
  ctx.quadraticCurveTo(0, -20, 18, -9);
  ctx.lineTo(18, 0);
  ctx.closePath();
  inkFill(ctx, gold ? '#e0bd44' : '#a07f4c', 3);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath();
  ctx.moveTo(-14, -6); ctx.quadraticCurveTo(0, -16, 14, -6);
  ctx.lineTo(14, -3); ctx.quadraticCurveTo(0, -12, -14, -3);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  // lock
  if (!o.opened) {
    ctx.fillStyle = '#3d3123';
    ctx.fillRect(-5, -6, 10, 12);
    ctx.strokeStyle = OUTLINE; ctx.lineWidth = 2; ctx.strokeRect(-5, -6, 10, 12);
    ctx.fillStyle = '#f0dd93';
    oval(ctx, 0, 0, 2.4, 2.4); ctx.fill();
  } else {
    const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 26);
    g.addColorStop(0, 'rgba(255,240,190,0.45)');
    g.addColorStop(1, 'rgba(255,240,190,0)');
    ctx.fillStyle = g; oval(ctx, 0, 0, 26, 20); ctx.fill();
  }
  ctx.restore();
}

function drawTrapdoor(ctx, o, t) {
  ctx.save();
  ctx.translate(o.x, o.y);
  oval(ctx, 0, 0, 30, 16);
  inkFill(ctx, '#1a120a', 4);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, 28);
  g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0.4)');
  ctx.fillStyle = g; oval(ctx, 0, 0, 27, 14); ctx.fill();
  // open hatch leaves
  for (const sd of [-1, 1]) {
    ctx.save();
    ctx.translate(sd * 26, 0);
    ctx.rotate(sd * 0.5);
    ctx.beginPath(); ctx.rect(-4, -14, 8, 28);
    inkFill(ctx, '#5b4a30', 3);
    ctx.restore();
  }
  const pulse = 0.35 + Math.sin(t * 4) * 0.2;
  ctx.strokeStyle = `rgba(255,220,140,${pulse})`;
  ctx.lineWidth = 3;
  oval(ctx, 0, 0, 32, 17); ctx.stroke();
  ctx.restore();
}

/* ==========================================================================
   POST FX
   ========================================================================== */
function drawVignette(ctx, theme) {
  // METRO-009 §2: 区域色调叠加(冷青/蓝灰 fog), 再叠暗角; 旧章节无 region 走原逻辑。
  if (theme && theme.region && theme.fog) {
    ctx.fillStyle = theme.fog;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
  const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.34, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.95);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.72, 'rgba(0,0,0,0.28)');
  g.addColorStop(1, 'rgba(0,0,0,0.72)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

let _grainCv = null;
function drawGrain(ctx, alpha = 0.05) {
  if (!_grainCv) {
    _grainCv = document.createElement('canvas');
    _grainCv.width = _grainCv.height = 180;
    const c = _grainCv.getContext('2d');
    const img = c.createImageData(180, 180);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 120 + Math.random() * 135;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    c.putImageData(img, 0, 0);
  }
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'overlay';
  const ox = -Math.random() * 60, oy = -Math.random() * 60;
  for (let x = ox; x < VIEW_W; x += 180) {
    for (let y = oy; y < VIEW_H; y += 180) ctx.drawImage(_grainCv, x, y);
  }
  ctx.restore();
}

// ---------- Metro Anomaly visuals / DES-002 warm final ----------
// Integrated by gameplay (DEV-001) on behalf of art-ui (DEV-003 #1669a33a bde9eeaa).
// art-ui's codex worktree was read-only; this block is the verbatim code-block deliverable.
// resolveDraw() in entities.js discovers these top-level function declarations at runtime.
const METRO_WARM = { ink:'#24130d', coal:'#3a2117', umber:'#68412b', rust:'#9a4e32', copper:'#c87945', sand:'#e1b46a', lamp:'#ffe08a', red:'#c5483d', redDark:'#71302b', teal:'#5b9b83', tealDark:'#285c55', blue:'#557f91' };

function metroNum(v, d) { return Number.isFinite(v) ? v : d; }
function metroShadow(ctx, x, y, rx, ry, a) { ctx.save(); ctx.fillStyle = 'rgba(24,10,5,' + (a === undefined ? 0.34 : a) + ')'; oval(ctx,x,y,rx,ry); ctx.fill(); ctx.restore(); }
function metroLine(ctx, p, color, width, dash) { ctx.save(); ctx.strokeStyle=color; ctx.lineWidth=width||2; ctx.lineCap='round'; ctx.lineJoin='round'; if (dash) ctx.setLineDash(dash); ctx.beginPath(); ctx.moveTo(p[0][0],p[0][1]); for(let i=1;i<p.length;i++) ctx.lineTo(p[i][0],p[i][1]); ctx.stroke(); ctx.restore(); }
function metroBolt(ctx,x,y,s,color) { ctx.save(); ctx.fillStyle=color||METRO_WARM.lamp; ctx.strokeStyle=METRO_WARM.ink; ctx.lineWidth=1.5; ctx.beginPath(); ctx.moveTo(x+s*.25,y-s); ctx.lineTo(x-s*.12,y-s*.12); ctx.lineTo(x+s*.18,y-s*.12); ctx.lineTo(x-s*.3,y+s); ctx.lineTo(x+s*.55,y-s*.22); ctx.lineTo(x+s*.18,y-s*.22); ctx.closePath(); inkFill(ctx,color||METRO_WARM.lamp,1.5); ctx.restore(); }
function metroPanel(ctx,x,y,w,h,fill,r) { ctx.beginPath(); roundRect(ctx,x-w/2,y-h/2,w,h,r||4); inkFill(ctx,fill,2.2,METRO_WARM.ink); }

function drawMetroShadowPassenger(ctx,e,t) {
  const x=metroNum(e.x,0), y=metroNum(e.y,0), r=metroNum(e.r,18), phase=metroNum(e.animT,t||0), dir=e.dir==='left'?-1:1;
  ctx.save(); metroShadow(ctx,x,y+r*.72,r*.72,r*.22,.46);
  for(let i=3;i>=1;i--){ctx.globalAlpha=.08+i*.035; blob(ctx,x-dir*i*r*.38,y+Math.sin(phase*7+i)*1.5,r*(.7+i*.06),phase+i,8,.2); inkFill(ctx,i%2?METRO_WARM.redDark:METRO_WARM.blue,1.6);}
  ctx.globalAlpha=1; ctx.translate(x,y); ctx.scale(dir,1); oval(ctx,0,-r*.62,r*.3,r*.34); inkFill(ctx,METRO_WARM.coal,2.5);
  ctx.beginPath(); ctx.moveTo(-r*.26,-r*.3); ctx.lineTo(-r*.52,r*.55); ctx.lineTo(-r*.2,r*.72); ctx.lineTo(0,r*.02); ctx.lineTo(r*.2,r*.72); ctx.lineTo(r*.52,r*.55); ctx.lineTo(r*.26,-r*.3); ctx.closePath(); inkFill(ctx,METRO_WARM.coal,2.8);
  metroLine(ctx,[[-r*.17,-r*.02],[0,r*.2],[r*.17,-r*.02]],METRO_WARM.redDark,2.4); metroLine(ctx,[[-r*.18,r*.08],[-r*.5,r*.5]],METRO_WARM.red,1.6,[3,3]); metroLine(ctx,[[r*.18,r*.08],[r*.5,r*.5]],METRO_WARM.red,1.6,[3,3]); ctx.restore();
}

function drawMetroRogueSweeper(ctx,e,t) {
  const x=metroNum(e.x,0), y=metroNum(e.y,0), r=metroNum(e.r,22), phase=metroNum(e.animT,t||0);
  ctx.save(); metroShadow(ctx,x,y+r*.72,r*1.12,r*.25,.4); ctx.translate(x,y); metroPanel(ctx,0,-r*.15,r*1.8,r*.78,METRO_WARM.rust,6);
  ctx.fillStyle=METRO_WARM.lamp; for(let i=-2;i<=2;i++){ctx.save();ctx.translate(i*r*.3,-r*.15);ctx.rotate(-.55);ctx.fillRect(-r*.07,-r*.27,r*.14,r*.55);ctx.restore();}
  for(const sx of [-.62,.62]){ctx.save();ctx.translate(sx*r,r*.37);ctx.rotate(phase*8*(sx<0?-1:1));oval(ctx,0,0,r*.34,r*.14);inkFill(ctx,METRO_WARM.coal,2);for(let i=0;i<6;i++){ctx.rotate(Math.PI/3);metroLine(ctx,[[0,0],[r*.28,0]],METRO_WARM.sand,1.3);}ctx.restore();} metroBolt(ctx,0,-r*.15,r*.16); ctx.restore();
}

function drawMetroSignalNoise(ctx,e,t) {
  const x=metroNum(e.x,0), y=metroNum(e.y,0), r=metroNum(e.r,17), phase=metroNum(e.animT,t||0);
  ctx.save(); metroShadow(ctx,x,y+r*.7,r*.72,r*.2,.28); ctx.translate(x,y); const g=ctx.createRadialGradient(-r*.2,-r*.3,2,0,0,r); g.addColorStop(0,METRO_WARM.teal); g.addColorStop(.7,METRO_WARM.tealDark); g.addColorStop(1,'rgba(40,25,18,0)'); ctx.fillStyle=g; blob(ctx,0,0,r,phase,10,.34); ctx.fill();
  ctx.strokeStyle=METRO_WARM.teal;ctx.lineWidth=2;for(let i=0;i<4;i++){const a=phase*1.5+i*Math.PI/2;ctx.beginPath();ctx.arc(0,0,r*(.45+i*.16),a,a+.72);ctx.stroke();} metroLine(ctx,[[-r*.9,-r*.1],[-r*.45,-r*.28],[-r*.2,-r*.18]],METRO_WARM.lamp,1.6,[2,4]); metroLine(ctx,[[r*.25,r*.25],[r*.62,r*.12],[r*.95,r*.32]],METRO_WARM.lamp,1.6,[2,4]);ctx.restore();
}

function drawMetroBlackoutGuard(ctx,e,t) {
  const x=metroNum(e.x,0), y=metroNum(e.y,0), r=metroNum(e.r,25), phase=metroNum(e.animT,t||0), weak=e.weakPointOpen||e.weakOpen||e.vulnerable;
  ctx.save(); metroShadow(ctx,x,y+r*.82,r*.95,r*.27,.5);ctx.translate(x,y);ctx.fillStyle=METRO_WARM.coal;ctx.strokeStyle=METRO_WARM.ink;ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(-r*.48,r*.68);ctx.lineTo(-r*.4,-r*.52);ctx.lineTo(-r*.18,-r*.84);ctx.lineTo(r*.18,-r*.84);ctx.lineTo(r*.4,-r*.52);ctx.lineTo(r*.48,r*.68);ctx.closePath();ctx.fill();ctx.stroke();
  metroLine(ctx,[[-r*.3,-r*.55],[-r*.3,r*.58]],METRO_WARM.rust,3);metroLine(ctx,[[r*.3,-r*.55],[r*.3,r*.58]],METRO_WARM.rust,3);metroPanel(ctx,0,-r*.1,r*.58,r*.7,METRO_WARM.redDark,3);ctx.strokeStyle=weak?METRO_WARM.lamp:METRO_WARM.red;ctx.lineWidth=weak?3.5:2;ctx.beginPath();ctx.moveTo(-r*.16,-r*.24);ctx.lineTo(r*.16,r*.24);ctx.moveTo(r*.16,-r*.24);ctx.lineTo(-r*.16,r*.24);ctx.stroke();
  for(let i=0;i<4;i++){const a=phase*4+i*Math.PI/2;metroBolt(ctx,Math.cos(a)*r*.58,-r*.08+Math.sin(a)*r*.7,r*.1,METRO_WARM.lamp);}ctx.restore();
}

function drawMetroGateArrayBoss(ctx,e,t) {
  const P = METRO_PALETTE;
  const x=metroNum(e.x,0),y=metroNum(e.y,0),r=metroNum(e.r,42),phase=metroNum(e.phase,e.stage||1),time=metroNum(e.animT,t||0),count=Math.max(4,Math.min(6,Math.round(metroNum(e.gates,4))));
  ctx.save();metroShadow(ctx,x,y+r*.72,r*1.45,r*.3,.55);ctx.translate(x,y);
  // §3: 四块悬浮闸机叶片(冷色调)
  for(let i=0;i<count;i++){
    const a=time*(phase>=3?.55:.22)+i*TAU/count,gx=Math.cos(a)*r*.86,gy=Math.sin(a)*r*.48;
    ctx.save();ctx.translate(gx,gy);ctx.rotate(a+Math.PI/2);
    // 叶片本体: 警示金属面板
    ctx.fillStyle=P.warning.black;ctx.fillRect(-r*.24,-r*.46,r*.48,r*.92);
    ctx.fillStyle=phase>=2?P.fault.redDark:P.structure.mid;
    ctx.fillRect(-r*.22,-r*.44,r*.44,r*.88);
    ctx.lineWidth=3;ctx.strokeStyle=P.ink.strong;ctx.strokeRect(-r*.24,-r*.46,r*.48,r*.92);
    // §3: 红色缺口显示可攻击窗口
    ctx.fillStyle=P.fault.red;
    ctx.shadowColor=P.fault.red;ctx.shadowBlur=6;
    ctx.fillRect(-r*.1,-r*.3,r*.2,r*.14);
    ctx.shadowBlur=0;
    // 黄黑警示带
    ctx.fillStyle=P.warning.yellow;
    ctx.fillRect(-r*.22,-r*.06,r*.44,3);
    ctx.fillStyle=P.warning.black;
    for(let bx=-r*.22;bx<r*.22;bx+=4)ctx.fillRect(bx,-r*.06,2,3);
    // 接口灯(原 scan)
    ctx.fillStyle=P.screen.teal;
    ctx.fillRect(-r*.06,r*.18,r*.12,r*.08);
    ctx.restore();
  }
  // §3: 中心断裂的青绿接口(冷色 core)
  const core=ctx.createRadialGradient(-r*.15,-r*.2,2,0,0,r*.5);
  core.addColorStop(0,P.screen.teal);
  core.addColorStop(.28,P.screen.tealDark);
  core.addColorStop(.7,P.space.equipment);
  core.addColorStop(1,P.ink.strong);
  ctx.fillStyle=core;oval(ctx,0,0,r*.48,r*.38);ctx.fill();
  ctx.strokeStyle=P.ink.strong;ctx.lineWidth=3;ctx.stroke();
  // 断裂纹理
  ctx.strokeStyle=P.fault.redDark;ctx.lineWidth=1.6;ctx.setLineDash([3,3]);
  for(let i=0;i<count;i++){const a=i*TAU/count+time*.18;
    metroLine(ctx,[[Math.cos(a)*r*.35,Math.sin(a)*r*.26],[Math.cos(a)*r*1.05,Math.sin(a)*r*.58]],P.fault.redDark,2.2);}
  ctx.setLineDash([]);
  // 高相位警告灯
  if(phase>=3){
    ctx.fillStyle=P.fault.red;
    ctx.shadowColor=P.fault.red;ctx.shadowBlur=12;
    ctx.beginPath();ctx.arc(0,-r*.62,r*.12,0,TAU);ctx.fill();
    ctx.shadowBlur=0;
  }
  ctx.restore();
}

function drawMetroItemSpareBattery(ctx,item){const s=metroNum(item&&item.scale,1);ctx.save();ctx.scale(s,s);metroPanel(ctx,0,0,22,34,METRO_WARM.sand,4);ctx.fillStyle=METRO_WARM.ink;ctx.fillRect(-4,-20,8,4);ctx.fillStyle=METRO_WARM.red;ctx.fillRect(-7,-7,14,8);metroBolt(ctx,0,9,5);ctx.restore();}
function drawMetroItemInsulatedGloves(ctx,item){const s=metroNum(item&&item.scale,1);ctx.save();ctx.scale(s,s);for(const dx of[-7,7]){ctx.save();ctx.translate(dx,1);blob(ctx,0,0,8,dx,7,.18);inkFill(ctx,METRO_WARM.red,2.2);ctx.fillStyle=METRO_WARM.sand;ctx.fillRect(-3,-10,6,6);ctx.restore();}ctx.restore();}
function drawMetroItemTacticalFlashlight(ctx,item){const s=metroNum(item&&item.scale,1);ctx.save();ctx.scale(s,s);ctx.rotate(-.25);metroPanel(ctx,0,0,30,10,METRO_WARM.coal,3);ctx.fillStyle=METRO_WARM.lamp;ctx.beginPath();ctx.moveTo(15,-5);ctx.lineTo(25,0);ctx.lineTo(15,5);ctx.closePath();ctx.fill();ctx.fillStyle=METRO_WARM.red;ctx.fillRect(-13,-5,5,10);ctx.restore();}
function drawMetroItemMaintenanceTablet(ctx,item){const s=metroNum(item&&item.scale,1);ctx.save();ctx.scale(s,s);metroPanel(ctx,0,0,28,22,METRO_WARM.coal,3);ctx.fillStyle=METRO_WARM.teal;ctx.fillRect(-10,-6,20,10);metroLine(ctx,[[-7,-3],[0,-3],[7,1]],METRO_WARM.lamp,1.3);ctx.restore();}
function drawMetroItemEmergencyBroadcaster(ctx,item){const s=metroNum(item&&item.scale,1);ctx.save();ctx.scale(s,s);ctx.fillStyle=METRO_WARM.sand;ctx.strokeStyle=METRO_WARM.ink;ctx.lineWidth=2.4;ctx.beginPath();ctx.moveTo(-11,-8);ctx.lineTo(5,-4);ctx.lineTo(5,8);ctx.lineTo(-11,5);ctx.closePath();ctx.fill();ctx.stroke();ctx.beginPath();ctx.arc(5,0,12,-.9,.9);ctx.stroke();ctx.restore();}
function drawMetroItemReflectiveVest(ctx,item){const s=metroNum(item&&item.scale,1);ctx.save();ctx.scale(s,s);ctx.beginPath();ctx.moveTo(-13,-12);ctx.lineTo(-4,-17);ctx.lineTo(0,-10);ctx.lineTo(4,-17);ctx.lineTo(13,-12);ctx.lineTo(10,14);ctx.lineTo(-10,14);ctx.closePath();inkFill(ctx,METRO_WARM.red,2.4);ctx.fillStyle=METRO_WARM.lamp;ctx.fillRect(-9,-2,18,4);ctx.restore();}
function drawMetroItemInfraredThermometer(ctx,item){const s=metroNum(item&&item.scale,1);ctx.save();ctx.scale(s,s);ctx.rotate(.4);metroPanel(ctx,0,0,12,27,METRO_WARM.coal,4);ctx.fillStyle=METRO_WARM.red;oval(ctx,0,-6,3,4);ctx.fill();ctx.fillStyle=METRO_WARM.lamp;ctx.fillRect(-3,8,6,4);ctx.restore();}
function drawMetroItemPortableToolkit(ctx,item){const s=metroNum(item&&item.scale,1);ctx.save();ctx.scale(s,s);metroPanel(ctx,0,2,30,17,METRO_WARM.umber,3);ctx.strokeStyle=METRO_WARM.ink;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,-6,7,Math.PI,0);ctx.stroke();ctx.fillStyle=METRO_WARM.lamp;ctx.fillRect(-10,0,20,3);ctx.restore();}
function drawMetroItemAccessUpgradeCard(ctx,item){const s=metroNum(item&&item.scale,1);ctx.save();ctx.scale(s,s);metroPanel(ctx,0,0,31,20,METRO_WARM.sand,3);ctx.fillStyle=METRO_WARM.red;ctx.fillRect(-12,-5,9,10);ctx.fillStyle=METRO_WARM.ink;ctx.fillRect(1,-5,10,2);ctx.fillRect(1,0,7,2);ctx.restore();}
function drawMetroItemPulseAmplifierModule(ctx,item){const s=metroNum(item&&item.scale,1);ctx.save();ctx.scale(s,s);blob(ctx,0,0,13,2.1,8,.18);inkFill(ctx,METRO_WARM.tealDark,2.4);ctx.strokeStyle=METRO_WARM.lamp;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,8,0,TAU);ctx.stroke();metroBolt(ctx,0,0,5,METRO_WARM.sand);ctx.restore();}

function drawMetroObjectiveRestorePower(ctx,e){const x=metroNum(e.x,0),y=metroNum(e.y,0),r=metroNum(e.r,24),p=Math.max(0,Math.min(1,e&&e.progress||0));ctx.save();metroShadow(ctx,x,y+r*.8,r*.9,r*.22,.4);ctx.translate(x,y);metroPanel(ctx,0,0,r*1.25,r*1.5,METRO_WARM.umber,5);ctx.fillStyle=METRO_WARM.sand;ctx.fillRect(-r*.4,-r*.48,r*.8,r*.22);ctx.fillStyle=METRO_WARM.tealDark;ctx.fillRect(-r*.32,-r*.08,r*.64,r*.46);metroBolt(ctx,0,r*.1,r*.18,METRO_WARM.lamp);if(p>0){ctx.strokeStyle=p>=1?METRO_WARM.lamp:'rgba(255,206,74,'+(0.5+p*0.5)+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,-r*.82,r*.42,-Math.PI/2,-Math.PI/2+p*TAU);ctx.stroke();}ctx.restore();}
function drawMetroObjectiveDefendTerminal(ctx,e){const x=metroNum(e.x,0),y=metroNum(e.y,0),r=metroNum(e.r,24);ctx.save();metroShadow(ctx,x,y+r*.78,r*.95,r*.22,.4);ctx.translate(x,y);metroPanel(ctx,0,0,r*1.55,r*.95,METRO_WARM.coal,5);ctx.fillStyle=METRO_WARM.teal;ctx.fillRect(-r*.52,-r*.25,r*1.04,r*.35);ctx.strokeStyle=METRO_WARM.lamp;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,r*.22,r*.34,0,TAU);ctx.stroke();ctx.restore();}

function restorePower(ctx,e){return drawMetroObjectiveRestorePower(ctx,e);}
function defendTerminal(ctx,e){return drawMetroObjectiveDefendTerminal(ctx,e);}
function outageGuard(ctx,e,t){return drawMetroBlackoutGuard(ctx,e,t);}
function powerTerminal(ctx,e){return drawMetroObjectiveRestorePower(ctx,e);}
function repairTerminal(ctx,e){return drawMetroObjectiveDefendTerminal(ctx,e);}

function drawMetroLightsOut(ctx,player,t){const f=window.__game&&window.__game.getLightsOutLevel;const level=f?Math.max(0,Math.min(1,Number(f())||0)):0;if(level<=0)return;const px=metroNum(player&&player.x,VIEW_W/2),py=metroNum(player&&player.y,VIEW_H/2),radius=80+40*(1-level),darkness=.60+level*.10;ctx.save();ctx.globalAlpha=darkness;ctx.fillStyle='#160c08';ctx.fillRect(0,0,VIEW_W,VIEW_H);ctx.globalAlpha=1;ctx.globalCompositeOperation='destination-out';const g=ctx.createRadialGradient(px,py,radius*.35,px,py,radius);g.addColorStop(0,'rgba(0,0,0,1)');g.addColorStop(.72,'rgba(0,0,0,.82)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;oval(ctx,px,py,radius,radius*.82);ctx.fill();ctx.globalCompositeOperation='source-over';ctx.strokeStyle='rgba(255,224,138,.72)';ctx.lineWidth=1.8;ctx.setLineDash([5,7]);oval(ctx,px,py,radius*.96,radius*.79);ctx.stroke();ctx.setLineDash([]);metroBolt(ctx,px+radius*.68,py-radius*.44,5,METRO_WARM.lamp);ctx.restore();}
function drawMetroBlackoutPostFX(ctx,player,t){return drawMetroLightsOut(ctx,player,t);}
