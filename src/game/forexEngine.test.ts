import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PAIR_SPECS,
  PAIR_LIST,
  DXY_SPEC,
  createInitialPriceMap,
  getBidAsk,
  calculatePips,
  calculatePositionPnl,
  calculateRequiredMargin,
  calculateAccountMetrics,
  calculateDxyFromPrices,
  generateInitialDxyCandles,
  checkPositionTriggers,
  generateInitialCandles,
  VOLATILITY_PATTERN_POOL,
  pickRandomVolatilityPattern,
  applyPatternShaping,
  computeMarketModifiers,
  stepMarketPrice,
  stepRealisticMarketTick,
  applyImmediateEventShock,
  applyPhaseBreakoutShock,
  type EconomicEvent,
  type PairSymbol,
} from './forexEngine';
import {
  WORLD_COUNTRIES,
  SEAPORTS,
  AIRPORTS,
  SEA_ROUTES,
  AIR_ROUTES,
  NAVAL_PATROL_ZONES,
  GLOBAL_NEWS_TEMPLATES,
  NEWS_INTERVAL_BUCKETS_SEC,
  latLonToVector3Tuple,
  isPointOnLand,
  createInitialEconomicCalendar,
  pickRandomNewsIntervalSec,
  resolveCalendarEventRelease,
} from './worldData';
import {
  computeFlightAltitude,
  enforceSameLaneSpacing,
  stepShipsTraffic,
  stepAirlinersTraffic,
  type ShipTrafficState,
  type AirlinerTrafficState,
} from './worldTraffic';

test('PAIR_LIST covers all requested Major, Minor, Exotic, and Commodity instruments', () => {
  const expected: PairSymbol[] = [
    'EUR/USD',
    'GBP/USD',
    'USD/JPY',
    'USD/CHF',
    'GBP/JPY',
    'EUR/JPY',
    'EUR/GBP',
    'USD/IDR',
    'USD/SGD',
    'XAU/USD',
    'XAG/USD',
    'USOIL',
    'COPPER',
  ];
  for (const sym of expected) {
    assert.ok(PAIR_LIST.includes(sym), `Missing symbol ${sym}`);
    assert.ok(PAIR_SPECS[sym].tvSymbol.length > 3, `Missing tvSymbol for ${sym}`);
  }
  assert.equal(PAIR_SPECS['EUR/GBP'].category, 'MINOR');
  assert.equal(PAIR_SPECS['EUR/JPY'].category, 'MINOR');
  assert.equal(PAIR_SPECS['XAU/USD'].tvSymbol, 'FOREXCOM:XAUUSD');
  const prices = createInitialPriceMap();
  assert.equal(Object.keys(prices).length, expected.length);
});

test('getBidAsk computes consistent bid, ask, and spread without building discounts', () => {
  const spec = PAIR_SPECS['EUR/USD'];
  const quote = getBidAsk(1.085, spec);
  assert.ok(quote.ask > quote.bid);
  assert.equal(quote.spreadPips, spec.spreadPips);
});

test('calculatePips and calculatePositionPnl compute positive BUY profit accurately', () => {
  const spec = PAIR_SPECS['EUR/USD'];
  const pips = calculatePips('BUY', 1.085, 1.0865, spec.pipSize);
  assert.equal(pips, 15);

  const pnl = calculatePositionPnl(
    {
      id: 't1',
      symbol: 'EUR/USD',
      side: 'BUY',
      lots: 0.1,
      entryPrice: 1.085,
      stopLoss: null,
      takeProfit: null,
      openedAt: 0,
      leverage: 100,
      marginUsed: 100,
    },
    1.0865,
    1.0866,
    spec
  );
  assert.equal(pnl.pips, 15);
  assert.equal(pnl.pnlUsd, 15);
});

test('checkPositionTriggers detects STOP_LOSS and TAKE_PROFIT correctly', () => {
  const buyPos = {
    id: 'p1',
    symbol: 'EUR/USD' as const,
    side: 'BUY' as const,
    lots: 0.1,
    entryPrice: 1.085,
    stopLoss: 1.083,
    takeProfit: 1.088,
    openedAt: 0,
    leverage: 100,
    marginUsed: 100,
  };
  assert.equal(checkPositionTriggers(buyPos, 1.0829, 1.083), 'STOP_LOSS');
  assert.equal(checkPositionTriggers(buyPos, 1.0881, 1.0882), 'TAKE_PROFIT');
  assert.equal(checkPositionTriggers(buyPos, 1.0855, 1.0856), null);
});

