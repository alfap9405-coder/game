export type PairSymbol =
  | 'EUR/USD'
  | 'GBP/USD'
  | 'USD/JPY'
  | 'USD/CHF'
  | 'GBP/JPY'
  | 'EUR/JPY'
  | 'EUR/GBP'
  | 'USD/IDR'
  | 'USD/SGD'
  | 'XAU/USD'
  | 'XAG/USD'
  | 'USOIL'
  | 'COPPER';

export type PairCategory = 'MAJOR' | 'MINOR' | 'EXOTIC' | 'COMMODITY';
export type ChartSymbol = PairSymbol | 'DXY';
export type TradeSide = 'BUY' | 'SELL';
export type MarketSession = 'TOKYO' | 'LONDON' | 'NEW_YORK' | 'OVERLAP';

export interface PairSpec {
  symbol: PairSymbol;
  tvSymbol: string;
  name: string;
  category: PairCategory;
  basePrice: number;
  pipSize: number;
  decimals: number;
  spreadPips: number;
  volatility: number;
  pipValuePerStandardLot: number; // USD per pip per 1.00 lot
  notionalBase: number;
}

export interface IndexSpec {
  symbol: 'DXY';
  tvSymbol: string;
  name: string;
  category: 'INDEX';
  basePrice: number;
  pipSize: number;
  decimals: number;
  tradable: false;
}

export type ChartSpec = PairSpec | IndexSpec;

export const DXY_SPEC: IndexSpec = {
  symbol: 'DXY',
  tvSymbol: 'TVC:DXY',
  name: 'US Dollar Index (Patokan USD)',
  category: 'INDEX',
  basePrice: 104.25,
  pipSize: 0.01,
  decimals: 2,
  tradable: false,
};

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume?: number;
}

export interface Position {
  id: string;
  symbol: PairSymbol;
  side: TradeSide;
  lots: number;
  entryPrice: number;
  stopLoss: number | null;
  takeProfit: number | null;
  openedAt: number;
  leverage: number;
  marginUsed: number;
}

export interface ClosedTrade {
  id: string;
  symbol: PairSymbol;
  side: TradeSide;
  lots: number;
  entryPrice: number;
  exitPrice: number;
  pips: number;
  pnlUsd: number;
  reason: 'MANUAL' | 'STOP_LOSS' | 'TAKE_PROFIT' | 'MARGIN_CALL';
  closedAt: number;
}

export type MarketVolatilityPattern =
  | 'EXTREME_SPIKE'
  | 'SIDEWAYS_RANGE'
  | 'SLOW_DRIFT_REVERSAL'
  | 'LONG_SIDEWAYS'
  | 'SIDEWAYS_THEN_BREAKOUT';

export type GlobalEventCategory =
  | 'EKONOMI'
  | 'EKSPOR_IMPOR'
  | 'PERANG'
  | 'TSUNAMI'
  | 'PENERBANGAN'
  | 'BANK_SENTRAL';

export type VisualWorldEffect = 'WAR' | 'TSUNAMI' | 'TRADE_BOOM' | 'AVIATION_BOOM' | 'MONETARY';

export interface PairImpactItem {
  pair: PairSymbol;
  category: PairCategory;
  bias: number; // positive = bullish, negative = bearish
  volatilityMult: number;
  reason: string;
}

export interface EconomicEvent {
  id: string;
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
  bias: number;
  volatilityMult: number;
  secondaryPair?: PairSymbol;
  secondaryBias?: number;
  pairImpacts: PairImpactItem[];
  economicImpactText: string;
  volatilityPattern?: MarketVolatilityPattern;
  phaseShockTriggered?: boolean;
  durationTicks: number;
  remainingTicks: number;
  timestamp: number;
}

export interface Quest {
  id: string;
  title: string;
  lesson: string;
  target: number;
  progress: number;
  rewardUsd: number;
  completed: boolean;
}

export interface AccountMetrics {
  balance: number;
  equity: number;
  floatingPnl: number;
  marginUsed: number;
  freeMargin: number;
  marginLevel: number;
}

