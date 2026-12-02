// The rules and state of Marigold Hollow, with no drawing and no browser in it: the beds,
// the purse, the seed and harvest baskets, the market orders, the day and the season, and
// the Winter Market goal. Every action a player can take is a function here, and endDay()
// is the one place a day turns over: growth, pests, weather, orders and the goal check.

import {
  CAN_CAPACITY, COMPOST_COST, GOAL, PLOT_COUNT, START_COINS, TOTAL_DAYS,
} from './config.js';
import { CROPS, cropById, dailyGrowth, harvestYield, sellPrice } from './crops.js';
import { createPlot, canPlant, plantSeed, waterPlot, compostPlot, pullWeed, clearPest, harvestPlot } from './soil.js';
import { PEST_APHID, PEST_CROW, PEST_SNAIL, canHostPest, isStalled, pestName, pestOvernight } from './pests.js';
import { makeOrders, rollWeather, seasonOf } from './seasons.js';
import { chance, randomPick } from './random.js';

export const TOOL_HAND = 'hand';
export const TOOL_CAN = 'can';
export const TOOL_TROWEL = 'trowel';

export const EVENT_NONE = 0;
export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_COIN = 8;
export const EVENT_BAD = 16;
export const EVENT_DAY = 32;
export const EVENT_WIN = 64;
export const EVENT_LOSE = 128;
export const EVENT_TEND = 256;

/** The garden log keeps its last few lines for the side panel. */
const LOG_MAX = 6;