test('calculateAccountMetrics computes equity, freeMargin, and marginLevel cleanly', () => {
  const margin = calculateRequiredMargin(0.1, 100, 'EUR/USD');
  assert.equal(margin, 100);

  const prices = createInitialPriceMap();
  prices['EUR/USD'] = 1.087;

  const metrics = calculateAccountMetrics(
    1000,
    [
      {
        id: 'p2',
        symbol: 'EUR/USD',
        side: 'BUY',
        lots: 0.1,
        entryPrice: 1.085,
        stopLoss: null,
        takeProfit: null,
        openedAt: 0,
        leverage: 100,
        marginUsed: margin,
      },
    ],
    prices
  );
  assert.ok(metrics.equity > 1000);
  assert.equal(metrics.marginUsed, 100);
  assert.ok(metrics.freeMargin > 900);
});

test('Volatility patterns cover extreme spike, sideways chop, slow drift reversal, long sideways, and delayed breakout', () => {
  const picked = new Set(Array.from({ length: VOLATILITY_PATTERN_POOL.length }, (_, i) => pickRandomVolatilityPattern(i / VOLATILITY_PATTERN_POOL.length)));
  assert.ok(picked.has('EXTREME_SPIKE'));
  assert.ok(picked.has('SIDEWAYS_RANGE'));
  assert.ok(picked.has('SLOW_DRIFT_REVERSAL'));
  assert.ok(picked.has('LONG_SIDEWAYS'));
  assert.ok(picked.has('SIDEWAYS_THEN_BREAKOUT'));

  // EXTREME_SPIKE amplifies bias & volatility immediately
  const spike = applyPatternShaping(2.0, 2.0, 'EXTREME_SPIKE', 0.2);
  assert.ok(spike.bias > 2.5);
  assert.ok(spike.volatilityMult >= 3.0);

  // SIDEWAYS_RANGE stays compressed around zero bias
  const chop1 = applyPatternShaping(2.5, 2.0, 'SIDEWAYS_RANGE', 0.1);
  assert.ok(Math.abs(chop1.bias) < 1.0);

  // SLOW_DRIFT_REVERSAL drifts counter to true bias first (< 0.48), then reverses sharply (>= 0.48)
  const slowFakeout = applyPatternShaping(2.0, 2.0, 'SLOW_DRIFT_REVERSAL', 0.2);
  const sharpReversal = applyPatternShaping(2.0, 2.0, 'SLOW_DRIFT_REVERSAL', 0.55);
  assert.ok(slowFakeout.bias < 0, 'Slow drift starts opposite to true impact');
  assert.ok(slowFakeout.volatilityMult < 1.6, 'Slow drift phase has subdued volatility');
  assert.ok(sharpReversal.bias > 3.5, 'Reversal phase snaps sharply along true impact');
  assert.ok(sharpReversal.volatilityMult >= 3.5, 'Reversal phase surges in volatility');

  // LONG_SIDEWAYS remains tight for most of window
  const longQuiet = applyPatternShaping(2.5, 2.0, 'LONG_SIDEWAYS', 0.5);
  assert.ok(Math.abs(longQuiet.bias) <= 0.4);
  assert.ok(longQuiet.volatilityMult < 0.8);

  // SIDEWAYS_THEN_BREAKOUT coils tightly (< 0.58) then explodes (>= 0.58)
  const coil = applyPatternShaping(2.0, 2.0, 'SIDEWAYS_THEN_BREAKOUT', 0.35);
  const breakout = applyPatternShaping(2.0, 2.0, 'SIDEWAYS_THEN_BREAKOUT', 0.65);
  assert.ok(Math.abs(coil.bias) <= 0.25);
  assert.ok(coil.volatilityMult < 0.75);
  assert.ok(breakout.bias >= 4.0);
  assert.ok(breakout.volatilityMult >= 4.0);
});

