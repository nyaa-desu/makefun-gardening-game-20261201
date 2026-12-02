// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s
// steps for its animation timers, and the renderer paints what is there. The game moves
// between five screens: title, play, day summary, paused and game over.
//
// ?seed=N fixes the weather, pests and market orders. ?shot=cover|title|plant|summary
// (with &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, STEP } from './config.js';
import { CROPS } from './crops.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BAD, EVENT_COIN, EVENT_HARVEST, EVENT_LOSE, EVENT_PLANT, EVENT_TEND, EVENT_WATER, EVENT_WIN, TOOL_CAN, TOOL_HAND, TOOL_TROWEL } from './world.js';
import { ACTION_CONFIRM, ACTION_END_DAY, ACTION_MUTE, ACTION_PAUSE, ACTION_REFILL, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE, hitTest } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

/** Pointer position in field coordinates, for hover and the watering-can cursor. */
function fieldPoint(cssX, cssY) {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const view = renderer.view;
  return {
    x: ((cssX - rect.left) * dpr - view.x) / view.scale,
    y: ((cssY - rect.top) * dpr - view.y) / view.scale,
  };
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best, { golden: scene.golden, mouse: scene.mouse ?? { x: -1, y: -1 } });
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // The title screen's backdrop: a garden already growing, staged once at boot.
  stageShot('title', world);

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.unlock();
    announce('Playing. Plant, water, harvest — reach the Winter Market goal.');
  }

  function endDay() {
    const result = world.endDay();
    audio.day();
    if (result.events & EVENT_WIN) audio.win();
    screen = SCREEN_SUMMARY;
    announce(`Day ${result.summary.day} over. ${result.summary.earned} coins earned today.`);
  }

  function continueFromSummary() {
    const summary = world.state.summary;
    if (summary !== null && (summary.won === true || summary.lost === true || summary.lastDay === true)) {
      screen = SCREEN_OVER;
      if (world.state.earned > best) {
        best = world.state.earned;
        saveBest(best);
      }
      announce(world.state.won ? 'Harvest Festival! You met the Winter Market goal.' : 'The garden rests. The Market has come and gone.');
    } else {
      screen = SCREEN_PLAY;
      announce(`Day ${world.state.day}. ${world.state.season.name}.`);
    }
  }

  function playSoundFor(result) {
    if (result.events & EVENT_PLANT) audio.plant();
    else if (result.events & EVENT_WATER) audio.water();
    else if (result.events & EVENT_HARVEST) audio.harvest();
    else if (result.events & EVENT_TEND) audio.tend();
    else if (result.events & EVENT_COIN) audio.coin();
    else if (result.events & EVENT_BAD) audio.bad();
  }

  function handleClick() {
    const click = input.takeClick();
    if (click === null) return;
    audio.unlock();
    const point = fieldPoint(click.x, click.y);
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (screen === SCREEN_SUMMARY) {
      const hit = hitTest(point.x, point.y, screen);
      if (hit !== null && hit.kind === 'button') continueFromSummary();
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    const hit = hitTest(point.x, point.y, screen);
    if (hit === null) return;
    const state = world.state;
    if (hit.kind === 'plot') {
      const result = world.actOn(hit.index);
      playSoundFor(result);
      if (result.message !== '') announce(result.message);
      return;
    }
    if (hit.kind === 'seed') {
      const crop = CROPS[hit.index];
      if (state.seeds[crop.id] > 0) {
        state.selectedSeed = crop.id;
        announce(`${crop.name} selected.`);
      } else {
        const result = world.buySeed(crop.id);
        playSoundFor(result);
        announce(result.message);
      }
      return;
    }
    if (hit.kind === 'order') {
      const result = world.fulfillOrder(hit.index);
      playSoundFor(result);
      announce(result.message);
      return;
    }
    if (hit.kind !== 'button') return;
    if (hit.id === 'toolHand') state.tool = TOOL_HAND;
    else if (hit.id === 'toolCan') state.tool = TOOL_CAN;
    else if (hit.id === 'toolTrowel') state.tool = TOOL_TROWEL;
    else if (hit.id === 'compost') {
      state.compostMode = !state.compostMode;
      announce(state.compostMode ? 'Compost mode: click a bed to feed it (3 coins).' : 'Compost mode off.');
    } else if (hit.id === 'well') {
      const result = world.refill();
      playSoundFor(result);
      announce(result.message);
    } else if (hit.id === 'endDay') {
      endDay();
    } else if (hit.id === 'sellAll') {
      const result = world.sellAll();
      playSoundFor(result);
      announce(result.message);
    }
  }

  function handleKeys() {
    const actions = input.takeActions();
    for (const tool of input.takeToolPresses()) {
      if (screen === SCREEN_PLAY) world.state.tool = tool;
    }
    for (const index of input.takeSeedPresses()) {
      if (screen !== SCREEN_PLAY) continue;
      const crop = CROPS[index];
      if (crop !== undefined && world.state.seeds[crop.id] > 0) world.state.selectedSeed = crop.id;
    }
    if (input.takeCompostPress() && screen === SCREEN_PLAY) {
      world.state.compostMode = !world.state.compostMode;
    }
    if (actions & ACTION_MUTE) {
      const muted = audio.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE || screen === SCREEN_OVER) startGame();
      else if (screen === SCREEN_SUMMARY) continueFromSummary();
    }
    if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_PLAY) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_PLAY;
        announce('Playing.');
      }
    }
    if (actions & ACTION_END_DAY && screen === SCREEN_PLAY) endDay();
    if (actions & ACTION_REFILL && screen === SCREEN_PLAY) {
      const result = world.refill();
      playSoundFor(result);
      announce(result.message);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleKeys();
    handleClick();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP) {
        world.step(STEP);
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    const mouse = input.mouse();
    const fieldMouse = mouse.x < 0 ? { x: -1, y: -1 } : fieldPoint(mouse.x, mouse.y);
    renderer.draw(world.state, screen, best, { mouse: fieldMouse });
  }

  // Leaving the tab pauses a running game rather than letting a day end unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Marigold Hollow. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
