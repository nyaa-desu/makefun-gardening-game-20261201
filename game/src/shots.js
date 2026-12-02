// The screenshot scenes behind ?shot=cover|title|plant|summary. Each one stages a real game
// state — the same plots, crops, pests and orders a player would reach — and the renderer
// paints it exactly as the game paints it, so the frame is what a real game looks like and
// the same seed always gives the same frame. The cover is staged at the climax: Day 20 of
// 28, golden hour, the beds full of ripe pumpkins and tomatoes, pests at work, Mabel's can
// in hand over a thirsty bed.

import { CROPS } from './crops.js';
import { createRandom } from './random.js';
import { makeOrders } from './seasons.js';
import { seasonOf } from './seasons.js';
import { TOOL_CAN } from './world.js';
import { SCREEN_PLAY, SCREEN_SUMMARY, SCREEN_TITLE } from './render.js';

const STAGE_RANDOM = createRandom(20261201);

/** Set a plot's fields straight from a plan: crop, growth, water, fertility, trouble. */
function setPlot(world, index, patch) {
  Object.assign(world.state.plots[index], patch);
}

/** A garden of mixed crops at mixed stages, for the title screen's backdrop. */
function decorateTitleGarden(world) {
  const plan = [
    [0, 'radish', 100], [1, 'lettuce', 55], [2, 'carrot', 80], [3, 'pea', 30],
    [6, 'tomato', 90], [7, 'sunflower', 100], [8, 'strawberry', 65], [9, 'pumpkin', 45],
    [12, 'radish', 25], [13, 'carrot', 100], [14, 'tomato', 70], [15, 'lettuce', 100],
    [18, 'pea', 100], [19, 'sunflower', 50], [20, 'pumpkin', 100], [21, 'strawberry', 85],
  ];
  for (const [index, crop, progress] of plan) {
    setPlot(world, index, { crop, progress, moisture: 2, fertility: 2 });
  }
  setPlot(world, 5, { weed: true });
  setPlot(world, 22, { crop: 'tomato', progress: 100, moisture: 1, fertility: 2 });
  setPlot(world, 23, { crop: 'carrot', progress: 60, moisture: 2, fertility: 3 });
}

/**
 * Set `world` to the named scene and return the screen to draw over it, the best score to
 * show, and (for the cover and planting shots) where the watering can hovers.
 */