export const PAIR_SPECS: Record<PairSymbol, PairSpec> = {
  // MAJORS
  'EUR/USD': {
    symbol: 'EUR/USD',
    tvSymbol: 'FX:EURUSD',
    name: 'Euro / US Dollar',
    category: 'MAJOR',
    basePrice: 1.085,
    pipSize: 0.0001,
    decimals: 4,
    spreadPips: 1.1,
    volatility: 0.00045,
    pipValuePerStandardLot: 10,
    notionalBase: 100000,
  },
  'GBP/USD': {
    symbol: 'GBP/USD',
    tvSymbol: 'FX:GBPUSD',
    name: 'British Pound / US Dollar',
    category: 'MAJOR',
    basePrice: 1.268,
    pipSize: 0.0001,
    decimals: 4,
    spreadPips: 1.4,
    volatility: 0.00055,
    pipValuePerStandardLot: 10,
    notionalBase: 100000,
  },
  'USD/JPY': {
    symbol: 'USD/JPY',
    tvSymbol: 'FX:USDJPY',
    name: 'US Dollar / Japanese Yen',
    category: 'MAJOR',
    basePrice: 151.4,
    pipSize: 0.01,
    decimals: 2,
    spreadPips: 1.3,
    volatility: 0.065,
    pipValuePerStandardLot: 6.6,
    notionalBase: 100000,
  },
  'USD/CHF': {
    symbol: 'USD/CHF',
    tvSymbol: 'FX:USDCHF',
    name: 'US Dollar / Swiss Franc',
    category: 'MAJOR',
    basePrice: 0.882,
    pipSize: 0.0001,
    decimals: 4,
    spreadPips: 1.5,
    volatility: 0.00042,
    pipValuePerStandardLot: 11.3,
    notionalBase: 100000,
  },
  // MINORS (CROSS)
  'GBP/JPY': {
    symbol: 'GBP/JPY',
    tvSymbol: 'FX:GBPJPY',
    name: 'British Pound / Yen',
    category: 'MINOR',
    basePrice: 192.4,
    pipSize: 0.01,
    decimals: 2,
    spreadPips: 2.2,
    volatility: 0.085,
    pipValuePerStandardLot: 6.8,
    notionalBase: 100000,
  },
  'EUR/JPY': {
    symbol: 'EUR/JPY',
    tvSymbol: 'FX:EURJPY',
    name: 'Euro / Japanese Yen',
    category: 'MINOR',
    basePrice: 164.25,
    pipSize: 0.01,
    decimals: 2,
    spreadPips: 1.9,
    volatility: 0.07,
    pipValuePerStandardLot: 6.7,
    notionalBase: 100000,
  },
  'EUR/GBP': {
    symbol: 'EUR/GBP',
    tvSymbol: 'FX:EURGBP',
    name: 'Euro / British Pound',
    category: 'MINOR',
    basePrice: 0.8555,
    pipSize: 0.0001,
    decimals: 4,
    spreadPips: 1.4,
    volatility: 0.00034,
    pipValuePerStandardLot: 12.6,
    notionalBase: 100000,
  },
  // EXOTICS
  'USD/IDR': {
    symbol: 'USD/IDR',
    tvSymbol: 'FX_IDC:USDIDR',
    name: 'US Dollar / Rupiah Indonesia',
    category: 'EXOTIC',
    basePrice: 15850,
    pipSize: 1,
    decimals: 0,
    spreadPips: 3.0,
    volatility: 7.5,
    pipValuePerStandardLot: 6.3,
    notionalBase: 100000,
  },
  'USD/SGD': {
    symbol: 'USD/SGD',
    tvSymbol: 'FX:USDSGD',
    name: 'US Dollar / Singapore Dollar',
    category: 'EXOTIC',
    basePrice: 1.341,
    pipSize: 0.0001,
    decimals: 4,
    spreadPips: 2.1,
    volatility: 0.00038,
    pipValuePerStandardLot: 7.45,
    notionalBase: 100000,
  },
  // COMMODITIES
  'XAU/USD': {
    symbol: 'XAU/USD',
    tvSymbol: 'FOREXCOM:XAUUSD',
    name: 'Emas / Gold Spot',
    category: 'COMMODITY',
    basePrice: 2645.5,
    pipSize: 0.1,
    decimals: 2,
    spreadPips: 2.5,
    volatility: 1.45,
    pipValuePerStandardLot: 10,
    notionalBase: 20000,
  },
  'XAG/USD': {
    symbol: 'XAG/USD',
    tvSymbol: 'FOREXCOM:XAGUSD',
    name: 'Perak / Silver Spot',
    category: 'COMMODITY',
    basePrice: 31.45,
    pipSize: 0.01,
    decimals: 2,
    spreadPips: 2.4,
    volatility: 0.045,
    pipValuePerStandardLot: 10,
    notionalBase: 16000,
  },
  USOIL: {
    symbol: 'USOIL',
    tvSymbol: 'TVC:USOIL',
    name: 'Minyak Mentah WTI (Crude Oil)',
    category: 'COMMODITY',
    basePrice: 71.8,
    pipSize: 0.01,
    decimals: 2,
    spreadPips: 2.8,
    volatility: 0.11,
    pipValuePerStandardLot: 10,
    notionalBase: 14000,
  },
  COPPER: {
    symbol: 'COPPER',
    tvSymbol: 'COMEX:HG1!',
    name: 'Tembaga Global (Copper Futures)',
    category: 'COMMODITY',
    basePrice: 4.24,
    pipSize: 0.001,
    decimals: 3,
    spreadPips: 2.6,
    volatility: 0.0085,
    pipValuePerStandardLot: 10,
    notionalBase: 12000,
  },
};

