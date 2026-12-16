// scenes.js — the five Tidepool Twins scenes and where their seven
// differences hide. Coordinates are in panel space (612 × 540); the
// painters in paint.js draw the twin (side B) with each difference
// applied, and the game hit-tests clicks against these points.

export const PANEL_W = 612;
export const PANEL_H = 540;

export const SCENES = [
  {
    id: 'reef',
    name: '1 · Coral Reef',
    short: 'Coral Reef',
    timeLimit: 180,
    blurb: 'A sunlit reef full of nosy fish.',
    differences: [
      { id: 'clown-stripes', x: 148, y: 196, r: 42, label: 'the clownfish lost a stripe' },
      { id: 'tang-gone', x: 452, y: 148, r: 42, label: 'the yellow tang swam away' },
      { id: 'seahorse-turn', x: 96, y: 356, r: 40, label: 'the seahorse turned around' },
      { id: 'anemone-heart', x: 318, y: 438, r: 44, label: 'the anemone changed its heart' },
      { id: 'starfish-hue', x: 478, y: 486, r: 40, label: 'the starfish changed colour' },
      { id: 'pearl-shell', x: 214, y: 492, r: 42, label: 'the shell hid its pearl' },
      { id: 'crab-claw', x: 392, y: 500, r: 42, label: 'the crab lowered its claw' },
    ],
  },
  {
    id: 'kelp',
    name: '2 · Kelp Forest',
    short: 'Kelp Forest',
    timeLimit: 170,
    blurb: 'Tall green curtains, shy neighbours.',
    differences: [
      { id: 'octopus-hue', x: 452, y: 442, r: 48, label: 'the octopus blushed orange' },
      { id: 'jelly-spots', x: 150, y: 138, r: 46, label: 'the jellyfish lost its spots' },
      { id: 'snail-shell', x: 252, y: 300, r: 38, label: 'the snail repainted its shell' },
      { id: 'clam-pearl', x: 150, y: 490, r: 44, label: 'the clam gave up its pearl' },
      { id: 'fish-tail', x: 384, y: 182, r: 42, label: 'the blue fish changed its colours' },
      { id: 'anchor-star', x: 542, y: 302, r: 42, label: 'the anchor lost its star' },
      { id: 'extra-urchin', x: 332, y: 502, r: 38, label: 'an extra urchin moved in' },
    ],
  },
  {
    id: 'harbor',
    name: '3 · Harbor Dawn',
    short: 'Harbor Dawn',
    timeLimit: 160,
    blurb: 'First light over the little port.',
    differences: [
      { id: 'lighthouse-band', x: 98, y: 212, r: 42, label: 'the lighthouse swapped a band' },
      { id: 'sail-emblem', x: 332, y: 302, r: 46, label: 'the sail changed its emblem' },
      { id: 'gull-gone', x: 472, y: 108, r: 40, label: 'one gull flew off' },
      { id: 'window-light', x: 522, y: 358, r: 38, label: 'a cottage window went dark' },
      { id: 'buoy-hue', x: 182, y: 470, r: 40, label: 'the buoy changed colour' },
      { id: 'cat-scarf', x: 432, y: 450, r: 40, label: 'the harbor cat changed scarves' },
      { id: 'mast-flag', x: 332, y: 202, r: 36, label: 'the mast flag changed colour' },
    ],
  },
  {
    id: 'mangrove',
    name: '4 · Mangrove Dusk',
    short: 'Mangrove Dusk',
    timeLimit: 150,
    blurb: 'Fireflies clock in for the night shift.',
    differences: [
      { id: 'moon-phase', x: 520, y: 88, r: 44, label: 'the moon changed phase' },
      { id: 'frog-spots', x: 170, y: 438, r: 42, label: 'the frog lost its spots' },
      { id: 'lotus-hue', x: 352, y: 468, r: 44, label: 'the lotus turned white' },
      { id: 'heron-fish', x: 122, y: 298, r: 44, label: 'the heron dropped its fish' },
      { id: 'dragonfly-wings', x: 302, y: 178, r: 40, label: 'the dragonfly tinted its wings' },
      { id: 'boat-lantern', x: 482, y: 418, r: 42, label: 'the boat lantern went out' },
      { id: 'firefly-gone', x: 232, y: 238, r: 38, label: 'the brightest firefly left' },
    ],
  },
  {
    id: 'trench',
    name: '5 · The Deep Trench',
    short: 'Deep Trench',
    timeLimit: 140,
    blurb: 'Down where the lights grow on fish.',
    differences: [
      { id: 'angler-lure', x: 182, y: 218, r: 46, label: 'the anglerfish changed its lure' },
      { id: 'chest-gem', x: 472, y: 478, r: 46, label: 'the chest swapped its gem' },
      { id: 'squid-spots', x: 432, y: 180, r: 46, label: 'the squid lost its spots' },
      { id: 'crystal-hue', x: 112, y: 468, r: 46, label: 'the crystals changed glow' },
      { id: 'vent-bubbles', x: 322, y: 372, r: 44, label: 'the vent stopped bubbling' },
      { id: 'jelly-stripes', x: 540, y: 128, r: 44, label: 'the jellyfish lost its stripes' },
      { id: 'porthole-light', x: 252, y: 468, r: 40, label: 'a porthole went dark' },
    ],
  },
];
