import {
  ensureCompletePairImpacts,
  type PairSymbol,
  type PairImpactItem,
  type GlobalEventCategory,
  type VisualWorldEffect,
  type EconomicEvent,
} from './forexEngine';

export type { GlobalEventCategory, VisualWorldEffect };

export type LabelQuadrant = 'NE' | 'NW' | 'SE' | 'SW' | 'N' | 'S' | 'E' | 'W';

export interface CountryNode {
  code: string;
  name: string;
  currency: string;
  lat: number;
  lon: number;
  labelDir?: LabelQuadrant;
  region: string;
  mainExports: string;
  mainImports: string;
  baseColor: string;
  linkedPair: PairSymbol;
}

export interface GlobalNewsTemplate {
  idKey: string;
  title: string;
  summary: string;
  category: GlobalEventCategory;
  visualEffect: VisualWorldEffect;
  countryCode: string;
  countryName: string;
  lat: number;
  lon: number;
  targetLat?: number;
  targetLon?: number;
  affectedPair: PairSymbol;
  impact: 'HIGH' | 'MEDIUM';
  bias: number; // positive = pair goes UP, negative = pair goes DOWN
  volatilityMult: number;
  secondaryPair?: PairSymbol;
  secondaryBias?: number;
  pairImpacts: PairImpactItem[];
  economicImpactText: string;
  durationTicks: number;
}

export interface SeaRouteDef {
  name: string;
  vesselType: 'EXPORT' | 'IMPORT' | 'TANKER';
  startPortId: string;
  endPortId: string;
  waypoints: Array<[number, number]>;
}

export interface AirRouteDef {
  name: string;
  fromAirport: string;
  toAirport: string;
  waypoints: Array<[number, number]>;
}

export interface SeaportDef {
  id: string;
  name: string;
  lat: number;
  lon: number;
  headingDeg: number;
  dockedType: 'EXPORT' | 'IMPORT' | 'TANKER';
}

export interface AirportDef {
  code: string;
  name: string;
  lat: number;
  lon: number;
  runwayDeg: number;
}

export const WORLD_COUNTRIES: CountryNode[] = [
  {
    code: 'IDN',
    name: 'Indonesia',
    currency: 'IDR',
    lat: -7.1,
    lon: 108.4,
    labelDir: 'SW',
    region: 'Asia Tenggara',
    mainExports: 'Nikel, Tembaga, Batu Bara, Sawit',
    mainImports: 'Minyak Olahan, Mesin Industri',
    baseColor: '#ef4444',
    linkedPair: 'USD/IDR',
  },
  {
    code: 'SGP',
    name: 'Singapura (Selat Malaka)',
    currency: 'SGD',
    lat: 2.2,
    lon: 102.9,
    labelDir: 'NW',
    region: 'Asia Tenggara',
    mainExports: 'Transit Kontainer, Kilang Minyak, Fintech',
    mainImports: 'Minyak Mentah, Pangan, Elektronik',
    baseColor: '#22d3ee',
    linkedPair: 'USD/SGD',
  },
  {
    code: 'USA',
    name: 'Amerika Serikat',
    currency: 'USD',
    lat: 39.2,
    lon: -78.8,
    labelDir: 'NW',
    region: 'Amerika Utara',
    mainExports: 'Minyak WTI, Pesawat, Teknologi AI',
    mainImports: 'Elektronik, Tembaga, Otomotif',
    baseColor: '#38bdf8',
    linkedPair: 'USOIL',
  },
  {
    code: 'DEU',
    name: 'Uni Eropa (Frankfurt)',
    currency: 'EUR',
    lat: 51.2,
    lon: 10.4,
    labelDir: 'NE',
    region: 'Eropa Barat',
    mainExports: 'Mesin Presisi, Farmasi, Otomotif',
    mainImports: 'Gas Alam, Minyak, Logam Industri',
    baseColor: '#60a5fa',
    linkedPair: 'EUR/USD',
  },
  {
    code: 'GBR',
    name: 'Inggris (London)',
    currency: 'GBP',
    lat: 52.8,
    lon: -1.6,
    labelDir: 'NW',
    region: 'Eropa',
    mainExports: 'Jasa Keuangan, Dirgantara, Farmasi',
    mainImports: 'Energi, Pangan, Manufaktur',
    baseColor: '#818cf8',
    linkedPair: 'GBP/USD',
  },
  {
    code: 'CHE',
    name: 'Swiss (Zurich)',
    currency: 'CHF',
    lat: 46.5,
    lon: 7.9,
    labelDir: 'SE',
    region: 'Eropa Tengah',
    mainExports: 'Safe Haven Perbankan, Pemurnian Emas, Farmasi',
    mainImports: 'Energi, Bahan Baku Industri',
    baseColor: '#f43f5e',
    linkedPair: 'USD/CHF',
  },
  {
    code: 'JPN',
    name: 'Jepang (Tokyo)',
    currency: 'JPY',
    lat: 36.8,
    lon: 138.0,
    labelDir: 'NE',
    region: 'Asia Timur',
    mainExports: 'Robotika, Mobil, Semikonduktor',
    mainImports: 'Minyak Mentah, LNG, Tembaga',
    baseColor: '#fb7185',
    linkedPair: 'USD/JPY',
  },
  {
    code: 'CHN',
    name: 'Tiongkok (Shanghai)',
    currency: 'CNY',
    lat: 31.8,
    lon: 118.4,
    labelDir: 'NW',
    region: 'Asia Timur',
    mainExports: 'Manufaktur Global, EV, Panel Surya',
    mainImports: 'Tembaga, Minyak, Perak, Bijih Besi',
    baseColor: '#f59e0b',
    linkedPair: 'COPPER',
  },
  {
    code: 'SAU',
    name: 'Timur Tengah (Teluk Persia)',
    currency: 'SAR',
    lat: 24.4,
    lon: 45.2,
    labelDir: 'SW',
    region: 'Timur Tengah',
    mainExports: 'Minyak Mentah, Petrokimia, Gas',
    mainImports: 'Alutsista, Teknologi, Pangan',
    baseColor: '#fbbf24',
    linkedPair: 'USOIL',
  },
  {
    code: 'CHL',
    name: 'Chili (Tambang Andes)',
    currency: 'CLP',
    lat: -32.6,
    lon: -70.2,
    labelDir: 'SE',
    region: 'Amerika Selatan',
    mainExports: 'Tembaga (Copper #1 Dunia), Perak, Lithium',
    mainImports: 'Minyak, Mesin Tambang',
    baseColor: '#ea580c',
    linkedPair: 'COPPER',
  },
  {
    code: 'AUS',
    name: 'Australia (Sydney)',
    currency: 'AUD',
    lat: -32.8,
    lon: 148.6,
    labelDir: 'SW',
    region: 'Oseania',
    mainExports: 'Emas, Bijih Besi, Perak, LNG',
    mainImports: 'Elektronik, Kendaraan, BBM',
    baseColor: '#34d399',
    linkedPair: 'XAU/USD',
  },
  {
    code: 'BRA',
    name: 'Brasil (Sao Paulo)',
    currency: 'BRL',
    lat: -21.8,
    lon: -47.9,
    labelDir: 'NW',
    region: 'Amerika Selatan',
    mainExports: 'Minyak Lepas Pantai, Agrikultur, Mineral',
    mainImports: 'Pupuk, Mesin, Semikonduktor',
    baseColor: '#10b981',
    linkedPair: 'EUR/JPY',
  },
  {
    code: 'ZAF',
    name: 'Afrika Selatan',
    currency: 'ZAR',
    lat: -26.2,
    lon: 28.0,
    labelDir: 'N',
    region: 'Afrika',
    mainExports: 'Emas, Perak, Platinum, Tembaga',
    mainImports: 'Teknologi, Energi Olahan',
    baseColor: '#a78bfa',
    linkedPair: 'XAG/USD',
  },
  {
    code: 'IND',
    name: 'India (Mumbai)',
    currency: 'INR',
    lat: 21.2,
    lon: 76.2,
    labelDir: 'NE',
    region: 'Asia Selatan',
    mainExports: 'IT, Farmasi, Petrokimia Olahan',
    mainImports: 'Minyak Mentah, Emas, Perak',
    baseColor: '#fb923c',
    linkedPair: 'XAU/USD',
  },
];

// Lat/Lon to 3D Cartesian coordinates on sphere of given radius
// Matches Three.js SphereGeometry UV mapping:
// u = (lon + 180) / 360, v = (lat + 90) / 180
export function latLonToVector3Tuple(
  lat: number,
  lon: number,
  radius: number
): [number, number, number] {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  const x = -radius * Math.sin(phi) * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return [x, y, z];
}