export const PAIR_LIST: PairSymbol[] = Object.keys(PAIR_SPECS) as PairSymbol[];

export function createInitialPriceMap(): Record<PairSymbol, number> {
  const map = {} as Record<PairSymbol, number>;
  for (const sym of PAIR_LIST) {
    map[sym] = PAIR_SPECS[sym].basePrice;
  }
  return map;
}

export const INITIAL_QUESTS: Quest[] = [
  {
    id: 'q_risk_sl',
    title: 'Disiplin Risiko: Pasang Stop Loss',
    lesson: 'Selalu batasi kerugian dengan Stop Loss (SL) sebelum perang atau tsunami mengguncang market.',
    target: 1,
    progress: 0,
    rewardUsd: 350,
    completed: false,
  },
  {
    id: 'q_profit_pips',
    title: 'Tangkap Momentum +10 Pips',
    lesson: 'Manfaatkan berita ekonomi & geopolitik dunia untuk meraih minimal 10 pips profit.',
    target: 10,
    progress: 0,
    rewardUsd: 600,
    completed: false,
  },
  {
    id: 'q_news_mastery',
    title: 'Trader Tangguh Berita Mendadak',
    lesson: 'Buka minimal 3 transaksi di tengah pasar volatil tanpa terkena Margin Call.',
    target: 3,
    progress: 0,
    rewardUsd: 750,
    completed: false,
  },
];

export function getEffectiveSpreadPips(spec: PairSpec): number {
  return spec.spreadPips;
}

export function getBidAsk(
  midPrice: number,
  spec: PairSpec
): { bid: number; ask: number; spreadPips: number } {
  const spreadPips = getEffectiveSpreadPips(spec);
  const halfSpread = (spreadPips * spec.pipSize) / 2;
  return {
    bid: roundPrice(midPrice - halfSpread, spec.decimals),
    ask: roundPrice(midPrice + halfSpread, spec.decimals),
    spreadPips,
  };
}

export function roundPrice(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round(value * factor) / factor;
}

export function calculatePips(
  side: TradeSide,
  entryPrice: number,
  currentPrice: number,
  pipSize: number
): number {
  const rawDiff = side === 'BUY' ? currentPrice - entryPrice : entryPrice - currentPrice;
  return Math.round((rawDiff / pipSize) * 10) / 10;
}

export function calculatePositionPnl(
  position: Position,
  currentBid: number,
  currentAsk: number,
  spec: PairSpec
): { pips: number; pnlUsd: number } {
  const exitPrice = position.side === 'BUY' ? currentBid : currentAsk;
  const pips = calculatePips(position.side, position.entryPrice, exitPrice, spec.pipSize);
  const pnlUsd = Number((pips * spec.pipValuePerStandardLot * position.lots).toFixed(2));
  return { pips, pnlUsd };
}

export function calculateRequiredMargin(lots: number, leverage: number, symbol: PairSymbol): number {
  const notionalBase = PAIR_SPECS[symbol]?.notionalBase ?? 100000;
  const margin = (lots * notionalBase) / Math.max(10, leverage);
  return Number(margin.toFixed(2));
}

export function calculateAccountMetrics(
  balance: number,
  positions: Position[],
  prices: Record<PairSymbol, number>
): AccountMetrics {
  let floatingPnl = 0;
  let marginUsed = 0;

  for (const pos of positions) {
    const spec = PAIR_SPECS[pos.symbol];
    const mid = prices[pos.symbol] ?? spec.basePrice;
    const { bid, ask } = getBidAsk(mid, spec);
    const { pnlUsd } = calculatePositionPnl(pos, bid, ask, spec);
    floatingPnl += pnlUsd;
    marginUsed += pos.marginUsed;
  }

  floatingPnl = Number(floatingPnl.toFixed(2));
  marginUsed = Number(marginUsed.toFixed(2));
  const equity = Number((balance + floatingPnl).toFixed(2));
  const freeMargin = Number((equity - marginUsed).toFixed(2));
  const marginLevel = marginUsed > 0 ? Number(((equity / marginUsed) * 100).toFixed(1)) : Infinity;

  return {
    balance: Number(balance.toFixed(2)),
    equity,
    floatingPnl,
    marginUsed,
    freeMargin,
    marginLevel,
  };
}

