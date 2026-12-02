// Every tuning number, layout constant and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. One palette for the whole garden: late-afternoon gold over deep green beds,
// terracotta paths and cream panels — the same light on the HUD as on the soil.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** A season lasts this many days; four seasons make the 28-day run to the Winter Market. */
export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = 28;

/** The Winter Market goal: coins earned and crops harvested by the end of Day 28. */
export const GOAL = { coins: 2500, harvested: 250 };

/** Starting coins in Mabel's purse. */
export const START_COINS = 40;

/** Water the can holds; one watering costs one unit and adds two moisture to a plot. */
export const CAN_CAPACITY = 12;
export const WATER_PER_PLOT = 1;
export const MOISTURE_PER_WATERING = 2;
export const MOISTURE_MAX = 3;

/** Soil fertility: a plot starts here, harvests wear it down, compost and peas restore it. */
export const FERTILITY_START = 2;
export const FERTILITY_MAX = 3;
export const COMPOST_COST = 3;

/** The garden: 6 columns by 4 rows of beds. */
export const BEDS = { cols: 6, rows: 4 };
export const PLOT_COUNT = BEDS.cols * BEDS.rows;

/** Layout of the 1280x720 field. */
export const LAYOUT = {
  topH: 56,
  leftW: 196,
  rightW: 308,
  gardenX: 204,
  gardenY: 64,
  gardenW: 760,
  gardenH: 560,
  plotW: 118,
  plotH: 128,
  plotGapX: 8,
  plotGapY: 10,
  bottomY: 636,
  bottomH: 76,
};

export const PALETTE = {
  backdrop: '#2e2118',
  skyTop: '#f7c873',
  skyBottom: '#f2a65a',
  panel: '#fff6e0',
  panelEdge: '#d9b380',
  panelDark: '#5b4632',
  text: '#3d2b1f',
  muted: '#8a6f52',
  accent: '#c96a2b',
  gold: '#e9a13b',
  greenDark: '#3f6b2f',
  greenMid: '#5c8a3c',
  greenLight: '#7fae56',
  soilDark: '#5a3d28',
  soil: '#7a5236',
  soilLight: '#9c6f47',
  path: '#d9b380',
  water: '#4fa8d8',
  waterDeep: '#2f7fb0',
  coin: '#f2c94c',
  danger: '#c0392b',
  good: '#2e7d32',
  bedEdge: '#4a3220',
  shadow: 'rgba(46, 33, 24, 0.25)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best result is kept between visits (this browser only). */
export const BEST_KEY = 'marigold-hollow.best';