// High-resolution geographic island & continent polygons [lon, lat]
export const CONTINENT_POLYGONS: Array<{ name: string; color: string; border: string; pts: Array<[number, number]> }> = [
  // North America (Alaska -> Canada -> US -> Mexico -> Central America)
  {
    name: 'North America',
    color: '#1e3a34',
    border: '#34d399',
    pts: [
      [-168, 65.5], [-164, 68.5], [-156, 71.3], [-141, 69.8], [-131, 69.6], [-122, 70.0],
      [-110, 72.5], [-96, 73.8], [-82, 71.0], [-78, 63.0], [-88, 61.5], [-81, 52.0],
      [-76, 61.5], [-64, 60.5], [-55.5, 52.0], [-61, 46.5], [-66.5, 44.5], [-70, 42.0],
      [-74, 40.5], [-75.5, 36.0], [-81.2, 30.8], [-80.2, 25.4], [-82.5, 27.5], [-84.5, 30.0],
      [-89.5, 29.3], [-94.5, 29.5], [-97.3, 26.0], [-96.3, 19.2], [-91.0, 18.6], [-89.8, 21.4],
      [-87.0, 21.3], [-88.2, 16.0], [-83.5, 14.5], [-83.0, 9.8], [-78.2, 8.2], [-79.6, 8.9],
      [-84.5, 9.2], [-87.5, 12.8], [-92.3, 14.6], [-96.5, 15.8], [-105.5, 20.5], [-109.5, 24.0],
      [-110.2, 23.0], [-114.2, 29.5], [-113.5, 31.3], [-117.1, 32.5], [-120.5, 34.5],
      [-122.5, 37.8], [-124.4, 41.8], [-124.6, 48.3], [-129.0, 52.5], [-135.5, 57.5],
      [-146.5, 60.5], [-152.5, 59.8], [-159.5, 56.0], [-163.5, 55.2], [-161.5, 58.8],
      [-166.0, 61.5], [-164.0, 63.8],
    ],
  },
  // Cuba / Caribbean
  {
    name: 'Cuba',
    color: '#1e3a34',
    border: '#34d399',
    pts: [[-84.8, 21.9], [-81.0, 23.1], [-75.5, 21.2], [-74.2, 20.2], [-77.5, 19.9], [-82.5, 21.8]],
  },
  // Greenland
  {
    name: 'Greenland',
    color: '#253549',
    border: '#7dd3fc',
    pts: [
      [-51.5, 60.2], [-43.0, 60.0], [-36.0, 65.5], [-22.0, 70.5], [-18.0, 81.2],
      [-34.0, 83.4], [-61.0, 81.5], [-71.0, 77.2], [-56.0, 72.0], [-53.5, 66.5],
    ],
  },
  // South America
  {
    name: 'South America',
    color: '#1b3b2f',
    border: '#34d399',
    pts: [
      [-77.8, 9.2], [-75.5, 10.9], [-71.5, 12.1], [-67.0, 10.5], [-61.8, 10.4], [-55.0, 6.0],
      [-50.2, 1.4], [-44.5, -2.5], [-38.5, -3.7], [-34.9, -6.5], [-35.2, -9.6], [-38.8, -13.5],
      [-40.8, -22.2], [-45.5, -24.0], [-48.5, -28.0], [-53.4, -33.8], [-57.8, -36.5],
      [-62.2, -40.8], [-65.2, -45.5], [-67.6, -50.2], [-66.5, -54.8], [-71.5, -55.3],
      [-75.2, -50.0], [-74.3, -43.5], [-72.2, -37.0], [-71.6, -32.8], [-70.5, -24.0],
      [-70.4, -18.3], [-76.5, -13.8], [-78.8, -8.5], [-81.3, -4.7], [-79.9, -2.2],
      [-80.2, 1.2], [-77.5, 4.8],
    ],
  },
  // Iberia + Western & Central Europe + Italy + Balkans + Scandinavia
  {
    name: 'Europe',
    color: '#23364d',
    border: '#60a5fa',
    pts: [
      [-9.3, 38.7], [-9.2, 42.9], [-6.8, 43.6], [-1.8, 43.4], [-1.3, 46.2], [-4.7, 48.3],
      [-1.8, 49.6], [1.6, 50.9], [4.0, 52.0], [7.2, 53.6], [8.5, 55.5], [10.6, 57.7],
      [12.4, 55.6], [10.2, 54.0], [14.0, 54.0], [18.5, 54.6], [21.0, 56.0], [24.2, 57.5],
      [24.5, 59.4], [28.5, 60.2], [21.4, 61.5], [24.5, 65.7], [17.8, 62.5], [16.5, 57.0],
      [12.8, 56.1], [11.2, 58.6], [7.0, 58.0], [5.1, 60.4], [6.5, 63.0], [14.0, 68.0],
      [20.5, 70.2], [28.5, 71.0], [32.5, 69.5], [31.0, 62.0], [30.2, 59.8], [28.5, 52.0],
      [30.5, 46.5], [28.8, 44.5], [28.9, 41.2], [26.1, 40.3], [23.8, 38.0], [22.4, 36.5],
      [20.2, 39.6], [19.4, 41.5], [13.8, 45.6], [12.3, 44.3], [16.2, 41.2], [18.4, 40.1],
      [15.8, 38.0], [13.2, 40.8], [10.4, 43.5], [8.9, 44.4], [5.4, 43.3], [3.2, 42.4],
      [-0.4, 39.4], [-4.4, 36.7], [-5.5, 36.0], [-7.4, 37.1],
    ],
  },
  // Sicily
  {
    name: 'Sicily',
    color: '#23364d',
    border: '#60a5fa',
    pts: [[12.5, 37.9], [15.5, 38.2], [15.1, 36.7], [12.7, 37.5]],
  },
  // Great Britain
  {
    name: 'UK',
    color: '#273e59',
    border: '#818cf8',
    pts: [
      [-5.5, 50.1], [-2.0, 50.6], [1.4, 51.2], [1.7, 52.7], [0.2, 53.1], [-0.2, 54.4],
      [-2.1, 56.0], [-1.9, 57.6], [-3.2, 58.6], [-5.2, 58.2], [-5.6, 55.6], [-3.2, 54.5],
      [-4.6, 52.8], [-5.1, 51.7], [-3.2, 51.3],
    ],
  },
  // Ireland
  {
    name: 'Ireland',
    color: '#273e59',
    border: '#818cf8',
    pts: [[-9.8, 51.6], [-7.5, 52.1], [-6.1, 53.3], [-5.6, 54.7], [-8.2, 55.2], [-9.9, 53.9]],
  },
  // Africa
  {
    name: 'Africa',
    color: '#343525',
    border: '#fbbf24',
    pts: [
      [-17.4, 14.7], [-16.5, 20.5], [-13.2, 27.5], [-9.6, 30.4], [-5.8, 35.8], [-1.5, 35.3],
      [6.2, 36.9], [10.8, 37.1], [11.2, 33.8], [15.0, 32.2], [20.2, 31.2], [25.2, 31.6],
      [32.3, 31.3], [34.2, 27.8], [37.5, 21.5], [40.8, 15.2], [43.3, 12.6], [48.5, 11.4],
      [51.3, 11.9], [49.2, 6.8], [45.0, 1.8], [41.5, -1.8], [40.2, -5.5], [40.4, -10.5],
      [35.2, -19.5], [35.4, -24.0], [32.7, -26.2], [28.4, -32.8], [22.5, -34.2], [18.4, -34.4],
      [16.5, -28.5], [14.4, -22.5], [12.0, -15.5], [13.1, -9.0], [11.8, -4.5], [9.4, 0.5],
      [9.2, 4.0], [6.5, 4.3], [2.5, 6.4], [-3.8, 5.2], [-7.8, 4.4], [-13.3, 8.5], [-16.6, 12.2],
    ],
  },
  // Madagascar
  {
    name: 'Madagascar',
    color: '#343525',
    border: '#fbbf24',
    pts: [[44.2, -25.1], [47.0, -25.0], [49.8, -16.8], [50.2, -13.2], [49.2, -12.0], [46.5, -15.6], [44.1, -20.5]],
  },
  // Eurasia (Arabian Peninsula -> Anatolia -> India -> Indochina -> Malay Peninsula -> China -> Korea -> Siberia)
  {
    name: 'Eurasia',
    color: '#233344',
    border: '#38bdf8',
    pts: [
      [26.2, 39.8], [30.5, 36.6], [35.8, 36.2], [34.8, 31.5], [32.6, 31.2], [34.8, 28.1],
      [39.0, 21.5], [43.4, 12.7], [46.5, 13.8], [52.2, 15.6], [58.5, 20.5], [59.8, 22.5],
      [56.4, 26.2], [54.2, 24.4], [51.5, 25.3], [48.6, 29.8], [52.5, 27.6], [56.8, 27.1],
      [61.5, 25.2], [67.0, 24.8], [72.6, 21.4], [74.5, 15.0], [77.5, 8.1], [79.8, 10.5],
      [80.4, 14.5], [84.8, 19.2], [89.0, 22.2], [92.2, 20.8], [94.3, 16.5], [96.8, 16.4],
      [98.5, 10.5], [100.3, 6.2], [102.2, 2.2], [103.8, 1.38], [104.3, 1.8], [103.1, 4.8],
      [100.5, 13.4], [103.2, 11.2], [105.1, 8.6], [109.2, 12.4], [108.5, 16.5], [106.8, 20.6],
      [110.2, 21.2], [114.2, 22.3], [118.5, 24.8], [121.6, 29.8], [121.8, 31.5], [119.5, 35.0],
      [122.4, 37.3], [118.0, 39.2], [122.0, 39.9], [124.2, 40.0], [126.5, 37.5], [126.8, 34.8],
      [129.2, 35.2], [128.5, 39.5], [131.5, 42.9], [136.5, 45.2], [141.0, 52.5], [138.2, 56.2],
      [147.0, 59.5], [156.5, 51.2], [162.5, 59.5], [178.0, 66.0], [172.0, 69.5], [140.0, 72.5],
      [105.0, 76.5], [72.0, 73.2], [58.0, 70.0], [42.0, 67.5], [33.5, 69.2], [31.5, 60.5],
      [28.8, 45.0], [36.5, 45.2], [41.5, 41.8], [35.0, 42.0], [29.0, 41.2],
    ],
  },
  // Sri Lanka
  {
    name: 'Sri Lanka',
    color: '#233344',
    border: '#38bdf8',
    pts: [[79.8, 9.6], [81.2, 8.6], [81.8, 7.1], [80.5, 5.9], [79.8, 7.2]],
  },
  // Taiwan
  {
    name: 'Taiwan',
    color: '#263a47',
    border: '#f59e0b',
    pts: [[120.2, 22.0], [121.0, 22.8], [121.9, 25.1], [121.2, 25.2], [120.1, 23.6]],
  },
  // Japan Archipelago (Kyushu, Shikoku, Honshu, Hokkaido)
  {
    name: 'Japan Honshu-Kyushu',
    color: '#2f334a',
    border: '#fb7185',
    pts: [
      [130.2, 31.3], [131.5, 32.0], [134.5, 33.4], [136.8, 34.4], [139.8, 35.3],
      [140.9, 36.2], [141.6, 39.2], [141.3, 41.3], [139.9, 40.5], [138.6, 37.5],
      [136.6, 36.8], [132.5, 35.2], [129.8, 33.6],
    ],
  },
  {
    name: 'Japan Hokkaido',
    color: '#2f334a',
    border: '#fb7185',
    pts: [[140.1, 41.5], [143.2, 42.0], [145.6, 43.3], [144.2, 44.8], [141.6, 45.4], [140.2, 43.2]],
  },
  // Indonesian Archipelago (Realistic Individual Islands)
  {
    name: 'Sumatra',
    color: '#2c3d35',
    border: '#ef4444',
    pts: [
      [95.3, 5.5], [97.8, 4.9], [99.8, 3.3], [102.8, 1.3], [104.6, -1.6], [105.9, -4.4],
      [105.7, -5.85], [104.5, -5.6], [102.2, -3.7], [100.2, -0.9], [98.2, 1.6], [96.1, 3.9],
    ],
  },
  {
    name: 'Java',
    color: '#2c3d35',
    border: '#ef4444',
    pts: [
      [105.4, -6.15], [107.2, -6.05], [109.6, -6.8], [111.8, -6.7], [114.4, -7.8],
      [114.3, -8.7], [112.4, -8.3], [109.2, -7.8], [106.5, -7.4], [105.3, -6.8],
    ],
  },
  {
    name: 'Bali & Nusa Tenggara',
    color: '#2c3d35',
    border: '#ef4444',
    pts: [
      [114.6, -8.15], [116.5, -8.3], [119.0, -8.45], [122.8, -8.35],
      [123.5, -8.9], [119.2, -9.0], [116.2, -8.9], [114.6, -8.7],
    ],
  },
  {
    name: 'Timor',
    color: '#2c3d35',
    border: '#ef4444',
    pts: [[123.6, -10.2], [127.2, -8.4], [127.0, -8.9], [124.2, -10.4]],
  },
  {
    name: 'Kalimantan',
    color: '#2c3d35',
    border: '#ef4444',
    pts: [
      [109.0, 1.8], [111.5, 2.6], [114.2, 4.6], [116.9, 6.9], [118.9, 5.2], [117.8, 2.2],
      [117.5, -1.2], [116.2, -3.8], [114.5, -3.5], [111.7, -3.3], [110.1, -2.5], [109.1, -0.4],
    ],
  },
  {
    name: 'Sulawesi',
    color: '#2c3d35',
    border: '#ef4444',
    pts: [
      [119.2, -5.5], [119.1, -2.6], [120.0, 0.8], [122.8, 1.1], [125.0, 1.6], [124.4, 0.5],
      [121.2, 0.4], [123.4, -0.8], [122.9, -1.6], [121.5, -2.2], [122.9, -4.4], [121.6, -4.9],
      [120.5, -3.2], [120.3, -5.4],
    ],
  },
  {
    name: 'Halmahera',
    color: '#2c3d35',
    border: '#ef4444',
    pts: [[127.6, 1.9], [128.7, 1.0], [128.4, -0.7], [127.4, 0.3]],
  },
  {
    name: 'Papua',
    color: '#2c3d35',
    border: '#ef4444',
    pts: [
      [130.9, -1.2], [134.0, -1.4], [137.8, -2.1], [141.0, -2.6], [146.5, -6.2],
      [150.5, -10.3], [147.0, -9.5], [143.5, -8.3], [138.2, -8.3], [135.8, -5.2],
      [132.8, -4.0], [131.6, -2.9],
    ],
  },
  // Philippines (Luzon + Mindanao)
  {
    name: 'Philippines Luzon',
    color: '#263a47',
    border: '#22d3ee',
    pts: [[120.3, 18.5], [122.2, 18.2], [122.8, 15.0], [124.0, 13.0], [121.5, 13.5], [119.9, 15.4]],
  },
  {
    name: 'Philippines Mindanao',
    color: '#263a47',
    border: '#22d3ee',
    pts: [[122.2, 9.0], [125.8, 9.7], [126.5, 6.2], [124.2, 5.8], [122.1, 7.2]],
  },
  // Australia + Tasmania
  {
    name: 'Australia',
    color: '#3a3428',
    border: '#f59e0b',
    pts: [
      [114.1, -21.9], [119.0, -19.8], [122.2, -17.9], [126.5, -13.9], [130.8, -12.3],
      [136.8, -12.2], [135.8, -14.8], [139.8, -17.4], [142.5, -10.8], [145.6, -15.4],
      [150.2, -21.5], [153.5, -26.8], [151.3, -33.8], [149.8, -37.5], [144.8, -38.4],
      [138.4, -35.6], [135.5, -34.8], [129.0, -31.8], [121.9, -33.9], [115.2, -34.3],
      [115.6, -31.9], [113.5, -25.8],
    ],
  },
  {
    name: 'Tasmania',
    color: '#3a3428',
    border: '#f59e0b',
    pts: [[144.7, -40.8], [148.3, -41.0], [147.8, -43.5], [145.3, -42.9]],
  },
  // New Zealand (North & South Islands)
  {
    name: 'NZ North',
    color: '#294038',
    border: '#34d399',
    pts: [[172.7, -34.5], [178.4, -37.7], [175.4, -41.4], [174.1, -39.1]],
  },
  {
    name: 'NZ South',
    color: '#294038',
    border: '#34d399',
    pts: [[166.5, -46.2], [173.8, -41.2], [173.0, -43.8], [168.4, -46.6]],
  },
];

