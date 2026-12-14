// The Gloaming Catch — data tables: species, spots, gear, bait and the day's commissions.
// Every number the rest of the game balances against lives here, so world.js stays about
// behaviour and render.js stays about drawing. Species carry their own tell (how the bobber
// behaves before the real bite), their favourite hours and spots, and the colours fish-art.js
// paints them with, so a catch reads as its species before its name is even shown.

export const VIEW = { width: 1280, height: 800, waterY: 452, dockY: 452 };

// The day runs 06:00 to 20:30. One real second is five game minutes, so a full day is a
// little under three minutes of fishing — long enough to shop, short enough to replay.
export const DAY = { startHour: 6, endHour: 20.5, minutesPerSecond: 5 };

// Rarity tiers: stars shown on the catch card, and the colour the card glows.
export const RARITY = [
  { name: 'Common', stars: 1, colour: '#9fb7c9' },
  { name: 'Uncommon', stars: 2, colour: '#7fd08c' },
  { name: 'Rare', stars: 3, colour: '#5ec8e6' },
  { name: 'Epic', stars: 4, colour: '#c792ea' },
  { name: 'Legendary', stars: 5, colour: '#ffc857' },
];

// tell: 'tap' quick double-dip (small fish), 'sink' one slow pull under (heavy fish),
// 'dance' side-to-side skitter (fast fish), 'still' almost nothing, then gone (shy fish).
// peak: [fromHour, toHour] when the species feeds hardest. spots: indices into SPOTS.
export const SPECIES = [
  {
    id: 'minnow', name: 'Silver Minnow', rarity: 0, tell: 'tap', spots: [0, 1],
    peak: [6, 11], weight: [0.05, 0.3], length: [8, 15], value: 4, fight: 0.35, speed: 0.7,
    body: '#c7d6e2', belly: '#eef5fa', fin: '#8fb2c9', stripe: '#6f97b5', shape: 'slim',
    blurb: 'A flicker of tin in the reeds. The lake is full of them, and they know it.',
  },
  {
    id: 'perch', name: 'Reed Perch', rarity: 0, tell: 'tap', spots: [0, 1],
    peak: [7, 13], weight: [0.2, 0.9], length: [14, 28], value: 9, fight: 0.55, speed: 0.8,
    body: '#7fae5a', belly: '#e8e4b8', fin: '#d97b4f', stripe: '#47663a', shape: 'deep',
    blurb: 'Striped, spiny and permanently annoyed. Fights above its weight.',
  },
  {
    id: 'bream', name: 'Amber Bream', rarity: 1, tell: 'sink', spots: [0, 2],
    peak: [9, 15], weight: [0.6, 2.2], length: [24, 42], value: 18, fight: 0.7, speed: 0.55,
    body: '#c99a4a', belly: '#f2dfae', fin: '#9c6f2e', stripe: '#8a5f24', shape: 'deep',
    blurb: 'Slow, broad and golden. Pulls like a wet sack of coins.',
  },
  {
    id: 'trout', name: 'Glass Trout', rarity: 1, tell: 'dance', spots: [1, 2],
    peak: [6, 9.5], weight: [0.5, 1.8], length: [26, 45], value: 24, fight: 0.95, speed: 1.25,
    body: '#7fb7b0', belly: '#eaf6f0', fin: '#e58e8e', stripe: '#d96f7e', shape: 'slim',
    blurb: 'Dawn fish. Skitters the bobber sideways, then runs for the stones.',
  },
  {
    id: 'pike', name: 'Stone Pike', rarity: 2, tell: 'still', spots: [1, 2],
    peak: [16, 20.5], weight: [1.5, 5.5], length: [45, 85], value: 46, fight: 1.25, speed: 1.0,
    body: '#5d7a52', belly: '#d9dfc0', fin: '#42573a', stripe: '#cfe0a8', shape: 'long',
    blurb: 'Waits like a sunken log. The bobber barely moves — until it vanishes.',
  },
  {
    id: 'koi', name: 'Ember Koi', rarity: 2, tell: 'dance', spots: [0],
    peak: [17, 20.5], weight: [0.8, 3.0], length: [30, 55], value: 58, fight: 1.0, speed: 1.1,
    body: '#e8e2d4', belly: '#faf6ea', fin: '#e2703a', stripe: '#d9542b', shape: 'deep',
    blurb: 'Someone\'s escaped garden jewel, gone wild and gorgeous in the shallows.',
  },
  {
    id: 'catfish', name: 'Lantern Catfish', rarity: 3, tell: 'sink', spots: [2],
    peak: [18.5, 20.5], weight: [3.0, 9.0], length: [55, 105], value: 95, fight: 1.6, speed: 0.65,
    body: '#4a5570', belly: '#aebad0', fin: '#333d55', stripe: '#7e90b5', shape: 'long',
    blurb: 'Whiskers like mooring ropes. Comes up only when the lanterns come on.',
  },
  {
    id: 'moonfin', name: 'Moonfin', rarity: 4, tell: 'still', spots: [2],
    peak: [19, 20.5], weight: [1.2, 2.8], length: [38, 60], value: 180, fight: 1.45, speed: 1.35,
    body: '#a8c8e8', belly: '#f4f9ff', fin: '#7e9fe0', stripe: '#e8f2ff', shape: 'slim',
    blurb: 'The gloaming fish. Old anglers swear it carries a little moonlight in its fins.',
  },
];

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1', depth: 'shallow', castMin: 0.25, castMax: 0.78,
    note: 'Warm, weedy, generous. Small fish, quick bites, the odd jewel at dusk.',
    sky: ['#bfe3f2', '#eaf7ee'], hill: '#7fae8c', water: ['#3f9db8', '#1d6f8c'],
  },
  {
    id: 'pier', name: 'Stone Pier', key: '2', depth: 'mid', castMin: 0.35, castMax: 0.92,
    note: 'Cold water off the stones. Trout at dawn, pike when the light goes.',
    sky: ['#a8d4ee', '#e2f2f8'], hill: '#6d93a8', water: ['#2f86ad', '#17597e'],
  },
  {
    id: 'hole', name: 'Lantern Hole', key: '3', depth: 'deep', castMin: 0.45, castMax: 1.0,
    note: 'The deep place under the lanterns. Slow bites, heavy fish, legends after dark.',
    sky: ['#8fb8dd', '#dcebf2'], hill: '#55708c', water: ['#256b96', '#0f4266'],
  },
];