export function stageShot(name, world) {
  world.reset();
  const state = world.state;

  if (name === 'title') {
    decorateTitleGarden(world);
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'plant') {
    // Day 2 of Spring, just after rain: seeds in, sprouts up, Mabel watering.
    state.day = 2;
    state.season = seasonOf(2);
    state.weather = 'rain';
    state.coins = 34;
    state.earned = 6;
    state.water = 9;
    state.tool = TOOL_CAN;
    state.selectedSeed = 'radish';
    state.seeds = { radish: 3, lettuce: 2, carrot: 2, pea: 3, tomato: 2, sunflower: 2, pumpkin: 1, strawberry: 1 };
    setPlot(world, 0, { crop: 'radish', progress: 45, moisture: 3, fertility: 2, justWatered: 0.8 });
    setPlot(world, 1, { crop: 'radish', progress: 40, moisture: 3, fertility: 2 });
    setPlot(world, 2, { crop: 'lettuce', progress: 30, moisture: 3, fertility: 2 });
    setPlot(world, 6, { crop: 'pea', progress: 15, moisture: 3, fertility: 2 });
    setPlot(world, 7, { crop: 'carrot', progress: 10, moisture: 3, fertility: 2 });
    setPlot(world, 8, { crop: 'radish', progress: 5, moisture: 2, fertility: 2 });
    setPlot(world, 12, { crop: 'lettuce', progress: 20, moisture: 2, fertility: 2 });
    setPlot(world, 13, { crop: 'pea', progress: 35, moisture: 3, fertility: 2 });
    setPlot(world, 14, { crop: 'carrot', progress: 25, moisture: 2, fertility: 3 });
    setPlot(world, 18, { crop: 'radish', progress: 12, moisture: 2, fertility: 2 });
    setPlot(world, 19, { crop: 'lettuce', progress: 8, moisture: 2, fertility: 2 });
    state.log = [
      'Rain over Marigold Hollow — every bed is soaked.',
      'Planted Radish.',
      'Mabel Wren opens the gate on Marigold Hollow.',
    ];
    return { screen: SCREEN_PLAY, best: 0, mouse: { x: 269, y: 118 } };
  }

  if (name === 'summary') {
    // Day 7, the end of Spring: a real endDay() writes the summary the screen shows.
    state.day = 7;
    state.season = seasonOf(7);
    state.weather = 'sun';
    state.coins = 180;
    state.earned = 420;
    state.harvested = 45;
    state.water = 6;
    state.tool = TOOL_CAN;
    state.selectedSeed = 'tomato';
    state.basket = { radish: 2, lettuce: 2, carrot: 0, pea: 3, tomato: 2, sunflower: 0, pumpkin: 0, strawberry: 0 };
    setPlot(world, 0, { crop: 'radish', progress: 100, moisture: 1, fertility: 1 });
    setPlot(world, 1, { crop: 'lettuce', progress: 100, moisture: 1, fertility: 2 });
    setPlot(world, 2, { crop: 'carrot', progress: 85, moisture: 2, fertility: 2 });
    setPlot(world, 6, { crop: 'tomato', progress: 90, moisture: 2, fertility: 2 });
    setPlot(world, 7, { crop: 'pea', progress: 100, moisture: 1, fertility: 2 });
    setPlot(world, 8, { crop: 'sunflower', progress: 60, moisture: 2, fertility: 2 });
    setPlot(world, 12, { crop: 'radish', progress: 55, moisture: 2, fertility: 2 });
    setPlot(world, 13, { crop: 'carrot', progress: 40, moisture: 2, fertility: 3 });
    setPlot(world, 14, { crop: 'tomato', progress: 75, moisture: 2, fertility: 2 });
    state.dayHarvested = 6;
    state.dayEarned = 48;
    world.endDay();
    return { screen: SCREEN_SUMMARY, best: 0 };
  }

  // The cover: Day 20 of 28, Autumn's golden hour, the beds at their fullest.
  state.day = 20;
  state.season = seasonOf(20);
  state.weather = 'sun';
  state.coins = 1750;
  state.earned = 1750;
  state.harvested = 175;
  state.water = 7;
  state.tool = TOOL_CAN;
  state.selectedSeed = 'pumpkin';
  state.seeds = { radish: 2, lettuce: 1, carrot: 2, pea: 2, tomato: 1, sunflower: 1, pumpkin: 0, strawberry: 0 };
  state.basket = { radish: 0, lettuce: 0, carrot: 2, pea: 0, tomato: 4, sunflower: 0, pumpkin: 2, strawberry: 3 };
  state.orders = makeOrders(STAGE_RANDOM, 'autumn');
  const ripe = [
    [0, 'pumpkin', 100], [1, 'tomato', 100], [2, 'strawberry', 100], [3, 'pumpkin', 100],
    [6, 'tomato', 100], [7, 'sunflower', 100], [8, 'strawberry', 100], [9, 'tomato', 100],
    [12, 'pumpkin', 100], [13, 'carrot', 100], [14, 'tomato', 100], [15, 'sunflower', 100],
    [18, 'strawberry', 100], [19, 'pumpkin', 100], [20, 'tomato', 100], [21, 'carrot', 100],
  ];
  for (const [index, crop, progress] of ripe) {
    setPlot(world, index, { crop, progress, moisture: 2, fertility: 2 });
  }
  setPlot(world, 4, { crop: 'carrot', progress: 65, moisture: 1, fertility: 1 });
  setPlot(world, 5, { crop: 'pea', progress: 80, moisture: 2, fertility: 2, pest: 'aphid', pestDays: 1 });
  setPlot(world, 10, { crop: 'lettuce', progress: 45, moisture: 2, fertility: 3 });
  setPlot(world, 11, { crop: 'radish', progress: 90, moisture: 1, fertility: 2, pest: 'snail', pestDays: 1 });
  setPlot(world, 16, { crop: 'tomato', progress: 100, moisture: 2, fertility: 1, pest: 'crow', pestDays: 0 });
  setPlot(world, 17, { crop: 'sunflower', progress: 70, moisture: 2, fertility: 2 });
  setPlot(world, 22, { weed: true });
  setPlot(world, 23, { crop: 'pumpkin', progress: 55, moisture: 2, fertility: 2 });
  setPlot(world, 1, { crop: 'tomato', progress: 100, moisture: 2, fertility: 2, justWatered: 0.8 });
  state.log = [
    'Cawley is circling a ripe crop!',
    'Sir Escargot is on the move.',
    'Aphids found a crop!',
    'Baker Tilda paid 136 coins for 4 Pumpkin!',
    'Harvested 2 Tomato.',
    'A sunny morning over the terraces.',
  ];
  // Mabel's can hovers over a thirsty bed, mid-watering.
  return { screen: SCREEN_PLAY, best: 1500, golden: true, mouse: { x: 647, y: 250 } };
}