test('applyImmediateEventShock respects sideways/reversal patterns and applyPhaseBreakoutShock fires explosive breakout', () => {
  const baseCandles = {} as Record<PairSymbol, ReturnType<typeof generateInitialCandles>>;
  PAIR_LIST.forEach((sym, idx) => {
    baseCandles[sym] = generateInitialCandles(PAIR_SPECS[sym], 20, 40 + idx);
  });

  const baseTpl = GLOBAL_NEWS_TEMPLATES[0]; // EU positive news (+bias on EUR/USD)
  const reversalEv: EconomicEvent = {
    ...baseTpl,
    id: 'ev_rev_test',
    remainingTicks: 30,
    durationTicks: 30,
    timestamp: Date.now(),
    volatilityPattern: 'SLOW_DRIFT_REVERSAL',
  };
  const fakeoutShocked = applyImmediateEventShock(baseCandles, reversalEv, Math.floor(Date.now() / 1000));
  const eurFakeout = fakeoutShocked['EUR/USD'][fakeoutShocked['EUR/USD'].length - 1];
  assert.ok(eurFakeout.close < eurFakeout.open, 'SLOW_DRIFT_REVERSAL initial nudge drifts counter before reversal');

  const breakoutCandles = applyPhaseBreakoutShock(fakeoutShocked, reversalEv, Math.floor(Date.now() / 1000) + 60);
  const eurBreakout = breakoutCandles['EUR/USD'][breakoutCandles['EUR/USD'].length - 1];
  assert.ok(eurBreakout.close > eurBreakout.open, 'Phase breakout candle explodes in true news direction');

  const sidewaysEv: EconomicEvent = {
    ...baseTpl,
    id: 'ev_side_test',
    remainingTicks: 30,
    durationTicks: 30,
    timestamp: Date.now(),
    volatilityPattern: 'SIDEWAYS_THEN_BREAKOUT',
  };
  const sidewaysShocked = applyImmediateEventShock(baseCandles, sidewaysEv, Math.floor(Date.now() / 1000));
  const eurSide = sidewaysShocked['EUR/USD'][sidewaysShocked['EUR/USD'].length - 1];
  assert.ok(Math.abs(eurSide.close - eurSide.open) < Math.abs(eurBreakout.close - eurBreakout.open) * 0.25);
});

test('generateInitialCandles creates valid OHLC candles with ascending Unix seconds and volume', () => {
  const candles = generateInitialCandles(PAIR_SPECS['COPPER'], 20, 7);
  assert.equal(candles.length, 20);
  for (let i = 0; i < candles.length; i++) {
    const c = candles[i];
    assert.ok(c.high >= Math.max(c.open, c.close));
    assert.ok(c.low <= Math.min(c.open, c.close));
    assert.ok((c.volume ?? 0) > 0);
    if (i > 0) {
      assert.ok(c.time > candles[i - 1].time);
    }
  }
});

test('computeMarketModifiers synchronizes PERANG news across Commodity, Major, Minor, and Exotic pairs', () => {
  const warTpl = GLOBAL_NEWS_TEMPLATES.find((t) => t.idKey === 'war_gulf_oil')!;
  const ev: EconomicEvent = {
    ...warTpl,
    id: 'ev_war_1',
    remainingTicks: 10,
    timestamp: Date.now(),
  };

  const oilMod = computeMarketModifiers([ev], 'USOIL');
  const goldMod = computeMarketModifiers([ev], 'XAU/USD');
  const silverMod = computeMarketModifiers([ev], 'XAG/USD');
  const chfMod = computeMarketModifiers([ev], 'USD/CHF');
  const gbpJpyMod = computeMarketModifiers([ev], 'GBP/JPY');
  const idrMod = computeMarketModifiers([ev], 'USD/IDR');

  assert.ok(oilMod.bias > 1.5, 'USOIL bullish in Gulf war');
  assert.ok(goldMod.bias > 1.5, 'XAU/USD bullish safe haven');
  assert.ok(silverMod.bias > 1.0, 'XAG/USD bullish safe haven');
  assert.ok(chfMod.bias < -1.0, 'USD/CHF bearish as CHF strengthens');
  assert.ok(gbpJpyMod.bias < -1.0, 'GBP/JPY bearish risk-off');
  assert.ok(idrMod.bias > 0.8, 'USD/IDR bullish as IDR pressured');

  const steppedHighVol = stepMarketPrice(71.8, PAIR_SPECS['USOIL'], oilMod.bias, 0.8, oilMod.volatilityMult);
  const steppedBase = stepMarketPrice(71.8, PAIR_SPECS['USOIL'], 0, 0.8, 1);
  assert.ok(steppedHighVol > steppedBase);

  // Realistic intra-candle tick preserves momentum and respects bounds
  const tick1 = stepRealisticMarketTick(0.8555, PAIR_SPECS['EUR/GBP'], 0.8, 0.1, 0.72, 1, 1.2);
  const tick2 = stepRealisticMarketTick(tick1.price, PAIR_SPECS['EUR/GBP'], -0.8, tick1.momentum, 0.18, 2, 1.2);
  assert.ok(tick1.price > 0.8);
  assert.ok(tick2.momentum < tick1.momentum);
});