export function generateInitialCandles(
  spec: PairSpec,
  count: number = 48,
  seedOffset: number = 1
): Candle[] {
  const candles: Candle[] = [];
  let price = spec.basePrice;
  const nowSec = Math.floor(Date.now() / 1000);
  let state = seedOffset * 9301 + 49297;

  const nextRand = () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };

  let momentum = 0;
  for (let i = count; i > 0; i--) {
    const idx = count - i;
    // Multi-harmonic Elliott-style wave cycle + momentum persistence + stochastic microstructure
    const macroWave = Math.sin((idx + seedOffset) * 0.24) * 0.35;
    const microPullback = Math.cos((idx + seedOffset * 0.5) * 0.72) * 0.22;
    const shock = (nextRand() - 0.5) * 1.9;
    momentum = momentum * 0.45 + (macroWave + microPullback + shock) * 0.55;
    const drift = momentum * spec.volatility * 1.65;
    const open = roundPrice(price, spec.decimals);
    const close = roundPrice(Math.max(spec.pipSize * 10, open + drift), spec.decimals);
    const bodySize = Math.abs(close - open);
    const wickUp = Math.abs(nextRand() * spec.volatility * 0.95 + bodySize * nextRand() * 0.35);
    const wickDown = Math.abs(nextRand() * spec.volatility * 0.95 + bodySize * nextRand() * 0.35);
    const high = roundPrice(Math.max(open, close) + wickUp, spec.decimals);
    const low = roundPrice(Math.max(spec.pipSize * 5, Math.min(open, close) - wickDown), spec.decimals);
    const vol = Math.round(140 + nextRand() * 440 + (bodySize / spec.pipSize) * 20);
    candles.push({
      time: nowSec - i * 60,
      open,
      high,
      low,
      close,
      volume: vol,
    });
    price = close;
  }
  return candles;
}

function getPairCategoryBySymbol(symbol: PairSymbol): PairCategory {
  return PAIR_SPECS[symbol]?.category ?? 'MAJOR';
}

/**
 * Guarantees every single pair in PAIR_LIST reacts coherently to a single-country news event
 * using cross-currency triangulation and macro risk spillover when not explicitly listed.
 */