// Gear tiers. Each step changes the cast or the fight, never just a number on a card:
// rods widen the sweet zone and calm tension, line raises the strain you can survive,
// the lantern pulls dusk fish earlier, the creel pays a freshness bonus on every catch.
export const GEAR = [
  {
    id: 'rod', name: 'Rod', icon: 'rod',
    tiers: [
      { name: 'Hazel Switch', price: 0, note: 'A bent branch and optimism.' },
      { name: 'Split-Cane Rod', price: 60, note: 'Wider sweet zone, calmer line.' },
      { name: 'Moonwood Rod', price: 160, note: 'Casts far, forgives hard runs.' },
    ],
  },
  {
    id: 'line', name: 'Line', icon: 'line',
    tiers: [
      { name: 'Twine', price: 0, note: 'Snaps if you bully it.' },
      { name: 'Braided Silk', price: 50, note: 'Survives much harder strain.' },
      { name: 'Spider-Silk Line', price: 140, note: 'Nearly unbreakable. Nearly.' },
    ],
  },
  {
    id: 'lantern', name: 'Lantern', icon: 'lantern',
    tiers: [
      { name: 'No Lantern', price: 0, note: 'Dusk fish keep their own hours.' },
      { name: 'Paper Lantern', price: 45, note: 'Dusk species bite an hour earlier.' },
      { name: 'Firefly Lantern', price: 120, note: 'Dusk fish bite 2h earlier, oftener.' },
    ],
  },
  {
    id: 'creel', name: 'Creel', icon: 'creel',
    tiers: [
      { name: 'Canvas Bag', price: 0, note: 'Fish sell at face value.' },
      { name: 'Wicker Creel', price: 55, note: '+25% on every catch.' },
      { name: 'Iced Creel', price: 150, note: '+60% on every catch.' },
    ],
  },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', price: 0, note: 'Honest bait. Everything nibbles.', rareBoost: 0, biteSpeed: 1 },
  { id: 'grub', name: 'Glow Grub', price: 30, note: 'Bites come faster, especially late.', rareBoost: 0.4, biteSpeed: 1.45 },
  { id: 'lure', name: 'Silver Lure', price: 80, note: 'Big, rare fish cannot resist it.', rareBoost: 1.1, biteSpeed: 0.9 },
];

// Three commissions a day, drawn from this pool. Finishing all three is the day's win.
export const COMMISSIONS = [
  { id: 'species3', text: 'Catch 3 different species', target: 3, reward: 40, measure: (s) => s.journalSpecies },
  { id: 'heavy', text: 'Land a fish over 2 kg', target: 2, reward: 50, measure: (s) => s.heaviest, unit: 'kg' },
  { id: 'earn', text: 'Earn 150 coins from catches', target: 150, reward: 45, measure: (s) => s.earned, unit: 'c' },
  { id: 'catches6', text: 'Land 6 fish in the day', target: 6, reward: 40, measure: (s) => s.catches },
  { id: 'rare', text: 'Catch a Rare fish or better', target: 1, reward: 60, measure: (s) => s.bestRarity >= 2 ? 1 : 0 },
  { id: 'perfect', text: 'Hook 2 fish with a perfect strike', target: 2, reward: 45, measure: (s) => s.perfectHooks },
];

export const PHASES = [
  { until: 8, name: 'Dawn', skyTop: '#7fa8d8', skyMid: '#f2c99a', skyLow: '#fdeeda', sun: '#ffb35c', tint: 'rgba(255,170,90,0.10)' },
  { until: 11, name: 'Morning', skyTop: '#6fb6e8', skyMid: '#bfe6f5', skyLow: '#eefaf2', sun: '#ffe9a8', tint: 'rgba(255,255,255,0)' },
  { until: 16, name: 'Midday', skyTop: '#4fa8e0', skyMid: '#a5dcf2', skyLow: '#e8f8f0', sun: '#fff3c0', tint: 'rgba(255,255,255,0)' },
  { until: 18.5, name: 'Golden Hour', skyTop: '#6f9fd0', skyMid: '#f7c98a', skyLow: '#fff0d8', sun: '#ff9e4f', tint: 'rgba(255,150,70,0.12)' },
  { until: 19.75, name: 'Gloaming', skyTop: '#3d4a7d', skyMid: '#c96f7e', skyLow: '#f7b267', sun: '#ff7e5f', tint: 'rgba(70,50,120,0.16)' },
  { until: 99, name: 'Lantern Dark', skyTop: '#141c3d', skyMid: '#2c3a66', skyLow: '#5a4a72', sun: '#f4f0e0', tint: 'rgba(20,24,60,0.22)' },
];

export function phaseAt(hour) {
  return PHASES.find((p) => hour < p.until) || PHASES[PHASES.length - 1];
}

export function formatHour(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id);
}
