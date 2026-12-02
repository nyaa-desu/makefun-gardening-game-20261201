// The troubles of Marigold Hollow: aphids that stall a crop, Sir Escargot the snail who
// eats it backwards, Cawley the crow who carries a ripe crop away, and bindweed that chokes
// an empty bed. Each is named, each shows on the plot it haunts, and each is cleared with
// the trowel — ignore one and it costs you a harvest.

export const PEST_APHID = 'aphid';
export const PEST_SNAIL = 'snail';
export const PEST_CROW = 'crow';

export const PEST_INFO = {
  [PEST_APHID]: { name: 'Aphids', verb: 'stall the crop', days: 99 },
  [PEST_SNAIL]: { name: 'Sir Escargot', verb: 'eats the crop back', days: 99 },
  [PEST_CROW]: { name: 'Cawley the crow', verb: 'will carry a ripe crop away', days: 1 },
};

/** The display name of a pest kind, for the log and the trowel's report. */
export function pestName(kind) {
  return PEST_INFO[kind] !== undefined ? PEST_INFO[kind].name : 'the trouble';
}

/** Whether a plot can take a pest of this kind right now. */
export function canHostPest(plot, kind) {
  if (plot.pest !== null) return false;
  if (kind === PEST_CROW) return plot.crop !== null && plot.progress >= 100;
  if (kind === PEST_SNAIL || kind === PEST_APHID) return plot.crop !== null && plot.progress < 100;
  return false;
}

/**
 * What a pest does overnight: aphids stall growth (the world skips the plot), snails eat a
 * quarter of the growth back, and a crow that spent the day on a ripe crop carries it away.
 * Returns 'stolen' when the crow took the crop, 'stalled' for aphids, 'nibbled' for snails.
 */
export function pestOvernight(plot) {
  if (plot.pest === null) return null;
  plot.pestDays += 1;
  if (plot.pest === PEST_SNAIL) {
    plot.progress = Math.max(0, plot.progress - 25);
    return 'nibbled';
  }
  if (plot.pest === PEST_CROW) {
    plot.crop = null;
    plot.progress = 0;
    plot.pest = null;
    plot.pestDays = 0;
    return 'stolen';
  }
  return 'stalled';
}

/** Whether this plot's growth is stalled tonight (aphids at work). */
export function isStalled(plot) {
  return plot.pest === PEST_APHID;
}