export function ensureCompletePairImpacts(
  impacts: PairImpactItem[],
  category: GlobalEventCategory = 'EKONOMI',
  fallbackBias: number = 0.5,
  fallbackVol: number = 1.4
): PairImpactItem[] {
  const byPair = new Map<PairSymbol, PairImpactItem>();
  let maxVol = Math.max(1.3, fallbackVol);

  for (const item of impacts) {
    byPair.set(item.pair, item);
    if (item.volatilityMult > maxVol) maxVol = item.volatilityMult;
  }

  // Extract fundamental currency & asset factor signals from explicit pairs
  const eurUsd = byPair.get('EUR/USD')?.bias;
  const gbpUsd = byPair.get('GBP/USD')?.bias;
  const usdJpy = byPair.get('USD/JPY')?.bias;
  const usdChf = byPair.get('USD/CHF')?.bias;
  const gbpJpy = byPair.get('GBP/JPY')?.bias;
  const eurJpy = byPair.get('EUR/JPY')?.bias;
  const eurGbp = byPair.get('EUR/GBP')?.bias;
  const usdIdr = byPair.get('USD/IDR')?.bias;
  const usdSgd = byPair.get('USD/SGD')?.bias;
  const xau = byPair.get('XAU/USD')?.bias;
  const xag = byPair.get('XAG/USD')?.bias;
  const oil = byPair.get('USOIL')?.bias;
  const copper = byPair.get('COPPER')?.bias;

  // Estimate USD strength factor (+ = USD stronger, - = USD weaker)
  const usdSamples: number[] = [];
  if (typeof eurUsd === 'number') usdSamples.push(-eurUsd);
  if (typeof gbpUsd === 'number') usdSamples.push(-gbpUsd);
  if (typeof usdJpy === 'number') usdSamples.push(usdJpy);
  if (typeof usdChf === 'number') usdSamples.push(usdChf);
  if (typeof usdIdr === 'number') usdSamples.push(usdIdr * 0.85);
  if (typeof usdSgd === 'number') usdSamples.push(usdSgd * 0.9);
  const usdFactor =
    usdSamples.length > 0
      ? usdSamples.reduce((a, b) => a + b, 0) / usdSamples.length
      : -fallbackBias * 0.35;

  const estEurUsd =
    typeof eurUsd === 'number'
      ? eurUsd
      : typeof eurGbp === 'number' && typeof gbpUsd === 'number'
      ? gbpUsd + eurGbp
      : typeof eurJpy === 'number' && typeof usdJpy === 'number'
      ? eurJpy - usdJpy
      : -usdFactor * 0.85;

  const estGbpUsd =
    typeof gbpUsd === 'number'
      ? gbpUsd
      : typeof eurGbp === 'number'
      ? estEurUsd - eurGbp
      : typeof gbpJpy === 'number' && typeof usdJpy === 'number'
      ? gbpJpy - usdJpy
      : -usdFactor * 0.78;

  const estUsdJpy =
    typeof usdJpy === 'number'
      ? usdJpy
      : typeof eurJpy === 'number'
      ? eurJpy - estEurUsd
      : typeof gbpJpy === 'number'
      ? gbpJpy - estGbpUsd
      : category === 'PERANG' || category === 'TSUNAMI'
      ? -0.75
      : usdFactor * 0.85;

  const estXau =
    typeof xau === 'number'
      ? xau
      : typeof xag === 'number'
      ? xag * 1.15
      : category === 'PERANG' || category === 'TSUNAMI'
      ? 1.1
      : -usdFactor * 0.8;

  const estOil =
    typeof oil === 'number'
      ? oil
      : category === 'PERANG'
      ? 0.95
      : -usdFactor * 0.45 + 0.3;

  const derivedVol = Number(Math.max(1.25, Math.min(2.4, maxVol * 0.72)).toFixed(2));
  const normalizeBias = (raw: number, fallbackDir: number): number => {
    const clamped = Math.max(-3.8, Math.min(3.8, raw));
    if (Math.abs(clamped) < 0.25) {
      return fallbackDir >= 0 ? 0.3 : -0.3;
    }
    return Number(clamped.toFixed(2));
  };

  const result: PairImpactItem[] = [];
  for (const sym of PAIR_LIST) {
    const existing = byPair.get(sym);
    if (existing) {
      result.push(existing);
      continue;
    }

    let rawBias = 0;
    switch (sym) {
      case 'EUR/USD':
        rawBias = estEurUsd;
        break;
      case 'GBP/USD':
        rawBias = estGbpUsd;
        break;
      case 'USD/JPY':
        rawBias = estUsdJpy;
        break;
      case 'USD/CHF':
        rawBias = usdFactor !== 0 ? usdFactor * 0.75 : -estEurUsd * 0.5;
        break;
      case 'GBP/JPY':
        rawBias = estGbpUsd + estUsdJpy;
        break;
      case 'EUR/JPY':
        rawBias = estEurUsd + estUsdJpy;
        break;
      case 'EUR/GBP':
        rawBias = estEurUsd - estGbpUsd;
        break;
      case 'USD/IDR':
        rawBias =
          usdFactor * 0.82 +
          (category === 'PERANG' || category === 'TSUNAMI' ? 0.55 : estOil * 0.2);
        break;
      case 'USD/SGD':
        rawBias =
          usdFactor * 0.72 +
          (category === 'PERANG' || category === 'TSUNAMI' ? 0.38 : 0);
        break;
      case 'XAU/USD':
        rawBias = estXau;
        break;
      case 'XAG/USD':
        rawBias = estXau * 0.78 + (typeof copper === 'number' ? copper * 0.18 : 0);
        break;
      case 'USOIL':
        rawBias = estOil;
        break;
      case 'COPPER':
        rawBias =
          category === 'PERANG'
            ? -0.65
            : (estEurUsd + estGbpUsd) * 0.3 + estOil * 0.35;
        break;
    }

    result.push({
      pair: sym,
      category: getPairCategoryBySymbol(sym),
      bias: normalizeBias(rawBias, sym.startsWith('USD/') ? usdFactor || 0.3 : -usdFactor || 0.3),
      volatilityMult: derivedVol,
      reason: 'Reaksi lintas pasangan mata uang & komoditas global',
    });
  }

  return result;
}

export const VOLATILITY_PATTERN_POOL: MarketVolatilityPattern[] = [
  'EXTREME_SPIKE',
  'EXTREME_SPIKE',
  'SLOW_DRIFT_REVERSAL',
  'SLOW_DRIFT_REVERSAL',
  'SIDEWAYS_THEN_BREAKOUT',
  'SIDEWAYS_THEN_BREAKOUT',
  'SIDEWAYS_RANGE',
  'LONG_SIDEWAYS',
];

export function pickRandomVolatilityPattern(roll = Math.random()): MarketVolatilityPattern {
  const clamped = Math.max(0, Math.min(0.999999, roll));
  const idx = Math.floor(clamped * VOLATILITY_PATTERN_POOL.length);
  return VOLATILITY_PATTERN_POOL[idx];
}

export function getEventProgress(ev: Pick<EconomicEvent, 'durationTicks' | 'remainingTicks'>): number {
  const total = Math.max(1, ev.durationTicks);
  return Math.max(0, Math.min(1, (total - ev.remainingTicks) / total));
}

