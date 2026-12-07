import { useState, useEffect } from 'react';
import { Users, Eye, Trophy, ArrowLeft, ShieldCheck, Crown } from 'lucide-react';
import {
  BUILDING_OPTIONS,
  CHARACTER_OPTIONS,
  type PublicCompanyPortfolio,
} from '../game/companyEngine';

interface PublicPortfolioDrawerProps {
  myCompanyId: string;
  worldCompanies: PublicCompanyPortfolio[];
  wsConnected: boolean;
  onRefreshDirectory: () => void;
  onRewardBonus: (amountUsd: number) => void;
  onClose: () => void;
}

export function PublicPortfolioDrawer({
  myCompanyId,
  worldCompanies,
  wsConnected,
  onRefreshDirectory,
  onClose,
}: PublicPortfolioDrawerProps) {
  const [subTab, setSubTab] = useState<'leaderboard' | 'directory'>('leaderboard');
  const [inspectedId, setInspectedId] = useState<string | null>(null);
  const [wibTime, setWibTime] = useState<string>('');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      // WIB = UTC+7
      const wib = new Date(now.getTime() + (7 - now.getTimezoneOffset() / 60) * 3600000);
      setWibTime(
        wib.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' WIB'
      );
    };
    updateClock();
    const t = setInterval(updateClock, 1000);
    return () => clearInterval(t);
  }, []);

  const sorted = [...worldCompanies].sort((a, b) => b.netWorth - a.netWorth);
  const inspected = worldCompanies.find((c) => c.id === inspectedId) ?? null;

  return (
    <div className="flex flex-col h-full max-h-[84vh] text-slate-100">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 shrink-0">
        <div className="flex items-center gap-2.5">
          <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
          <div>
            <h2 className="font-display font-bold text-base leading-tight">
              Ranking Perusahaan Terbesar &amp; Mabar Global
            </h2>
            <p className="text-xs text-slate-400">
              {wsConnected ? 'Live Auto-Mabar Server' : 'Menyambungkan...'} · Waktu Bursa: {wibTime || '00:00:00 WIB'}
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

      {/* Mode navigation tabs */}
      <div className="px-4 py-2 border-b border-slate-800 flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            setInspectedId(null);
            setSubTab('leaderboard');
            onRefreshDirectory();
          }}
          className={`min-h-[36px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
            subTab === 'leaderboard'
              ? 'bg-amber-500 text-slate-950'
              : 'bg-slate-900 text-slate-300 border border-slate-700'
          }`}
        >
          <Crown className="w-3.5 h-3.5" /> Peringkat Utama
        </button>
        <button
          type="button"
          onClick={() => {
            setInspectedId(null);
            setSubTab('directory');
            onRefreshDirectory();
          }}
          className={`min-h-[36px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
            subTab === 'directory'
              ? 'bg-sky-500 text-slate-950'
              : 'bg-slate-900 text-slate-300 border border-slate-700'
          }`}
        >
          <Users className="w-3.5 h-3.5" /> Direktori &amp; Aset Pemain ({worldCompanies.length})
        </button>
      </div>

      <div className="flex-1 overflow-y-auto drawer-scroll p-4 space-y-3">
        {inspected ? (
          <div data-testid="public-portfolio-detail" className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setInspectedId(null)}
                className="min-h-[38px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Kembali
              </button>
              <span className="text-xs font-mono text-slate-400">
                {inspected.isOnline ? 'Aktif Online' : 'Offline'}
              </span>
            </div>

            <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display font-bold text-lg text-white">
                    {inspected.companyFullName}
                  </h3>
                  <div className="text-xs text-slate-400">
                    CEO: {inspected.ownerFullName} ·{' '}
                    {CHARACTER_OPTIONS.find((c) => c.id === inspected.characterStyle)?.name}
                  </div>
                </div>
                <div className="text-right font-mono tabular-nums">
                  <div className="text-base font-bold text-amber-300">
                    ${Math.round(inspected.netWorth).toLocaleString()}
                  </div>
                  <div className={`text-xs font-semibold ${inspected.roiPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    ROI {inspected.roiPct >= 0 ? '+' : ''}
                    {inspected.roiPct.toFixed(1)}%
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-slate-400">Kas Perusahaan</div>
                  <div className="font-mono font-bold text-white tabular-nums">
                    ${Math.round(inspected.cashBalance).toLocaleString()}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-slate-400">Trading Meja</div>
                  <div className="font-mono font-bold text-emerald-400 tabular-nums">
                    ${Math.round(inspected.tradingBalance).toLocaleString()}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-slate-400">Nilai Investasi</div>
                  <div className="font-mono font-bold text-sky-400 tabular-nums">
                    ${Math.round(inspected.investmentValue).toLocaleString()}
                  </div>
                </div>
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="text-slate-400">Hutang Investor</div>
                  <div className="font-mono font-bold text-rose-400 tabular-nums">
                    -${Math.round(inspected.investorDebt).toLocaleString()}
                  </div>
                </div>
              </div>

              {inspected.investments.length > 0 && (
                <div className="space-y-1.5 pt-2">
                  <div className="text-xs font-semibold text-slate-300">Portofolio Saham &amp; Hedging</div>
                  {inspected.investments.map((inv) => (
                    <div
                      key={inv.id}
                      className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs font-mono"
                    >
                      <span className="text-white font-bold">{inv.ticker} ({inv.kind})</span>
                      <span className="text-amber-300">${inv.investedUsd.toLocaleString()}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : subTab === 'leaderboard' ? (
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-300 px-1">
              Top Perusahaan Terbesar Berdasarkan Kekayaan Bersih (Net Worth)
            </div>
            {sorted.map((comp, idx) => {
              const isMe = comp.id === myCompanyId;
              const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
              return (
                <div
                  key={comp.id}
                  className={`p-3 rounded-2xl border flex items-center justify-between gap-3 transition-colors ${
                    isMe
                      ? 'bg-amber-950/40 border-amber-500/60'
                      : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 text-center font-display font-bold text-sm text-amber-400 shrink-0">
                      {medal}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-display font-bold text-sm text-white truncate">
                          {comp.companyFullName}
                        </span>
                        {isMe && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-bold text-[9px]">
                            ANDA
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        CEO: {comp.ownerFullName}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-sm font-bold text-amber-300">
                        ${Math.round(comp.netWorth).toLocaleString()}
                      </div>
                      <div className={`text-[11px] ${comp.roiPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {comp.roiPct >= 0 ? '+' : ''}
                        {comp.roiPct.toFixed(1)}%
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setInspectedId(comp.id)}
                      className="min-h-[36px] px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200"
                    >
                      Detail
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-slate-300 px-1">
              Direktori Perusahaan &amp; Trader Terhubung
            </div>
            {worldCompanies.map((comp) => {
              const isMe = comp.id === myCompanyId;
              return (
                <div
                  key={comp.id}
                  className="p-3 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-display font-bold text-sm text-white truncate">
                        {comp.companyFullName}
                      </span>
                      {isMe && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-bold text-[9px]">
                          ANDA
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 truncate">
                      CEO: {comp.ownerFullName} · Kas ${Math.round(comp.cashBalance).toLocaleString()}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedId(comp.id)}
                    className="min-h-[36px] px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold shrink-0 flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> Portofolio
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
