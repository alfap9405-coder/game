import {
  TrendingUp,
  TrendingDown,
  Lock,
  Calendar,
  ChevronDown,
  Wallet,
} from 'lucide-react';
import {
  PAIR_SPECS,
  PAIR_LIST,
  DXY_SPEC,
  type PairSymbol,
  type ChartSymbol,
  type PairCategory,
  type TradeSide,
  type Candle,
  type Position,
  type ClosedTrade,
  type EconomicEvent,
  type AccountMetrics,
  calculatePositionPnl,
  calculateRequiredMargin,
  getBidAsk,
} from '../game/forexEngine';
import { CandlestickChart } from './CandlestickChart';

interface TradeTerminalDrawerProps {
  activePair: PairSymbol;
  chartSymbol: ChartSymbol;
  pairFilter: PairCategory | 'ALL' | 'INDEX';
  tradeSubTab: 'order' | 'positions' | 'history';
  isCompactViewport: boolean;
  candleMap: Record<PairSymbol, Candle[]>;
  dxyCandles: Candle[];
  dxyPrice: number;
  prices: Record<PairSymbol, number>;
  activeEvents: EconomicEvent[];
  positions: Position[];
  closedTrades: ClosedTrade[];
  metrics: AccountMetrics;
  lots: number;
  leverage: number;
  slPips: number;
  tpPips: number;
  useRiskGuards: boolean;
  maxLeverage: number;
  maxLotAllowed: number;
  onChangeFilter: (f: PairCategory | 'ALL' | 'INDEX') => void;
  onSelectPair: (pair: PairSymbol) => void;
  onSelectDxy: () => void;
  onChangeSubTab: (tab: 'order' | 'positions' | 'history') => void;
  onChangeLots: (updater: number | ((prev: number) => number)) => void;
  onChangeLeverage: (lv: number) => void;
  onChangeSlPips: (p: number) => void;
  onChangeTpPips: (p: number) => void;
  onToggleRiskGuards: () => void;
  onOpenOrder: (side: TradeSide) => void;
  onClosePosition: (pos: Position) => void;
  onCloseAllPositions: () => void;
  onOpenCalendar: () => void;
  onOpenAllocation: () => void;
  onCloseDrawer: () => void;
}