export function applyPatternShaping(
  rawBias: number,
  rawVol: number,
  pattern: MarketVolatilityPattern | undefined,
  progress: number
): { bias: number; volatilityMult: number } {
  if (!pattern) {
    return { bias: rawBias, volatilityMult: rawVol };
  }

  switch (pattern) {
    case 'EXTREME_SPIKE':
      return {
        bias: rawBias * 1.4,
        volatilityMult: Math.min(5.0, Math.max(1.8, rawVol * 1.55)),
      };
    case 'SIDEWAYS_RANGE': {
      const osc = Math.sin(progress * Math.PI * 6);
      return {
        bias: rawBias * 0.28 * osc,
        volatilityMult: Math.max(1.25, rawVol * 0.9),
      };
    }
    case 'SLOW_DRIFT_REVERSAL': {
      // Phase 1 (< 48%): drifts slowly against the real news impact to trap early entries
      // Phase 2 (>= 48%): sharp explosive reversal directly along news impact
      if (progress < 0.48) {
        return {
          bias: -rawBias * 0.52,
          volatilityMult: Math.max(0.85, rawVol * 0.62),
        };
      }
      return {
        bias: rawBias * 2.15,
        volatilityMult: Math.min(5.0, Math.max(2.1, rawVol * 1.85)),
      };
    }
    case 'LONG_SIDEWAYS': {
      // Consolidates quietly in a tight band for most of the window before mild tail drift
      if (progress < 0.82) {
        const microOsc = Math.cos(progress * Math.PI * 5);
        return {
          bias: rawBias * 0.14 * microOsc,
          volatilityMult: 0.68,
        };
      }
      return {
        bias: rawBias * 0.9,
        volatilityMult: Math.max(1.1, rawVol * 0.85),
      };
    }
    case 'SIDEWAYS_THEN_BREAKOUT': {
      // Phase 1 (< 58%): long tight sideways compression
      // Phase 2 (>= 58%): sudden violent breakout in true news direction
      if (progress < 0.58) {
        const coil = Math.sin(progress * Math.PI * 4);
        return {
          bias: rawBias * 0.1 * coil,
          volatilityMult: 0.62,
        };
      }
      return {
        bias: rawBias * 2.4,
        volatilityMult: Math.min(5.2, Math.max(2.3, rawVol * 2.1)),
      };
    }
  }
}

export function computeMarketModifiers(
  activeEvents: EconomicEvent[],
  symbol: PairSymbol
): { bias: number; volatilityMult: number; pattern: MarketVolatilityPattern | null } {
  let bias = 0;
  let volatilityMult = 1;
  let activePattern: MarketVolatilityPattern | null = null;

  for (const ev of activeEvents) {
    const completeImpacts =
      ev.pairImpacts && ev.pairImpacts.length >= PAIR_LIST.length
        ? ev.pairImpacts
        : ensureCompletePairImpacts(
            ev.pairImpacts ?? [
              {
                pair: ev.affectedPair,
                category: getPairCategoryBySymbol(ev.affectedPair),
                bias: ev.bias,
                volatilityMult: ev.volatilityMult,
                reason: 'Pergerakan utama peristiwa',
              },
            ],
            ev.category,
            ev.bias,
            ev.volatilityMult
          );

    const progress = getEventProgress(ev);
    if (ev.volatilityPattern && !activePattern) {
      activePattern = ev.volatilityPattern;
    }

    const matched = completeImpacts.find((imp) => imp.pair === symbol);
    if (matched) {
      const shaped = applyPatternShaping(matched.bias, matched.volatilityMult, ev.volatilityPattern, progress);
      bias += shaped.bias;
      volatilityMult = Math.max(volatilityMult, shaped.volatilityMult);
      continue;
    }
    if (ev.affectedPair === symbol) {
      const shaped = applyPatternShaping(ev.bias, ev.volatilityMult, ev.volatilityPattern, progress);
      bias += shaped.bias;
      volatilityMult = Math.max(volatilityMult, shaped.volatilityMult);
    } else if (ev.secondaryPair === symbol && typeof ev.secondaryBias === 'number') {
      const rawSecVol = 1 + (ev.volatilityMult - 1) * 0.65;
      const shaped = applyPatternShaping(ev.secondaryBias, rawSecVol, ev.volatilityPattern, progress);
      bias += shaped.bias;
      volatilityMult = Math.max(volatilityMult, shaped.volatilityMult);
    }
  }
  return {
    bias: Math.max(-5.2, Math.min(5.2, Number(bias.toFixed(2)))),
    volatilityMult: Number(volatilityMult.toFixed(2)),
    pattern: activePattern,
  };
}

export function stepMarketPrice(
  currentPrice: number,
  spec: PairSpec,
  trendBias: number,
  randomVal: number, // 0..1
  volatilityMult: number = 1
): number {
  const effVol = spec.volatility * Math.max(0.45, Math.min(5.2, volatilityMult));
  const noise = (randomVal - 0.5) * 2 * effVol;
  const meanReversion = ((spec.basePrice - currentPrice) / spec.basePrice) * effVol * 0.14;
  const next = currentPrice + noise + trendBias * effVol * 0.62 + meanReversion;
  return roundPrice(Math.max(spec.pipSize * 10, next), spec.decimals);
}

