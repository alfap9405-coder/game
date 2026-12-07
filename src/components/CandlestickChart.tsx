import { useEffect, useMemo, useRef, useState } from 'react';
import {
  computeMarketModifiers,
  type Candle,
  type ChartSpec,
  type EconomicEvent,
  type Position,
} from '../game/forexEngine';

type TimeframeOption = 'M1' | 'M5' | 'M15';

interface CandlestickChartProps {
  candles: Candle[];
  spec: ChartSpec;
  bid: number;
  ask: number;
  positions: Position[];
  activeEvents?: EconomicEvent[];
  height?: number;
}

function aggregateCandles(source: Candle[], tf: TimeframeOption): Candle[] {
  if (source.length === 0) return [];
  const step = tf === 'M1' ? 1 : tf === 'M5' ? 2 : 3;
  const grouped: Candle[] = [];

  if (step === 1) {
    for (const c of source) grouped.push({ ...c });
  } else {
    for (let i = 0; i < source.length; i += step) {
      const slice = source.slice(i, i + step);
      const first = slice[0];
      const last = slice[slice.length - 1];
      let high = first.high;
      let low = first.low;
      let volume = 0;
      for (const s of slice) {
        if (s.high > high) high = s.high;
        if (s.low < low) low = s.low;
        volume += s.volume ?? 150;
      }
      grouped.push({
        time: last.time,
        open: first.open,
        high,
        low,
        close: last.close,
        volume,
      });
    }
  }

  for (let i = 0; i < grouped.length; i++) {
    const tSec = grouped[i].time > 1e11 ? Math.floor(grouped[i].time / 1000) : Math.floor(grouped[i].time);
    grouped[i].time = i === 0 ? tSec : Math.max(grouped[i - 1].time + 60, tSec);
  }
  return grouped;
}

function computeEmaValues(candles: Candle[], period: number): number[] {
  if (candles.length === 0) return [];
  const k = 2 / (period + 1);
  let ema = candles[0].close;
  return candles.map((c, idx) => {
    ema = idx === 0 ? c.close : c.close * k + ema * (1 - k);
    return ema;
  });
}