test('latLonToVector3Tuple maps coordinates accurately and news covers all 6 event categories including EKONOMI', () => {
  const [x, y, z] = latLonToVector3Tuple(0, 0, 16);
  const dist = Math.hypot(x, y, z);
  assert.ok(Math.abs(dist - 16) < 1e-6);
  assert.ok(WORLD_COUNTRIES.length >= 12);
  const cats = new Set(GLOBAL_NEWS_TEMPLATES.map((t) => t.category));
  assert.ok(cats.has('EKONOMI'));
  assert.ok(cats.has('PERANG'));
  assert.ok(cats.has('TSUNAMI'));
  assert.ok(cats.has('EKSPOR_IMPOR'));
  assert.ok(cats.has('PENERBANGAN'));
  assert.ok(cats.has('BANK_SENTRAL'));
});

test('DXY index is non-tradable and responds inversely to EUR/USD and positively to USD/JPY', () => {
  assert.equal(DXY_SPEC.tradable, false);
  assert.equal(DXY_SPEC.symbol, 'DXY');
  const basePrices = createInitialPriceMap();
  const baseDxy = calculateDxyFromPrices(basePrices);
  assert.ok(Math.abs(baseDxy - 104.25) < 0.25);

  const strongUsdDxy = calculateDxyFromPrices({
    ...basePrices,
    'EUR/USD': 1.06,
    'USD/JPY': 154.0,
  });
  const weakUsdDxy = calculateDxyFromPrices({
    ...basePrices,
    'EUR/USD': 1.11,
    'USD/JPY': 148.5,
  });
  assert.ok(strongUsdDxy > baseDxy, 'Stronger USD lifts DXY');
  assert.ok(weakUsdDxy < baseDxy, 'Weaker USD lowers DXY');

  const candleMap = {} as Record<PairSymbol, ReturnType<typeof generateInitialCandles>>;
  PAIR_LIST.forEach((sym, i) => {
    candleMap[sym] = generateInitialCandles(PAIR_SPECS[sym], 16, 10 + i);
  });
  const dxyCandles = generateInitialDxyCandles(candleMap);
  assert.equal(dxyCandles.length, 16);
  for (const c of dxyCandles) {
    assert.ok(c.high >= Math.max(c.open, c.close));
    assert.ok(c.low <= Math.min(c.open, c.close));
  }
});

test('Economic Calendar generates scheduled events and resolves BEAT vs MISS releases', () => {
  const calendar = createInitialEconomicCalendar();
  assert.ok(calendar.length >= 6);
  const nfp = calendar.find((c) => c.id === 'cal_us_nfp')!;
  assert.equal(nfp.status, 'UPCOMING');
  assert.equal(nfp.actual, null);

  const beatRes = resolveCalendarEventRelease(nfp, 'BEAT');
  assert.equal(beatRes.updatedItem.status, 'RELEASED');
  assert.equal(beatRes.updatedItem.surprise, 'BEAT');
  assert.equal(beatRes.updatedItem.actual, nfp.beatActual);
  assert.equal(beatRes.economicEvent.category, 'EKONOMI');
  const beatEurMod = computeMarketModifiers([beatRes.economicEvent], 'EUR/USD');
  assert.ok(beatEurMod.bias < -1.0, 'Hot NFP beats estimate and pushes EUR/USD down');

  const missRes = resolveCalendarEventRelease(nfp, 'MISS');
  assert.equal(missRes.updatedItem.surprise, 'MISS');
  assert.equal(missRes.updatedItem.actual, nfp.missActual);
  const missEurMod = computeMarketModifiers([missRes.economicEvent], 'EUR/USD');
  assert.ok(missEurMod.bias > 1.0, 'Weak NFP misses estimate and lifts EUR/USD');
});