/**
 * Simulates realistic intra-candle order-flow ticks with momentum persistence,
 * wave pullbacks, sideways compression, slow-bleed reversals, and extreme volatility breakouts.
 */
export function stepRealisticMarketTick(
  currentPrice: number,
  spec: PairSpec,
  trendBias: number,
  prevMomentum: number,
  randomVal: number, // 0..1
  tickIndex: number,
  volatilityMult: number = 1
): { price: number; momentum: number } {
  const effVol = spec.volatility * 0.85 * Math.max(0.45, Math.min(5.2, volatilityMult));
  const wave = Math.sin(tickIndex * 0.37) * 0.24 + Math.cos(tickIndex * 0.83) * 0.16;
  const shock = (randomVal - 0.5) * 2.15;
  const nextMomentum = Math.max(
    -3.8,
    Math.min(3.8, prevMomentum * 0.52 + (shock + wave + trendBias * 0.72) * 0.48)
  );
  const meanReversion = ((spec.basePrice - currentPrice) / spec.basePrice) * effVol * 0.08;
  const delta = nextMomentum * effVol + meanReversion;
  const price = roundPrice(Math.max(spec.pipSize * 10, currentPrice + delta), spec.decimals);
  return { price, momentum: nextMomentum };
}

/**
 * Applies an initial candle reaction synced to the event's volatility pattern:
 * - EXTREME_SPIKE / default: immediate sharp impulse
 * - SLOW_DRIFT_REVERSAL: subtle slow counter-nudge before later sharp reversal
 * - SIDEWAYS_* patterns: tight consolidation candle without giving away breakout direction
 */
export function applyImmediateEventShock(
  candleMap: Record<PairSymbol, Candle[]>,
  event: EconomicEvent,
  nowSec: number = Math.floor(Date.now() / 1000)
): Record<PairSymbol, Candle[]> {
  const nextMap = { ...candleMap };
  const baseShockScale = event.category === 'PERANG' ? 6.2 : event.impact === 'HIGH' ? 3.8 : 2.1;
  const pattern = event.volatilityPattern;

  let patternFactor = 1.0;
  if (pattern === 'EXTREME_SPIKE') {
    patternFactor = 1.35;
  } else if (pattern === 'SLOW_DRIFT_REVERSAL') {
    patternFactor = -0.35;
  } else if (pattern === 'SIDEWAYS_RANGE' || pattern === 'LONG_SIDEWAYS' || pattern === 'SIDEWAYS_THEN_BREAKOUT') {
    patternFactor = 0.12;
  }

  for (const sym of PAIR_LIST) {
    const spec = PAIR_SPECS[sym];
    const matched = event.pairImpacts?.find((imp) => imp.pair === sym);
    const bias = matched ? matched.bias : event.affectedPair === sym ? event.bias : 0;
    const volatilityMult = matched ? matched.volatilityMult : event.volatilityMult;
    if (bias === 0) continue;

    const arr = [...candleMap[sym]];
    const last = arr[arr.length - 1];
    if (!last) continue;

    const impulse = spec.volatility * bias * Math.max(1.1, volatilityMult) * baseShockScale * patternFactor;
    const open = last.close;
    const close = roundPrice(Math.max(spec.pipSize * 10, open + impulse), spec.decimals);
    const wickExtent =
      pattern === 'SIDEWAYS_RANGE' || pattern === 'LONG_SIDEWAYS' || pattern === 'SIDEWAYS_THEN_BREAKOUT'
        ? spec.volatility * 0.85
        : Math.abs(impulse) * 0.25 + spec.volatility * 0.6;
    const high = roundPrice(Math.max(open, close) + wickExtent * (impulse >= 0 ? 1.15 : 0.55), spec.decimals);
    const low = roundPrice(
      Math.max(spec.pipSize * 5, Math.min(open, close) - wickExtent * (impulse <= 0 ? 1.15 : 0.55)),
      spec.decimals
    );

    arr.push({
      time: Math.max(last.time + 60, nowSec),
      open,
      high,
      low,
      close,
      volume: Math.round(520 + Math.abs(impulse / spec.pipSize) * 26),
    });
    if (arr.length > 64) arr.shift();
    nextMap[sym] = arr;
  }
  return nextMap;
}

/**
 * Fires a sharp breakout/reversal candle when a delayed volatility pattern crosses its trigger point.
 */