function formatClock(sec: number): string {
  const d = new Date(sec * 1000);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function CandlestickChart({
  candles,
  spec,
  bid,
  ask,
  positions,
  activeEvents = [],
  height = 245,
}: CandlestickChartProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [timeframe, setTimeframe] = useState<TimeframeOption>('M1');
  const [showEma9, setShowEma9] = useState<boolean>(true);
  const [showEma21, setShowEma21] = useState<boolean>(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [canvasWidth, setCanvasWidth] = useState<number>(520);

  const normalizedCandles = useMemo(() => aggregateCandles(candles, timeframe), [candles, timeframe]);
  const latestCandle = normalizedCandles[normalizedCandles.length - 1] ?? null;
  const hoveredCandle =
    hoverIdx !== null && hoverIdx >= 0 && hoverIdx < normalizedCandles.length
      ? normalizedCandles[hoverIdx]
      : null;
  const displayOhlc = hoveredCandle ?? latestCandle;

  const isIndex = spec.symbol === 'DXY';
  const eventBias = useMemo(() => {
    if (activeEvents.length === 0) {
      return { bias: 0, volatilityMult: 1, pattern: null };
    }
    if (spec.symbol === 'DXY') {
      const eurMod = computeMarketModifiers(activeEvents, 'EUR/USD');
      const jpyMod = computeMarketModifiers(activeEvents, 'USD/JPY');
      const gbpMod = computeMarketModifiers(activeEvents, 'GBP/USD');
      const chfMod = computeMarketModifiers(activeEvents, 'USD/CHF');
      const dxyBias = Number(
        (-eurMod.bias * 0.57 + jpyMod.bias * 0.16 - gbpMod.bias * 0.14 + chfMod.bias * 0.13).toFixed(2)
      );
      const dxyVol = Math.max(
        eurMod.volatilityMult,
        jpyMod.volatilityMult,
        gbpMod.volatilityMult,
        chfMod.volatilityMult
      );
      return { bias: dxyBias, volatilityMult: dxyVol, pattern: eurMod.pattern };
    }
    return computeMarketModifiers(activeEvents, spec.symbol);
  }, [activeEvents, spec.symbol]);
  const activeNewsCountry = activeEvents[0]?.countryName ?? null;

  const ema9 = useMemo(() => computeEmaValues(normalizedCandles, 9), [normalizedCandles]);
  const ema21 = useMemo(() => computeEmaValues(normalizedCandles, 21), [normalizedCandles]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width);
        if (w > 40) setCanvasWidth(w);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Render bespoke high-DPI FX Empire candlestick chart
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || normalizedCandles.length === 0) return;

    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.max(240, canvasWidth);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background fill
    ctx.fillStyle = '#070b13';
    ctx.fillRect(0, 0, width, height);

    const rightAxisW = spec.decimals === 0 ? 58 : 64;
    const bottomAxisH = 20;
    const padTop = 12;
    const plotW = Math.max(80, width - rightAxisW);
    const plotH = Math.max(60, height - padTop - bottomAxisH);

    // Visible candles window
    const visibleCount = Math.min(normalizedCandles.length, Math.max(26, Math.floor(plotW / 10)));
    const startIdx = Math.max(0, normalizedCandles.length - visibleCount);
    const slice = normalizedCandles.slice(startIdx);
    const sliceEma9 = ema9.slice(startIdx);
    const sliceEma21 = ema21.slice(startIdx);

    // Compute min/max price including live line & open positions on same symbol
    let minP = Infinity;
    let maxP = -Infinity;
    let maxVol = 1;
    for (const c of slice) {
      if (c.low < minP) minP = c.low;
      if (c.high > maxP) maxP = c.high;
      if ((c.volume ?? 100) > maxVol) maxVol = c.volume ?? 100;
    }
    const liveRefPrice = isIndex ? bid : ask;
    if (liveRefPrice < minP) minP = liveRefPrice;
    if (liveRefPrice > maxP) maxP = liveRefPrice;

    const symPositions = isIndex ? [] : positions.filter((p) => p.symbol === spec.symbol);
    for (const p of symPositions) {
      minP = Math.min(minP, p.entryPrice);
      maxP = Math.max(maxP, p.entryPrice);
      if (p.stopLoss !== null) {
        minP = Math.min(minP, p.stopLoss);
        maxP = Math.max(maxP, p.stopLoss);
      }
      if (p.takeProfit !== null) {
        minP = Math.min(minP, p.takeProfit);
        maxP = Math.max(maxP, p.takeProfit);
      }
    }

    const rawRange = Math.max(spec.pipSize * 8, maxP - minP);
    minP -= rawRange * 0.14;
    maxP += rawRange * 0.14;
    const priceSpan = Math.max(spec.pipSize * 10, maxP - minP);

    const priceToY = (p: number) => padTop + ((maxP - p) / priceSpan) * plotH;
    const slotW = plotW / Math.max(1, slice.length + 1);
    const idxToX = (i: number) => (i + 0.5) * slotW;

    // Grid lines + right-side price scale labels
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
    ctx.lineWidth = 1;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    const gridRows = 5;
    for (let r = 0; r <= gridRows; r++) {
      const y = padTop + (r / gridRows) * plotH;
      const val = maxP - (r / gridRows) * priceSpan;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.fillText(val.toFixed(spec.decimals), plotW + 6, y);
    }

    // Vertical time grid lines
    const timeStep = Math.max(4, Math.floor(slice.length / 5));
    for (let i = 0; i < slice.length; i += timeStep) {
      const x = idxToX(i);
      ctx.beginPath();
      ctx.moveTo(x, padTop);
      ctx.lineTo(x, padTop + plotH);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(formatClock(slice[i].time), x, padTop + plotH + 5);
    }

    // Volume histogram at bottom 18% of plot
    const volMaxH = plotH * 0.18;
    const barW = Math.max(2, Math.min(10, slotW * 0.65));
    for (let i = 0; i < slice.length; i++) {
      const c = slice[i];
      const vh = ((c.volume ?? 100) / maxVol) * volMaxH;
      const x = idxToX(i) - barW / 2;
      const y = padTop + plotH - vh;
      ctx.fillStyle = c.close >= c.open ? 'rgba(16, 185, 129, 0.22)' : 'rgba(244, 63, 94, 0.22)';
      ctx.fillRect(x, y, barW, vh);
    }

    // Candlesticks
    const candleW = Math.max(3, Math.min(11, slotW * 0.66));
    const highVol = eventBias.volatilityMult >= 2.2;
    for (let i = 0; i < slice.length; i++) {
      const c = slice[i];
      const x = idxToX(i);
      const yOpen = priceToY(c.open);
      const yClose = priceToY(c.close);
      const yHigh = priceToY(c.high);
      const yLow = priceToY(c.low);
      const up = c.close >= c.open;
      const isLast = i === slice.length - 1;

      const bodyColor = up ? '#10b981' : '#f43f5e';
      const wickColor = up ? '#34d399' : '#fb7185';

      if (isLast && highVol) {
        ctx.save();
        ctx.shadowColor = up ? 'rgba(16, 185, 129, 0.75)' : 'rgba(244, 63, 94, 0.75)';
        ctx.shadowBlur = 10;
      }

      // Wick
      ctx.strokeStyle = wickColor;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, yHigh);
      ctx.lineTo(x, yLow);
      ctx.stroke();

      // Body
      const bodyTop = Math.min(yOpen, yClose);
      const bodyH = Math.max(2, Math.abs(yClose - yOpen));
      ctx.fillStyle = bodyColor;
      ctx.fillRect(x - candleW / 2, bodyTop, candleW, bodyH);

      if (isLast && highVol) {
        ctx.restore();
      }
    }

    // EMA curves
    const drawEma = (values: number[], color: string) => {
      if (values.length < 2) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < values.length; i++) {
        const x = idxToX(i);
        const y = priceToY(values[i]);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    if (showEma9) drawEma(sliceEma9, '#f59e0b');
    if (showEma21) drawEma(sliceEma21, '#38bdf8');

    // Horizontal dashed price helper
    const drawPriceTagLine = (
      price: number,
      color: string,
      label: string,
      dashed: number[] = [4, 4]
    ) => {
      const y = Math.max(padTop + 6, Math.min(padTop + plotH - 6, priceToY(price)));
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.1;
      ctx.setLineDash(dashed);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
      ctx.stroke();
      ctx.restore();

      // Right-axis price pill
      ctx.fillStyle = color;
      ctx.fillRect(plotW + 2, y - 8, rightAxisW - 4, 16);
      ctx.fillStyle = '#040812';
      ctx.font = 'bold 9.5px "JetBrains Mono", monospace';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(price.toFixed(spec.decimals), plotW + 5, y);

      // Left subtle inline tag
      ctx.fillStyle = color;
      ctx.font = 'bold 9px "JetBrains Mono", monospace';
      ctx.fillText(label, 6, y - 7);
    };

    for (const p of symPositions) {
      drawPriceTagLine(p.entryPrice, '#38bdf8', `${p.side} ${p.lots}`, [5, 4]);
      if (p.stopLoss !== null) drawPriceTagLine(p.stopLoss, '#f43f5e', 'SL', [2, 3]);
      if (p.takeProfit !== null) drawPriceTagLine(p.takeProfit, '#10b981', 'TP', [2, 3]);
    }

    drawPriceTagLine(
      liveRefPrice,
      isIndex ? '#38bdf8' : latestCandle && latestCandle.close >= latestCandle.open ? '#10b981' : '#f43f5e',
      isIndex ? 'DXY' : 'LIVE',
      [3, 3]
    );

    // Axis separator lines
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.75)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(plotW, 0);
    ctx.lineTo(plotW, padTop + plotH);
    ctx.lineTo(0, padTop + plotH);
    ctx.stroke();

    // Interactive crosshair overlay
    if (hoverIdx !== null && hoverIdx >= startIdx && hoverIdx < normalizedCandles.length && hoverPos) {
      const localI = hoverIdx - startIdx;
      const cx = idxToX(localI);
      const cy = Math.max(padTop, Math.min(padTop + plotH, hoverPos.y));
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(cx, padTop);
      ctx.lineTo(cx, padTop + plotH);
      ctx.moveTo(0, cy);
      ctx.lineTo(plotW, cy);
      ctx.stroke();
      ctx.restore();
    }
  }, [
    normalizedCandles,
    ema9,
    ema21,
    showEma9,
    showEma21,
    spec.decimals,
    spec.pipSize,
    spec.symbol,
    bid,
    ask,
    isIndex,
    positions,
    canvasWidth,
    height,
    hoverIdx,
    hoverPos,
    eventBias.volatilityMult,
    latestCandle,
  ]);

  const handlePointerMove = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas || normalizedCandles.length === 0) return;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    const rightAxisW = spec.decimals === 0 ? 58 : 64;
    const plotW = Math.max(80, rect.width - rightAxisW);
    if (x < 0 || x > plotW) {
      setHoverIdx(null);
      setHoverPos(null);
      return;
    }
    const visibleCount = Math.min(normalizedCandles.length, Math.max(26, Math.floor(plotW / 10)));
    const startIdx = Math.max(0, normalizedCandles.length - visibleCount);
    const slotW = plotW / Math.max(1, visibleCount + 1);
    const localIdx = Math.max(0, Math.min(visibleCount - 1, Math.floor(x / slotW)));
    setHoverIdx(startIdx + localIdx);
    setHoverPos({ x, y });
  };

  const pctChange =
    displayOhlc && displayOhlc.open > 0
      ? ((displayOhlc.close - displayOhlc.open) / displayOhlc.open) * 100
      : 0;
  const isUp = displayOhlc ? displayOhlc.close >= displayOhlc.open : true;

  return (
    <div
      data-testid="custom-candlestick-chart"
      className="relative w-full rounded-xl bg-[#070b13] border border-slate-800/90 overflow-hidden"
    >
      {/* Custom FX Chart Header & Timeframe Controls */}
      <div className="px-3 py-2 border-b border-slate-800/80 flex flex-wrap items-center justify-between gap-2 bg-[#090e19]">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/35 font-mono text-[10px] font-bold text-emerald-300">
            FX · {spec.symbol}
          </span>
          <span className="text-xs font-bold text-white truncate">{spec.name}</span>
          <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] font-mono text-slate-300">
            {spec.category}
          </span>
          {isIndex && (
            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/40 text-[10px] font-mono font-bold">
              READ-ONLY · PATOKAN USD
            </span>
          )}
          {activeEvents.length > 0 && (
            <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/15 text-amber-300 border border-amber-500/40">
              {activeNewsCountry ? `${activeNewsCountry} · ` : ''}VOL {eventBias.volatilityMult}x
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          {(['M1', 'M5', 'M15'] as const).map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTimeframe(tf)}
              className={`min-h-[26px] px-2 rounded text-[10px] font-mono font-bold transition-colors ${
                timeframe === tf
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-slate-800/80 text-slate-300 hover:text-white'
              }`}
            >
              {tf}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setShowEma9((v) => !v)}
            className={`min-h-[26px] px-2 rounded text-[10px] font-mono font-bold transition-colors ${
              showEma9
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                : 'bg-slate-800/80 text-slate-500'
            }`}
          >
            EMA9
          </button>
          <button
            type="button"
            onClick={() => setShowEma21((v) => !v)}
            className={`min-h-[26px] px-2 rounded text-[10px] font-mono font-bold transition-colors ${
              showEma21
                ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                : 'bg-slate-800/80 text-slate-500'
            }`}
          >
            EMA21
          </button>
        </div>
      </div>

      {/* Live OHLC Readout Strip */}
      {displayOhlc && (
        <div className="px-3 py-1 bg-[#070b13] border-b border-slate-900 flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono text-[10px] tabular-nums">
          <span className="text-slate-400">
            O <span className="text-slate-200">{displayOhlc.open.toFixed(spec.decimals)}</span>
          </span>
          <span className="text-slate-400">
            H <span className="text-emerald-300">{displayOhlc.high.toFixed(spec.decimals)}</span>
          </span>
          <span className="text-slate-400">
            L <span className="text-rose-300">{displayOhlc.low.toFixed(spec.decimals)}</span>
          </span>
          <span className="text-slate-400">
            C{' '}
            <span className={isUp ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
              {displayOhlc.close.toFixed(spec.decimals)}
            </span>
          </span>
          <span className={isUp ? 'text-emerald-400' : 'text-rose-400'}>
            ({pctChange >= 0 ? '+' : ''}
            {pctChange.toFixed(2)}%)
          </span>
          <span className="text-slate-500 ml-auto">
            {isIndex
              ? `INDEX ${bid.toFixed(spec.decimals)} (NON-TRADABLE)`
              : `BID ${bid.toFixed(spec.decimals)} / ASK ${ask.toFixed(spec.decimals)}`}
          </span>
        </div>
      )}

      {/* Custom HTML5 Canvas Candlestick Surface */}
      <div
        ref={containerRef}
        className="w-full relative cursor-crosshair touch-pan-y"
        style={{ height }}
      >
        <canvas
          ref={canvasRef}
          aria-label={`Grafik Candlestick ${spec.symbol}`}
          onMouseMove={(e) => handlePointerMove(e.clientX, e.clientY)}
          onMouseLeave={() => {
            setHoverIdx(null);
            setHoverPos(null);
          }}
          onTouchMove={(e) => {
            const t = e.touches[0];
            if (t) handlePointerMove(t.clientX, t.clientY);
          }}
          onTouchEnd={() => {
            setHoverIdx(null);
            setHoverPos(null);
          }}
        />
      </div>
    </div>
  );
}
