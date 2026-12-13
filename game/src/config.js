// Lanternmere's data tables: the lake's spots, its twelve fish, the gear
// shop, and the day's clock. Everything the rules and the painter share.

export const VIEW = { width: 1280, height: 720, horizon: 318 };
export const DAY = { startHour: 6, endHour: 20, realSeconds: 660 };

// Three spots around the mere. `boat` is the boat tier needed to reach it;
// `zones` weights the cast-distance rings (near / mid / far) per species.
export const SPOTS = [
  {
    id: 'dock', name: 'Willow Dock', boat: 0, depth: 'shallow, weedy',
    blurb: 'Home water. Perch under the planks, carp in the shade.',
    skyTint: '#ffd9a0', reedDensity: 0.5, lanterns: 2,
  },
  {
    id: 'reeds', name: 'Reed Shallows', boat: 1, depth: 'warm flats',
    blurb: 'A short row out. Pike patrol the reed edge at noon.',
    skyTint: '#cfe8c9', reedDensity: 1, lanterns: 0,
  },
  {
    id: 'deep', name: 'Lantern Deep', boat: 2, depth: 'cold and dark',
    blurb: 'The old channel. Things with lanterns of their own live here.',
    skyTint: '#b9c8ff', reedDensity: 0.15, lanterns: 5,
  },
];