test('SEAPORTS, AIRPORTS anchor routes and PERANG wars run for extended 45s+ duration', () => {
  assert.ok(SEAPORTS.length >= 8);
  assert.ok(AIRPORTS.length >= 10);
  const portIds = new Set(SEAPORTS.map((p) => p.id));
  for (const r of SEA_ROUTES) {
    assert.ok(portIds.has(r.startPortId), `Missing startPort ${r.startPortId}`);
    assert.ok(portIds.has(r.endPortId), `Missing endPort ${r.endPortId}`);
  }
  const apCodes = new Set(AIRPORTS.map((a) => a.code));
  for (const r of AIR_ROUTES) {
    assert.ok(apCodes.has(r.fromAirport), `Missing airport ${r.fromAirport}`);
    assert.ok(apCodes.has(r.toAirport), `Missing airport ${r.toAirport}`);
  }
  const warTemplates = GLOBAL_NEWS_TEMPLATES.filter((t) => t.category === 'PERANG');
  assert.ok(warTemplates.length >= 3);
  for (const wt of warTemplates) {
    assert.ok(wt.durationTicks >= 45, `Expected war ${wt.idKey} duration >= 45 ticks, got ${wt.durationTicks}`);
  }
});

test('stepShipsTraffic enforces IMO lane separation, same-lane headway spacing, and port docking turnaround', () => {
  const ships: ShipTrafficState[] = [
    {
      id: 0,
      routeIdx: 0,
      progress: 0.5,
      dir: 1,
      laneSign: 1,
      speed: 0.1,
      phase: 'SAILING',
      phaseTimer: 0,
      dockDuration: 2,
      bankCurrent: 0,
    },
    {
      id: 1,
      routeIdx: 0,
      progress: 0.45,
      dir: 1,
      laneSign: 1,
      speed: 0.5,
      phase: 'SAILING',
      phaseTimer: 0,
      dockDuration: 2,
      bankCurrent: 0,
    },
  ];

  // Trailing faster ship must remain separated behind leader by minGap (0.14)
  stepShipsTraffic(ships, 0.2, 1);
  assert.ok(ships[0].progress - ships[1].progress >= 0.139, 'Same-lane ships must maintain minGap spacing');

  // Verify ship arriving at port enters DOCKED -> TURNING -> reverses laneSign & dir
  const docker: ShipTrafficState[] = [
    {
      id: 2,
      routeIdx: 1,
      progress: 0.99,
      dir: 1,
      laneSign: 1,
      speed: 0.5,
      phase: 'DOCKING',
      phaseTimer: 0,
      dockDuration: 1.0,
      bankCurrent: 0,
    },
  ];
  stepShipsTraffic(docker, 0.2, 1);
  assert.equal(docker[0].phase, 'DOCKED');
  assert.equal(docker[0].progress, 1);

  stepShipsTraffic(docker, 1.1, 1);
  assert.equal(docker[0].phase, 'TURNING');

  stepShipsTraffic(docker, 1.5, 1);
  assert.equal(docker[0].phase, 'SAILING');
  assert.equal(docker[0].dir, -1);
  assert.equal(docker[0].laneSign, -1);
});

test('stepAirlinersTraffic keeps RVSM vertical separation and parks smoothly at airport terminals', () => {
  const altOutbound = computeFlightAltitude(0.5, 1, 1.24);
  const altInbound = computeFlightAltitude(0.5, -1, 1.24);
  assert.ok(altInbound - altOutbound >= 0.3, 'Inbound and outbound flight levels stay vertically separated');
  assert.equal(computeFlightAltitude(0, 1, 1.24), 0.055);
  assert.equal(computeFlightAltitude(1, 1, 1.24), 0.055);

  const planes: AirlinerTrafficState[] = [
    {
      id: 0,
      routeIdx: 0,
      progress: 0.98,
      dir: 1,
      laneSign: 1,
      speed: 0.2,
      phase: 'DESCENT',
      phaseTimer: 0,
      parkDuration: 1.0,
      bankCurrent: 0,
      baseCruiseAlt: 1.24,
    },
  ];
  stepAirlinersTraffic(planes, 0.3, 1);
  assert.equal(planes[0].phase, 'PARKED');
  assert.equal(planes[0].progress, 1);

  stepAirlinersTraffic(planes, 1.1, 1);
  assert.equal(planes[0].phase, 'CLIMB');
  assert.equal(planes[0].dir, -1);
  assert.equal(planes[0].laneSign, -1);

  const sameLane = [
    { routeIdx: 2, dir: 1 as const, progress: 0.6 },
    { routeIdx: 2, dir: 1 as const, progress: 0.58 },
  ];
  enforceSameLaneSpacing(sameLane, 0.18);
  assert.ok(sameLane[0].progress - sameLane[1].progress >= 0.179);
});