function pointInPolygon(lon: number, lat: number, pts: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i][0];
    const yi = pts[i][1];
    const xj = pts[j][0];
    const yj = pts[j][1];
    const intersect = yi > lat !== yj > lat && lon < ((xj - xi) * (lat - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Checks whether a geographic coordinate (lon, lat) falls inside any landmass polygon.
 */
export function isPointOnLand(lon: number, lat: number): boolean {
  const normLon = ((((lon + 180) % 360) + 360) % 360) - 180;
  for (const poly of CONTINENT_POLYGONS) {
    if (pointInPolygon(normLon, lat, poly.pts)) return true;
  }
  return false;
}

// Coastal/Harbor positions cleanly separated from inland Country Beacons and Airports
export const SEAPORTS: SeaportDef[] = [
  { id: 'ID_PRI', name: 'Pelabuhan Tanjung Priok (Jakarta)', lat: -5.5, lon: 107.3, headingDeg: 55, dockedType: 'EXPORT' },
  { id: 'SG_PSA', name: 'Pelabuhan Singapura', lat: 0.95, lon: 104.2, headingDeg: 110, dockedType: 'EXPORT' },
  { id: 'JP_YOK', name: 'Pelabuhan Yokohama (Tokyo)', lat: 34.7, lon: 140.4, headingDeg: 65, dockedType: 'IMPORT' },
  { id: 'US_LAX', name: 'Pelabuhan Los Angeles', lat: 33.4, lon: -119.1, headingDeg: 145, dockedType: 'IMPORT' },
  { id: 'US_NYC', name: 'Pelabuhan New York & New Jersey', lat: 40.1, lon: -73.4, headingDeg: 35, dockedType: 'IMPORT' },
  { id: 'NL_RTM', name: 'Pelabuhan Rotterdam (Eropa)', lat: 52.1, lon: 3.3, headingDeg: 25, dockedType: 'IMPORT' },
  { id: 'SA_JBL', name: 'Terminal Tanker Teluk Persia', lat: 25.8, lon: 52.6, headingDeg: 120, dockedType: 'TANKER' },
  { id: 'CL_VAL', name: 'Pelabuhan Tembaga Valparaiso', lat: -33.0, lon: -72.3, headingDeg: 15, dockedType: 'EXPORT' },
  { id: 'CN_SHG', name: 'Pelabuhan Yangshan Shanghai', lat: 30.7, lon: 122.9, headingDeg: 75, dockedType: 'EXPORT' },
  { id: 'AU_SYD', name: 'Pelabuhan Sydney', lat: -33.9, lon: 152.1, headingDeg: 130, dockedType: 'EXPORT' },
  { id: 'BR_SAN', name: 'Pelabuhan Santos Brasil', lat: -24.4, lon: -45.4, headingDeg: 60, dockedType: 'IMPORT' },
];

// International Airports positioned inland/distinct from Seaports & Country Beacons
export const AIRPORTS: AirportDef[] = [
  { code: 'CGK', name: 'Soekarno-Hatta Jakarta', lat: -6.3, lon: 106.1, runwayDeg: 72 },
  { code: 'SIN', name: 'Changi Singapura', lat: 1.45, lon: 104.05, runwayDeg: 20 },
  { code: 'HND', name: 'Haneda Tokyo', lat: 35.6, lon: 139.6, runwayDeg: 42 },
  { code: 'LHR', name: 'Heathrow London', lat: 51.3, lon: -0.5, runwayDeg: 90 },
  { code: 'JFK', name: 'JFK New York', lat: 40.9, lon: -73.6, runwayDeg: 40 },
  { code: 'FRA', name: 'Frankfurt International', lat: 49.8, lon: 8.5, runwayDeg: 70 },
  { code: 'DXB', name: 'Dubai International', lat: 25.1, lon: 55.3, runwayDeg: 120 },
  { code: 'SYD', name: 'Kingsford Smith Sydney', lat: -34.2, lon: 150.8, runwayDeg: 160 },
  { code: 'LAX', name: 'Los Angeles Intl', lat: 34.2, lon: -117.9, runwayDeg: 70 },
  { code: 'GRU', name: 'Guarulhos Sao Paulo', lat: -23.7, lon: -46.4, runwayDeg: 95 },
  { code: 'MAD', name: 'Barajas Madrid', lat: 40.4, lon: -3.7, runwayDeg: 145 },
  { code: 'PVG', name: 'Pudong Shanghai', lat: 31.1, lon: 121.3, runwayDeg: 165 },
  { code: 'ZRH', name: 'Zurich Airport', lat: 47.7, lon: 8.9, runwayDeg: 135 },
  { code: 'BOM', name: 'Mumbai International', lat: 19.0, lon: 73.1, runwayDeg: 88 },
];

// Global Maritime Import/Export & Crude Oil Tanker Shipping Corridors [lon, lat]
// Every intermediate point stays strictly over ocean/straits (around islands & peninsulas!)
export const SEA_ROUTES: SeaRouteDef[] = [
  {
    name: 'Selat Malaka - Asia Timur (Kontainer Ekspor)',
    vesselType: 'EXPORT',
    startPortId: 'SG_PSA',
    endPortId: 'JP_YOK',
    waypoints: [
      [104.2, 0.95],
      [105.6, 2.4],
      [110.5, 6.5],
      [116.5, 14.5],
      [120.0, 21.5],
      [123.8, 25.6],
      [129.0, 29.2],
      [135.5, 32.5],
      [140.4, 34.7],
    ],
  },
  {
    name: 'Trans-Pasifik (Yokohama - Los Angeles)',
    vesselType: 'IMPORT',
    startPortId: 'JP_YOK',
    endPortId: 'US_LAX',
    waypoints: [
      [140.4, 34.7],
      [156.0, 38.2],
      [175.0, 40.5],
      [-162.0, 40.5],
      [-138.0, 37.5],
      [-119.1, 33.4],
    ],
  },
  {
    name: 'Koridor Tanker Minyak (Teluk Persia - Suez - Rotterdam)',
    vesselType: 'TANKER',
    startPortId: 'SA_JBL',
    endPortId: 'NL_RTM',
    waypoints: [
      [52.6, 25.8],
      [56.5, 26.4],
      [60.8, 22.8],
      [59.0, 16.5],
      [52.0, 12.2],
      [43.4, 12.6],
      [39.5, 19.5],
      [34.8, 27.2],
      [32.4, 31.5],
      [25.5, 33.8],
      [16.0, 35.8],
      [6.0, 37.5],
      [-5.5, 35.95],
      [-9.8, 36.6],
      [-10.6, 43.4],
      [-5.8, 48.8],
      [-1.5, 50.2],
      [1.6, 51.1],
      [3.3, 52.1],
    ],
  },
  {
    name: 'Jalur Tanjung Harapan (Teluk - Afrika Selatan - Eropa)',
    vesselType: 'TANKER',
    startPortId: 'SA_JBL',
    endPortId: 'NL_RTM',
    waypoints: [
      [52.6, 25.8],
      [56.5, 26.4],
      [60.8, 22.8],
      [56.0, 10.0],
      [49.0, -5.0],
      [43.0, -18.0],
      [34.0, -29.0],
      [29.5, -34.8],
      [22.5, -36.2],
      [18.5, -35.8],
      [5.0, -24.0],
      [-8.0, -5.0],
      [-18.5, 14.0],
      [-15.0, 34.0],
      [-11.5, 43.5],
      [-5.8, 48.8],
      [1.6, 51.1],
      [3.3, 52.1],
    ],
  },
  {
    name: 'Ekspor Tembaga & Perak (Chili - Pasifik - Shanghai)',
    vesselType: 'EXPORT',
    startPortId: 'CL_VAL',
    endPortId: 'CN_SHG',
    waypoints: [
      [-72.3, -33.0],
      [-92.0, -14.0],
      [-125.0, 5.0],
      [-160.0, 18.0],
      [160.0, 23.0],
      [134.0, 26.5],
      [125.5, 29.5],
      [122.9, 30.7],
    ],
  },
  {
    name: 'Trans-Atlantik (Rotterdam - Selat Inggris - New York)',
    vesselType: 'IMPORT',
    startPortId: 'NL_RTM',
    endPortId: 'US_NYC',
    waypoints: [
      [3.3, 52.1],
      [1.6, 51.1],
      [-1.5, 50.2],
      [-5.8, 48.8],
      [-26.0, 47.0],
      [-50.0, 43.0],
      [-68.0, 40.5],
      [-73.4, 40.1],
    ],
  },
  {
    name: 'Nusantara - Australia (Jakarta - Laut Jawa - Selat Torres - Sydney)',
    vesselType: 'EXPORT',
    startPortId: 'ID_PRI',
    endPortId: 'AU_SYD',
    waypoints: [
      [107.3, -5.5],
      [113.5, -5.5],
      [118.2, -6.2],
      [124.5, -7.0],
      [130.5, -7.8],
      [136.5, -9.2],
      [142.8, -10.2],
      [147.8, -13.5],
      [154.5, -23.0],
      [152.1, -33.9],
    ],
  },
  {
    name: 'Atlantik Selatan (Santos Brasil - Eropa Barat)',
    vesselType: 'IMPORT',
    startPortId: 'BR_SAN',
    endPortId: 'NL_RTM',
    waypoints: [
      [-45.4, -24.4],
      [-26.0, -24.0],
      [5.0, -24.0],
      [-7.0, -4.0],
      [-18.5, 14.0],
      [-15.0, 34.0],
      [-11.5, 43.5],
      [-5.8, 48.8],
      [1.6, 51.1],
      [3.3, 52.1],
    ],
  },
];

// Commercial Airline Corridors [lon, lat] anchored directly at Airport terminals
export const AIR_ROUTES: AirRouteDef[] = [
  {
    name: 'Jakarta (CGK) - Singapura (SIN) - Tokyo (HND)',
    fromAirport: 'CGK',
    toAirport: 'HND',
    waypoints: [[106.1, -6.3], [104.05, 1.45], [116, 17], [128, 28], [139.6, 35.6]],
  },
  {
    name: 'London (LHR) - Atlantik Utara - New York (JFK)',
    fromAirport: 'LHR',
    toAirport: 'JFK',
    waypoints: [[-0.5, 51.3], [-18, 55], [-40, 52], [-60, 46], [-73.6, 40.9]],
  },
  {
    name: 'Frankfurt (FRA) - Dubai (DXB) - Singapura (SIN)',
    fromAirport: 'FRA',
    toAirport: 'SIN',
    waypoints: [[8.5, 49.8], [28, 41], [55.3, 25.1], [79, 14], [104.05, 1.45]],
  },
  {
    name: 'Sydney (SYD) - Pasifik - Los Angeles (LAX)',
    fromAirport: 'SYD',
    toAirport: 'LAX',
    waypoints: [[150.8, -34.2], [176, -16], [-157, 16], [-136, 27], [-117.9, 34.2]],
  },
  {
    name: 'Sao Paulo (GRU) - Atlantik - Madrid (MAD)',
    fromAirport: 'GRU',
    toAirport: 'MAD',
    waypoints: [[-46.4, -23.7], [-36, -6], [-24, 15], [-12, 31], [-3.7, 40.4]],
  },
  {
    name: 'Shanghai (PVG) - Eurasia - Frankfurt (FRA)',
    fromAirport: 'PVG',
    toAirport: 'FRA',
    waypoints: [[121.3, 31.1], [98, 42], [71, 49], [40, 52], [8.5, 49.8]],
  },
  {
    name: 'Tokyo (HND) - Alaska - New York (JFK)',
    fromAirport: 'HND',
    toAirport: 'JFK',
    waypoints: [[139.6, 35.6], [166, 51], [-152, 60], [-105, 50], [-73.6, 40.9]],
  },
  {
    name: 'Zurich (ZRH) - Mumbai (BOM) - Singapura (SIN)',
    fromAirport: 'ZRH',
    toAirport: 'SIN',
    waypoints: [[8.9, 47.7], [38.0, 28.0], [73.1, 19.0], [92, 10], [104.05, 1.45]],
  },
];

// Naval Warship & Aircraft Carrier Patrol Regions [lon, lat] strictly in open water
export const NAVAL_PATROL_ZONES: Array<{
  name: string;
  carrier?: boolean;
  waypoints: Array<[number, number]>;
}> = [
  {
    name: 'Armada Kapal Induk Laut Arab',
    carrier: true,
    waypoints: [[62.5, 20.5], [66.5, 16.0], [60.5, 12.0], [56.5, 16.5], [62.5, 20.5]],
  },
  {
    name: 'Armada Kapal Induk Pasifik Barat',
    carrier: true,
    waypoints: [[128.0, 20.0], [135.0, 24.0], [131.5, 30.0], [125.0, 25.0], [128.0, 20.0]],
  },
  {
    name: 'Gugus Kapal Perang Mediterania Timur',
    carrier: false,
    waypoints: [[18.0, 35.0], [25.0, 34.0], [30.0, 33.2], [22.0, 35.5], [18.0, 35.0]],
  },
  {
    name: 'Gugus Kapal Perang Atlantik Utara',
    carrier: false,
    waypoints: [[-44.0, 48.0], [-24.0, 50.0], [-20.0, 42.0], [-36.0, 41.0], [-44.0, 48.0]],
  },
  {
    name: 'Patroli Laut Merah & Teluk Aden',
    carrier: false,
    waypoints: [
      [46.0, 12.2],
      [43.4, 12.6],
      [41.2, 16.2],
      [39.5, 18.8],
      [41.2, 16.2],
      [43.4, 12.6],
      [46.0, 12.2],
    ],
  },
];

const RAW_GLOBAL_NEWS_TEMPLATES: GlobalNewsTemplate[] = [
  // 1. UNI EROPA (JERMAN & ECB) — Peristiwa saja, tanpa spoiler arah
  {
    idKey: 'eu_industrial_boom',
    title: 'Uni Eropa: Output Industri Jerman & PMI Zona Euro Menembus 54.2 Lampaui Estimasi',
    summary:
      'Eurostat melaporkan lonjakan pesanan manufaktur berat Jerman serta inflasi inti Zona Euro yang bertahan di atas proyeksi Dewan Gubernur Bank Sentral Eropa (ECB).',
    category: 'EKONOMI',
    visualEffect: 'TRADE_BOOM',
    countryCode: 'DEU',
    countryName: 'Uni Eropa (Frankfurt)',
    lat: 50.1,
    lon: 8.7,
    affectedPair: 'EUR/USD',
    impact: 'HIGH',
    bias: 2.35,
    volatilityMult: 2.25,
    secondaryPair: 'EUR/JPY',
    secondaryBias: 2.1,
    pairImpacts: [
      { pair: 'EUR/USD', category: 'MAJOR', bias: 2.35, volatilityMult: 2.25, reason: 'Rilis data manufaktur & inflasi inti Zona Euro' },
      { pair: 'EUR/GBP', category: 'MINOR', bias: 1.95, volatilityMult: 2.05, reason: 'Perbandingan data ekonomi Zona Euro vs Inggris' },
      { pair: 'EUR/JPY', category: 'MINOR', bias: 2.1, volatilityMult: 2.15, reason: 'Selisih ekspektasi kebijakan ECB dan BoJ' },
      { pair: 'GBP/USD', category: 'MAJOR', bias: 0.75, volatilityMult: 1.55, reason: 'Efek rambatan perdagangan kawasan Eropa' },
      { pair: 'USD/CHF', category: 'MAJOR', bias: -1.35, volatilityMult: 1.7, reason: 'Penyesuaian indeks Dolar & Franc Swiss' },
      { pair: 'USD/JPY', category: 'MAJOR', bias: -0.45, volatilityMult: 1.45, reason: 'Penyesuaian posisi Dolar AS di sesi Eropa' },
      { pair: 'GBP/JPY', category: 'MINOR', bias: 0.55, volatilityMult: 1.5, reason: 'Sentimen perdagangan lintas Eropa-Asia' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 1.15, volatilityMult: 1.65, reason: 'Permintaan fisik & pergeseran kurs Dolar' },
      { pair: 'XAG/USD', category: 'COMMODITY', bias: 0.95, volatilityMult: 1.55, reason: 'Permintaan perak industri Eropa' },
      { pair: 'COPPER', category: 'COMMODITY', bias: 1.4, volatilityMult: 1.7, reason: 'Pesanan pabrik mesin & otomotif Jerman' },
      { pair: 'USOIL', category: 'COMMODITY', bias: 0.95, volatilityMult: 1.5, reason: 'Konsumsi energi sektor manufaktur Eropa' },
      { pair: 'USD/IDR', category: 'EXOTIC', bias: -0.95, volatilityMult: 1.5, reason: 'Arus dagang mitra komoditas Asia Tenggara' },
      { pair: 'USD/SGD', category: 'EXOTIC', bias: -0.8, volatilityMult: 1.45, reason: 'Aktivitas ekspor mesin & jasa Singapura-Eropa' },
    ],
    economicImpactText: 'Peristiwa Zona Euro berdampak serentak ke seluruh 13 pair & indeks DXY.',
    durationTicks: 120,
  },
  // 2. TIONGKOK (PBOC BORONG EMAS) — Peristiwa saja, tanpa spoiler arah
  {
    idKey: 'china_pboc_gold_reserve',
    title: 'Tiongkok: Bank Sentral PBOC Memborong 220 Ton Emas Fisik untuk Cadangan Devisa',
    summary:
      'Laporan resmi otoritas moneter Beijing mencatat pembelian emas fisik kuartalan terbesar di Shanghai Gold Exchange disertai realokasi cadangan valuta asing dari obligasi luar negeri.',
    category: 'BANK_SENTRAL',
    visualEffect: 'TRADE_BOOM',
    countryCode: 'CHN',
    countryName: 'Tiongkok (Beijing)',
    lat: 39.9,
    lon: 116.4,
    affectedPair: 'XAU/USD',
    impact: 'HIGH',
    bias: 3.5,
    volatilityMult: 3.35,
    secondaryPair: 'XAG/USD',
    secondaryBias: 2.75,
    pairImpacts: [
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 3.5, volatilityMult: 3.35, reason: 'Pembelian fisik 220 ton oleh Bank Sentral Tiongkok' },
      { pair: 'XAG/USD', category: 'COMMODITY', bias: 2.75, volatilityMult: 2.85, reason: 'Pasar logam mulia Shanghai mencatat rekor transaksi' },
      { pair: 'COPPER', category: 'COMMODITY', bias: 1.45, volatilityMult: 1.85, reason: 'Realokasi cadangan fisik komoditas Beijing' },
      { pair: 'USOIL', category: 'COMMODITY', bias: 1.15, volatilityMult: 1.65, reason: 'Kontrak energi berdenominasi non-dolar meningkat' },
      { pair: 'EUR/USD', category: 'MAJOR', bias: 1.45, volatilityMult: 1.8, reason: 'Diversifikasi cadangan devisa dari obligasi AS' },
      { pair: 'GBP/USD', category: 'MAJOR', bias: 1.25, volatilityMult: 1.7, reason: 'Penyesuaian likuiditas dolar global' },
      { pair: 'USD/CHF', category: 'MAJOR', bias: -1.65, volatilityMult: 1.9, reason: 'Permintaan aset lindung nilai berdenominasi Franc' },
      { pair: 'USD/JPY', category: 'MAJOR', bias: -1.55, volatilityMult: 1.85, reason: 'Pergeseran arus modal kawasan Asia Timur' },
      { pair: 'EUR/GBP', category: 'MINOR', bias: 0.45, volatilityMult: 1.4, reason: 'Penyesuaian rasio silang Eropa' },
      { pair: 'EUR/JPY', category: 'MINOR', bias: -0.4, volatilityMult: 1.45, reason: 'Interaksi aliran modal Euro vs Yen' },
      { pair: 'GBP/JPY', category: 'MINOR', bias: -0.65, volatilityMult: 1.55, reason: 'Volatilitas silang sesi Asia-London' },
      { pair: 'USD/IDR', category: 'EXOTIC', bias: -1.45, volatilityMult: 1.75, reason: 'Arus dagang komoditas Indonesia-Tiongkok' },
      { pair: 'USD/SGD', category: 'EXOTIC', bias: -1.25, volatilityMult: 1.65, reason: 'Hub kliring perdagangan yuan-emas di Singapura' },
    ],
    economicImpactText: 'Peristiwa Tiongkok berdampak serentak ke seluruh 13 pair & indeks DXY.',
    durationTicks: 120,
  },
  // 3. PASIFIK BARAT / TAIWAN — Perang & Blokade Semikonduktor
  {
    idKey: 'war_gold_skyrocket',
    title: 'Pasifik Barat: Blokade Militer Selat Taiwan & Pengalihan Kapal Semikonduktor',
    summary:
      'Armada kapal induk, destroyer, dan skuadron jet tempur menggelar latihan tempur peluru tajam di jalur pelayaran Asia Timur; produsen chip menangguhkan pengiriman laut.',
    category: 'PERANG',
    visualEffect: 'WAR',
    countryCode: 'CHN',
    countryName: 'Pasifik Barat / Taiwan',
    lat: 23.8,
    lon: 120.9,
    targetLat: 26.5,
    targetLon: 128.0,
    affectedPair: 'XAU/USD',
    impact: 'HIGH',
    bias: 3.45,
    volatilityMult: 3.3,
    secondaryPair: 'GBP/JPY',
    secondaryBias: -2.4,
    pairImpacts: [
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 3.45, volatilityMult: 3.3, reason: 'Ketegangan militer tingkat tinggi di Selat Taiwan' },
      { pair: 'XAG/USD', category: 'COMMODITY', bias: 2.75, volatilityMult: 2.9, reason: 'Transaksi lindung nilai logam mulia' },
      { pair: 'USOIL', category: 'COMMODITY', bias: 1.55, volatilityMult: 2.1, reason: 'Penutupan rute pelayaran energi Asia Timur' },
      { pair: 'COPPER', category: 'COMMODITY', bias: -1.9, volatilityMult: 2.2, reason: 'Penangguhan operasi pabrik elektronik & semikonduktor' },
      { pair: 'USD/CHF', category: 'MAJOR', bias: -2.15, volatilityMult: 2.4, reason: 'Aliran modal darurat ke pusat perbankan Swiss' },
      { pair: 'USD/JPY', category: 'MAJOR', bias: -1.95, volatilityMult: 2.3, reason: 'Repatriasi dana institusi kawasan Asia' },
      { pair: 'EUR/USD', category: 'MAJOR', bias: -1.7, volatilityMult: 2.0, reason: 'Penarikan modal dari aset siklikal global' },
      { pair: 'GBP/USD', category: 'MAJOR', bias: -1.45, volatilityMult: 1.9, reason: 'Pergeseran likuiditas dolar global' },
      { pair: 'GBP/JPY', category: 'MINOR', bias: -2.4, volatilityMult: 2.5, reason: 'Penyesuaian posisi silang lintas sesi' },
      { pair: 'EUR/JPY', category: 'MINOR', bias: -2.2, volatilityMult: 2.4, reason: 'Reaksi pasar obligasi Eropa vs Jepang' },
      { pair: 'EUR/GBP', category: 'MINOR', bias: -0.45, volatilityMult: 1.5, reason: 'Eksposur rantai pasok industri Eropa' },
      { pair: 'USD/IDR', category: 'EXOTIC', bias: 1.9, volatilityMult: 2.2, reason: 'Tekanan arus keluar modal pasar berkembang' },
      { pair: 'USD/SGD', category: 'EXOTIC', bias: 1.55, volatilityMult: 2.0, reason: 'Antrean kapal kargo di Selat Malaka' },
    ],
    economicImpactText: 'Eskalasi Selat Taiwan menggerakkan seluruh 13 grafik & indeks DXY.',
    durationTicks: 120,
  },
  // 4. TELUK PERSIA & AS — Serangan Kilang & Likuidasi Cadangan Darurat
  {
    idKey: 'war_oil_skyrocket_gold_crash',
    title: 'Timur Tengah: Serangan Drone Hantam Terminal Kilang Teluk & Bank Sentral Likuidasi Cadangan',
    summary:
      'Kebakaran besar menghentikan pemuatan kapal tanker di terminal ekspor utama Teluk Persia, sementara sejumlah bank sentral melepas cadangan logam mulia fisik untuk mendanai anggaran darurat.',
    category: 'PERANG',
    visualEffect: 'WAR',
    countryCode: 'SAU',
    countryName: 'Teluk Persia & AS',
    lat: 26.2,
    lon: 50.1,
    targetLat: 29.5,
    targetLon: 47.8,
    affectedPair: 'USOIL',
    impact: 'HIGH',
    bias: 3.65,
    volatilityMult: 3.5,
    secondaryPair: 'XAU/USD',
    secondaryBias: -3.4,
    pairImpacts: [
      { pair: 'USOIL', category: 'COMMODITY', bias: 3.65, volatilityMult: 3.5, reason: 'Kerusakan terminal ekspor minyak Teluk Persia' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: -3.4, volatilityMult: 3.3, reason: 'Pelepasan cadangan emas bank sentral & lonjakan imbal hasil' },
      { pair: 'XAG/USD', category: 'COMMODITY', bias: -2.55, volatilityMult: 2.8, reason: 'Penjualan serentak kontrak berjangka logam mulia' },
      { pair: 'COPPER', category: 'COMMODITY', bias: -1.45, volatilityMult: 2.1, reason: 'Kenaikan tajam ongkos energi industri berat' },
      { pair: 'EUR/USD', category: 'MAJOR', bias: -1.95, volatilityMult: 2.2, reason: 'Ketergantungan impor energi kawasan Eropa' },
      { pair: 'GBP/USD', category: 'MAJOR', bias: -1.65, volatilityMult: 2.1, reason: 'Permintaan likuiditas tunai dolar AS' },
      { pair: 'USD/JPY', category: 'MAJOR', bias: 1.85, volatilityMult: 2.2, reason: 'Tagihan impor minyak mentah Jepang melonjak' },
      { pair: 'USD/CHF', category: 'MAJOR', bias: 1.15, volatilityMult: 1.8, reason: 'Lonjakan imbal hasil obligasi pemerintah AS' },
      { pair: 'GBP/JPY', category: 'MINOR', bias: -1.45, volatilityMult: 2.0, reason: 'Volatilitas tinggi pada pasangan silang' },
      { pair: 'EUR/JPY', category: 'MINOR', bias: -0.95, volatilityMult: 1.9, reason: 'Tekanan neraca energi Zona Euro' },
      { pair: 'EUR/GBP', category: 'MINOR', bias: -0.55, volatilityMult: 1.6, reason: 'Perbedaan dampak energi Eropa vs Inggris' },
      { pair: 'USD/IDR', category: 'EXOTIC', bias: 2.25, volatilityMult: 2.4, reason: 'Tekanan beban impor bahan bakar domestik' },
      { pair: 'USD/SGD', category: 'EXOTIC', bias: 1.55, volatilityMult: 2.0, reason: 'Gangguan pasokan minyak mentah ke kilang Jurong' },
    ],
    economicImpactText: 'Konflik energi Teluk menggerakkan seluruh 13 grafik & indeks DXY.',
    durationTicks: 120,
  },
  // 5. AMERIKA SERIKAT — NFP & Rapat Darurat The Fed
  {
    idKey: 'fed_hawkish_usd',
    title: 'Amerika Serikat: Rilis NFP Mencapai +285K & Komite The Fed Gelar Rapat Kebijakan',
    summary:
      'Departemen Tenaga Kerja AS melaporkan penambahan 285 ribu pekerjaan dengan pertumbuhan upah tahunan 4.6%, diikuti pernyataan Gubernur Federal Reserve mengenai suku bunga acuan.',
    category: 'BANK_SENTRAL',
    visualEffect: 'MONETARY',
    countryCode: 'USA',
    countryName: 'Amerika Serikat',
    lat: 38.9,
    lon: -77.0,
    affectedPair: 'EUR/USD',
    impact: 'HIGH',
    bias: -1.75,
    volatilityMult: 1.85,
    secondaryPair: 'XAU/USD',
    secondaryBias: -1.65,
    pairImpacts: [
      { pair: 'EUR/USD', category: 'MAJOR', bias: -1.75, volatilityMult: 1.85, reason: 'Laporan tenaga kerja & suku bunga AS' },
      { pair: 'GBP/USD', category: 'MAJOR', bias: -1.45, volatilityMult: 1.7, reason: 'Selisih suku bunga obligasi AS-Inggris' },
      { pair: 'USD/JPY', category: 'MAJOR', bias: 1.65, volatilityMult: 1.75, reason: 'Pergerakan imbal hasil US Treasury 10 tahun' },
      { pair: 'USD/CHF', category: 'MAJOR', bias: 1.35, volatilityMult: 1.6, reason: 'Selisih suku bunga The Fed dan SNB' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: -1.65, volatilityMult: 1.8, reason: 'Penyesuaian imbal hasil riil obligasi AS' },
      { pair: 'XAG/USD', category: 'COMMODITY', bias: -1.35, volatilityMult: 1.65, reason: 'Reaksi pasar logam mulia terhadap data AS' },
      { pair: 'COPPER', category: 'COMMODITY', bias: -0.95, volatilityMult: 1.45, reason: 'Biaya pembiayaan industri berdenominasi USD' },
      { pair: 'USD/IDR', category: 'EXOTIC', bias: 1.45, volatilityMult: 1.65, reason: 'Arus dana obligasi negara berkembang' },
      { pair: 'USD/SGD', category: 'EXOTIC', bias: 1.15, volatilityMult: 1.45, reason: 'Penyesuaian selisih imbal hasil AS-Singapura' },
    ],
    economicImpactText: 'Data makro AS berdampak langsung ke DXY & seluruh 13 pair.',
    durationTicks: 120,
  },
  // 6. JEPANG — Kejutan Kebijakan Bank of Japan
  {
    idKey: 'boj_rate_hike_jpy',
    title: 'Jepang: Gubernur Bank of Japan Umumkan Perubahan Target Yield Obligasi & Suku Bunga Tokyo',
    summary:
      'Menyusul kenaikan upah serikat pekerja Shunto tertinggi dalam tiga dekade, dewan Bank of Japan merombak batas imbal hasil obligasi pemerintah JGB 10 tahun di Tokyo.',
    category: 'BANK_SENTRAL',
    visualEffect: 'MONETARY',
    countryCode: 'JPN',
    countryName: 'Jepang (Tokyo)',
    lat: 35.7,
    lon: 139.7,
    affectedPair: 'USD/JPY',
    impact: 'HIGH',
    bias: -2.15,
    volatilityMult: 2.1,
    secondaryPair: 'GBP/JPY',
    secondaryBias: -2.35,
    pairImpacts: [
      { pair: 'USD/JPY', category: 'MAJOR', bias: -2.15, volatilityMult: 2.1, reason: 'Perubahan kebijakan suku bunga & JGB Tokyo' },
      { pair: 'GBP/JPY', category: 'MINOR', bias: -2.35, volatilityMult: 2.2, reason: 'Pembongkaran posisi carry trade lintas Tokyo-London' },
      { pair: 'EUR/JPY', category: 'MINOR', bias: -2.2, volatilityMult: 2.15, reason: 'Penyesuaian posisi silang Euro-Yen' },
      { pair: 'USD/CHF', category: 'MAJOR', bias: -0.75, volatilityMult: 1.4, reason: 'Arus dana obligasi safe haven global' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 0.85, volatilityMult: 1.45, reason: 'Pergeseran likuiditas dolar global' },
      { pair: 'USD/SGD', category: 'EXOTIC', bias: -0.95, volatilityMult: 1.45, reason: 'Korelasi aliran dana mata uang Asia' },
    ],
    economicImpactText: 'Kebijakan Tokyo berdampak serentak ke seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 7. INDONESIA — Boom Ekspor Mineral & Sawit
  {
    idKey: 'export_idn_boom',
    title: 'Indonesia: Neraca Dagang Cetak Rekor Surplus $5.4 Miliar Berkat Ekspor Nikel & Sawit',
    summary:
      'Pelabuhan Tanjung Priok hingga Morowali mencatat rekor pengapalan komoditas olahan menuju Asia Timur dan Eropa, diiringi derasnya devisa hasil ekspor.',
    category: 'EKSPOR_IMPOR',
    visualEffect: 'TRADE_BOOM',
    countryCode: 'IDN',
    countryName: 'Indonesia',
    lat: -6.2,
    lon: 106.8,
    affectedPair: 'USD/IDR',
    impact: 'HIGH',
    bias: -1.75,
    volatilityMult: 1.65,
    secondaryPair: 'USD/SGD',
    secondaryBias: -1.1,
    pairImpacts: [
      { pair: 'USD/IDR', category: 'EXOTIC', bias: -1.75, volatilityMult: 1.65, reason: 'Masuknya devisa hasil ekspor tambang & sawit' },
      { pair: 'USD/SGD', category: 'EXOTIC', bias: -1.1, volatilityMult: 1.45, reason: 'Lonjakan transit kontainer Selat Malaka' },
      { pair: 'COPPER', category: 'COMMODITY', bias: 1.05, volatilityMult: 1.4, reason: 'Pengapalan konsentrat tembaga & logam baterai' },
      { pair: 'USOIL', category: 'COMMODITY', bias: 0.75, volatilityMult: 1.3, reason: 'Aktivitas kapal kargo maritim kawasan' },
      { pair: 'EUR/USD', category: 'MAJOR', bias: 0.65, volatilityMult: 1.3, reason: 'Arus dagang komoditas global' },
    ],
    economicImpactText: 'Surplus dagang Nusantara berdampak ke seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 8. INGGRIS — Paket Investasi & Jasa Keuangan London
  {
    idKey: 'uk_london_services_surge',
    title: 'Inggris: Sektor Jasa Keuangan London & GDP Kuartalan Inggris Lampaui Target Bank of England',
    summary:
      'Kantor Statistik Nasional Inggris merilis pertumbuhan PDB +0.8% didukung ekspansi jasa keuangan City of London dan transaksi kargo Bandara Heathrow.',
    category: 'EKONOMI',
    visualEffect: 'AVIATION_BOOM',
    countryCode: 'GBR',
    countryName: 'Inggris (London)',
    lat: 51.5,
    lon: -0.1,
    affectedPair: 'GBP/USD',
    impact: 'HIGH',
    bias: 1.95,
    volatilityMult: 1.85,
    secondaryPair: 'EUR/GBP',
    secondaryBias: -1.65,
    pairImpacts: [
      { pair: 'GBP/USD', category: 'MAJOR', bias: 1.95, volatilityMult: 1.85, reason: 'Rilis PDB Inggris di atas perkiraan pasar' },
      { pair: 'GBP/JPY', category: 'MINOR', bias: 2.1, volatilityMult: 1.95, reason: 'Kinerja sektor jasa & perdagangan London' },
      { pair: 'EUR/GBP', category: 'MINOR', bias: -1.65, volatilityMult: 1.75, reason: 'Perbandingan data pertumbuhan Inggris vs Zona Euro' },
      { pair: 'EUR/USD', category: 'MAJOR', bias: 0.55, volatilityMult: 1.4, reason: 'Sentimen perdagangan lintas Selat Inggris' },
      { pair: 'USOIL', category: 'COMMODITY', bias: 0.7, volatilityMult: 1.35, reason: 'Peningkatan lalu lintas penerbangan Heathrow' },
    ],
    economicImpactText: 'Data ekonomi Inggris berdampak ke seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 9. SWISS — Rapat Bank Sentral Swiss (SNB) & Arus Perbankan Zurich
  {
    idKey: 'swiss_snb_policy',
    title: 'Swiss: Bank Nasional Swiss (SNB) Ubah Operasi Likuiditas Valuta Asing di Zurich',
    summary:
      'Bank Sentral Swiss mengumumkan penyesuaian giro wajib perbankan Zurich dan pemangkasan intervensi penjualan Franc setelah inflasi domestik stabil.',
    category: 'BANK_SENTRAL',
    visualEffect: 'MONETARY',
    countryCode: 'CHE',
    countryName: 'Swiss (Zurich)',
    lat: 47.37,
    lon: 8.54,
    affectedPair: 'USD/CHF',
    impact: 'HIGH',
    bias: -1.85,
    volatilityMult: 1.75,
    secondaryPair: 'XAU/USD',
    secondaryBias: 1.1,
    pairImpacts: [
      { pair: 'USD/CHF', category: 'MAJOR', bias: -1.85, volatilityMult: 1.75, reason: 'Kebijakan operasi likuiditas SNB di Zurich' },
      { pair: 'EUR/USD', category: 'MAJOR', bias: 0.75, volatilityMult: 1.4, reason: 'Penyesuaian likuiditas antar bank sentral Eropa' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 1.1, volatilityMult: 1.5, reason: 'Permintaan brankas logam mulia Zurich' },
      { pair: 'XAG/USD', category: 'COMMODITY', bias: 0.85, volatilityMult: 1.4, reason: 'Korelasi permintaan fisik Swiss' },
    ],
    economicImpactText: 'Kebijakan moneter Zurich berdampak ke seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 10. CHILI — Gempa & Tsunami Pelabuhan Tembaga
  {
    idKey: 'tsunami_chile_copper',
    title: 'Chili: Gempa Pesisir & Peringatan Tsunami Hentikan Operasi Pelabuhan Tambang Valparaiso',
    summary:
      'Otoritas maritim Chili menutup sementara pelabuhan utama ekspor konsentrat tembaga dan perak Andes akibat gelombang tsunami pasca gempa lepas pantai.',
    category: 'TSUNAMI',
    visualEffect: 'TSUNAMI',
    countryCode: 'CHL',
    countryName: 'Chili',
    lat: -33.2,
    lon: -72.0,
    affectedPair: 'COPPER',
    impact: 'HIGH',
    bias: 2.35,
    volatilityMult: 2.0,
    secondaryPair: 'XAG/USD',
    secondaryBias: 1.55,
    pairImpacts: [
      { pair: 'COPPER', category: 'COMMODITY', bias: 2.35, volatilityMult: 2.0, reason: 'Penutupan pelabuhan eksportir tembaga #1 dunia' },
      { pair: 'XAG/USD', category: 'COMMODITY', bias: 1.55, volatilityMult: 1.7, reason: 'Pengapalan tambang perak Andes tertunda' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 0.95, volatilityMult: 1.45, reason: 'Gangguan suplai tambang Amerika Selatan' },
      { pair: 'USD/CHF', category: 'MAJOR', bias: -0.7, volatilityMult: 1.35, reason: 'Pergeseran alokasi risiko portofolio global' },
      { pair: 'GBP/JPY', category: 'MINOR', bias: -0.8, volatilityMult: 1.4, reason: 'Kehati-hatian pasar terhadap gangguan komoditas' },
    ],
    economicImpactText: 'Gangguan pelabuhan Chili berdampak ke seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 11. TIMUR TENGAH — Konflik Selat Hormuz (dipertahankan untuk uji sinkronisasi perang)
  {
    idKey: 'war_gulf_oil',
    title: 'Timur Tengah: Kapal Induk & Pertahanan Rudal Diaktifkan di Koridor Selat Hormuz',
    summary:
      'Lalu lintas kapal tanker komersial di Selat Hormuz memasuki status pengawalan militer penuh menyusul peluncuran rudal pertahanan udara di pesisir Teluk.',
    category: 'PERANG',
    visualEffect: 'WAR',
    countryCode: 'SAU',
    countryName: 'Timur Tengah',
    lat: 24.7,
    lon: 48.0,
    targetLat: 31.0,
    targetLon: 35.5,
    affectedPair: 'USOIL',
    impact: 'HIGH',
    bias: 2.25,
    volatilityMult: 1.95,
    secondaryPair: 'XAU/USD',
    secondaryBias: 1.95,
    pairImpacts: [
      { pair: 'USOIL', category: 'COMMODITY', bias: 2.25, volatilityMult: 1.95, reason: 'Risiko antrean tanker di Selat Hormuz' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 1.95, volatilityMult: 1.85, reason: 'Permintaan aset pelindung krisis' },
      { pair: 'XAG/USD', category: 'COMMODITY', bias: 1.45, volatilityMult: 1.75, reason: 'Aktivitas perdagangan logam mulia global' },
      { pair: 'COPPER', category: 'COMMODITY', bias: -1.1, volatilityMult: 1.55, reason: 'Penyesuaian biaya energi manufaktur' },
      { pair: 'USD/CHF', category: 'MAJOR', bias: -1.35, volatilityMult: 1.55, reason: 'Aliran modal menuju perbankan Swiss' },
      { pair: 'USD/JPY', category: 'MAJOR', bias: -1.2, volatilityMult: 1.55, reason: 'Penyesuaian risiko sesi pasar Asia' },
      { pair: 'EUR/USD', category: 'MAJOR', bias: -1.05, volatilityMult: 1.45, reason: 'Sensitivitas pasokan energi Eropa' },
      { pair: 'GBP/JPY', category: 'MINOR', bias: -1.65, volatilityMult: 1.75, reason: 'Penyesuaian posisi silang lintas mata uang' },
      { pair: 'EUR/JPY', category: 'MINOR', bias: -1.5, volatilityMult: 1.7, reason: 'Dampak energi terhadap pasangan Eropa-Asia' },
      { pair: 'USD/IDR', category: 'EXOTIC', bias: 1.25, volatilityMult: 1.6, reason: 'Penyesuaian biaya impor energi domestik' },
      { pair: 'USD/SGD', category: 'EXOTIC', bias: 0.75, volatilityMult: 1.35, reason: 'Arus likuiditas dolar global' },
    ],
    economicImpactText: 'Status militer Hormuz menggerakkan seluruh 13 grafik & indeks DXY.',
    durationTicks: 120,
  },
  // 12. SINGAPURA — Kebijakan MAS & Arus Kontainer Selat Malaka
  {
    idKey: 'bi_mas_asean_rally',
    title: 'Singapura & Indonesia: MAS & Bank Indonesia Umumkan Kesepakatan Likuiditas Regional',
    summary:
      'Otoritas Moneter Singapura (MAS) dan Bank Indonesia memperluas jalur penyelesaian transaksi dagang mata uang lokal serta menaikkan kapasitas pelabuhan kargo Selat Malaka.',
    category: 'BANK_SENTRAL',
    visualEffect: 'MONETARY',
    countryCode: 'SGP',
    countryName: 'Singapura & Indonesia',
    lat: 1.35,
    lon: 103.8,
    affectedPair: 'USD/SGD',
    impact: 'HIGH',
    bias: -1.45,
    volatilityMult: 1.5,
    secondaryPair: 'USD/IDR',
    secondaryBias: -1.55,
    pairImpacts: [
      { pair: 'USD/SGD', category: 'EXOTIC', bias: -1.45, volatilityMult: 1.5, reason: 'Pengaturan koridor nilai tukar S$NEER MAS' },
      { pair: 'USD/IDR', category: 'EXOTIC', bias: -1.55, volatilityMult: 1.55, reason: 'Perluasan transaksi dagang lokal ASEAN' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 0.65, volatilityMult: 1.25, reason: 'Permintaan emas perbankan kawasan ASEAN' },
      { pair: 'EUR/USD', category: 'MAJOR', bias: 0.55, volatilityMult: 1.25, reason: 'Diversifikasi transaksi lintas negara' },
    ],
    economicImpactText: 'Kebijakan ASEAN berdampak ke seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 13. JEPANG — Tsunami Pesisir Timur
  {
    idKey: 'tsunami_japan',
    title: 'Jepang: Peringatan Tsunami Pesisir Pasifik Menutup Pelabuhan Kargo Tokyo-Yokohama',
    summary:
      'Gempa bawah laut memicu peringatan gelombang tsunami di pesisir timur Jepang; aktivitas pelabuhan kontainer dihentikan sementara dan perusahaan asuransi menyiapkan klaim likuiditas.',
    category: 'TSUNAMI',
    visualEffect: 'TSUNAMI',
    countryCode: 'JPN',
    countryName: 'Jepang',
    lat: 35.5,
    lon: 142.5,
    affectedPair: 'GBP/JPY',
    impact: 'HIGH',
    bias: -1.85,
    volatilityMult: 2.0,
    secondaryPair: 'XAU/USD',
    secondaryBias: 1.3,
    pairImpacts: [
      { pair: 'GBP/JPY', category: 'MINOR', bias: -1.85, volatilityMult: 2.0, reason: 'Penarikan dana klaim asuransi korporasi Jepang' },
      { pair: 'EUR/JPY', category: 'MINOR', bias: -1.75, volatilityMult: 1.9, reason: 'Repatriasi likuiditas institusi ke Tokyo' },
      { pair: 'USD/JPY', category: 'MAJOR', bias: -1.55, volatilityMult: 1.85, reason: 'Penyesuaian modal domestik Jepang' },
      { pair: 'USD/CHF', category: 'MAJOR', bias: -0.75, volatilityMult: 1.35, reason: 'Aliran defensif pasar obligasi' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 1.3, volatilityMult: 1.55, reason: 'Lindung nilai guncangan Asia Timur' },
      { pair: 'COPPER', category: 'COMMODITY', bias: -1.15, volatilityMult: 1.5, reason: 'Penghentian sementara pabrik otomotif pesisir' },
      { pair: 'USOIL', category: 'COMMODITY', bias: -0.65, volatilityMult: 1.35, reason: 'Penundaan pengiriman energi industri' },
      { pair: 'USD/IDR', category: 'EXOTIC', bias: 0.75, volatilityMult: 1.4, reason: 'Penyesuaian sentimen pelayaran Asia' },
    ],
    economicImpactText: 'Status darurat Jepang menggerakkan seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 14. EROPA TIMUR / UNI EROPA — Sanksi Ekspor Logam Industri
  {
    idKey: 'war_europe_metals',
    title: 'Eropa Timur: Patroli Udara Perbatasan & Pemberlakuan Embargo Ekspor Logam Industri',
    summary:
      'Peningkatan patroli jet tempur di perbatasan Eropa Timur diiringi aturan pembatasan ekspor tembaga, nikel, dan logam industri menuju jalur perdagangan Barat.',
    category: 'PERANG',
    visualEffect: 'WAR',
    countryCode: 'DEU',
    countryName: 'Eropa Timur / Uni Eropa',
    lat: 49.0,
    lon: 31.0,
    targetLat: 52.0,
    targetLon: 18.0,
    affectedPair: 'COPPER',
    impact: 'HIGH',
    bias: 1.85,
    volatilityMult: 1.8,
    secondaryPair: 'EUR/USD',
    secondaryBias: -1.45,
    pairImpacts: [
      { pair: 'COPPER', category: 'COMMODITY', bias: 1.85, volatilityMult: 1.8, reason: 'Pembatasan ekspor logam industri Eropa Timur' },
      { pair: 'XAG/USD', category: 'COMMODITY', bias: 1.5, volatilityMult: 1.65, reason: 'Kekhawatiran pasokan logam industri & perak' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 1.65, volatilityMult: 1.7, reason: 'Ketegangan geopolitik benua Eropa' },
      { pair: 'USOIL', category: 'COMMODITY', bias: 1.25, volatilityMult: 1.55, reason: 'Risiko infrastruktur distribusi pipa energi' },
      { pair: 'EUR/USD', category: 'MAJOR', bias: -1.45, volatilityMult: 1.65, reason: 'Kedekatan geografis kawasan Zona Euro' },
      { pair: 'USD/CHF', category: 'MAJOR', bias: -1.25, volatilityMult: 1.5, reason: 'Perpindahan likuiditas ke perbankan Swiss' },
      { pair: 'EUR/JPY', category: 'MINOR', bias: -1.7, volatilityMult: 1.75, reason: 'Reaksi pasangan silang Euro-Yen' },
      { pair: 'EUR/GBP', category: 'MINOR', bias: -1.15, volatilityMult: 1.5, reason: 'Perbedaan eksposur konflik daratan Eropa' },
      { pair: 'USD/SGD', category: 'EXOTIC', bias: 0.7, volatilityMult: 1.35, reason: 'Aliran likuiditas dolar global' },
    ],
    economicImpactText: 'Embargo logam Eropa menggerakkan seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 15. LAUT MERAH / TERUSAN SUEZ — Pengalihan Armada Kontainer
  {
    idKey: 'war_red_sea_missiles',
    title: 'Laut Merah: Peluncuran Rudal Anti-Kapal Memaksa Armada Kontainer Memutar Benua Afrika',
    summary:
      'Maskapai pelayaran global mengalihkan kapal kargo Eropa-Asia dari Terusan Suez menuju Tanjung Harapan, menambah waktu tempuh pelayaran selama 14 hari.',
    category: 'PERANG',
    visualEffect: 'WAR',
    countryCode: 'GBR',
    countryName: 'Laut Merah / Terusan Suez',
    lat: 14.5,
    lon: 42.5,
    targetLat: 26.0,
    targetLon: 34.0,
    affectedPair: 'USOIL',
    impact: 'HIGH',
    bias: 1.85,
    volatilityMult: 1.8,
    secondaryPair: 'EUR/USD',
    secondaryBias: -1.2,
    pairImpacts: [
      { pair: 'USOIL', category: 'COMMODITY', bias: 1.85, volatilityMult: 1.8, reason: 'Rute memutar Afrika menambah konsumsi bunker tanker' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 1.35, volatilityMult: 1.6, reason: 'Risiko gangguan jalur logistik dunia' },
      { pair: 'XAG/USD', category: 'COMMODITY', bias: 0.95, volatilityMult: 1.45, reason: 'Permintaan aset logam keras' },
      { pair: 'EUR/USD', category: 'MAJOR', bias: -1.2, volatilityMult: 1.5, reason: 'Keterlambatan pengiriman komponen pabrik Eropa' },
      { pair: 'GBP/USD', category: 'MAJOR', bias: -0.95, volatilityMult: 1.45, reason: 'Biaya impor kontainer pelabuhan Inggris' },
      { pair: 'USD/CHF', category: 'MAJOR', bias: -0.9, volatilityMult: 1.4, reason: 'Aliran modal defensif Eropa' },
      { pair: 'EUR/JPY', category: 'MINOR', bias: -1.35, volatilityMult: 1.6, reason: 'Tekanan rantai pasok kawasan Eropa' },
      { pair: 'USD/IDR', category: 'EXOTIC', bias: 0.85, volatilityMult: 1.4, reason: 'Kenaikan tarif angkut kontainer laut' },
    ],
    economicImpactText: 'Pengalihan jalur Suez menggerakkan seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 16. TIONGKOK — Stimulus Manufaktur EV & Panel Surya
  {
    idKey: 'import_china_copper_silver',
    title: 'Tiongkok: Paket Stimulus Manufaktur Dorong Impor Tembaga & Perak Naik 38%',
    summary:
      'Pelabuhan Shanghai menerima lonjakan kapal curah pembawa tembaga dan perak seiring peluncuran proyek jaringan listrik tegangan tinggi dan pabrik kendaraan listrik.',
    category: 'EKSPOR_IMPOR',
    visualEffect: 'TRADE_BOOM',
    countryCode: 'CHN',
    countryName: 'Tiongkok',
    lat: 31.2,
    lon: 122.0,
    affectedPair: 'COPPER',
    impact: 'HIGH',
    bias: 2.0,
    volatilityMult: 1.7,
    secondaryPair: 'XAG/USD',
    secondaryBias: 1.55,
    pairImpacts: [
      { pair: 'COPPER', category: 'COMMODITY', bias: 2.0, volatilityMult: 1.7, reason: 'Impor tembaga proyek energi & EV Tiongkok' },
      { pair: 'XAG/USD', category: 'COMMODITY', bias: 1.55, volatilityMult: 1.55, reason: 'Kebutuhan perak produksi panel surya' },
      { pair: 'USOIL', category: 'COMMODITY', bias: 1.15, volatilityMult: 1.4, reason: 'Aktivitas industri & logistik pelabuhan' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 0.75, volatilityMult: 1.3, reason: 'Konsumsi perhiasan & aset fisik Asia' },
      { pair: 'GBP/JPY', category: 'MINOR', bias: 1.2, volatilityMult: 1.45, reason: 'Optimisme perdagangan manufaktur global' },
      { pair: 'EUR/USD', category: 'MAJOR', bias: 0.9, volatilityMult: 1.35, reason: 'Permintaan mesin industri Eropa ke Asia' },
      { pair: 'USD/IDR', category: 'EXOTIC', bias: -0.9, volatilityMult: 1.35, reason: 'Ekspor bahan baku mineral Nusantara' },
    ],
    economicImpactText: 'Stimulus pabrik Tiongkok menggerakkan seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 17. ARAB SAUDI / OPEC+ — Pemangkasan Kuota Ekspor Tanker
  {
    idKey: 'export_opec_oil_cut',
    title: 'OPEC+ & Timur Tengah: Pertemuan Wina Putuskan Pemangkasan Kuota Ekspor Tanker Kuartal Ini',
    summary:
      'Aliansi negara pengekspor minyak menyepakati pengurangan pengiriman minyak mentah sebesar 1.8 juta barel per hari melalui pelabuhan Teluk.',
    category: 'EKSPOR_IMPOR',
    visualEffect: 'TRADE_BOOM',
    countryCode: 'SAU',
    countryName: 'Timur Tengah / OPEC+',
    lat: 26.0,
    lon: 52.0,
    affectedPair: 'USOIL',
    impact: 'HIGH',
    bias: 2.1,
    volatilityMult: 1.8,
    secondaryPair: 'USD/IDR',
    secondaryBias: 1.05,
    pairImpacts: [
      { pair: 'USOIL', category: 'COMMODITY', bias: 2.1, volatilityMult: 1.8, reason: 'Pengurangan kuota ekspor tanker OPEC+' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 0.95, volatilityMult: 1.35, reason: 'Ekspektasi biaya energi terhadap inflasi' },
      { pair: 'EUR/USD', category: 'MAJOR', bias: -0.85, volatilityMult: 1.35, reason: 'Ketergantungan impor minyak Zona Euro' },
      { pair: 'USD/JPY', category: 'MAJOR', bias: 0.95, volatilityMult: 1.4, reason: 'Kebutuhan impor minyak mentah Jepang' },
      { pair: 'USD/IDR', category: 'EXOTIC', bias: 1.05, volatilityMult: 1.4, reason: 'Beban impor energi domestik' },
    ],
    economicImpactText: 'Keputusan kuota OPEC+ menggerakkan seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 18. AMERIKA SERIKAT — Inflasi CPI di Bawah Proyeksi
  {
    idKey: 'econ_us_cpi_cool',
    title: 'Amerika Serikat: Laporan Inflasi CPI Tahunan Melambat ke 2.5% di Bawah Konsensus Analis',
    summary:
      'Biro Statistik Tenaga Kerja AS mencatat perlambatan komponen sewa perumahan dan jasa, membuka ruang peninjauan suku bunga oleh Komite FOMC.',
    category: 'EKONOMI',
    visualEffect: 'MONETARY',
    countryCode: 'USA',
    countryName: 'Amerika Serikat',
    lat: 38.9,
    lon: -77.0,
    affectedPair: 'XAU/USD',
    impact: 'HIGH',
    bias: 1.9,
    volatilityMult: 1.85,
    secondaryPair: 'EUR/USD',
    secondaryBias: 1.65,
    pairImpacts: [
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 1.9, volatilityMult: 1.85, reason: 'Penyesuaian ekspektasi suku bunga AS' },
      { pair: 'XAG/USD', category: 'COMMODITY', bias: 1.55, volatilityMult: 1.65, reason: 'Korelasi logam mulia dengan imbal hasil AS' },
      { pair: 'COPPER', category: 'COMMODITY', bias: 1.35, volatilityMult: 1.5, reason: 'Prospek biaya pinjaman sektor manufaktur' },
      { pair: 'EUR/USD', category: 'MAJOR', bias: 1.65, volatilityMult: 1.7, reason: 'Penyesuaian selisih bunga The Fed dan ECB' },
      { pair: 'GBP/USD', category: 'MAJOR', bias: 1.35, volatilityMult: 1.55, reason: 'Reaksi pasangan utama terhadap data CPI AS' },
      { pair: 'USD/JPY', category: 'MAJOR', bias: -1.45, volatilityMult: 1.65, reason: 'Pergerakan imbal hasil obligasi AS' },
      { pair: 'USD/CHF', category: 'MAJOR', bias: -1.25, volatilityMult: 1.5, reason: 'Penyesuaian kurs Franc Swiss vs Dolar' },
      { pair: 'USD/IDR', category: 'EXOTIC', bias: -1.35, volatilityMult: 1.45, reason: 'Aliran modal menuju obligasi berkembang' },
    ],
    economicImpactText: 'Data inflasi AS menggerakkan seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 19. UNI EROPA — Kebijakan Rapat ECB
  {
    idKey: 'ecb_dovish_cut',
    title: 'Uni Eropa: Dewan ECB Gelar Pemangkasan Suku Bunga 25 Bps di Frankfurt untuk Kredit Industri',
    summary:
      'Presiden Bank Sentral Eropa mengumumkan pelonggaran biaya pinjaman perbankan Zona Euro guna mempercepat pembiayaan proyek infrastruktur dan ekspor.',
    category: 'BANK_SENTRAL',
    visualEffect: 'MONETARY',
    countryCode: 'DEU',
    countryName: 'Uni Eropa & Swiss',
    lat: 50.1,
    lon: 8.7,
    affectedPair: 'EUR/USD',
    impact: 'HIGH',
    bias: -1.5,
    volatilityMult: 1.6,
    secondaryPair: 'EUR/JPY',
    secondaryBias: -1.6,
    pairImpacts: [
      { pair: 'EUR/USD', category: 'MAJOR', bias: -1.5, volatilityMult: 1.6, reason: 'Pemangkasan suku bunga acuan ECB' },
      { pair: 'EUR/JPY', category: 'MINOR', bias: -1.6, volatilityMult: 1.65, reason: 'Selisih suku bunga Euro terhadap Yen' },
      { pair: 'EUR/GBP', category: 'MINOR', bias: -1.35, volatilityMult: 1.5, reason: 'Kebijakan berbeda antara ECB dan Bank of England' },
      { pair: 'GBP/USD', category: 'MAJOR', bias: -0.65, volatilityMult: 1.3, reason: 'Korelasi regional pasar uang Eropa' },
      { pair: 'USD/CHF', category: 'MAJOR', bias: -0.75, volatilityMult: 1.35, reason: 'Stabilitas suku bunga Bank Nasional Swiss' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 1.05, volatilityMult: 1.4, reason: 'Penambahan likuiditas perbankan global' },
      { pair: 'XAG/USD', category: 'COMMODITY', bias: 0.85, volatilityMult: 1.3, reason: 'Permintaan logam mulia Eropa' },
    ],
    economicImpactText: 'Keputusan suku bunga ECB menggerakkan seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 20. INDONESIA — Tsunami Selat Sunda
  {
    idKey: 'tsunami_indian_ocean',
    title: 'Indonesia: Peringatan Tsunami Samudra Hindia & Siaga 1 Jalur Pelayaran Selat Sunda',
    summary:
      'Aktivitas tektonik di lepas pantai barat Sumatra memicu gelombang tinggi di Selat Sunda sehingga otoritas pelabuhan menangguhkan bongkar muat kargo.',
    category: 'TSUNAMI',
    visualEffect: 'TSUNAMI',
    countryCode: 'IDN',
    countryName: 'Indonesia',
    lat: -7.8,
    lon: 103.5,
    affectedPair: 'USD/IDR',
    impact: 'HIGH',
    bias: 1.55,
    volatilityMult: 1.75,
    secondaryPair: 'USD/SGD',
    secondaryBias: 0.95,
    pairImpacts: [
      { pair: 'USD/IDR', category: 'EXOTIC', bias: 1.55, volatilityMult: 1.75, reason: 'Penangguhan bongkar muat pelabuhan ekspor' },
      { pair: 'USD/SGD', category: 'EXOTIC', bias: 0.95, volatilityMult: 1.45, reason: 'Antrean kapal kargo menuju Selat Malaka' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 0.85, volatilityMult: 1.35, reason: 'Permintaan proteksi aset fisik Asia' },
      { pair: 'COPPER', category: 'COMMODITY', bias: 0.75, volatilityMult: 1.35, reason: 'Keterlambatan pengiriman mineral Nusantara' },
      { pair: 'GBP/JPY', category: 'MINOR', bias: -0.7, volatilityMult: 1.35, reason: 'Penyesuaian sentimen perdagangan Asia' },
    ],
    economicImpactText: 'Peringatan Selat Sunda berdampak ke seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 21. PENERBANGAN ATLANTIK — Badai Ruang Udara
  {
    idKey: 'aviation_atlantic_storm',
    title: 'Inggris & AS: Badai Jetstream Atlantik Utara Tunda Ratusan Penerbangan Kargo Ekspres',
    summary:
      'Cuaca ekstrem di koridor udara Atlantik memaksa pengalihan rute pesawat komersial berbadan lebar antara bandara Heathrow London dan JFK New York.',
    category: 'PENERBANGAN',
    visualEffect: 'AVIATION_BOOM',
    countryCode: 'GBR',
    countryName: 'Inggris / Atlantik Utara',
    lat: 52.5,
    lon: -25.0,
    affectedPair: 'GBP/USD',
    impact: 'MEDIUM',
    bias: -1.05,
    volatilityMult: 1.4,
    secondaryPair: 'EUR/GBP',
    secondaryBias: 0.8,
    pairImpacts: [
      { pair: 'GBP/USD', category: 'MAJOR', bias: -1.05, volatilityMult: 1.4, reason: 'Keterlambatan kargo udara London-New York' },
      { pair: 'EUR/USD', category: 'MAJOR', bias: -0.7, volatilityMult: 1.3, reason: 'Gangguan jadwal penerbangan kargo Eropa' },
      { pair: 'USD/CHF', category: 'MAJOR', bias: -0.75, volatilityMult: 1.3, reason: 'Aliran defensif jangka pendek' },
      { pair: 'USOIL', category: 'COMMODITY', bias: -0.75, volatilityMult: 1.3, reason: 'Pembatalan penerbangan pangkas konsumsi avtur' },
      { pair: 'GBP/JPY', category: 'MINOR', bias: -1.0, volatilityMult: 1.4, reason: 'Penyesuaian silang sesi London-Tokyo' },
      { pair: 'EUR/GBP', category: 'MINOR', bias: 0.8, volatilityMult: 1.35, reason: 'Eksposur lebih besar pada koridor udara Inggris' },
    ],
    economicImpactText: 'Gangguan udara Atlantik menggerakkan seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
  // 22. AMERIKA SERIKAT — Stok Minyak EIA Menyusut
  {
    idKey: 'econ_eia_oil_draw',
    title: 'Amerika Serikat: Laporan EIA Catat Penyusutan Stok Minyak Mentah -6.4 Juta Barel',
    summary:
      'Tingginya utilisasi kilang domestik Pantai Teluk AS memangkas persediaan minyak mentah mingguan melebihi estimasi pasar energi.',
    category: 'EKONOMI',
    visualEffect: 'TRADE_BOOM',
    countryCode: 'USA',
    countryName: 'Amerika Serikat (Energi)',
    lat: 29.7,
    lon: -95.3,
    affectedPair: 'USOIL',
    impact: 'MEDIUM',
    bias: 1.85,
    volatilityMult: 1.65,
    secondaryPair: 'USD/JPY',
    secondaryBias: 0.8,
    pairImpacts: [
      { pair: 'USOIL', category: 'COMMODITY', bias: 1.85, volatilityMult: 1.65, reason: 'Penarikan stok minyak mentah kilang AS' },
      { pair: 'XAU/USD', category: 'COMMODITY', bias: 0.65, volatilityMult: 1.25, reason: 'Ekspektasi biaya energi global' },
      { pair: 'USD/JPY', category: 'MAJOR', bias: 0.8, volatilityMult: 1.3, reason: 'Ketergantungan impor energi Jepang' },
      { pair: 'USD/IDR', category: 'EXOTIC', bias: 0.75, volatilityMult: 1.3, reason: 'Penyesuaian ongkos impor bahan bakar' },
    ],
    economicImpactText: 'Laporan energi AS menggerakkan seluruh 13 pair & DXY.',
    durationTicks: 120,
  },
];

export const NEWS_INTERVAL_BUCKETS_SEC = [
  5, 7, 8, 10, 10,
  12, 15, 18, 22, 26,
  30, 30, 34, 38, 42,
  45, 45, 52, 60, 60,
] as const;

export function pickRandomNewsIntervalSec(roll = Math.random()): number {
  const clamped = Math.max(0, Math.min(0.999999, roll));
  const idx = Math.floor(clamped * NEWS_INTERVAL_BUCKETS_SEC.length);
  return NEWS_INTERVAL_BUCKETS_SEC[idx];
}

export const GLOBAL_NEWS_TEMPLATES: GlobalNewsTemplate[] = RAW_GLOBAL_NEWS_TEMPLATES.map((tpl) => ({
  ...tpl,
  pairImpacts: ensureCompletePairImpacts(tpl.pairImpacts, tpl.category, tpl.bias, tpl.volatilityMult),
}));

// ==========================================
// KALENDER EKONOMI GLOBAL (ECONOMIC CALENDAR)
// ==========================================

export type CalendarCurrency = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CHF' | 'CNY' | 'IDR' | 'OIL';

export interface EconomicCalendarItem {
  id: string;
  title: string;
  currency: CalendarCurrency;
  countryCode: string;
  countryName: string;
  lat: number;
  lon: number;
  impact: 'HIGH' | 'MEDIUM';
  previous: string;
  forecast: string;
  actual: string | null;
  beatActual: string;
  missActual: string;
  countdownSec: number;
  cycleSeconds: number;
  status: 'UPCOMING' | 'RELEASED';
  surprise: 'BEAT' | 'MISS' | null;
  primaryPair: PairSymbol;
  dxyBeatDir: 'NAIK' | 'TURUN' | 'NETRAL';
  beatSummary: string;
  missSummary: string;
  beatImpacts: PairImpactItem[];
  missImpacts: PairImpactItem[];
}

export function createInitialEconomicCalendar(): EconomicCalendarItem[] {
  const baseItems: EconomicCalendarItem[] = [
    {
      id: 'cal_us_nfp',
      title: 'US Non-Farm Payrolls (NFP)',
      currency: 'USD',
      countryCode: 'USA',
      countryName: 'Amerika Serikat',
      lat: 40.7,
      lon: -74.0,
      impact: 'HIGH',
      previous: '185K',
      forecast: '195K',
      actual: null,
      beatActual: '268K',
      missActual: '122K',
      countdownSec: 55,
      cycleSeconds: 260,
      status: 'UPCOMING',
      surprise: null,
      primaryPair: 'EUR/USD',
      dxyBeatDir: 'NAIK',
      beatSummary: 'Laporan tenaga kerja AS dirilis 268K dibanding konsensus 195K dan periode sebelumnya 185K.',
      missSummary: 'Laporan tenaga kerja AS dirilis 122K dibanding konsensus 195K dan periode sebelumnya 185K.',
      beatImpacts: [
        { pair: 'EUR/USD', category: 'MAJOR', bias: -1.65, volatilityMult: 1.75, reason: 'Rilis tenaga kerja AS vs Zona Euro' },
        { pair: 'GBP/USD', category: 'MAJOR', bias: -1.35, volatilityMult: 1.6, reason: 'Rilis tenaga kerja AS vs Inggris' },
        { pair: 'USD/JPY', category: 'MAJOR', bias: 1.55, volatilityMult: 1.7, reason: 'Selisih imbal hasil obligasi AS-Jepang' },
        { pair: 'USD/CHF', category: 'MAJOR', bias: 1.3, volatilityMult: 1.5, reason: 'Selisih suku bunga AS-Swiss' },
        { pair: 'XAU/USD', category: 'COMMODITY', bias: -1.45, volatilityMult: 1.65, reason: 'Penyesuaian posisi komoditas logam mulia' },
        { pair: 'XAG/USD', category: 'COMMODITY', bias: -1.25, volatilityMult: 1.55, reason: 'Penyesuaian pasar perak spot' },
        { pair: 'USD/IDR', category: 'EXOTIC', bias: 1.3, volatilityMult: 1.5, reason: 'Penyesuaian arus modal pasar berkembang' },
      ],
      missImpacts: [
        { pair: 'EUR/USD', category: 'MAJOR', bias: 1.55, volatilityMult: 1.7, reason: 'Rilis tenaga kerja AS vs Zona Euro' },
        { pair: 'GBP/USD', category: 'MAJOR', bias: 1.35, volatilityMult: 1.6, reason: 'Rilis tenaga kerja AS vs Inggris' },
        { pair: 'USD/JPY', category: 'MAJOR', bias: -1.45, volatilityMult: 1.65, reason: 'Selisih imbal hasil obligasi AS-Jepang' },
        { pair: 'USD/CHF', category: 'MAJOR', bias: -1.2, volatilityMult: 1.5, reason: 'Selisih suku bunga AS-Swiss' },
        { pair: 'XAU/USD', category: 'COMMODITY', bias: 1.65, volatilityMult: 1.7, reason: 'Penyesuaian posisi komoditas logam mulia' },
        { pair: 'XAG/USD', category: 'COMMODITY', bias: 1.35, volatilityMult: 1.55, reason: 'Penyesuaian pasar perak spot' },
        { pair: 'USD/IDR', category: 'EXOTIC', bias: -1.15, volatilityMult: 1.4, reason: 'Penyesuaian arus modal pasar berkembang' },
      ],
    },
    {
      id: 'cal_us_cpi',
      title: 'US CPI Inflasi (YoY)',
      currency: 'USD',
      countryCode: 'USA',
      countryName: 'Amerika Serikat',
      lat: 38.9,
      lon: -77.0,
      impact: 'HIGH',
      previous: '3.1%',
      forecast: '2.9%',
      actual: null,
      beatActual: '3.3%',
      missActual: '2.6%',
      countdownSec: 105,
      cycleSeconds: 280,
      status: 'UPCOMING',
      surprise: null,
      primaryPair: 'XAU/USD',
      dxyBeatDir: 'NAIK',
      beatSummary: 'Inflasi CPI tahunan AS tercatat 3.3% dibanding proyeksi 2.9% (sebelumnya 3.1%).',
      missSummary: 'Inflasi CPI tahunan AS tercatat 2.6% dibanding proyeksi 2.9% (sebelumnya 3.1%).',
      beatImpacts: [
        { pair: 'EUR/USD', category: 'MAJOR', bias: -1.45, volatilityMult: 1.65, reason: 'Rilis inflasi AS melampaui estimasi' },
        { pair: 'USD/JPY', category: 'MAJOR', bias: 1.45, volatilityMult: 1.65, reason: 'Ekspektasi arah suku bunga The Fed' },
        { pair: 'XAU/USD', category: 'COMMODITY', bias: -1.3, volatilityMult: 1.6, reason: 'Reaksi pasar komoditas terhadap CPI AS' },
        { pair: 'USD/IDR', category: 'EXOTIC', bias: 1.25, volatilityMult: 1.45, reason: 'Penyesuaian pasar uang Asia' },
      ],
      missImpacts: [
        { pair: 'XAU/USD', category: 'COMMODITY', bias: 1.75, volatilityMult: 1.75, reason: 'Reaksi pasar komoditas terhadap CPI AS' },
        { pair: 'XAG/USD', category: 'COMMODITY', bias: 1.45, volatilityMult: 1.6, reason: 'Penyesuaian pasar perak spot' },
        { pair: 'EUR/USD', category: 'MAJOR', bias: 1.45, volatilityMult: 1.6, reason: 'Rilis inflasi AS di bawah konsensus' },
        { pair: 'USD/IDR', category: 'EXOTIC', bias: -1.25, volatilityMult: 1.45, reason: 'Penyesuaian pasar uang Asia' },
      ],
    },
    {
      id: 'cal_eu_cpi',
      title: 'Eurozone CPI & PMI Komposit',
      currency: 'EUR',
      countryCode: 'DEU',
      countryName: 'Uni Eropa',
      lat: 50.1,
      lon: 8.7,
      impact: 'HIGH',
      previous: '49.6',
      forecast: '50.2',
      actual: null,
      beatActual: '52.1',
      missActual: '48.4',
      countdownSec: 150,
      cycleSeconds: 300,
      status: 'UPCOMING',
      surprise: null,
      primaryPair: 'EUR/USD',
      dxyBeatDir: 'TURUN',
      beatSummary: 'PMI Komposit Zona Euro tercatat di level 52.1 dibanding proyeksi 50.2 dan data lalu 49.6.',
      missSummary: 'PMI Komposit Zona Euro tercatat di level 48.4 dibanding proyeksi 50.2 dan data lalu 49.6.',
      beatImpacts: [
        { pair: 'EUR/USD', category: 'MAJOR', bias: 1.5, volatilityMult: 1.55, reason: 'Rilis PMI Zona Euro melampaui target' },
        { pair: 'EUR/JPY', category: 'MINOR', bias: 1.6, volatilityMult: 1.6, reason: 'Aktivitas bisnis Eropa vs Jepang' },
        { pair: 'EUR/GBP', category: 'MINOR', bias: 1.3, volatilityMult: 1.45, reason: 'Aktivitas bisnis Zona Euro vs Inggris' },
        { pair: 'COPPER', category: 'COMMODITY', bias: 0.95, volatilityMult: 1.3, reason: 'Pesanan sektor industri Eropa' },
      ],
      missImpacts: [
        { pair: 'EUR/USD', category: 'MAJOR', bias: -1.45, volatilityMult: 1.55, reason: 'Rilis PMI Zona Euro di bawah batas ekspansi' },
        { pair: 'EUR/JPY', category: 'MINOR', bias: -1.55, volatilityMult: 1.6, reason: 'Aktivitas bisnis Eropa vs Jepang' },
        { pair: 'EUR/GBP', category: 'MINOR', bias: -1.25, volatilityMult: 1.45, reason: 'Aktivitas bisnis Zona Euro vs Inggris' },
        { pair: 'USD/CHF', category: 'MAJOR', bias: -0.7, volatilityMult: 1.3, reason: 'Pergeseran alokasi perbankan Eropa' },
      ],
    },
    {
      id: 'cal_jp_boj',
      title: 'BOJ Policy Rate & Outlook',
      currency: 'JPY',
      countryCode: 'JPN',
      countryName: 'Jepang',
      lat: 35.7,
      lon: 139.7,
      impact: 'HIGH',
      previous: '0.25%',
      forecast: '0.25%',
      actual: null,
      beatActual: '0.50%',
      missActual: '0.10%',
      countdownSec: 195,
      cycleSeconds: 320,
      status: 'UPCOMING',
      surprise: null,
      primaryPair: 'GBP/JPY',
      dxyBeatDir: 'TURUN',
      beatSummary: 'Bank of Japan menetapkan suku bunga acuan 0.50% (estimasi 0.25%, sebelumnya 0.25%).',
      missSummary: 'Bank of Japan menetapkan suku bunga acuan 0.10% (estimasi 0.25%, sebelumnya 0.25%).',
      beatImpacts: [
        { pair: 'USD/JPY', category: 'MAJOR', bias: -1.85, volatilityMult: 1.85, reason: 'Keputusan suku bunga Bank of Japan' },
        { pair: 'GBP/JPY', category: 'MINOR', bias: -2.0, volatilityMult: 1.9, reason: 'Selisih bunga London-Tokyo' },
        { pair: 'EUR/JPY', category: 'MINOR', bias: -1.9, volatilityMult: 1.85, reason: 'Selisih bunga Frankfurt-Tokyo' },
      ],
      missImpacts: [
        { pair: 'USD/JPY', category: 'MAJOR', bias: 1.65, volatilityMult: 1.7, reason: 'Keputusan suku bunga Bank of Japan' },
        { pair: 'GBP/JPY', category: 'MINOR', bias: 1.8, volatilityMult: 1.75, reason: 'Selisih bunga London-Tokyo' },
        { pair: 'EUR/JPY', category: 'MINOR', bias: 1.7, volatilityMult: 1.7, reason: 'Selisih bunga Frankfurt-Tokyo' },
      ],
    },
    {
      id: 'cal_cn_pmi',
      title: 'China Caixin Manufacturing PMI',
      currency: 'CNY',
      countryCode: 'CHN',
      countryName: 'Tiongkok',
      lat: 31.2,
      lon: 121.5,
      impact: 'HIGH',
      previous: '50.1',
      forecast: '50.4',
      actual: null,
      beatActual: '52.4',
      missActual: '48.7',
      countdownSec: 235,
      cycleSeconds: 340,
      status: 'UPCOMING',
      surprise: null,
      primaryPair: 'COPPER',
      dxyBeatDir: 'TURUN',
      beatSummary: 'Indeks Caixin Manufaktur Tiongkok dirilis di angka 52.4 dibanding estimasi 50.4.',
      missSummary: 'Indeks Caixin Manufaktur Tiongkok dirilis di angka 48.7 dibanding estimasi 50.4.',
      beatImpacts: [
        { pair: 'COPPER', category: 'COMMODITY', bias: 1.95, volatilityMult: 1.65, reason: 'Data aktivitas pabrik manufaktur Tiongkok' },
        { pair: 'XAG/USD', category: 'COMMODITY', bias: 1.35, volatilityMult: 1.45, reason: 'Kebutuhan perak industri elektronik Asia' },
        { pair: 'USOIL', category: 'COMMODITY', bias: 1.15, volatilityMult: 1.35, reason: 'Proyeksi konsumsi energi manufaktur Asia' },
        { pair: 'USD/IDR', category: 'EXOTIC', bias: -1.1, volatilityMult: 1.35, reason: 'Hubungan ekspor bahan baku Indonesia-Tiongkok' },
      ],
      missImpacts: [
        { pair: 'COPPER', category: 'COMMODITY', bias: -1.75, volatilityMult: 1.6, reason: 'Data aktivitas pabrik manufaktur Tiongkok' },
        { pair: 'USOIL', category: 'COMMODITY', bias: -1.1, volatilityMult: 1.4, reason: 'Proyeksi konsumsi energi manufaktur Asia' },
        { pair: 'USD/IDR', category: 'EXOTIC', bias: 0.95, volatilityMult: 1.35, reason: 'Hubungan ekspor bahan baku Indonesia-Tiongkok' },
      ],
    },
    {
      id: 'cal_eia_oil',
      title: 'US EIA Crude Oil Inventories',
      currency: 'OIL',
      countryCode: 'USA',
      countryName: 'Amerika Serikat',
      lat: 29.7,
      lon: -95.3,
      impact: 'MEDIUM',
      previous: '-1.2M',
      forecast: '-1.8M',
      actual: null,
      beatActual: '-6.4M',
      missActual: '+4.5M',
      countdownSec: 275,
      cycleSeconds: 360,
      status: 'UPCOMING',
      surprise: null,
      primaryPair: 'USOIL',
      dxyBeatDir: 'NETRAL',
      beatSummary: 'Laporan EIA mencatat perubahan cadangan minyak mentah AS sebesar -6.4M barel (konsensus -1.8M).',
      missSummary: 'Laporan EIA mencatat perubahan cadangan minyak mentah AS sebesar +4.5M barel (konsensus -1.8M).',
      beatImpacts: [
        { pair: 'USOIL', category: 'COMMODITY', bias: 1.85, volatilityMult: 1.6, reason: 'Rilis stok cadangan minyak mentah mingguan EIA' },
        { pair: 'XAU/USD', category: 'COMMODITY', bias: 0.6, volatilityMult: 1.25, reason: 'Penyesuaian sentimen energi & inflasi' },
        { pair: 'USD/IDR', category: 'EXOTIC', bias: 0.75, volatilityMult: 1.25, reason: 'Dampak biaya energi negara pengimpor' },
      ],
      missImpacts: [
        { pair: 'USOIL', category: 'COMMODITY', bias: -1.7, volatilityMult: 1.55, reason: 'Rilis stok cadangan minyak mentah mingguan EIA' },
        { pair: 'USD/IDR', category: 'EXOTIC', bias: -0.65, volatilityMult: 1.2, reason: 'Dampak biaya energi negara pengimpor' },
      ],
    },
    {
      id: 'cal_id_bi',
      title: 'BI Rate & Neraca Dagang Indonesia',
      currency: 'IDR',
      countryCode: 'IDN',
      countryName: 'Indonesia',
      lat: -6.2,
      lon: 106.8,
      impact: 'HIGH',
      previous: '$2.9B',
      forecast: '$3.1B',
      actual: null,
      beatActual: '$4.8B',
      missActual: '$1.4B',
      countdownSec: 315,
      cycleSeconds: 380,
      status: 'UPCOMING',
      surprise: null,
      primaryPair: 'USD/IDR',
      dxyBeatDir: 'NETRAL',
      beatSummary: 'Neraca perdagangan Indonesia membukukan surplus $4.8B dibanding konsensus $3.1B.',
      missSummary: 'Neraca perdagangan Indonesia membukukan surplus $1.4B dibanding konsensus $3.1B.',
      beatImpacts: [
        { pair: 'USD/IDR', category: 'EXOTIC', bias: -1.6, volatilityMult: 1.5, reason: 'Rilis neraca perdagangan & kebijakan BI' },
        { pair: 'USD/SGD', category: 'EXOTIC', bias: -0.75, volatilityMult: 1.3, reason: 'Aktivitas perdagangan kawasan ASEAN' },
        { pair: 'COPPER', category: 'COMMODITY', bias: 0.7, volatilityMult: 1.25, reason: 'Realisasi ekspor mineral & komoditas' },
      ],
      missImpacts: [
        { pair: 'USD/IDR', category: 'EXOTIC', bias: 1.45, volatilityMult: 1.5, reason: 'Rilis neraca perdagangan & kebijakan BI' },
        { pair: 'USD/SGD', category: 'EXOTIC', bias: 0.65, volatilityMult: 1.25, reason: 'Aktivitas perdagangan kawasan ASEAN' },
      ],
    },
    {
      id: 'cal_uk_gdp',
      title: 'UK GDP Pertumbuhan (QoQ)',
      currency: 'GBP',
      countryCode: 'GBR',
      countryName: 'Inggris',
      lat: 51.5,
      lon: -0.1,
      impact: 'MEDIUM',
      previous: '0.2%',
      forecast: '0.3%',
      actual: null,
      beatActual: '0.7%',
      missActual: '-0.1%',
      countdownSec: 360,
      cycleSeconds: 400,
      status: 'UPCOMING',
      surprise: null,
      primaryPair: 'GBP/USD',
      dxyBeatDir: 'TURUN',
      beatSummary: 'Pertumbuhan ekonomi Inggris (PDB QoQ) dirilis pada angka +0.7% dibanding estimasi +0.3%.',
      missSummary: 'Pertumbuhan ekonomi Inggris (PDB QoQ) dirilis pada angka -0.1% dibanding estimasi +0.3%.',
      beatImpacts: [
        { pair: 'GBP/USD', category: 'MAJOR', bias: 1.45, volatilityMult: 1.5, reason: 'Rilis PDB kuartalan Inggris' },
        { pair: 'GBP/JPY', category: 'MINOR', bias: 1.55, volatilityMult: 1.6, reason: 'Perbandingan data Inggris vs Jepang' },
        { pair: 'EUR/GBP', category: 'MINOR', bias: -1.3, volatilityMult: 1.45, reason: 'Perbandingan pertumbuhan Zona Euro vs Inggris' },
      ],
      missImpacts: [
        { pair: 'GBP/USD', category: 'MAJOR', bias: -1.4, volatilityMult: 1.5, reason: 'Rilis PDB kuartalan Inggris' },
        { pair: 'GBP/JPY', category: 'MINOR', bias: -1.55, volatilityMult: 1.6, reason: 'Perbandingan data Inggris vs Jepang' },
        { pair: 'EUR/GBP', category: 'MINOR', bias: 1.25, volatilityMult: 1.45, reason: 'Perbandingan pertumbuhan Zona Euro vs Inggris' },
      ],
    },
  ];

  // Stagger initial calendar schedule using unpredictable random intervals
  let acc = 0;
  return baseItems.map((item) => {
    acc += pickRandomNewsIntervalSec() + 18;
    return {
      ...item,
      countdownSec: acc,
    };
  });
}

export function resolveCalendarEventRelease(
  item: EconomicCalendarItem,
  forceSurprise?: 'BEAT' | 'MISS',
  intervalSec: number = pickRandomNewsIntervalSec()
): { updatedItem: EconomicCalendarItem; economicEvent: EconomicEvent } {
  const surprise: 'BEAT' | 'MISS' = forceSurprise ?? (Math.random() >= 0.45 ? 'BEAT' : 'MISS');
  const isBeat = surprise === 'BEAT';
  const actualVal = isBeat ? item.beatActual : item.missActual;
  const rawImpacts = isBeat ? item.beatImpacts : item.missImpacts;
  const rawPrimary = rawImpacts.find((i) => i.pair === item.primaryPair) ?? rawImpacts[0];
  const maxVol = Math.max(...rawImpacts.map((i) => i.volatilityMult));
  const impacts = ensureCompletePairImpacts(rawImpacts, 'EKONOMI', rawPrimary.bias, maxVol);
  const primaryImpact = impacts.find((i) => i.pair === item.primaryPair) ?? impacts[0];
  const secondaryImpact = impacts.find((i) => i.pair !== primaryImpact.pair);
  const summary = isBeat ? item.beatSummary : item.missSummary;

  const updatedItem: EconomicCalendarItem = {
    ...item,
    actual: actualVal,
    status: 'RELEASED',
    surprise,
    countdownSec: Math.max(90, item.cycleSeconds + pickRandomNewsIntervalSec()),
  };

  const economicEvent: EconomicEvent = {
    id: `cal_ev_${item.id}_${Date.now()}`,
    title: `${item.countryName}: ${item.title} Rilis ${actualVal} (Konsensus ${item.forecast})`,
    summary,
    category: 'EKONOMI',
    visualEffect: item.currency === 'CNY' || item.currency === 'IDR' || item.currency === 'OIL' ? 'TRADE_BOOM' : 'MONETARY',
    countryCode: item.countryCode,
    countryName: item.countryName,
    lat: item.lat,
    lon: item.lon,
    affectedPair: primaryImpact.pair,
    impact: item.impact,
    bias: primaryImpact.bias,
    volatilityMult: maxVol,
    secondaryPair: secondaryImpact?.pair,
    secondaryBias: secondaryImpact?.bias,
    pairImpacts: impacts,
    economicImpactText: summary,
    durationTicks: intervalSec,
    remainingTicks: intervalSec,
    timestamp: Date.now(),
  };

  return { updatedItem, economicEvent };
}