// Fish of the mere. weightKg is [small, huge]; value is coins per kilogram
// before the rarity bonus; fight is how hard it runs and surges (0..1);
// hours is when it feeds best [from, to]; pattern drives the painter.
export const SPECIES = [
  { id: 'sunperch', name: 'Sunperch', rarity: 1, weightKg: [0.2, 0.9], value: 14, fight: 0.18, hours: [6, 20], spots: ['dock', 'reeds'], zones: [3, 2, 1], pattern: 'bars', colors: ['#f2b544', '#d97b2f', '#fff3cf'] },
  { id: 'mudminnow', name: 'Mudminnow', rarity: 1, weightKg: [0.1, 0.5], value: 10, fight: 0.12, hours: [6, 14], spots: ['dock'], zones: [4, 1, 0.2], pattern: 'speckle', colors: ['#9aa06b', '#6d7448', '#e8ecc9'] },
  { id: 'willowcarp', name: 'Willow Carp', rarity: 2, weightKg: [0.8, 3.4], value: 18, fight: 0.34, hours: [7, 19], spots: ['dock', 'reeds'], zones: [2, 3, 1.5], pattern: 'scales', colors: ['#c98f4e', '#8f5a2b', '#f7e3bd'] },
  { id: 'glasseel', name: 'Glass Eel', rarity: 2, weightKg: [0.3, 1.2], value: 34, fight: 0.3, hours: [16, 20], spots: ['dock', 'deep'], zones: [1, 2, 2], pattern: 'eel', colors: ['#bfe6dd', '#5f9d94', '#f4fffc'] },
  { id: 'embertrout', name: 'Ember Trout', rarity: 3, weightKg: [0.7, 2.8], value: 42, fight: 0.52, hours: [6, 10], spots: ['reeds', 'deep'], zones: [1, 3, 2.5], pattern: 'spots', colors: ['#e86a4a', '#a83a2c', '#ffe9c9'] },
  { id: 'reedpike', name: 'Reed Pike', rarity: 3, weightKg: [1.2, 4.6], value: 38, fight: 0.58, hours: [10, 16], spots: ['reeds'], zones: [1.5, 3, 2], pattern: 'pike', colors: ['#7fae56', '#476b33', '#eef6cf'] },
  { id: 'mooncat', name: 'Moon Catfish', rarity: 3, weightKg: [1.6, 6.2], value: 36, fight: 0.62, hours: [17, 20], spots: ['dock', 'deep'], zones: [0.5, 2, 3], pattern: 'whiskers', colors: ['#6b7fae', '#3d4c74', '#dfe8ff'] },
  { id: 'stormbass', name: 'Storm Bass', rarity: 4, weightKg: [1.4, 5.4], value: 58, fight: 0.74, hours: [12, 20], spots: ['reeds', 'deep'], zones: [0.5, 2, 3.5], pattern: 'bars', colors: ['#4f8f9d', '#2c5a66', '#e2f6f2'] },
  { id: 'lanternkoi', name: 'Lantern Koi', rarity: 4, weightKg: [1.0, 3.8], value: 86, fight: 0.55, hours: [15, 20], spots: ['dock', 'deep'], zones: [1, 2.5, 2], pattern: 'koi', colors: ['#ff9d5c', '#e2543e', '#fff6e8'] },
  { id: 'dusksalmon', name: 'Dusk Salmon', rarity: 4, weightKg: [2.2, 7.5], value: 64, fight: 0.82, hours: [17, 20], spots: ['deep'], zones: [0.2, 1.5, 4], pattern: 'spots', colors: ['#d97b8c', '#8c4258', '#ffe6ea'] },
  { id: 'pearlsturgeon', name: 'Pearl Sturgeon', rarity: 5, weightKg: [4, 14], value: 95, fight: 0.88, hours: [6, 12], spots: ['deep'], zones: [0.1, 1, 4.5], pattern: 'armor', colors: ['#cfd6d4', '#7d8b8a', '#ffffff'] },
  { id: 'oldlantern', name: 'Old Lantern', rarity: 5, weightKg: [6, 18], value: 140, fight: 0.97, hours: [18, 20], spots: ['deep'], zones: [0, 0.6, 5], pattern: 'lantern', colors: ['#ffd166', '#b97a1e', '#fff8dd'] },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

// Four upgrade tracks, three tiers each. Tier 0 is what you start with.
export const GEAR = [
  {
    id: 'rod', name: 'Rod', icon: 'rod',
    tiers: [
      { name: 'Hazel Wand', price: 0, note: 'casts to the mid ring, kind hook window' },
      { name: 'Split-Cane Rod', price: 90, note: 'far casts, wider hook window' },
      { name: 'Lanternwood Rod', price: 320, note: 'the whole mere, generous hook window' },
    ],
  },
  {
    id: 'line', name: 'Line', icon: 'line',
    tiers: [
      { name: 'Twine Line', price: 0, note: 'snaps if you bully a big fish' },
      { name: 'Braided Line', price: 80, note: 'holds far more tension' },
      { name: 'Silverthread Line', price: 300, note: 'nearly unbreakable, faster reel' },
    ],
  },
  {
    id: 'bait', name: 'Bait', icon: 'bait',
    tiers: [
      { name: 'Garden Worms', price: 0, note: 'honest bait for honest fish' },
      { name: 'Honey Grubs', price: 70, note: 'rarer fish come looking' },
      { name: 'Glow Moths', price: 280, note: 'the deep ones cannot resist' },
    ],
  },
  {
    id: 'boat', name: 'Boat', icon: 'boat',
    tiers: [
      { name: 'The Dock', price: 0, note: 'Willow Dock only' },
      { name: 'Rowboat', price: 140, note: 'unlocks Reed Shallows (key 2)' },
      { name: 'Lantern Skiff', price: 480, note: 'unlocks Lantern Deep (key 3)' },
    ],
  },
];

// Derived numbers per gear tier, read by the fishing rules.
export const GEAR_EFFECTS = {
  rod: [
    { maxCast: 0.72, hookWindow: 0.95 },
    { maxCast: 0.9, hookWindow: 1.2 },
    { maxCast: 1, hookWindow: 1.5 },
  ],
  line: [
    { tensionCap: 100, reelSpeed: 1 },
    { tensionCap: 138, reelSpeed: 1.12 },
    { tensionCap: 185, reelSpeed: 1.28 },
  ],
  bait: [
    { rareBoost: 1, biteSpeed: 1 },
    { rareBoost: 1.7, biteSpeed: 1.15 },
    { rareBoost: 2.8, biteSpeed: 1.3 },
  ],
  boat: [{}, {}, {}],
};

// Weather rolls through the day; rain wakes the fish, wind bends casts.
export const WEATHERS = [
  { id: 'clear', name: 'Clear', bite: 1, wind: 0 },
  { id: 'breeze', name: 'Breeze', bite: 1.1, wind: 0.5 },
  { id: 'rain', name: 'Soft Rain', bite: 1.45, wind: 0.15 },
  { id: 'golden', name: 'Golden Hour', bite: 1.3, wind: 0 },
];

export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['', '#cfe3d8', '#9fe0b0', '#7fc7ff', '#d3a6ff', '#ffd166'];