test('applyImmediateEventShock triggers sharp spike on Oil/Gold and sudden market crash on Risk/Cross pairs during PERANG', () => {
  const candleMap = {} as Record<PairSymbol, ReturnType<typeof generateInitialCandles>>;
  PAIR_LIST.forEach((sym, idx) => {
    candleMap[sym] = generateInitialCandles(PAIR_SPECS[sym], 20, 10 + idx);
  });

  const warTpl = GLOBAL_NEWS_TEMPLATES.find((t) => t.idKey === 'war_gulf_oil')!;
  const warEvent: EconomicEvent = {
    ...warTpl,
    id: 'war_shock_test',
    remainingTicks: warTpl.durationTicks,
    timestamp: Date.now(),
  };

  const shocked = applyImmediateEventShock(candleMap, warEvent, Math.floor(Date.now() / 1000));

  const oilLast = shocked['USOIL'][shocked['USOIL'].length - 1];
  const goldLast = shocked['XAU/USD'][shocked['XAU/USD'].length - 1];
  const gbpJpyLast = shocked['GBP/JPY'][shocked['GBP/JPY'].length - 1];
  const eurUsdLast = shocked['EUR/USD'][shocked['EUR/USD'].length - 1];
  const chfLast = shocked['USD/CHF'][shocked['USD/CHF'].length - 1];

  assert.ok(oilLast.close > oilLast.open, 'USOIL spikes sharply UP on war shock');
  assert.ok(goldLast.close > goldLast.open, 'XAU/USD spikes UP on war shock');
  assert.ok(gbpJpyLast.close < gbpJpyLast.open, 'GBP/JPY crashes sharply DOWN on war shock');
  assert.ok(eurUsdLast.close < eurUsdLast.open, 'EUR/USD crashes DOWN on war shock');
  assert.ok(chfLast.close < chfLast.open, 'USD/CHF crashes DOWN as safe-haven CHF strengthens');
});

test('SEA_ROUTES and NAVAL_PATROL_ZONES stay strictly in ocean waters without crossing islands or continents', () => {
  assert.ok(SEAPORTS.some((p) => p.id === 'US_NYC'), 'US_NYC seaport exists');
  for (const c of WORLD_COUNTRIES) {
    assert.ok(Boolean(c.labelDir), `Country ${c.code} has explicit labelDir quadrant`);
  }

  const violations: string[] = [];

  for (const route of SEA_ROUTES) {
    const pts = route.waypoints;
    assert.ok(pts.length >= 2, `Route ${route.name} must have waypoints`);
    for (let i = 0; i < pts.length; i++) {
      const [lon, lat] = pts[i];
      if (i > 0 && i < pts.length - 1 && isPointOnLand(lon, lat)) {
        violations.push(`Sea route "${route.name}" wp[${i}] (${lon}, ${lat})`);
      }
      if (i < pts.length - 1) {
        const [lon2, lat2] = pts[i + 1];
        const dLon = lon2 - lon;
        if (Math.abs(dLon) <= 180) {
          for (const t of [0.25, 0.5, 0.75]) {
            const sLon = lon + dLon * t;
            const sLat = lat + (lat2 - lat) * t;
            if (isPointOnLand(sLon, sLat)) {
              violations.push(
                `Sea route "${route.name}" seg[${i}->${i + 1}] t=${t} (${sLon.toFixed(2)}, ${sLat.toFixed(2)})`
              );
            }
          }
        }
      }
    }
  }

  for (const zone of NAVAL_PATROL_ZONES) {
    const pts = zone.waypoints;
    for (let i = 0; i < pts.length; i++) {
      const [lon, lat] = pts[i];
      if (isPointOnLand(lon, lat)) {
        violations.push(`Naval "${zone.name}" wp[${i}] (${lon}, ${lat})`);
      }
      if (i < pts.length - 1) {
        const [lon2, lat2] = pts[i + 1];
        if (Math.abs(lon2 - lon) <= 180) {
          for (const t of [0.25, 0.5, 0.75]) {
            const sLon = lon + (lon2 - lon) * t;
            const sLat = lat + (lat2 - lat) * t;
            if (isPointOnLand(sLon, sLat)) {
              violations.push(
                `Naval "${zone.name}" seg[${i}->${i + 1}] t=${t} (${sLon.toFixed(2)}, ${sLat.toFixed(2)})`
              );
            }
          }
        }
      }
    }
  }

  assert.deepEqual(violations, [], `Land crossings found:\n${violations.join('\n')}`);
});

