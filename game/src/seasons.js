// The calendar of Marigold Hollow: four seasons of seven days, the weather each morning,
// and the market orders the village brings to Mabel's gate. Orders pay over the base price
// and are the fastest way to the Winter Market goal — but only while the village still wants
// what you have in the basket.

import { DAYS_PER_SEASON, TOTAL_DAYS } from './config.js';
import { CROPS, sellPrice } from './crops.js';
import { randomInt, randomPick, shuffled } from './random.js';

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#8fc46a', sky: '#f7c873', note: 'Radishes and peas love it here.' },
  { id: 'summer', name: 'Summer', color: '#e9a13b', sky: '#f2a65a', note: 'Tomatoes, carrots and berries at their best.' },
  { id: 'autumn', name: 'Autumn', color: '#c96a2b', sky: '#e07830', note: 'Pumpkin season — slow, rich, worth it.' },
  { id: 'winter', name: 'Winter', color: '#7fa8c9', sky: '#c9d6e2', note: 'Everything grows at half speed. The Market is near.' },
];

export function seasonOf(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function daysLeft(day) {
  return TOTAL_DAYS - day;
}

export function isLastDay(day) {
  return day >= TOTAL_DAYS;
}

/** The morning weather: rain soaks every bed, sun dries them, cloud does neither. */
export function rollWeather(random, seasonId) {
  const roll = random();
  if (seasonId === 'winter') return roll < 0.25 ? 'rain' : roll < 0.55 ? 'cloud' : 'sun';
  if (seasonId === 'spring') return roll < 0.35 ? 'rain' : roll < 0.6 ? 'cloud' : 'sun';
  return roll < 0.2 ? 'rain' : roll < 0.5 ? 'cloud' : 'sun';
}

export const WEATHER_NAME = { sun: 'Sunny', rain: 'Rain', cloud: 'Cloudy' };

/** How many market orders the village brings each morning. */
export const ORDER_COUNT = 3;

/** The village folk who order from Mabel, and what each one cooks with. */
const ORDER_FOLK = [
  { name: 'Baker Tilda', wants: ['pumpkin', 'strawberry', 'radish'] },
  { name: 'Chef Omar', wants: ['tomato', 'carrot', 'lettuce', 'pea'] },
  { name: 'Florist June', wants: ['sunflower', 'strawberry', 'lettuce'] },
  { name: 'Innkeeper Rosa', wants: ['pumpkin', 'tomato', 'carrot'] },
  { name: 'Teacher Fern', wants: ['pea', 'radish', 'lettuce'] },
];

/** One market order: a villager, a crop, a quantity, and a bonus per crop over base price. */
export function makeOrder(random, seasonId, usedCrops) {
  const folk = randomPick(random, ORDER_FOLK);
  const pool = shuffled(random, folk.wants).filter((id) => !usedCrops.includes(id));
  const cropId = pool.length > 0 ? pool[0] : randomPick(random, CROPS).id;
  const crop = CROPS.find((c) => c.id === cropId);
  const qty = randomInt(random, 3, 6);
  const bonus = crop.season === seasonId ? 4 : 3;
  return {
    folk: folk.name,
    crop: cropId,
    cropName: crop.name,
    qty,
    bonus,
    pay: qty * (sellPrice(crop, seasonId) + bonus),
  };
}

/** Three fresh orders for the day, never repeating a crop within the day. */
export function makeOrders(random, seasonId) {
  const orders = [];
  const used = [];
  for (let i = 0; i < ORDER_COUNT; i += 1) {
    const order = makeOrder(random, seasonId, used);
    used.push(order.crop);
    orders.push(order);
  }
  return orders;
}
