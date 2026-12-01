/* Visual + gameplay themes. Cycled every N nodes; palette drives everything on screen. */
var BIOMES = [
  {
    id: 'azure', name: 'AZURE DRIFT', h: 190, h2: 265, bg: 226, bgL: 6,
    fog: 'rgba(4,6,16,0.50)', star: 200, grid: 'ring',
    bpm: 92, root: 45, scale: 0,
    nodes: ['std', 'std', 'std', 'boost'], haz: 0.0, orbRate: .55
  },
  {
    id: 'ember', name: 'EMBER FIELDS', h: 22, h2: 330, bg: 248, bgL: 7,
    fog: 'rgba(4,6,16,0.50)', star: 30, grid: 'dust',
    bpm: 100, root: 43, scale: 2,
    nodes: ['std', 'std', 'boost', 'decay'], haz: .18, orbRate: .5
  },
  {
    id: 'verdant', name: 'VERDANT CORE', h: 150, h2: 80, bg: 246, bgL: 6,
    fog: 'rgba(4,6,16,0.50)', star: 130, grid: 'ring',
    bpm: 104, root: 47, scale: 1,
    nodes: ['std', 'boost', 'reverse', 'std'], haz: .26, orbRate: .5
  },
  {
    id: 'violet', name: 'VIOLET STRATA', h: 282, h2: 200, bg: 212, bgL: 7,
    fog: 'rgba(4,6,16,0.50)', star: 285, grid: 'beam',
    bpm: 110, root: 45, scale: 2,
    nodes: ['std', 'decay', 'reverse', 'moving'], haz: .34, orbRate: .45
  },
  {
    id: 'solar', name: 'SOLAR FORGE', h: 44, h2: 12, bg: 262, bgL: 7,
    fog: 'rgba(4,6,16,0.50)', star: 45, grid: 'dust',
    bpm: 116, root: 48, scale: 4,
    nodes: ['std', 'boost', 'spike', 'moving'], haz: .42, orbRate: .42
  },
  {
    id: 'abyss', name: 'THE ABYSS', h: 205, h2: 300, bg: 232, bgL: 6,
    fog: 'rgba(4,6,16,0.50)', star: 210, grid: 'void',
    bpm: 120, root: 41, scale: 2,
    nodes: ['std', 'phantom', 'decay', 'moving'], haz: .48, orbRate: .40
  },
  {
    id: 'prism', name: 'PRISM GATE', h: 320, h2: 175, bg: 204, bgL: 7,
    fog: 'rgba(4,6,16,0.50)', star: 320, grid: 'beam',
    bpm: 126, root: 46, scale: 3,
    nodes: ['std', 'reverse', 'spike', 'phantom', 'moving'], haz: .55, orbRate: .38
  },
  {
    id: 'null', name: 'NULL SECTOR', h: 0, h2: 190, bg: 240, bgL: 5,
    fog: 'rgba(4,6,16,0.50)', star: 0, grid: 'void',
    bpm: 132, root: 40, scale: 2,
    nodes: ['std', 'decay', 'spike', 'phantom', 'moving', 'reverse'], haz: .62, orbRate: .35
  }
];
var BIOME_LEN = 32;   // nodes per biome
function biomeAt(nodeCount) { return BIOMES[Math.floor(nodeCount / BIOME_LEN) % BIOMES.length]; }
function biomeIndexAt(nodeCount) { return Math.floor(nodeCount / BIOME_LEN); }