test('Divergent war templates include Gold skyrocket and Oil skyrocket with Gold crash, plus randomized 5-60s intervals (majority 5-45s)', () => {
  const goldFlyTpl = GLOBAL_NEWS_TEMPLATES.find((t) => t.idKey === 'war_gold_skyrocket');
  const oilFlyGoldCrashTpl = GLOBAL_NEWS_TEMPLATES.find((t) => t.idKey === 'war_oil_skyrocket_gold_crash');
  assert.ok(goldFlyTpl, 'war_gold_skyrocket template exists');
  assert.ok(oilFlyGoldCrashTpl, 'war_oil_skyrocket_gold_crash template exists');

  const goldFlyBias = goldFlyTpl.pairImpacts.find((p) => p.pair === 'XAU/USD')?.bias ?? 0;
  const oilFlyBias = oilFlyGoldCrashTpl.pairImpacts.find((p) => p.pair === 'USOIL')?.bias ?? 0;
  const goldCrashBias = oilFlyGoldCrashTpl.pairImpacts.find((p) => p.pair === 'XAU/USD')?.bias ?? 0;

  assert.ok(goldFlyBias >= 2.5, 'war_gold_skyrocket drives XAU/USD strongly up');
  assert.ok(oilFlyBias >= 2.5, 'war_oil_skyrocket_gold_crash drives USOIL strongly up');
  assert.ok(goldCrashBias <= -2.5, 'war_oil_skyrocket_gold_crash drives XAU/USD sharply down');

  // Verify randomized interval distribution covers 10s, 30s, 45s, 60s with majority in 5-45s
  const samples: number[] = [];
  for (let i = 0; i < 100; i++) {
    const sec = pickRandomNewsIntervalSec(i / 100);
    assert.ok(sec >= 5 && sec <= 60, `Interval ${sec}s must stay between 5s and 60s`);
    samples.push(sec);
  }
  assert.ok(NEWS_INTERVAL_BUCKETS_SEC.includes(10), 'Interval pool includes 10s');
  assert.ok(NEWS_INTERVAL_BUCKETS_SEC.includes(30), 'Interval pool includes 30s');
  assert.ok(NEWS_INTERVAL_BUCKETS_SEC.includes(45), 'Interval pool includes 45s');
  assert.ok(NEWS_INTERVAL_BUCKETS_SEC.includes(60), 'Interval pool includes 60s (1 minute)');
  const under45Count = samples.filter((s) => s >= 5 && s <= 45).length;
  assert.ok(under45Count >= 75, `Majority (${under45Count}/100) must fall in 5-45s`);

  const calendar = createInitialEconomicCalendar();
  for (let i = 1; i < calendar.length; i++) {
    assert.ok(
      calendar[i].countdownSec > calendar[i - 1].countdownSec,
      `Calendar item ${calendar[i].id} stays strictly staggered after previous`
    );
  }

  const released = resolveCalendarEventRelease(calendar[0], 'BEAT', 30);
  assert.equal(released.economicEvent.remainingTicks, 30);
  assert.equal(released.economicEvent.durationTicks, 30);
  assert.equal(released.economicEvent.pairImpacts.length, PAIR_LIST.length);
});