export function TradeTerminalDrawer({
  activePair,
  chartSymbol,
  pairFilter,
  tradeSubTab,
  isCompactViewport,
  candleMap,
  dxyCandles,
  dxyPrice,
  prices,
  activeEvents,
  positions,
  closedTrades,
  metrics,
  lots,
  leverage,
  slPips,
  tpPips,
  useRiskGuards,
  maxLeverage,
  maxLotAllowed,
  onChangeFilter,
  onSelectPair,
  onSelectDxy,
  onChangeSubTab,
  onChangeLots,
  onChangeLeverage,
  onChangeSlPips,
  onChangeTpPips,
  onToggleRiskGuards,
  onOpenOrder,
  onClosePosition,
  onCloseAllPositions,
  onOpenCalendar,
  onOpenAllocation,
  onCloseDrawer,
}: TradeTerminalDrawerProps) {
  const isViewingDxy = chartSymbol === 'DXY';
  const activeSpec = PAIR_SPECS[activePair];
  const { bid, ask } = getBidAsk(prices[activePair], activeSpec);
  const activeCandles = candleMap[activePair];

  return (
    <div className="flex flex-col h-full max-h-[84vh] sm:max-h-[82vh]">
      {/* Compact Top Pair & Category Selector */}
      <div className="px-3 py-2 sm:px-4 sm:py-2.5 border-b border-slate-800 space-y-1.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 overflow-x-auto pb-0.5 min-w-0 flex-1">
            {(
              [
                ['ALL', 'Semua'],
                ['INDEX', 'DXY'],
                ['MAJOR', 'Major'],
                ['MINOR', 'Minor'],
                ['EXOTIC', 'Exotic'],
                ['COMMODITY', 'Komoditas'],
              ] as const
            ).map(([catKey, catLabel]) => (
              <button
                key={catKey}
                type="button"
                onClick={() => onChangeFilter(catKey)}
                className={`min-h-[30px] px-2.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors ${
                  pairFilter === catKey
                    ? 'bg-sky-500 text-slate-950'
                    : 'bg-slate-900 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {catLabel}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onOpenAllocation}
            className="min-h-[34px] px-2.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-[11px] font-mono font-bold text-emerald-300 flex items-center gap-1 shrink-0"
            title="Tambah / Tarik Saldo Meja Trading"
          >
            <Wallet className="w-3.5 h-3.5" />
            <span>${Math.round(metrics.balance).toLocaleString()}</span>
          </button>
          <button
            type="button"
            onClick={onCloseDrawer}
            aria-label="Tutup panel trade"
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg bg-slate-900 text-slate-300 hover:text-white shrink-0"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {(pairFilter === 'ALL' || pairFilter === 'INDEX') && (
            <button
              type="button"
              data-testid="pair-pill-DXY"
              onClick={onSelectDxy}
              className={`min-h-[34px] px-2.5 rounded-lg font-mono text-xs font-bold whitespace-nowrap shrink-0 flex items-center gap-1 transition-colors ${
                isViewingDxy
                  ? 'bg-sky-500 text-slate-950'
                  : 'bg-slate-900 text-sky-300 hover:text-white border border-sky-500/40'
              }`}
            >
              <Lock className="w-3 h-3" />
              <span>DXY</span>
            </button>
          )}
          {pairFilter !== 'INDEX' &&
            PAIR_LIST.filter(
              (sym) => pairFilter === 'ALL' || PAIR_SPECS[sym].category === pairFilter
            ).map((sym) => (
              <button
                key={sym}
                type="button"
                onClick={() => onSelectPair(sym)}
                className={`min-h-[34px] px-2.5 rounded-lg font-mono text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  !isViewingDxy && activePair === sym
                    ? 'bg-amber-500 text-slate-950'
                    : 'bg-slate-900 text-slate-300 hover:text-white border border-slate-800'
                }`}
              >
                {sym}
              </button>
            ))}
        </div>

        {/* Mobile-friendly Trade Sub-tabs */}
        <div className="grid grid-cols-3 gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => onChangeSubTab('order')}
            className={`min-h-[34px] rounded-lg text-xs font-bold transition-colors ${
              tradeSubTab === 'order'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900 text-slate-300 border border-slate-800'
            }`}
          >
            Grafik &amp; Order
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('positions')}
            className={`min-h-[34px] rounded-lg text-xs font-bold flex items-center justify-center gap-1 transition-colors ${
              tradeSubTab === 'positions'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-900 text-slate-300 border border-slate-800'
            }`}
          >
            <span>Posisi ({positions.length})</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeSubTab('history')}
            className={`min-h-[34px] rounded-lg text-xs font-bold transition-colors ${
              tradeSubTab === 'history'
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-900 text-slate-300 border border-slate-800'
            }`}
          >
            Riwayat ({closedTrades.length})
          </button>
        </div>
      </div>

      {tradeSubTab === 'order' && (
        <>
          <div className="flex-1 overflow-y-auto drawer-scroll px-3 py-2.5 sm:p-4 space-y-2.5">
            <CandlestickChart
              candles={isViewingDxy ? dxyCandles : activeCandles}
              spec={isViewingDxy ? DXY_SPEC : activeSpec}
              bid={isViewingDxy ? dxyPrice : bid}
              ask={isViewingDxy ? dxyPrice : ask}
              positions={isViewingDxy ? [] : positions}
              activeEvents={activeEvents}
              height={isCompactViewport ? 170 : 225}
            />

            {isViewingDxy ? (
              <div
                data-testid="dxy-readonly-notice"
                className="p-3 rounded-xl bg-sky-950/35 border border-sky-500/40 space-y-2.5"
              >
                <div className="flex items-start gap-2.5">
                  <Lock className="w-5 h-5 text-sky-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <div className="font-display font-bold text-sm text-white">
                      Indeks DXY Hanya Referensi (Tidak Dapat Ditradingkan)
                    </div>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      DXY mengukur kekuatan Dolar AS terhadap sekeranjang mata uang utama dan langsung sinkron dengan setiap berita yang rilis.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(['EUR/USD', 'USD/JPY', 'XAU/USD', 'USD/IDR'] as const).map((sym) => (
                    <button
                      key={sym}
                      type="button"
                      onClick={() => onSelectPair(sym)}
                      className="min-h-[36px] px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-mono text-xs font-bold"
                    >
                      Trade {sym}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={onOpenCalendar}
                    className="min-h-[36px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <Calendar className="w-3.5 h-3.5" /> Kalender Ekonomi
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2">
                {/* Quick Lot Strip + 1-Tap Presets */}
                <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-slate-400">
                      Ukuran Lot (Maks {maxLotAllowed.toFixed(1)})
                    </span>
                    <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                      Margin:{' '}
                      <strong className="text-white">
                        ${calculateRequiredMargin(lots, Math.min(leverage, maxLeverage), activePair).toFixed(0)}
                      </strong>{' '}
                      · Free <strong className="text-emerald-300">${Math.round(metrics.freeMargin).toLocaleString()}</strong>
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div className="flex items-center gap-1 bg-slate-950 border border-slate-800 rounded-lg p-0.5">
                      <button
                        type="button"
                        aria-label="Kurangi Lot"
                        onClick={() => onChangeLots((l) => Math.max(0.01, Number((l - 0.05).toFixed(2))))}
                        className="min-h-[36px] min-w-[36px] rounded-md bg-slate-800 hover:bg-slate-700 text-white font-bold"
                      >
                        -
                      </button>
                      <span className="px-2 font-mono font-bold text-sm text-white tabular-nums min-w-[48px] text-center">
                        {lots.toFixed(2)}
                      </span>
                      <button
                        type="button"
                        aria-label="Tambah Lot"
                        onClick={() => onChangeLots((l) => Math.min(maxLotAllowed, Number((l + 0.05).toFixed(2))))}
                        className="min-h-[36px] min-w-[36px] rounded-md bg-slate-800 hover:bg-slate-700 text-white font-bold"
                      >
                        +
                      </button>
                    </div>
                    <div className="flex items-center gap-1 flex-1 justify-end">
                      {[0.05, 0.1, 0.25, 0.5].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => onChangeLots(preset)}
                          className={`min-h-[36px] px-2 rounded-lg font-mono text-[11px] font-bold transition-colors ${
                            Math.abs(lots - preset) < 0.005
                              ? 'bg-amber-500 text-slate-950'
                              : 'bg-slate-800 text-slate-300 hover:text-white'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Compact Leverage + SL/TP Row */}
                <div className="grid grid-cols-2 gap-2">
                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-slate-400 font-semibold shrink-0">Leverage</span>
                    <select
                      aria-label="Pilih Leverage"
                      value={Math.min(leverage, maxLeverage)}
                      onChange={(e) => onChangeLeverage(Number(e.target.value))}
                      className="min-h-[36px] px-2 rounded-lg bg-slate-950 border border-slate-700 font-mono text-xs text-white"
                    >
                      {[50, 100, 200, 300, 500].map((lv) => (
                        <option key={lv} value={lv}>
                          1:{lv}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
                    <div className="flex items-center justify-between text-[11px] text-slate-400">
                      <span className="font-semibold">SL / TP (Pips)</span>
                      <button
                        type="button"
                        onClick={onToggleRiskGuards}
                        className={`font-bold ${useRiskGuards ? 'text-emerald-400' : 'text-slate-500'}`}
                      >
                        {useRiskGuards ? 'ON' : 'OFF'}
                      </button>
                    </div>
                    <div className="flex gap-1.5">
                      <input
                        type="number"
                        min={5}
                        max={200}
                        disabled={!useRiskGuards}
                        value={slPips}
                        onChange={(e) => onChangeSlPips(Math.max(5, Number(e.target.value)))}
                        aria-label="Stop Loss Pips"
                        className="w-1/2 min-h-[32px] px-1 rounded bg-slate-950 border border-rose-900/60 disabled:opacity-45 font-mono text-xs text-rose-300 text-center"
                      />
                      <input
                        type="number"
                        min={5}
                        max={300}
                        disabled={!useRiskGuards}
                        value={tpPips}
                        onChange={(e) => onChangeTpPips(Math.max(5, Number(e.target.value)))}
                        aria-label="Take Profit Pips"
                        className="w-1/2 min-h-[32px] px-1 rounded bg-slate-950 border border-emerald-900/60 disabled:opacity-45 font-mono text-xs text-emerald-300 text-center"
                      />
                    </div>
                  </div>
                </div>

                {positions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onChangeSubTab('positions')}
                    className="w-full min-h-[36px] px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 flex items-center justify-between text-xs font-mono"
                  >
                    <span className="text-slate-300">{positions.length} Posisi Terbuka</span>
                    <span className={`font-bold ${metrics.floatingPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {metrics.floatingPnl >= 0 ? '+' : '-'}${Math.abs(metrics.floatingPnl).toFixed(2)} · Kelola
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Sticky Bottom Mobile Thumb-Zone BUY / SELL Action Bar */}
          {!isViewingDxy && (
            <div className="px-3 py-2.5 sm:px-4 border-t border-slate-800 bg-[#090e1a] grid grid-cols-2 gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenOrder('BUY')}
                className="min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98]"
              >
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span>BUY {ask.toFixed(activeSpec.decimals)}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenOrder('SELL')}
                className="min-h-[48px] rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-display font-bold text-sm flex items-center justify-center gap-1.5 transition-transform active:scale-[0.98]"
              >
                <TrendingDown className="w-4 h-4 shrink-0" />
                <span>SELL {bid.toFixed(activeSpec.decimals)}</span>
              </button>
            </div>
          )}
        </>
      )}

      {tradeSubTab === 'positions' && (
        <div className="flex-1 overflow-y-auto drawer-scroll p-3 sm:p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-xs">
              <div className="text-slate-400">Total P&amp;L Aktif</div>
              <div className={`font-mono font-bold text-base tabular-nums ${metrics.floatingPnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {metrics.floatingPnl >= 0 ? '+' : '-'}${Math.abs(metrics.floatingPnl).toFixed(2)}
              </div>
            </div>
            {positions.length > 0 && (
              <button
                type="button"
                onClick={onCloseAllPositions}
                className="min-h-[40px] px-3.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-xs font-bold text-rose-200"
              >
                Tutup Semua ({positions.length})
              </button>
            )}
          </div>

          {positions.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
              <p className="text-xs text-slate-400">Belum ada posisi terbuka saat ini.</p>
              <button
                type="button"
                onClick={() => onChangeSubTab('order')}
                className="min-h-[40px] px-4 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold"
              >
                Buka Order Baru
              </button>
            </div>
          ) : (
            positions.map((pos) => {
              const spec = PAIR_SPECS[pos.symbol];
              const { bid: pB, ask: pA } = getBidAsk(prices[pos.symbol], spec);
              const { pips, pnlUsd } = calculatePositionPnl(pos, pB, pA, spec);
              return (
                <div
                  key={pos.id}
                  className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-900 border border-slate-800"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectPair(pos.symbol);
                      onChangeSubTab('order');
                    }}
                    className="min-w-0 text-left"
                  >
                    <div className="text-xs font-mono font-bold text-white">
                      <span className={pos.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}>
                        {pos.side}
                      </span>{' '}
                      {pos.symbol} · {pos.lots} lot
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                      Entry {pos.entryPrice.toFixed(spec.decimals)}
                      {pos.stopLoss ? ` · SL ${pos.stopLoss.toFixed(spec.decimals)}` : ''}
                      {pos.takeProfit ? ` · TP ${pos.takeProfit.toFixed(spec.decimals)}` : ''}
                    </div>
                  </button>
                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="text-right font-mono tabular-nums">
                      <div className={`text-xs font-bold ${pnlUsd >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {pnlUsd >= 0 ? '+' : '-'}${Math.abs(pnlUsd).toFixed(2)}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {pips >= 0 ? '+' : ''}
                        {pips} pips
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onClosePosition(pos)}
                      className="min-h-[42px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white"
                    >
                      Tutup
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tradeSubTab === 'history' && (
        <div className="flex-1 overflow-y-auto drawer-scroll p-3 sm:p-4 space-y-2">
          {closedTrades.length === 0 ? (
            <div className="p-6 rounded-xl bg-slate-900/60 border border-slate-800 text-center text-xs text-slate-400">
              Belum ada riwayat transaksi yang ditutup.
            </div>
          ) : (
            closedTrades.map((ct) => (
              <div
                key={ct.id}
                className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-mono"
              >
                <div className="min-w-0">
                  <div className="font-bold text-white">
                    <span className={ct.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}>
                      {ct.side}
                    </span>{' '}
                    {ct.symbol} · {ct.lots} lot
                  </div>
                  <div className="text-[10px] text-slate-400">{ct.reason}</div>
                </div>
                <span className={ct.pnlUsd >= 0 ? 'text-emerald-400 font-bold tabular-nums' : 'text-rose-400 font-bold tabular-nums'}>
                  {ct.pnlUsd >= 0 ? '+' : '-'}${Math.abs(ct.pnlUsd).toFixed(2)} ({ct.pips}p)
                </span>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
