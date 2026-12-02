// Drawing only: the world's state and the current screen in, pixels out. The 1280x720
// playfield is scaled to fit the window and centred, the margin filled with the backdrop
// colour. One art direction throughout: late-afternoon gold over deep green beds, terracotta
// paths, cream panels — the same warm light on the HUD as on the soil. All art is drawn in
// code; every plant is recognisable at every growth stage.

import { FIELD, FONT, LAYOUT, PALETTE } from './config.js';
import { CROPS, STAGE_BUDDING, STAGE_GROWING, STAGE_MATURE, STAGE_SPROUT, cropById, growthStage, isFavoured } from './crops.js';
import { PEST_APHID, PEST_CROW, PEST_SNAIL } from './pests.js';
import { TOOL_CAN, TOOL_HAND, TOOL_TROWEL } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_SUMMARY = 'summary';
export const SCREEN_OVER = 'over';

const TOP_H = LAYOUT.topH;
const LEFT_W = LAYOUT.leftW;
const RIGHT_X = FIELD.width - LAYOUT.rightW - 8;
const RIGHT_W = LAYOUT.rightW;
const GARDEN_X = LAYOUT.gardenX;
const GARDEN_Y = LAYOUT.gardenY;
const PLOT_W = LAYOUT.plotW;
const PLOT_H = LAYOUT.plotH;
const PLOT_GAP_X = LAYOUT.plotGapX;
const PLOT_GAP_Y = LAYOUT.plotGapY;