test('applyImmediateEventShock executes divergent Oil soar and Gold crash on war_oil_skyrocket_gold_crash', () => {
  const candleMap = {} as Record<PairSymbol, ReturnType<typeof generateInitialCandles>>;
  PAIR_LIST.forEach((sym, idx) => {
    candleMap[sym] = generateInitialCandles(PAIR_SPECS[sym], 20, 25 + idx);
  });

  const oilUpGoldDownTpl = GLOBAL_NEWS_TEMPLATES.find((t) => t.idKey === 'war_oil_skyrocket_gold_crash')!;
  const ev: EconomicEvent = {
    ...oilUpGoldDownTpl,
    id: 'war_divergent_test',
    remainingTicks: 120,
    timestamp: Date.now(),
  };

  const shocked = applyImmediateEventShock(candleMap, ev, Math.floor(Date.now() / 1000));
  const oilLast = shocked['USOIL'][shocked['USOIL'].length - 1];
  const goldLast = shocked['XAU/USD'][shocked['XAU/USD'].length - 1];

  assert.ok(oilLast.close > oilLast.open, 'USOIL flies UP sharply on Gulf refinery destruction');
  assert.ok(goldLast.close < goldLast.open, 'XAU/USD crashes sharply DOWN on central bank gold liquidation');
});

test('Every single-country news event affects all 13 charts simultaneously and has zero directional spoilers', () => {
  assert.equal(GLOBAL_NEWS_TEMPLATES[0].idKey, 'eu_industrial_boom');
  assert.equal(GLOBAL_NEWS_TEMPLATES[1].idKey, 'china_pboc_gold_reserve');

  const spoilerRegex = /\b(menguat|melemah|terbang|drop parah|anjlok|melesat|terjun bebas|bullish|bearish|naik tajam|turun tajam|reli)\b/i;

  for (const tpl of GLOBAL_NEWS_TEMPLATES) {
    assert.equal(
      spoilerRegex.test(`${tpl.title} ${tpl.summary}`),
      false,
      `Template ${tpl.idKey} should describe only the event without directional spoilers`
    );
    assert.equal(tpl.pairImpacts.length, PAIR_LIST.length, `Template ${tpl.idKey} must cover all 13 pairs`);

    const ev: EconomicEvent = {
      ...tpl,
      id: `test_${tpl.idKey}`,
      remainingTicks: 120,
      timestamp: Date.now(),
    };
    for (const sym of PAIR_LIST) {
      const mod = computeMarketModifiers([ev], sym);
      assert.notEqual(mod.bias, 0, `${tpl.idKey} must move ${sym}`);
      assert.ok(mod.volatilityMult > 1, `${tpl.idKey} must raise volatility on ${sym}`);
    }
  }

  // Verify Eurozone news strengthens EUR across EUR/USD, EUR/GBP, EUR/JPY and shifts DXY
  const euEv: EconomicEvent = {
    ...GLOBAL_NEWS_TEMPLATES[0],
    id: 'eu_test',
    remainingTicks: 120,
    timestamp: Date.now(),
  };
  assert.ok(computeMarketModifiers([euEv], 'EUR/USD').bias > 1.5);
  assert.ok(computeMarketModifiers([euEv], 'EUR/GBP').bias > 1.0);
  assert.ok(computeMarketModifiers([euEv], 'EUR/JPY').bias > 1.5);

  // Verify China Gold purchase boosts Gold/Silver and impacts all currencies
  const cnEv: EconomicEvent = {
    ...GLOBAL_NEWS_TEMPLATES[1],
    id: 'cn_test',
    remainingTicks: 120,
    timestamp: Date.now(),
  };
  assert.ok(computeMarketModifiers([cnEv], 'XAU/USD').bias >= 3.0);
  assert.ok(computeMarketModifiers([cnEv], 'XAG/USD').bias >= 2.0);
  assert.ok(computeMarketModifiers([cnEv], 'EUR/USD').bias > 0.8);
  assert.ok(computeMarketModifiers([cnEv], 'USD/IDR').bias < -0.8);

  // Verify Calendar BEAT & MISS releases also cover all 13 pairs without spoilers
  for (const cal of createInitialEconomicCalendar()) {
    for (const side of ['BEAT', 'MISS'] as const) {
      const { economicEvent } = resolveCalendarEventRelease(cal, side);
      assert.equal(spoilerRegex.test(`${economicEvent.title} ${economicEvent.summary}`), false);
      assert.equal(economicEvent.pairImpacts.length, PAIR_LIST.length);
    }
  }
});