export function applyPhaseBreakoutShock(
  candleMap: Record<PairSymbol, Candle[]>,
  event: EconomicEvent,
  nowSec: number = Math.floor(Date.now() / 1000)
): Record<PairSymbol, Candle[]> {
  const nextMap = { ...candleMap };
  const shockScale = event.category === 'PERANG' ? 5.6 : 4.2;

  for (const sym of PAIR_LIST) {
    const spec = PAIR_SPECS[sym];
    const matched = event.pairImpacts?.find((imp) => imp.pair === sym);
    const bias = matched ? matched.bias : event.affectedPair === sym ? event.bias : 0;
    const volatilityMult = matched ? matched.volatilityMult : event.volatilityMult;
    if (bias === 0) continue;

    const arr = [...candleMap[sym]];
    const last = arr[arr.length - 1];
    if (!last) continue;

    const impulse = spec.volatility * bias * Math.max(1.25, volatilityMult) * shockScale;
    const open = last.close;
    const close = roundPrice(Math.max(spec.pipSize * 10, open + impulse), spec.decimals);
    const wickExtent = Math.abs(impulse) * 0.22 + spec.volatility * 0.5;
    const high = roundPrice(Math.max(open, close) + wickExtent * (bias > 0 ? 1.15 : 0.45), spec.decimals);
    const low = roundPrice(
      Math.max(spec.pipSize * 5, Math.min(open, close) - wickExtent * (bias < 0 ? 1.15 : 0.45)),
      spec.decimals
    );

    arr.push({
      time: Math.max(last.time + 60, nowSec),
      open,
      high,
      low,
      close,
      volume: Math.round(780 + Math.abs(impulse / spec.pipSize) * 32),
    });
    if (arr.length > 64) arr.shift();
    nextMap[sym] = arr;
  }
  return nextMap;
}

export function calculateDxyFromPrices(prices: Pick<Record<PairSymbol, number>, 'EUR/USD' | 'USD/JPY' | 'GBP/USD' | 'USD/CHF'>): number {
  const eurUsd = Math.max(0.4, prices['EUR/USD'] ?? PAIR_SPECS['EUR/USD'].basePrice);
  const usdJpy = Math.max(50, prices['USD/JPY'] ?? PAIR_SPECS['USD/JPY'].basePrice);
  const gbpUsd = Math.max(0.5, prices['GBP/USD'] ?? PAIR_SPECS['GBP/USD'].basePrice);
  const usdChf = Math.max(0.4, prices['USD/CHF'] ?? PAIR_SPECS['USD/CHF'].basePrice);
  // Weighted US Dollar Index normalized to 104.25 at baseline prices
  const raw =
    Math.pow(eurUsd, -0.60) *
    Math.pow(usdJpy, 0.16) *
    Math.pow(gbpUsd, -0.13) *
    Math.pow(usdChf, 0.11);
  return roundPrice(51.3168 * raw, 2);
}

export function generateInitialDxyCandles(candleMap: Record<PairSymbol, Candle[]>): Candle[] {
  const eur = candleMap['EUR/USD'];
  const jpy = candleMap['USD/JPY'];
  const gbp = candleMap['GBP/USD'];
  const chf = candleMap['USD/CHF'];
  const len = Math.min(eur.length, jpy.length, gbp.length, chf.length);
  const dxyCandles: Candle[] = [];

  for (let i = 0; i < len; i++) {
    const open = calculateDxyFromPrices({
      'EUR/USD': eur[i].open,
      'USD/JPY': jpy[i].open,
      'GBP/USD': gbp[i].open,
      'USD/CHF': chf[i].open,
    });
    const close = calculateDxyFromPrices({
      'EUR/USD': eur[i].close,
      'USD/JPY': jpy[i].close,
      'GBP/USD': gbp[i].close,
      'USD/CHF': chf[i].close,
    });
    // High/low invert EUR & GBP since USD is quote currency there
    const candHigh = calculateDxyFromPrices({
      'EUR/USD': eur[i].low,
      'USD/JPY': jpy[i].high,
      'GBP/USD': gbp[i].low,
      'USD/CHF': chf[i].high,
    });
    const candLow = calculateDxyFromPrices({
      'EUR/USD': eur[i].high,
      'USD/JPY': jpy[i].low,
      'GBP/USD': gbp[i].high,
      'USD/CHF': chf[i].low,
    });
    dxyCandles.push({
      time: eur[i].time,
      open,
      high: Math.max(open, close, candHigh),
      low: Math.min(open, close, candLow),
      close,
      volume: Math.round(((eur[i].volume ?? 200) + (jpy[i].volume ?? 200)) * 0.5),
    });
  }
  return dxyCandles;
}

export function checkPositionTriggers(
  position: Position,
  bid: number,
  ask: number
): 'STOP_LOSS' | 'TAKE_PROFIT' | null {
  const price = position.side === 'BUY' ? bid : ask;
  if (position.side === 'BUY') {
    if (position.stopLoss !== null && price <= position.stopLoss) return 'STOP_LOSS';
    if (position.takeProfit !== null && price >= position.takeProfit) return 'TAKE_PROFIT';
  } else {
    if (position.stopLoss !== null && price >= position.stopLoss) return 'STOP_LOSS';
    if (position.takeProfit !== null && price <= position.takeProfit) return 'TAKE_PROFIT';
  }
  return null;
}
