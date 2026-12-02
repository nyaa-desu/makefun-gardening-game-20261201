// The eight crops of Marigold Hollow. Each one pays off on its own schedule: radishes are
// fast and cheap, pumpkins and strawberries are slow and rich, peas feed the soil they grow
// in. A crop planted in its favoured season grows half again as fast and sells for a quarter
// more; in Winter everything grows at half speed. That is the choice every morning: plant
// what is quick now, or what the season rewards.

export const CROP_RADISH = 'radish';
export const CROP_LETTUCE = 'lettuce';
export const CROP_CARROT = 'carrot';
export const CROP_PEA = 'pea';
export const CROP_TOMATO = 'tomato';
export const CROP_SUNFLOWER = 'sunflower';
export const CROP_PUMPKIN = 'pumpkin';
export const CROP_STRAWBERRY = 'strawberry';

/**
 * One crop: its days to mature at normal speed, its seed price, its base sale price, how many
 * it yields per plot, the season it loves, the family it belongs to (rotation matters), and
 * the colours its drawing uses at each stage.
 */
export const CROPS = [
  { id: CROP_RADISH, name: 'Radish', days: 1, cost: 3, sell: 4, yield: 1, season: 'spring', family: 'root', sprout: '#7fae56', leaf: '#4e8a3a', fruit: '#d94f70', fruit2: '#ffffff' },
  { id: CROP_LETTUCE, name: 'Lettuce', days: 2, cost: 4, sell: 6, yield: 2, season: 'spring', family: 'leaf', sprout: '#8fc46a', leaf: '#6fae4e', fruit: '#a8d97a', fruit2: '#d9f0b0' },
  { id: CROP_CARROT, name: 'Carrot', days: 2, cost: 5, sell: 8, yield: 2, season: 'summer', family: 'root', sprout: '#7fae56', leaf: '#4e8a3a', fruit: '#e07830', fruit2: '#f2a65a' },
  { id: CROP_PEA, name: 'Pea', days: 2, cost: 5, sell: 9, yield: 2, season: 'spring', family: 'legume', sprout: '#8fc46a', leaf: '#5c8a3c', fruit: '#6fae4e', fruit2: '#3f6b2f' },
  { id: CROP_TOMATO, name: 'Tomato', days: 3, cost: 8, sell: 15, yield: 2, season: 'summer', family: 'fruit', sprout: '#7fae56', leaf: '#4e8a3a', fruit: '#d9382b', fruit2: '#f26d5a' },
  { id: CROP_SUNFLOWER, name: 'Sunflower', days: 3, cost: 6, sell: 13, yield: 1, season: 'summer', family: 'flower', sprout: '#8fc46a', leaf: '#5c8a3c', fruit: '#f2c94c', fruit2: '#7a4a21' },
  { id: CROP_PUMPKIN, name: 'Pumpkin', days: 4, cost: 10, sell: 24, yield: 1, season: 'autumn', family: 'fruit', sprout: '#7fae56', leaf: '#4e8a3a', fruit: '#e07830', fruit2: '#c96a2b' },
  { id: CROP_STRAWBERRY, name: 'Strawberry', days: 4, cost: 11, sell: 28, yield: 2, season: 'summer', family: 'berry', sprout: '#8fc46a', leaf: '#4e8a3a', fruit: '#d9382b', fruit2: '#f2a0b0' },
];

export function cropById(id) {
  for (const crop of CROPS) if (crop.id === id) return crop;
  return null;
}

/** Growth stages, by progress 0..100: seed, sprout, growing, budding, mature. */
export const STAGE_SEED = 0;
export const STAGE_SPROUT = 1;
export const STAGE_GROWING = 2;
export const STAGE_BUDDING = 3;
export const STAGE_MATURE = 4;

export function growthStage(progress) {
  if (progress >= 100) return STAGE_MATURE;
  if (progress >= 75) return STAGE_BUDDING;
  if (progress >= 50) return STAGE_GROWING;
  if (progress >= 25) return STAGE_SPROUT;
  return STAGE_SEED;
}

export const STAGE_NAMES = ['seed', 'sprout', 'growing', 'budding', 'mature'];

/**
 * How much progress a crop gains in one watered day: favoured season grows half again as
 * fast, Winter grows at half speed, everything else at its plain rate.
 */
export function dailyGrowth(crop, season) {
  const base = 100 / crop.days;
  if (season === 'winter') return base * 0.5;
  if (crop.season === season) return base * 1.5;
  return base;
}

/** Whether this crop is in its favoured season right now. */
export function isFavoured(crop, season) {
  return crop.season === season;
}

/** What one harvested crop sells for: a quarter more in its favoured season. */
export function sellPrice(crop, season) {
  return crop.season === season ? Math.round(crop.sell * 1.25) : crop.sell;
}

/** How many a plot yields: poor soil halves it (never below one); peas are generous. */
export function harvestYield(crop, fertility) {
  if (fertility === 0) return 1;
  if (fertility === 1) return Math.max(1, crop.yield - 1);
  return crop.yield;
}
