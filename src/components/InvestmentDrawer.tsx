import { useState, useEffect } from 'react';
import { Lock, ShieldCheck, TrendingUp, ArrowRight, Clock } from 'lucide-react';
import {
  INVESTMENT_INSTRUMENTS,
  MIN_INVESTMENT_UNLOCK,
  canUnlockInvestment,
  computeInvestmentPortfolioValue,
  type CompanyState,
} from '../game/companyEngine';

interface InvestmentDrawerProps {
  company: CompanyState;
  assetPrices: Record<string, number>;
  onInvest: (instrumentId: string, amountUsd: number) => void;
  onLiquidate: (holdingId: string) => void;
  onGoToTrading: () => void;
  onClose: () => void;
}

export function InvestmentDrawer({
  company,
  assetPrices,
  onInvest,
  onLiquidate,
  onGoToTrading,
  onClose,
}: InvestmentDrawerProps) {
  const unlocked = canUnlockInvestment(company);
  const [selectedId, setSelectedId] = useState<string>(INVESTMENT_INSTRUMENTS[0].id);
  const [amountInput, setAmountInput] = useState<string>(String(MIN_INVESTMENT_UNLOCK));
  const [wibClock, setWibClock] = useState<string>('');

  useEffect(() => {
    const updateWib = () => {
      const now = new Date();
      const wib = new Date(now.getTime() + (7 - now.getTimezoneOffset() / 60) * 3600000);
      setWibClock(
        wib.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB'
      );
    };
    updateWib();
    const t = setInterval(updateWib, 1000);
    return () => clearInterval(t);
  }, []);

  const selectedInst =
    INVESTMENT_INSTRUMENTS.find((i) => i.id === selectedId) ?? INVESTMENT_INSTRUMENTS[0];
  const currentVal = computeInvestmentPortfolioValue(company.investments, assetPrices);
  const progressPct = Math.min(100, Math.round((company.cashBalance / MIN_INVESTMENT_UNLOCK) * 100));
  const minEntryNeeded = company.investments.length === 0 ? MIN_INVESTMENT_UNLOCK : 1000;

  return (
    <div className="flex flex-col h-full max-h-[84vh] text-slate-100">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5">
          {unlocked ? (
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <Lock className="w-5 h-5 text-amber-400 shrink-0" />
          )}
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-base leading-tight">
                Investasi Saham &amp; Lindung Nilai
              </h2>
              <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-500/40 font-mono text-[10px] font-bold text-amber-300 flex items-center gap-1">
                <Clock className="w-3 h-3" /> {wibClock || '00:00:00 WIB'}
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Khusus investasi jangka panjang · Tanpa trading harian di saham. Minimal masuk pertama ${MIN_INVESTMENT_UNLOCK.toLocaleString()}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
        >
          Tutup
        </button>
      </div>

      <div className="flex-1 overflow-y-auto drawer-scroll p-4 space-y-4">
        {!unlocked ? (
          <div
            data-testid="investment-locked-panel"
            className="p-5 rounded-2xl bg-slate-900 border border-amber-500/40 space-y-4"
          >
            <div className="flex items-start gap-3">
              <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5 text-amber-400" />
              </div>
              <div className="space-y-1">
                <div className="font-display font-bold text-lg text-white">
                  Akses Investasi Saham Terkunci
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Pasar saham institusional dan brankas lindung nilai (hedging) khusus investasi memerlukan modal kas perusahaan minimal{' '}
                  <strong className="text-amber-300 font-mono">${MIN_INVESTMENT_UNLOCK.toLocaleString()}</strong>.
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-400">Progres Kas Perusahaan</span>
                <span className="text-amber-300 font-bold tabular-nums">
                  ${Math.round(company.cashBalance).toLocaleString()} / ${MIN_INVESTMENT_UNLOCK.toLocaleString()} ({progressPct}%)
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-slate-950 overflow-hidden border border-slate-800">
                <div
                  className="h-full bg-amber-500 transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs text-slate-400">
              {INVESTMENT_INSTRUMENTS.slice(0, 4).map((inst) => (
                <div key={inst.id} className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                  <div className="flex items-center justify-between font-bold text-slate-200">
                    <span>{inst.ticker}</span>
                    <span className="text-amber-400">WIB Market</span>
                  </div>
                  <div className="mt-0.5 text-[11px]">{inst.name}</div>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={onGoToTrading}
              className="w-full min-h-[46px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-2"
            >
              <span>Kembangkan Modal via Trading Forex</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Portfolio Summary */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] text-slate-400">Nilai Portofolio Saham</div>
                <div className="font-mono font-bold text-base text-emerald-400 tabular-nums">
                  ${currentVal.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] text-slate-400">Kas Tersedia</div>
                <div className="font-mono font-bold text-base text-white tabular-nums">
                  ${Math.round(company.cashBalance).toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 col-span-2 sm:col-span-1">
                <div className="text-[11px] text-slate-400">Kepemilikan Aset</div>
                <div className="font-mono font-bold text-base text-amber-300 tabular-nums">
                  {company.investments.length} Portofolio
                </div>
              </div>
            </div>

            {/* Instrument Picker */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-300">Pilih Saham / Lindung Nilai (Sesuai Waktu Indonesia)</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {INVESTMENT_INSTRUMENTS.map((inst) => {
                  const price = assetPrices[inst.id] ?? inst.basePrice;
                  const active = inst.id === selectedId;
                  return (
                    <button
                      key={inst.id}
                      type="button"
                      onClick={() => setSelectedId(inst.id)}
                      className={`p-3 rounded-xl border text-left transition-colors ${
                        active
                          ? 'bg-emerald-950/50 border-emerald-400'
                          : 'bg-slate-900 border-slate-800 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-xs text-white">
                          {inst.ticker} · {inst.kind}
                        </span>
                        <span className="font-mono text-xs font-bold text-amber-300 tabular-nums">
                          ${price.toLocaleString()}
                        </span>
                      </div>
                      <div className="text-xs font-semibold text-slate-200 mt-0.5">{inst.name}</div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {inst.sector} · Deviden ~{inst.annualYieldPct}%/thn
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Allocation Box */}
            <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white">{selectedInst.name}</span>
                <span className="text-slate-400">Min. Masuk ${minEntryNeeded.toLocaleString()}</span>
              </div>
              <p className="text-[11px] text-slate-400">{selectedInst.description}</p>
              <div className="flex flex-wrap gap-2">
                <input
                  type="number"
                  min={minEntryNeeded}
                  max={company.cashBalance}
                  step={1000}
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  aria-label="Nominal Investasi USD"
                  className="flex-1 min-w-[140px] min-h-[44px] px-3 rounded-xl bg-slate-950 border border-slate-700 font-mono text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() => setAmountInput(String(Math.floor(company.cashBalance)))}
                  className="min-h-[44px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                >
                  Maks
                </button>
                <button
                  type="button"
                  onClick={() => onInvest(selectedInst.id, Number(amountInput) || 0)}
                  className="min-h-[44px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-xs flex items-center gap-1.5"
                >
                  <TrendingUp className="w-4 h-4" /> Beli Saham (Investasi)
                </button>
              </div>
            </div>

            {/* Holdings List */}
            {company.investments.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-semibold text-slate-300">Portofolio Saham &amp; Hedging Anda</div>
                {company.investments.map((h) => {
                  const nowPrice = assetPrices[h.instrumentId] ?? h.entryPrice;
                  const marketVal = h.units * nowPrice;
                  const pnl = marketVal - h.investedUsd;
                  return (
                    <div
                      key={h.id}
                      className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-bold text-white">
                          {h.ticker} · {h.kind}
                        </div>
                        <div className="text-[11px] text-slate-400 tabular-nums">
                          Modal ${h.investedUsd.toLocaleString()} · Nilai ${marketVal.toFixed(0)} (
                          <span className={pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'}>
                            {pnl >= 0 ? '+' : '-'}${Math.abs(pnl).toFixed(0)}
                          </span>
                          )
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onLiquidate(h.id)}
                        className="min-h-[38px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white shrink-0"
                      >
                        Cairkan
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
