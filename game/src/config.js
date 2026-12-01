// EMBERGARDEN — tuning for one 10-day spring season on a rooftop allotment.
// All numbers are game design, not borrowed from any other game.
export const CANVAS_W = 1280;
export const CANVAS_H = 800;
export const SEASON_DAYS = 10;
export const SEASON_NAME = 'Spring';
export const START_COINS = 20;
export const BEDS_COLS = 4;
export const BEDS_ROWS = 3;

// Crops: different day-to-harvest schedules and payouts. Emberberry is the
// season-reward choice: plantable only on days 1-3, pays double if harvested
// on the last two days of the season.
export const CROPS = {
  radish: {
    id: 'radish', name: 'Sunradish', days: 2, cost: 2, sell: 6,
    leaf: '#3f9e4d', body: '#e2483d', seedCount: 6, key: '1',
    blurb: 'Fast and cheap',
  },
  carrot: {
    id: 'carrot', name: 'Mooncarrot', days: 4, cost: 4, sell: 14,
    leaf: '#57b25e', body: '#f28c28', seedCount: 4, key: '2',
    blurb: 'Steady earner',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Starpumpkin', days: 7, cost: 8, sell: 30,
    leaf: '#2f7d3a', body: '#f5a623', seedCount: 2, key: '3',
    blurb: 'Slow, big payout',
  },
  emberberry: {
    id: 'emberberry', name: 'Emberberry', days: 6, cost: 6, sell: 40,
    leaf: '#2e6b34', body: '#d7263d', seedCount: 2, key: '4',
    blurb: '2x on days 9-10',
    plantUntilDay: 3, bonusDays: [9, 10],
  },
};

export const CROP_ORDER = ['radish', 'carrot', 'pumpkin', 'emberberry'];

// A bed dries by 1 moisture each day-end. Growth needs moisture > 0.
// Two dry days in a row withers a growing crop.
export const MOISTURE_MAX = 3;
export const WATER_GAIN = 3;
export const WITHER_AFTER_DRY_DAYS = 2;
export const WEED_CHANCE_PER_EMPTY_BED = 0.25;

// Score grades at season end, on total coins earned.
export const GRADES = [
  { min: 220, label: 'S', title: 'Master Gardener' },
  { min: 160, label: 'A', title: 'Fine Harvest' },
  { min: 100, label: 'B', title: 'Good Season' },
  { min: 50, label: 'C', title: 'Sprouting' },
  { min: 0, label: 'D', title: 'First Furrow' },
];
