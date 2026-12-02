// One bed of Marigold Hollow: what grows in it, how wet its soil is, how rich it is, and
// what is troubling it. Water and fertility carry between days — a plot watered yesterday
// is still damp today, and a plot harvested bare stays poor until it is fed.

import { FERTILITY_MAX, FERTILITY_START, MOISTURE_MAX } from './config.js';

/** A fresh empty plot. */
export function createPlot() {
  return {
    crop: null, // crop id, or null when empty
    progress: 0, // growth 0..100
    moisture: 0, // 0..MOISTURE_MAX, falls by one each night
    fertility: FERTILITY_START, // 0..3, harvests wear it down
    weed: false, // bindweed: blocks planting until pulled
    pest: null, // 'aphid' | 'snail' | 'crow' | null
    pestDays: 0, // days this pest has been at work
    lastFamily: null, // family of the last crop harvested here (rotation)
    rotationBonus: false, // this crop was planted after a different family
    justWatered: 0, // animation timer, seconds
    justPlanted: 0, // animation timer, seconds
  };
}

/** Whether a seed can go in this plot right now. */
export function canPlant(plot) {
  return plot.crop === null && !plot.weed;
}

/** Plant a seed: the plot takes the crop, starts at zero growth, and notes the rotation. */
export function plantSeed(plot, crop) {
  plot.crop = crop.id;
  plot.progress = 0;
  plot.rotationBonus = plot.lastFamily !== null && plot.lastFamily !== crop.family;
  plot.justPlanted = 0.6;
  return plot.rotationBonus;
}

/** Water a plot: moisture rises, never past the cap. Returns false when already soaked. */
export function waterPlot(plot) {
  if (plot.moisture >= MOISTURE_MAX) return false;
  plot.moisture = Math.min(MOISTURE_MAX, plot.moisture + 2);
  plot.justWatered = 0.8;
  return true;
}

/** Feed a plot compost: fertility rises, never past the cap. */
export function compostPlot(plot) {
  if (plot.fertility >= FERTILITY_MAX) return false;
  plot.fertility += 1;
  return true;
}

/** Pull the bindweed off a plot. */
export function pullWeed(plot) {
  if (!plot.weed) return false;
  plot.weed = false;
  return true;
}

/** Chase a pest off a plot. */
export function clearPest(plot) {
  if (plot.pest === null) return false;
  plot.pest = null;
  plot.pestDays = 0;
  return true;
}

/** Harvest: the plot empties, remembers the family for rotation, and loses fertility. */
export function harvestPlot(plot) {
  const cropId = plot.crop;
  plot.crop = null;
  plot.progress = 0;
  plot.fertility = Math.max(0, plot.fertility - 1);
  return cropId;
}

/** One night passes on a plot: moisture dries by one, animation timers run down. */
export function overnightPlot(plot, dt) {
  plot.justWatered = Math.max(0, plot.justWatered - dt);
  plot.justPlanted = Math.max(0, plot.justPlanted - dt);
}