export function plotRect(col, row) {
  return {
    x: GARDEN_X + 6 + col * (PLOT_W + PLOT_GAP_X),
    y: GARDEN_Y + 6 + row * (PLOT_H + PLOT_GAP_Y),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotIndexAt(x, y) {
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      const r = plotRect(col, row);
      if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return row * 6 + col;
    }
  }
  return -1;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const fonts = new Map();

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  function text(value, x, y, size, color, align, weight) {
    const key = `${size}:${weight ?? ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? `${weight} ` : ''}${size}px ${FONT}`);
    ctx.font = fonts.get(key);
    ctx.fillStyle = color;
    ctx.textAlign = align ?? 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(value, x, y);
  }

  function textWidth(value, size, weight) {
    const key = `${size}:${weight ?? ''}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ? `${weight} ` : ''}${size}px ${FONT}`);
    ctx.font = fonts.get(key);
    return ctx.measureText(value).width;
  }

  // ---- the sky, hills and sun behind everything ----

  function drawBackdrop(season, golden) {
    const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    grad.addColorStop(0, golden ? '#f2b25a' : season.sky);
    grad.addColorStop(0.55, golden ? '#e89a4e' : '#f7dc9a');
    grad.addColorStop(1, '#8a6a44');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun, low and warm.
    ctx.fillStyle = golden ? '#ffdf8a' : '#fff3c4';
    ctx.beginPath();
    ctx.arc(FIELD.width - 150, golden ? 120 : 84, golden ? 44 : 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ctx.beginPath();
    ctx.arc(FIELD.width - 150, golden ? 120 : 84, golden ? 66 : 52, 0, Math.PI * 2);
    ctx.fill();
    // Rolling hills at the back of the garden.
    ctx.fillStyle = '#6d8a4a';
    ctx.beginPath();
    ctx.moveTo(0, 300);
    ctx.quadraticCurveTo(320, 220, 640, 290);
    ctx.quadraticCurveTo(960, 350, 1280, 270);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#5c7a3e';
    ctx.beginPath();
    ctx.moveTo(0, 380);
    ctx.quadraticCurveTo(400, 310, 800, 370);
    ctx.quadraticCurveTo(1080, 410, 1280, 350);
    ctx.lineTo(1280, 720);
    ctx.lineTo(0, 720);
    ctx.closePath();
    ctx.fill();
    // A distant cottage and fence posts, for the setting's sake.
    ctx.fillStyle = '#7a5236';
    ctx.fillRect(52, 318, 64, 40);
    ctx.fillStyle = '#c96a2b';
    ctx.beginPath();
    ctx.moveTo(44, 320);
    ctx.lineTo(84, 292);
    ctx.lineTo(124, 320);
    ctx.closePath();
    ctx.fill();
  }

  function panel(x, y, w, h) {
    ctx.fillStyle = 'rgba(46, 33, 24, 0.18)';
    roundRect(ctx, x + 3, y + 4, w, h, 10);
    ctx.fill();
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 10);
    ctx.stroke();
  }

  function bar(x, y, w, h, frac, fill, back) {
    ctx.fillStyle = back;
    roundRect(ctx, x, y, w, h, h / 2);
    ctx.fill();
    if (frac > 0) {
      ctx.fillStyle = fill;
      roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
      ctx.fill();
    }
  }

  // ---- plants: one drawing per crop, distinct at every stage ----

  function drawLeaves(cx, baseY, size, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(cx - size * 0.55, baseY - size * 0.5, size * 0.62, size * 0.3, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + size * 0.55, baseY - size * 0.5, size * 0.62, size * 0.3, 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPlant(crop, stage, cx, baseY, w) {
    const s = w / 118;
    if (stage === 0) {
      // Seeds: three dots pressed into the soil.
      ctx.fillStyle = '#3d2b1f';
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.arc(cx + i * 14 * s, baseY - 8 * s, 3.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    if (stage === STAGE_SPROUT) {
      ctx.strokeStyle = crop.leaf;
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(cx, baseY);
      ctx.lineTo(cx, baseY - 16 * s);
      ctx.stroke();
      drawLeaves(cx, baseY - 8 * s, 12 * s, crop.sprout);
      return;
    }
    // Stem for growing and up.
    const height = stage === STAGE_GROWING ? 34 : stage === STAGE_BUDDING ? 48 : 58;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.moveTo(cx, baseY);
    ctx.quadraticCurveTo(cx + 4 * s, baseY - height * 0.6 * s, cx, baseY - height * s);
    ctx.stroke();
    drawLeaves(cx, baseY - 12 * s, 16 * s, crop.leaf);
    drawLeaves(cx, baseY - height * 0.55 * s, 13 * s, crop.leaf);
    if (stage === STAGE_GROWING) return;
    if (crop.id === 'sunflower') {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx, baseY - (height + 8) * s, (stage === STAGE_MATURE ? 17 : 11) * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit2;
      ctx.beginPath();
      ctx.arc(cx, baseY - (height + 8) * s, (stage === STAGE_MATURE ? 9 : 6) * s, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (crop.id === 'pumpkin') {
      const r = (stage === STAGE_MATURE ? 24 : 15) * s;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 12 * s, r, r * 0.78, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = crop.fruit2;
      ctx.lineWidth = 2 * s;
      for (let i = -1; i <= 1; i += 1) {
        ctx.beginPath();
        ctx.moveTo(cx + i * r * 0.45, baseY - 12 * s - r * 0.7);
        ctx.quadraticCurveTo(cx + i * r * 0.55, baseY - 12 * s, cx + i * r * 0.45, baseY - 12 * s + r * 0.7);
        ctx.stroke();
      }
      return;
    }
    if (crop.id === 'lettuce') {
      ctx.fillStyle = crop.fruit;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.ellipse(cx + (i - 1) * 12 * s, baseY - (14 + i * 4) * s, 13 * s, 10 * s, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = crop.fruit2;
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 26 * s, 9 * s, 7 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    // Fruiting crops: tomatoes, strawberries, peas, carrots, radishes.
    const fruitR = stage === STAGE_MATURE ? 9 : 5.5;
    const spots = crop.id === 'pea' ? [[-14, -30], [10, -38], [0, -48]] : [[-13, -32], [12, -26], [0, -44], [16, -42]];
    for (const [dx, dy] of spots) {
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(cx + dx * s, baseY + dy * s, fruitR * s, 0, Math.PI * 2);
      ctx.fill();
      if (crop.id === 'radish' || crop.id === 'strawberry') {
        ctx.fillStyle = crop.fruit2;
        ctx.beginPath();
        ctx.arc(cx + dx * s - 2 * s, baseY + dy * s - 2 * s, fruitR * 0.35 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (stage === STAGE_MATURE) {
      // A ripe glow so a ready crop reads at a glance.
      ctx.strokeStyle = 'rgba(242, 201, 76, 0.9)';
      ctx.lineWidth = 2.5 * s;
      ctx.beginPath();
      ctx.arc(cx, baseY - 30 * s, 34 * s, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawPest(kind, cx, baseY, w) {
    const s = w / 118;
    if (kind === PEST_APHID) {
      ctx.fillStyle = '#8a9a3a';
      for (const [dx, dy] of [[-10, -34], [4, -42], [12, -30], [-2, -26]]) {
        ctx.beginPath();
        ctx.arc(cx + dx * s, baseY + dy * s, 3.5 * s, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    if (kind === PEST_SNAIL) {
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath();
      ctx.arc(cx + 8 * s, baseY - 8 * s, 10 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a6f52';
      ctx.lineWidth = 2 * s;
      ctx.beginPath();
      ctx.arc(cx + 8 * s, baseY - 8 * s, 5 * s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#e8dcc0';
      ctx.beginPath();
      ctx.ellipse(cx - 6 * s, baseY - 4 * s, 12 * s, 4 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      return;
    }
    if (kind === PEST_CROW) {
      ctx.fillStyle = '#23232e';
      ctx.beginPath();
      ctx.ellipse(cx, baseY - 22 * s, 16 * s, 11 * s, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 14 * s, baseY - 32 * s, 7 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(cx + 20 * s, baseY - 32 * s);
      ctx.lineTo(cx + 28 * s, baseY - 29 * s);
      ctx.lineTo(cx + 20 * s, baseY - 28 * s);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#f2c94c';
      ctx.beginPath();
      ctx.arc(cx + 16 * s, baseY - 34 * s, 1.8 * s, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawWeed(cx, baseY, w) {
    const s = w / 118;
    ctx.strokeStyle = '#3f6b2f';
    ctx.lineWidth = 3 * s;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(cx + i * 8 * s, baseY);
      ctx.quadraticCurveTo(cx + i * 12 * s, baseY - 22 * s, cx + i * 16 * s, baseY - 30 * s);
      ctx.stroke();
    }
  }

  // ---- one bed ----

  function drawPlot(plot, rect, hovered, golden) {
    const wet = plot.moisture > 0;
    ctx.fillStyle = 'rgba(46, 33, 24, 0.25)';
    roundRect(ctx, rect.x + 2, rect.y + 3, rect.w, rect.h, 8);
    ctx.fill();
    ctx.fillStyle = wet ? PALETTE.soilDark : PALETTE.soil;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.fill();
    // Furrows.
    ctx.strokeStyle = wet ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 2;
    for (let i = 1; i <= 3; i += 1) {
      const y = rect.y + (rect.h * i) / 4;
      ctx.beginPath();
      ctx.moveTo(rect.x + 8, y);
      ctx.lineTo(rect.x + rect.w - 8, y);
      ctx.stroke();
    }
    ctx.strokeStyle = PALETTE.bedEdge;
    ctx.lineWidth = 2;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
    ctx.stroke();
    const cx = rect.x + rect.w / 2;
    const baseY = rect.y + rect.h - 18;
    if (plot.weed) drawWeed(cx, baseY, rect.w);
    if (plot.crop !== null) {
      const crop = cropById(plot.crop);
      drawPlant(crop, growthStage(plot.progress), cx, baseY, rect.w);
      if (plot.pest !== null) drawPest(plot.pest, cx, baseY, rect.w);
      if (plot.progress >= 100) {
        text('READY', rect.x + rect.w / 2, rect.y + 16, 12, '#ffe9a8', 'center', 'bold');
      } else if (plot.progress > 0) {
        bar(rect.x + 10, rect.y + rect.h - 8, rect.w - 20, 5, plot.progress / 100, PALETTE.greenLight, 'rgba(0,0,0,0.35)');
      }
    } else if (plot.pest === null && !plot.weed) {
      text('empty', cx, rect.y + 22, 11, 'rgba(255,246,224,0.55)', 'center');
    }
    // Moisture drops, top-left; fertility dots, top-right.
    for (let i = 0; i < plot.moisture; i += 1) {
      ctx.fillStyle = PALETTE.water;
      ctx.beginPath();
      ctx.arc(rect.x + 12 + i * 11, rect.y + 12, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i < plot.fertility ? PALETTE.gold : 'rgba(0,0,0,0.3)';
      ctx.beginPath();
      ctx.arc(rect.x + rect.w - 12 - i * 11, rect.y + 12, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (plot.justWatered > 0) {
      ctx.fillStyle = `rgba(79, 168, 216, ${Math.min(0.5, plot.justWatered)})`;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.fill();
    }
    if (hovered) {
      ctx.strokeStyle = '#ffe9a8';
      ctx.lineWidth = 3;
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 8);
      ctx.stroke();
    }
  }

  // ---- Mabel, the gardener, watering can in hand ----

  function drawMabel(x, y, scale) {
    const s = scale;
    // Straw hat.
    ctx.fillStyle = '#e9c46a';
    ctx.beginPath();
    ctx.ellipse(x, y - 34 * s, 26 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x, y - 36 * s, 15 * s, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = '#c96a2b';
    ctx.fillRect(x - 15 * s, y - 36 * s, 30 * s, 4 * s);
    // Face and hair.
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath();
    ctx.arc(x, y - 20 * s, 13 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7a4a21';
    ctx.beginPath();
    ctx.arc(x - 11 * s, y - 16 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x + 11 * s, y - 16 * s, 5 * s, 0, Math.PI * 2);
    ctx.fill();
    // Dress.
    ctx.fillStyle = '#5c8a3c';
    ctx.beginPath();
    ctx.moveTo(x - 12 * s, y - 8 * s);
    ctx.lineTo(x + 12 * s, y - 8 * s);
    ctx.lineTo(x + 18 * s, y + 22 * s);
    ctx.lineTo(x - 18 * s, y + 22 * s);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff6e0';
    ctx.fillRect(x - 12 * s, y - 8 * s, 24 * s, 6 * s);
    // Arm out, holding the watering can.
    ctx.strokeStyle = '#f2c9a0';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(x + 10 * s, y - 4 * s);
    ctx.lineTo(x + 30 * s, y + 6 * s);
    ctx.stroke();
    drawWateringCan(x + 38 * s, y + 14 * s, 0.9 * s);
  }

  function drawWateringCan(x, y, scale) {
    const s = scale;
    ctx.fillStyle = '#4fa8d8';
    ctx.beginPath();
    ctx.ellipse(x, y, 13 * s, 10 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2f7fb0';
    ctx.fillRect(x - 13 * s, y - 12 * s, 26 * s, 6 * s);
    // Spout.
    ctx.strokeStyle = '#4fa8d8';
    ctx.lineWidth = 5 * s;
    ctx.beginPath();
    ctx.moveTo(x + 11 * s, y - 4 * s);
    ctx.lineTo(x + 24 * s, y - 12 * s);
    ctx.stroke();
    ctx.fillStyle = '#2f7fb0';
    ctx.beginPath();
    ctx.arc(x + 25 * s, y - 13 * s, 4 * s, 0, Math.PI * 2);
    ctx.fill();
    // Handle.
    ctx.strokeStyle = '#2f7fb0';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.arc(x - 4 * s, y - 8 * s, 10 * s, Math.PI * 0.9, Math.PI * 1.9);
    ctx.stroke();
  }

  // ---- the top bar: purse, water, calendar, market goal ----

  function drawTopBar(state) {
    ctx.fillStyle = 'rgba(46, 33, 24, 0.82)';
    ctx.fillRect(0, 0, FIELD.width, TOP_H);
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(30, 28, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9382b';
    ctx.beginPath();
    ctx.arc(30, 28, 4, 0, Math.PI * 2);
    ctx.fill();
    text('MARIGOLD HOLLOW', 48, 35, 22, '#fff6e0', 'left', 'bold');
    // Coins.
    ctx.fillStyle = PALETTE.coin;
    ctx.beginPath();
    ctx.arc(300, 28, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6f52';
    text('C', 300, 32, 12, '#8a6f52', 'center', 'bold');
    text(`${state.coins} coins`, 316, 35, 18, '#fff6e0', 'left', 'bold');
    // Water in the can.
    drawWateringCan(446, 30, 0.85);
    text(`Water ${state.water}/12`, 464, 35, 18, '#bfe3f5', 'left', 'bold');
    // Season and day, centred further right so it never meets the water.
    const seasonText = `${state.season.name} · Day ${state.day}/28 · ${((state.day - 1) % 7) + 1}/7`;
    text(seasonText, 720, 35, 18, '#fff6e0', 'center', 'bold');
    // Market goal, right.
    const goalText = `Market ${state.earned}/2500 coins · ${state.harvested}/250 crops`;
    text(goalText, 1264, 24, 15, '#ffe9a8', 'right', 'bold');
    bar(1050, 32, 214, 8, state.earned / 2500, PALETTE.gold, 'rgba(255,255,255,0.25)');
    bar(1050, 44, 214, 8, state.harvested / 250, PALETTE.greenLight, 'rgba(255,255,255,0.25)');
  }

  // ---- the left panel: Mabel, tools, seeds, compost, well ----

  function drawLeftPanel(state, mouse) {
    panel(8, TOP_H + 8, LEFT_W, FIELD.height - TOP_H - 16);
    drawMabel(40, 130, 0.85);
    text('Mabel Wren', 98, 110, 15, PALETTE.text, 'left', 'bold');
    text('Keeper of', 98, 128, 12, PALETTE.muted, 'left');
    text('Marigold Hollow', 98, 144, 12, PALETTE.muted, 'left');
    text('TOOLS  (H / W / T)', 16, 178, 12, PALETTE.muted, 'left', 'bold');
    const tools = [
      { id: TOOL_HAND, name: 'Hand — plant · pick', y: 186 },
      { id: TOOL_CAN, name: 'Watering can', y: 226 },
      { id: TOOL_TROWEL, name: 'Trowel — weed · pest', y: 266 },
    ];
    for (const tool of tools) {
      const active = state.tool === tool.id;
      ctx.fillStyle = active ? PALETTE.accent : '#efe3c8';
      roundRect(ctx, 16, tool.y, 172, 34, 8);
      ctx.fill();
      ctx.strokeStyle = active ? '#8a4a1a' : PALETTE.panelEdge;
      ctx.lineWidth = 2;
      roundRect(ctx, 16, tool.y, 172, 34, 8);
      ctx.stroke();
      text(tool.name, 26, tool.y + 22, 13, active ? '#fff6e0' : PALETTE.text, 'left', active ? 'bold' : '');
    }
    text('SEEDS  (keys 1–8, click to buy 1)', 16, 322, 12, PALETTE.muted, 'left', 'bold');
    for (let i = 0; i < CROPS.length; i += 1) {
      const crop = CROPS[i];
      const y = 330 + i * 33;
      const selected = state.selectedSeed === crop.id;
      const favoured = isFavoured(crop, state.season.id);
      ctx.fillStyle = selected ? '#ffe9a8' : '#f7efdc';
      roundRect(ctx, 16, y, 172, 30, 7);
      ctx.fill();
      ctx.strokeStyle = selected ? PALETTE.accent : '#e0cba6';
      ctx.lineWidth = selected ? 2 : 1;
      roundRect(ctx, 16, y, 172, 30, 7);
      ctx.stroke();
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(30, y + 15, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.leaf;
      ctx.beginPath();
      ctx.ellipse(30, y + 8, 6, 3, -0.4, 0, Math.PI * 2);
      ctx.fill();
      text(`${i + 1} ${crop.name}`, 42, y + 19, 13, PALETTE.text, 'left', selected ? 'bold' : '');
      if (favoured) text('★', 118, y + 19, 13, PALETTE.gold, 'left', 'bold');
      text(`${crop.cost}c`, 132, y + 19, 12, PALETTE.muted, 'left');
      text(`x${state.seeds[crop.id]}`, 162, y + 19, 13, state.seeds[crop.id] > 0 ? PALETTE.text : PALETTE.danger, 'left', 'bold');
    }
    // Compost toggle and the well.
    ctx.fillStyle = state.compostMode ? PALETTE.greenDark : '#efe3c8';
    roundRect(ctx, 16, 602, 84, 30, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    roundRect(ctx, 16, 602, 84, 30, 8);
    ctx.stroke();
    text('Compost (C)', 58, 621, 12, state.compostMode ? '#fff6e0' : PALETTE.text, 'center', 'bold');
    ctx.fillStyle = '#d8ecf5';
    roundRect(ctx, 108, 602, 80, 30, 8);
    ctx.fill();
    ctx.strokeStyle = PALETTE.panelEdge;
    roundRect(ctx, 108, 602, 80, 30, 8);
    ctx.stroke();
    text('Well (R)', 148, 621, 12, PALETTE.text, 'center', 'bold');
    text('★ = loves this season', 16, 654, 11, PALETTE.muted, 'left');
    text('H hand · W can · T trowel', 16, 672, 11, PALETTE.muted, 'left');
    text('E end day · P pause · M mute', 16, 690, 11, PALETTE.muted, 'left');
  }

  // ---- the right panel: calendar, orders, log ----

  function drawRightPanel(state) {
    panel(RIGHT_X, TOP_H + 8, RIGHT_W, FIELD.height - TOP_H - 16);
    text(`${state.season.name.toUpperCase()} — SEASON CALENDAR`, RIGHT_X + 14, 92, 13, PALETTE.text, 'left', 'bold');
    text(state.season.note, RIGHT_X + 14, 110, 11, PALETTE.muted, 'left');
    // Seven day boxes; today is gold, past days are struck through.
    const dayInSeason = ((state.day - 1) % 7) + 1;
    const seasonStart = state.day - dayInSeason + 1;
    for (let d = 0; d < 7; d += 1) {
      const x = RIGHT_X + 14 + d * 40;
      const dayNum = seasonStart + d;
      const isToday = d + 1 === dayInSeason;
      ctx.fillStyle = isToday ? PALETTE.gold : dayNum < state.day ? '#e0d5bd' : '#f7efdc';
      roundRect(ctx, x, 120, 36, 40, 7);
      ctx.fill();
      ctx.strokeStyle = isToday ? '#8a4a1a' : PALETTE.panelEdge;
      ctx.lineWidth = isToday ? 2 : 1;
      roundRect(ctx, x, 120, 36, 40, 7);
      ctx.stroke();
      text(`D${dayNum}`, x + 18, 137, 11, isToday ? '#fff6e0' : PALETTE.text, 'center', 'bold');
      text(d + 1 === dayInSeason ? 'TODAY' : dayNum < state.day ? 'done' : `day ${d + 1}`, x + 18, 152, 9, isToday ? '#fff6e0' : PALETTE.muted, 'center');
    }
    const weatherText = state.weather === 'rain' ? 'Rain — beds soak free' : state.weather === 'sun' ? 'Sunny — beds dry fast' : 'Cloudy — a mild day';
    text(weatherText, RIGHT_X + 14, 178, 12, PALETTE.text, 'left');
    text(`${28 - state.day} days to the Winter Market`, RIGHT_X + 14, 196, 12, PALETTE.accent, 'left', 'bold');

    // Market orders.
    text('MARKET ORDERS — sell at a bonus', RIGHT_X + 14, 222, 13, PALETTE.text, 'left', 'bold');
    for (let i = 0; i < 3; i += 1) {
      const y = 230 + i * 94;
      const order = state.orders[i];
      ctx.fillStyle = '#f7efdc';
      roundRect(ctx, RIGHT_X + 8, y, RIGHT_W - 16, 86, 8);
      ctx.fill();
      ctx.strokeStyle = PALETTE.panelEdge;
      ctx.lineWidth = 1;
      roundRect(ctx, RIGHT_X + 8, y, RIGHT_W - 16, 86, 8);
      ctx.stroke();
      if (order === undefined) {
        text('— filled —', RIGHT_X + 22, y + 30, 13, PALETTE.muted, 'left');
        continue;
      }
      const have = state.basket[order.crop];
      const ready = have >= order.qty;
      text(order.folk, RIGHT_X + 22, y + 22, 14, PALETTE.text, 'left', 'bold');
      text(`wants ${order.qty} ${order.cropName} — pays ${order.pay} coins`, RIGHT_X + 22, y + 42, 12, PALETTE.text, 'left');
      text(`you have ${have}/${order.qty}`, RIGHT_X + 22, y + 62, 12, ready ? PALETTE.good : PALETTE.danger, 'left', 'bold');
      ctx.fillStyle = ready ? PALETTE.greenDark : '#d8cbb2';
      roundRect(ctx, RIGHT_X + 196, y + 56, 82, 22, 6);
      ctx.fill();
      text(ready ? 'FILL ✓' : 'FILL', RIGHT_X + 237, y + 72, 12, ready ? '#fff6e0' : PALETTE.muted, 'center', 'bold');
    }

    // The garden log: named events, newest first, trimmed to the panel.
    text('GARDEN LOG', RIGHT_X + 14, 528, 13, PALETTE.text, 'left', 'bold');
    for (let i = 0; i < Math.min(5, state.log.length); i += 1) {
      let line = `· ${state.log[i]}`;
      while (line.length > 0 && textWidth(line, 11.5) > 272) line = line.slice(0, -1);
      if (line !== `· ${state.log[i]}`) line = `${line.slice(0, -1)}…`;
      text(line, RIGHT_X + 14, 548 + i * 19, 11.5, i === 0 ? PALETTE.text : PALETTE.muted, 'left');
    }

    // Basket and the sell button, on their own rows so nothing overlaps.
    const basketTotal = CROPS.reduce((n, c) => n + state.basket[c.id], 0);
    text(`HARVEST BASKET — ${basketTotal} crops`, RIGHT_X + 14, 650, 13, PALETTE.text, 'left', 'bold');
    const held = CROPS.filter((c) => state.basket[c.id] > 0).map((c) => `${c.name} x${state.basket[c.id]}`).join(' · ');
    let heldText = held === '' ? 'Nothing picked yet.' : held;
    while (heldText.length > 0 && textWidth(heldText, 11.5) > 272) heldText = heldText.slice(0, -1);
    if (heldText !== held && held !== '') heldText = `${heldText.slice(0, -1)}…`;
    text(heldText, RIGHT_X + 14, 668, 11.5, PALETTE.muted, 'left');
    ctx.fillStyle = basketTotal > 0 ? PALETTE.accent : '#d8cbb2';
    roundRect(ctx, RIGHT_X + 8, 678, RIGHT_W - 16, 30, 8);
    ctx.fill();
    text(`SELL ALL (${basketTotal})`, RIGHT_X + RIGHT_W / 2, 698, 13, basketTotal > 0 ? '#fff6e0' : PALETTE.muted, 'center', 'bold');
  }

  // ---- the bottom bar: hints and the End Day button ----

  function drawBottomBar(state) {
    const hint = state.tool === TOOL_CAN
      ? 'Click a crop bed to water it (1 water). The can holds 12 — refill at the well.'
      : state.tool === TOOL_TROWEL
        ? 'Click a weed, a pest, or a bed to tend it. Compost mode feeds the soil for 3 coins.'
        : 'Click an empty bed to plant the selected seed. Click a READY crop to harvest it.';
    text(hint, GARDEN_X, 664, 13, '#fff6e0', 'left');
    text('Click a bed, or press E when the day is done.', GARDEN_X, 690, 12, 'rgba(255,246,224,0.7)', 'left');
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, 800, 648, 164, 44, 10);
    ctx.fill();
    ctx.strokeStyle = '#8a4a1a';
    ctx.lineWidth = 2;
    roundRect(ctx, 800, 648, 164, 44, 10);
    ctx.stroke();
    text('END DAY  (E)', 882, 676, 16, '#3d2b1f', 'center', 'bold');
  }

  // ---- the garden itself ----

  function drawGarden(state, hoveredPlot) {
    ctx.fillStyle = 'rgba(46, 33, 24, 0.35)';
    roundRect(ctx, GARDEN_X - 4, GARDEN_Y - 4, LAYOUT.gardenW + 8, LAYOUT.gardenH + 8, 12);
    ctx.fill();
    // Terracotta path strips between the bed rows.
    ctx.fillStyle = PALETTE.path;
    for (let row = 0; row < 4; row += 1) {
      const y = GARDEN_Y + 6 + row * (PLOT_H + PLOT_GAP_Y) + PLOT_H + 2;
      ctx.fillRect(GARDEN_X + 2, y, LAYOUT.gardenW - 4, 6);
    }
    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 6; col += 1) {
        const index = row * 6 + col;
        drawPlot(state.plots[index], plotRect(col, row), hoveredPlot === index, false);
      }
    }
  }

  // ---- screens ----

  function drawTitlePanel(state, best) {
    ctx.fillStyle = 'rgba(46, 33, 24, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(290, 110, 700, 500);
    drawMabel(318, 218, 1.05);
    text('MARIGOLD HOLLOW', 640, 190, 44, PALETTE.text, 'center', 'bold');
    text('Mabel Wren tends her terraced hillside garden', 640, 224, 18, PALETTE.muted, 'center');
    text('through four seasons — to the Winter Market.', 640, 248, 18, PALETTE.muted, 'center');
    const lines = [
      'Plant 8 crops on 24 beds — radishes in a day, pumpkins in four.',
      'Water carries between days. So does the soil — feed it, or rotate.',
      'Aphids, Sir Escargot and Cawley the crow will cost you harvests.',
      'Fill the village orders, sell the rest, and reach the Market goal:',
      '2500 coins and 250 crops harvested by the end of Day 28.',
    ];
    for (let i = 0; i < lines.length; i += 1) text(lines[i], 640, 292 + i * 26, 15, PALETTE.text, 'center');
    text('Click a bed to plant · W to water · E to end the day', 640, 448, 14, PALETTE.accent, 'center', 'bold');
    text('Press Space or click to start', 640, 480, 18, PALETTE.accent, 'center', 'bold');
    if (best > 0) text(`Best market yet: ${best} coins earned`, 640, 516, 14, PALETTE.muted, 'center');
    text('24 beds · 8 crops · 15 orders · 4 pests · 4 seasons', 640, 548, 13, PALETTE.muted, 'center');
  }

  function drawSummaryPanel(state) {
    const s = state.summary;
    if (s === null) return;
    ctx.fillStyle = 'rgba(46, 33, 24, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(340, 110, 600, 470);
    text(s.won ? 'THE MARKET GOAL IS MET!' : s.lost ? 'THE WINTER MARKET CAME' : `DAY ${s.day} — ${s.season.toUpperCase()}`, 640, 170, 30, PALETTE.text, 'center', 'bold');
    const rows = [
      `Crops that ripened today: ${s.grew}`,
      `Crops harvested today: ${s.harvested}`,
      `Coins earned today: ${s.earned}`,
      s.stolen > 0 ? `Crops Cawley carried away: ${s.stolen}` : null,
      s.newPests > 0 ? `New troubles overnight: ${s.newPests}` : null,
      `Purse now: ${s.coins} coins`,
      `Market goal: ${s.earnedTotal}/2500 coins · ${s.harvestedTotal}/250 crops`,
    ].filter((r) => r !== null);
    for (let i = 0; i < rows.length; i += 1) text(rows[i], 640, 214 + i * 28, 16, PALETTE.text, 'center');
    let y = 214 + rows.length * 28 + 6;
    for (let i = 0; i < s.events.length; i += 1) {
      text(`· ${s.events[i]}`, 640, y + i * 22, 13, PALETTE.muted, 'center');
    }
    y += s.events.length * 22 + 10;
    if (s.seasonChanged) {
      text(`Tomorrow: ${s.nextSeason} begins.`, 640, y, 15, PALETTE.accent, 'center', 'bold');
      y += 30;
    }
    // Goal progress bars, so the panel shows the whole run at a glance.
    text('Market goal progress', 640, y, 13, PALETTE.muted, 'center', 'bold');
    y += 12;
    text(`Coins ${s.earnedTotal}/2500`, 440, y + 16, 13, PALETTE.text, 'left');
    bar(560, y + 6, 280, 12, s.earnedTotal / 2500, PALETTE.gold, '#e0d5bd');
    y += 30;
    text(`Crops ${s.harvestedTotal}/250`, 440, y + 16, 13, PALETTE.text, 'left');
    bar(560, y + 6, 280, 12, s.harvestedTotal / 250, PALETTE.greenLight, '#e0d5bd');
    if (s.won) text('Marigold Hollow feeds the whole village. Mabel did it!', 640, 470, 16, PALETTE.good, 'center', 'bold');
    if (s.lost) text(state.loseReason, 640, 470, 14, PALETTE.danger, 'center');
    const label = s.lastDay || s.won || s.lost ? 'See the result' : `Begin Day ${s.day + 1}  (Space)`;
    ctx.fillStyle = PALETTE.gold;
    roundRect(ctx, 540, 510, 200, 44, 10);
    ctx.fill();
    ctx.strokeStyle = '#8a4a1a';
    ctx.lineWidth = 2;
    roundRect(ctx, 540, 510, 200, 44, 10);
    ctx.stroke();
    text(label, 640, 538, 16, '#3d2b1f', 'center', 'bold');
  }

  function drawOverPanel(state, best) {
    ctx.fillStyle = 'rgba(46, 33, 24, 0.6)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(340, 150, 600, 420);
    text(state.won ? 'HARVEST FESTIVAL!' : 'THE GARDEN RESTS', 640, 220, 36, state.won ? PALETTE.good : PALETTE.text, 'center', 'bold');
    const lines = state.won
      ? ['Mabel Wren met the Winter Market goal.', `Coins earned: ${state.earned} · Crops harvested: ${state.harvested}`, `Best market yet: ${Math.max(best, state.earned)} coins earned`]
      : [state.loseReason, `Coins earned: ${state.earned} · Crops harvested: ${state.harvested}`, 'The terraces will wait for spring. Try again?'];
    for (let i = 0; i < lines.length; i += 1) text(lines[i], 640, 272 + i * 30, 16, PALETTE.text, 'center');
    text('Press Space or click to play again', 640, 430, 18, PALETTE.accent, 'center', 'bold');
  }

  function drawPausedPanel() {
    ctx.fillStyle = 'rgba(46, 33, 24, 0.5)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(440, 260, 400, 200);
    text('Paused', 640, 330, 32, PALETTE.text, 'center', 'bold');
    text('The beds will wait for you.', 640, 368, 15, PALETTE.muted, 'center');
    text('Press P to resume', 640, 404, 15, PALETTE.accent, 'center', 'bold');
  }

  // ---- the watering-can cursor ----

  function drawCursorCan(mouse, state) {
    if (mouse.x < 0 || state.tool !== TOOL_CAN) return;
    // The mouse arrives in field coordinates; draw the can right where it hovers.
    const fx = mouse.x;
    const fy = mouse.y;
    drawWateringCan(fx + 8, fy - 6, 1.1);
    // A few drops while hovering a bed.
    if (plotIndexAt(fx, fy) >= 0) {
      ctx.fillStyle = 'rgba(79, 168, 216, 0.85)';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(fx + 30 + i * 4, fy + 8 + i * 7, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, opts) {
    const golden = opts !== undefined && opts.golden === true;
    const mouse = opts !== undefined && opts.mouse !== undefined ? opts.mouse : { x: -1, y: -1 };
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = PALETTE.backdrop;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawBackdrop(state.season, golden);
    const hovered = screen === SCREEN_PLAY && mouse.x >= 0 ? plotIndexAt(mouse.x, mouse.y) : -1;
    if (screen === SCREEN_TITLE) {
      drawGarden(state, -1);
      drawTitlePanel(state, best);
      return;
    }
    drawTopBar(state);
    drawLeftPanel(state, mouse);
    drawRightPanel(state);
    drawGarden(state, hovered);
    drawBottomBar(state);
    drawCursorCan(mouse, state);
    if (screen === SCREEN_SUMMARY) drawSummaryPanel(state);
    else if (screen === SCREEN_PAUSED) drawPausedPanel();
    else if (screen === SCREEN_OVER) drawOverPanel(state, best);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, view };
}

// ---- click targets, shared by the game loop and the renderer ----

export const BUTTONS = {
  toolHand: { x: 16, y: 186, w: 172, h: 34 },
  toolCan: { x: 16, y: 226, w: 172, h: 34 },
  toolTrowel: { x: 16, y: 266, w: 172, h: 34 },
  compost: { x: 16, y: 602, w: 84, h: 30 },
  well: { x: 108, y: 602, w: 80, h: 30 },
  endDay: { x: 800, y: 648, w: 164, h: 44 },
  sellAll: { x: RIGHT_X + 8, y: 678, w: RIGHT_W - 16, h: 30 },
  summaryContinue: { x: 540, y: 510, w: 200, h: 44 },
};

export function seedRect(index) {
  return { x: 16, y: 330 + index * 33, w: 172, h: 30 };
}

export function orderRect(index) {
  return { x: RIGHT_X + 8, y: 230 + index * 94, w: RIGHT_W - 16, h: 86 };
}

function inside(rect, x, y) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}

/**
 * What a click at field coordinates (x, y) hits: a plot, a named button, a seed row or an
 * order card — or null. The loop answers it; the renderer only draws the same rects.
 */
export function hitTest(x, y, screen) {
  if (screen === SCREEN_SUMMARY) {
    if (inside(BUTTONS.summaryContinue, x, y)) return { kind: 'button', id: 'summaryContinue' };
    return null;
  }
  if (screen !== SCREEN_PLAY) return null;
  if (inside(BUTTONS.toolHand, x, y)) return { kind: 'button', id: 'toolHand' };
  if (inside(BUTTONS.toolCan, x, y)) return { kind: 'button', id: 'toolCan' };
  if (inside(BUTTONS.toolTrowel, x, y)) return { kind: 'button', id: 'toolTrowel' };
  if (inside(BUTTONS.compost, x, y)) return { kind: 'button', id: 'compost' };
  if (inside(BUTTONS.well, x, y)) return { kind: 'button', id: 'well' };
  if (inside(BUTTONS.endDay, x, y)) return { kind: 'button', id: 'endDay' };
  if (inside(BUTTONS.sellAll, x, y)) return { kind: 'button', id: 'sellAll' };
  for (let i = 0; i < 8; i += 1) {
    if (inside(seedRect(i), x, y)) return { kind: 'seed', index: i };
  }
  for (let i = 0; i < 3; i += 1) {
    if (inside(orderRect(i), x, y)) return { kind: 'order', index: i };
  }
  const plot = plotIndexAt(x, y);
  if (plot >= 0) return { kind: 'plot', index: plot };
  return null;
}