export function createWorld(random) {
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) plots.push(createPlot());
  const state = {
    plots,
    day: 1,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    water: CAN_CAPACITY,
    tool: TOOL_HAND,
    selectedSeed: CROPS[0].id,
    compostMode: false,
    seeds: { radish: 3, lettuce: 2, carrot: 2, pea: 2, tomato: 1, sunflower: 1, pumpkin: 1, strawberry: 0 },
    basket: { radish: 0, lettuce: 0, carrot: 0, pea: 0, tomato: 0, sunflower: 0, pumpkin: 0, strawberry: 0 },
    orders: [],
    weather: 'sun',
    season: seasonOf(1),
    log: [],
    dayGrew: 0,
    dayHarvested: 0,
    dayEarned: 0,
    dayEvents: [],
    summary: null, // the last end-of-day breakdown, shown on the summary screen
    won: false,
    lost: false,
    loseReason: '',
    over: false,
    elapsed: 0,
  };

  function logLine(text) {
    state.log.unshift(text);
    if (state.log.length > LOG_MAX) state.log.length = LOG_MAX;
  }

  function startDay() {
    state.season = seasonOf(state.day);
    state.weather = rollWeather(random, state.season.id);
    state.orders = makeOrders(random, state.season.id);
    state.dayGrew = 0;
    state.dayHarvested = 0;
    state.dayEarned = 0;
    state.dayEvents = [];
    if (state.weather === 'rain') {
      for (const plot of state.plots) plot.moisture = Math.min(3, plot.moisture + 2);
      logLine('Rain over Marigold Hollow — every bed is soaked.');
    } else if (state.weather === 'sun') {
      logLine('A sunny morning over the terraces.');
    } else {
      logLine('Clouds over Marigold Hollow. A mild day.');
    }
  }

  function reset() {
    for (const plot of state.plots) {
      plot.crop = null;
      plot.progress = 0;
      plot.moisture = 0;
      plot.fertility = 2;
      plot.weed = false;
      plot.pest = null;
      plot.pestDays = 0;
      plot.lastFamily = null;
      plot.rotationBonus = false;
    }
    state.day = 1;
    state.coins = START_COINS;
    state.earned = 0;
    state.harvested = 0;
    state.water = CAN_CAPACITY;
    state.tool = TOOL_HAND;
    state.selectedSeed = CROPS[0].id;
    state.compostMode = false;
    for (const crop of CROPS) {
      state.seeds[crop.id] = { radish: 3, lettuce: 2, carrot: 2, pea: 2, tomato: 1, sunflower: 1, pumpkin: 1, strawberry: 0 }[crop.id];
      state.basket[crop.id] = 0;
    }
    state.log = [];
    state.summary = null;
    state.won = false;
    state.lost = false;
    state.loseReason = '';
    state.over = false;
    state.elapsed = 0;
    logLine('Mabel Wren opens the gate on Marigold Hollow.');
    logLine('The Winter Market is 28 days away: 2500 coins, 250 crops.');
    startDay();
  }

  function seedCount() {
    return CROPS.reduce((n, c) => n + state.seeds[c.id], 0);
  }

  function basketCount() {
    return CROPS.reduce((n, c) => n + state.basket[c.id], 0);
  }

  function growingCount() {
    let n = 0;
    for (const plot of state.plots) if (plot.crop !== null) n += 1;
    return n;
  }

  function matureCount() {
    let n = 0;
    for (const plot of state.plots) if (plot.crop !== null && plot.progress >= 100) n += 1;
    return n;
  }

  /** Plant the selected seed in a plot. Returns an event flag and a message for the log. */
  function plant(plotIndex) {
    const plot = state.plots[plotIndex];
    if (plot === undefined || !canPlant(plot)) return { events: EVENT_BAD, message: 'Nothing can grow there yet.' };
    const crop = cropById(state.selectedSeed);
    if (state.seeds[crop.id] <= 0) return { events: EVENT_BAD, message: `No ${crop.name} seeds left — buy more at the market.` };
    if (state.coins < crop.cost) return { events: EVENT_BAD, message: `A ${crop.name} seed costs ${crop.cost} coins.` };
    state.coins -= crop.cost;
    state.seeds[crop.id] -= 1;
    const rotated = plantSeed(plot, crop);
    if (rotated) logLine(`Rotation bonus on that bed — fresh family, faster growth.`);
    return { events: EVENT_PLANT, message: `Planted ${crop.name}.` };
  }

  /** Water a plot from the can. */
  function water(plotIndex) {
    const plot = state.plots[plotIndex];
    if (plot === undefined || plot.crop === null) return { events: EVENT_BAD, message: 'Water the crops, not the bare soil.' };
    if (state.water <= 0) return { events: EVENT_BAD, message: 'The can is empty — refill at the well.' };
    if (!waterPlot(plot)) return { events: EVENT_BAD, message: 'That bed is soaked already.' };
    state.water -= 1;
    return { events: EVENT_WATER, message: 'Watered.' };
  }

  /** Harvest a ripe crop into the basket. */
  function harvest(plotIndex) {
    const plot = state.plots[plotIndex];
    if (plot === undefined || plot.crop === null) return { events: EVENT_BAD, message: 'Nothing to pick there.' };
    if (plot.progress < 100) return { events: EVENT_BAD, message: 'Not ripe yet — give it another day.' };
    const crop = cropById(plot.crop);
    const yieldCount = harvestYield(crop, plot.fertility);
    harvestPlot(plot);
    plot.lastFamily = crop.family;
    if (crop.id === 'pea') {
      plot.fertility = Math.min(3, plot.fertility + 1);
      logLine('Peas feed the soil they grew in. +1 fertility.');
    }
    state.basket[crop.id] += yieldCount;
    state.harvested += yieldCount;
    state.dayHarvested += yieldCount;
    return { events: EVENT_HARVEST, message: `Harvested ${yieldCount} ${crop.name}.` };
  }

  /** Trowel work: pull weeds, chase pests, or (in compost mode) feed the soil. */
  function tend(plotIndex) {
    const plot = state.plots[plotIndex];
    if (plot === undefined) return { events: EVENT_BAD, message: '' };
    if (state.compostMode) {
      if (state.coins < COMPOST_COST) return { events: EVENT_BAD, message: 'Compost costs 3 coins.' };
      if (!compostPlot(plot)) return { events: EVENT_BAD, message: 'That soil is rich already.' };
      state.coins -= COMPOST_COST;
      return { events: EVENT_COIN, message: 'Compost worked in. +1 fertility.' };
    }
    if (plot.weed) {
      pullWeed(plot);
      return { events: EVENT_TEND, message: 'Bindweed pulled.' };
    }
    if (plot.pest !== null) {
      const name = pestName(plot.pest);
      clearPest(plot);
      return { events: EVENT_TEND, message: `Chased ${name} off.` };
    }
    return { events: EVENT_BAD, message: 'Nothing to tend there.' };
  }

  /** Do the tool's job on a plot. */
  function actOn(plotIndex) {
    if (state.tool === TOOL_CAN) return water(plotIndex);
    if (state.tool === TOOL_TROWEL) return tend(plotIndex);
    const plot = state.plots[plotIndex];
    if (plot !== undefined && plot.crop !== null && plot.progress >= 100) return harvest(plotIndex);
    if (plot !== undefined && plot.crop === null && !plot.weed && plot.pest === null) return plant(plotIndex);
    if (plot !== undefined && (plot.weed || plot.pest !== null)) return tend(plotIndex);
    return { events: EVENT_BAD, message: 'That bed needs water or time.' };
  }

  /** Refill the can at the well — free, and the well never runs dry. */
  function refill() {
    if (state.water >= CAN_CAPACITY) return { events: EVENT_BAD, message: 'The can is full already.' };
    state.water = CAN_CAPACITY;
    return { events: EVENT_WATER, message: 'Can refilled at the well.' };
  }

  /** Buy one seed of a crop from the market stall. */
  function buySeed(cropId) {
    const crop = cropById(cropId);
    if (crop === null) return { events: EVENT_BAD, message: '' };
    if (state.coins < crop.cost) return { events: EVENT_BAD, message: `A ${crop.name} seed costs ${crop.cost} coins.` };
    state.coins -= crop.cost;
    state.seeds[cropId] += 1;
    state.selectedSeed = cropId;
    return { events: EVENT_COIN, message: `Bought a ${crop.name} seed.` };
  }

  /** Sell the whole basket at base prices (season bonus included). */
  function sellAll() {
    let gained = 0;
    let count = 0;
    for (const crop of CROPS) {
      const n = state.basket[crop.id];
      if (n <= 0) continue;
      gained += n * sellPrice(crop, state.season.id);
      count += n;
      state.basket[crop.id] = 0;
    }
    if (count === 0) return { events: EVENT_BAD, message: 'The basket is empty.' };
    state.coins += gained;
    state.earned += gained;
    state.dayEarned += gained;
    return { events: EVENT_COIN, message: `Sold ${count} crops for ${gained} coins.` };
  }

  /** Fill a market order from the basket: bonus price over base, paid at once. */
  function fulfillOrder(orderIndex) {
    const order = state.orders[orderIndex];
    if (order === undefined) return { events: EVENT_BAD, message: '' };
    if (state.basket[order.crop] < order.qty) {
      return { events: EVENT_BAD, message: `${order.folk} wants ${order.qty} ${order.cropName} — you have ${state.basket[order.crop]}.` };
    }
    state.basket[order.crop] -= order.qty;
    state.coins += order.pay;
    state.earned += order.pay;
    state.dayEarned += order.pay;
    state.orders.splice(orderIndex, 1);
    return { events: EVENT_COIN, message: `${order.folk} paid ${order.pay} coins for ${order.qty} ${order.cropName}!` };
  }

  /** One night: growth, pests, weeds, drying soil, and the goal check. */
  function endDay() {
    let grew = 0;
    let stolen = 0;
    let newPests = 0;
    const events = [];
    for (const plot of state.plots) {
      if (plot.crop !== null) {
        const before = plot.progress;
        if (plot.pest !== null) {
          const done = pestOvernight(plot);
          if (done === 'stolen') {
            stolen += 1;
            events.push('Cawley carried a ripe crop away!');
          } else if (done === 'nibbled') {
            events.push('Sir Escargot nibbled a crop back.');
          }
        }
        if (plot.crop !== null && !isStalled(plot) && plot.moisture > 0) {
          let gain = dailyGrowth(cropById(plot.crop), state.season.id);
          if (plot.rotationBonus) gain *= 1.25;
          plot.progress = Math.min(100, plot.progress + gain);
          if (plot.progress >= 100 && before < 100) grew += 1;
        }
      }
      plot.moisture = Math.max(0, plot.moisture - 1);
      plot.justWatered = 0;
      plot.justPlanted = 0;
    }
    state.dayGrew = grew;

    // Overnight trouble: bindweed on empty beds, aphids and snails on growing crops,
    // and, rarely, Cawley eyeing a ripe one. Summer is the worst of it.
    const troubleRolls = state.season.id === 'summer' ? 2 : 1;
    for (let t = 0; t < troubleRolls; t += 1) {
      if (!chance(random, 0.45)) continue;
      const kind = randomPick(random, [PEST_APHID, PEST_SNAIL, PEST_SNAIL, 'weed', PEST_CROW]);
      const shuffledPlots = state.plots.map((p, i) => i).sort(() => random() - 0.5);
      for (const index of shuffledPlots) {
        const plot = state.plots[index];
        if (kind === 'weed') {
          if (plot.crop === null && !plot.weed) {
            plot.weed = true;
            newPests += 1;
            events.push('Bindweed sprouted on an empty bed.');
            break;
          }
        } else if (canHostPest(plot, kind)) {
          plot.pest = kind;
          plot.pestDays = 0;
          newPests += 1;
          events.push(kind === PEST_APHID ? 'Aphids found a crop!' : kind === PEST_SNAIL ? 'Sir Escargot is on the move.' : 'Cawley is circling a ripe crop!');
          break;
        }
      }
    }

    const dayNumber = state.day;
    const seasonName = state.season.name;
    const seasonChanged = state.day < TOTAL_DAYS && seasonOf(state.day + 1).id !== state.season.id;
    state.summary = {
      day: dayNumber,
      season: seasonName,
      grew,
      harvested: state.dayHarvested,
      earned: state.dayEarned,
      stolen,
      newPests,
      events,
      seasonChanged,
      nextSeason: seasonChanged ? seasonOf(state.day + 1).name : null,
      coins: state.coins,
      earnedTotal: state.earned,
      harvestedTotal: state.harvested,
      lastDay: state.day >= TOTAL_DAYS,
    };

    // The Winter Market goal.
    if (state.earned >= GOAL.coins && state.harvested >= GOAL.harvested) {
      state.won = true;
      state.over = true;
      state.summary.won = true;
      logLine('The Winter Market goal is met — Marigold Hollow did it!');
      return { events: EVENT_DAY | EVENT_WIN, summary: state.summary };
    }
    if (state.day >= TOTAL_DAYS) {
      state.lost = true;
      state.over = true;
      state.loseReason = `The Market came with ${state.earned} of ${GOAL.coins} coins and ${state.harvested} of ${GOAL.harvested} crops.`;
      state.summary.lost = true;
      return { events: EVENT_DAY | EVENT_LOSE, summary: state.summary };
    }
    if (state.coins === 0 && seedCount() === 0 && growingCount() === 0 && basketCount() === 0) {
      state.lost = true;
      state.over = true;
      state.loseReason = 'No coins, no seeds, nothing growing — the garden is spent.';
      state.summary.lost = true;
      return { events: EVENT_DAY | EVENT_LOSE, summary: state.summary };
    }

    state.day += 1;
    startDay();
    if (seasonChanged) logLine(`A new season: ${state.season.name} over Marigold Hollow.`);
    return { events: EVENT_DAY, summary: state.summary };
  }

  /** One animation step: timers run down, nothing else moves in real time. */
  function step(dt) {
    state.elapsed += dt;
    for (const plot of state.plots) {
      if (plot.justWatered > 0) plot.justWatered = Math.max(0, plot.justWatered - dt);
      if (plot.justPlanted > 0) plot.justPlanted = Math.max(0, plot.justPlanted - dt);
    }
  }

  reset();
  return {
    state, reset, plant, water, harvest, tend, actOn, refill, buySeed, sellAll,
    fulfillOrder, endDay, step, seedCount, basketCount, growingCount, matureCount, logLine,
  };
}
