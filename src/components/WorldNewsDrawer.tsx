import { useState } from 'react';
import {
  Globe2,
  Newspaper,
  Ship,
  Plane,
  ShieldAlert,
  Waves,
  Landmark,
  Crosshair,
  TrendingUp,
  Calendar,
  Clock,
  BarChart3,
  Zap,
  Activity,
} from 'lucide-react';
import {
  type EconomicEvent,
  type GlobalEventCategory,
  type PairCategory,
  type PairSymbol,
} from '../game/forexEngine';
import {
  WORLD_COUNTRIES,
  GLOBAL_NEWS_TEMPLATES,
  type CountryNode,
  type EconomicCalendarItem,
} from '../game/worldData';

interface WorldNewsDrawerProps {
  mode: 'news' | 'world';
  onClose: () => void;
  activeEvents: EconomicEvent[];
  newsHistory: EconomicEvent[];
  calendarItems: EconomicCalendarItem[];
  newsSubTab: 'news' | 'calendar';
  onChangeNewsSubTab: (tab: 'news' | 'calendar') => void;
  onTriggerCalendarRelease: (id: string) => void;
  onViewDxy: () => void;
  selectedCountryCode: string | null;
  onSelectCountry: (country: CountryNode) => void;
  onFocusLocation: (lat: number, lon: number, countryCode?: string) => void;
  onTriggerScenario: (category: GlobalEventCategory, templateIdKey?: string) => void;
  onTradePair: (pair: PairSymbol) => void;
}

const IMPACT_CATEGORIES: Array<{ key: PairCategory; label: string; colorCls: string }> = [
  { key: 'COMMODITY', label: 'KOMODITAS', colorCls: 'text-amber-300 border-amber-500/35 bg-amber-950/35' },
  { key: 'MAJOR', label: 'MAJOR', colorCls: 'text-sky-300 border-sky-500/35 bg-sky-950/35' },
  { key: 'MINOR', label: 'MINOR', colorCls: 'text-indigo-300 border-indigo-500/35 bg-indigo-950/35' },
  { key: 'EXOTIC', label: 'EXOTIC', colorCls: 'text-emerald-300 border-emerald-500/35 bg-emerald-950/35' },
];

function getCategoryStyle(cat: GlobalEventCategory): { label: string; cls: string } {
  switch (cat) {
    case 'EKONOMI':
      return { label: 'DATA EKONOMI', cls: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40' };
    case 'PERANG':
      return { label: 'PERANG & MILITER', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/40' };
    case 'TSUNAMI':
      return { label: 'TSUNAMI & BENCANA', cls: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40' };
    case 'EKSPOR_IMPOR':
      return { label: 'EKSPOR / IMPOR', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40' };
    case 'PENERBANGAN':
      return { label: 'PENERBANGAN', cls: 'bg-sky-500/20 text-sky-300 border-sky-500/40' };
    case 'BANK_SENTRAL':
      return { label: 'BANK SENTRAL', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/40' };
  }
}

export function WorldNewsDrawer({
  mode,
  onClose,
  activeEvents,
  newsHistory,
  calendarItems,
  newsSubTab,
  onChangeNewsSubTab,
  onTriggerCalendarRelease,
  onViewDxy,
  selectedCountryCode,
  onSelectCountry,
  onFocusLocation,
  onTriggerScenario,
  onTradePair,
}: WorldNewsDrawerProps) {
  const [categoryFilter, setCategoryFilter] = useState<GlobalEventCategory | 'ALL'>('ALL');
  const [calendarFilter, setCalendarFilter] = useState<'ALL' | 'HIGH' | 'USD' | 'MAJORS' | 'ASIA_OIL'>('ALL');

  if (mode === 'news') {
    const combinedFeed = [
      ...activeEvents,
      ...newsHistory.filter((h) => !activeEvents.some((a) => a.id === h.id)),
    ];
    const filteredFeed =
      categoryFilter === 'ALL'
        ? combinedFeed
        : combinedFeed.filter((item) => item.category === categoryFilter);

    const upcomingCount = calendarItems.filter((c) => c.status === 'UPCOMING').length;
    const filteredCalendar = calendarItems.filter((item) => {
      if (calendarFilter === 'HIGH') return item.impact === 'HIGH';
      if (calendarFilter === 'USD') return item.currency === 'USD';
      if (calendarFilter === 'MAJORS') return item.currency === 'EUR' || item.currency === 'GBP' || item.currency === 'JPY';
      if (calendarFilter === 'ASIA_OIL') return item.currency === 'IDR' || item.currency === 'CNY' || item.currency === 'OIL';
      return true;
    });

    return (
      <div className="flex flex-col h-full max-h-[56vh] sm:max-h-[65vh]">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
          <div className="flex items-center gap-2 min-w-0">
            {newsSubTab === 'calendar' ? (
              <Calendar className="w-5 h-5 text-sky-400 shrink-0" />
            ) : (
              <Newspaper className="w-5 h-5 text-amber-400 shrink-0" />
            )}
            <div className="min-w-0">
              <h2 className="font-display font-bold text-base truncate">
                {newsSubTab === 'calendar' ? 'Kalender Ekonomi Global' : 'Berita Ekonomi & Geopolitik'}
              </h2>
              <p className="text-xs text-slate-400 truncate">
                {newsSubTab === 'calendar'
                  ? `Jadwal rilis NFP, CPI, Suku Bunga & PMI · Sinkron DXY & Semua Pair`
                  : `Rilis sinkron ke DXY, Komoditas, Major, Minor & Exotic (${GLOBAL_NEWS_TEMPLATES.length} skenario)`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-3 rounded-lg bg-slate-800 text-xs font-semibold text-slate-200 shrink-0"
          >
            Tutup
          </button>
        </div>

        {/* Sub-tab Switcher: Berita Dunia & Ekonomi vs Kalender Ekonomi */}
        <div className="px-4 pt-2.5 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onChangeNewsSubTab('news')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
              newsSubTab === 'news'
                ? 'bg-amber-500 text-slate-950'
                : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
            }`}
          >
            <Newspaper className="w-3.5 h-3.5" /> Berita Ekonomi &amp; Dunia
          </button>
          <button
            type="button"
            onClick={() => onChangeNewsSubTab('calendar')}
            className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
              newsSubTab === 'calendar'
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" /> Kalender Ekonomi ({upcomingCount})
          </button>
        </div>

        <div className="flex-1 overflow-y-auto drawer-scroll p-4 space-y-3.5">
          {newsSubTab === 'calendar' ? (
            <>
              {/* Calendar Filter + DXY Shortcut */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 min-w-0 flex-1">
                  {(
                    [
                      ['ALL', 'Semua Jadwal'],
                      ['HIGH', 'High Impact'],
                      ['USD', 'USD / DXY'],
                      ['MAJORS', 'EUR/GBP/JPY'],
                      ['ASIA_OIL', 'IDR/CNY/Oil'],
                    ] as const
                  ).map(([val, lbl]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setCalendarFilter(val)}
                      className={`min-h-[32px] px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                        calendarFilter === val
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
                      }`}
                    >
                      {lbl}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={onViewDxy}
                  className="min-h-[32px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-sky-500/40 text-xs font-mono font-bold text-sky-300 flex items-center gap-1 shrink-0"
                >
                  <BarChart3 className="w-3.5 h-3.5" /> Pantau DXY
                </button>
              </div>

              <div className="space-y-2.5">
                {filteredCalendar.map((item) => {
                  const isReleased = item.status === 'RELEASED';
                  const isBeat = item.surprise === 'BEAT';
                  return (
                    <div
                      key={item.id}
                      data-testid={`calendar-item-${item.id}`}
                      className={`p-3.5 rounded-xl border space-y-2.5 ${
                        isReleased
                          ? isBeat
                            ? 'bg-emerald-950/20 border-emerald-500/45'
                            : 'bg-rose-950/20 border-rose-500/45'
                          : 'bg-slate-900/90 border-slate-800'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[10px] font-bold text-white">
                            {item.currency}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                              item.impact === 'HIGH'
                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                : 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            }`}
                          >
                            {item.impact}
                          </span>
                          <span className="text-[11px] text-slate-400 truncate">{item.countryName}</span>
                        </div>

                        <div className="flex items-center gap-1.5 font-mono text-[11px] shrink-0">
                          {isReleased ? (
                            <span
                              className={`px-2 py-0.5 rounded font-bold ${
                                isBeat
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                                  : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                              }`}
                            >
                              DIRILIS · {item.surprise}
                            </span>
                          ) : (
                            <span className="text-sky-300 flex items-center gap-1 font-semibold">
                              <Clock className="w-3 h-3" /> Menunggu Rilis
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="font-display font-bold text-sm text-white">{item.title}</h3>
                        <span className="text-[10px] font-mono text-slate-400">
                          Berdampak ke DXY &amp; 13 Grafik
                        </span>
                      </div>

                      {/* Previous / Forecast / Actual Strip */}
                      <div className="grid grid-cols-3 gap-2 text-center font-mono">
                        <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                          <div className="text-[10px] text-slate-400">Prev</div>
                          <div className="text-xs font-bold text-slate-200 tabular-nums">{item.previous}</div>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                          <div className="text-[10px] text-slate-400">Forecast</div>
                          <div className="text-xs font-bold text-amber-300 tabular-nums">{item.forecast}</div>
                        </div>
                        <div className="p-2 rounded-lg bg-slate-950/80 border border-slate-800">
                          <div className="text-[10px] text-slate-400">Actual</div>
                          <div
                            className={`text-xs font-bold tabular-nums ${
                              item.actual
                                ? isBeat
                                  ? 'text-emerald-400'
                                  : 'text-rose-400'
                                : 'text-slate-500'
                            }`}
                          >
                            {item.actual ?? '--'}
                          </div>
                        </div>
                      </div>

                      {isReleased && (
                        <p className="text-xs text-slate-300 leading-relaxed">
                          {isBeat ? item.beatSummary : item.missSummary}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onTriggerCalendarRelease(item.id)}
                          className="min-h-[34px] px-3 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold flex items-center gap-1.5"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>{isReleased ? 'Rilis Ulang' : 'Rilis Sekarang'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onTradePair(item.primaryPair)}
                          className="min-h-[34px] px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-xs font-bold text-emerald-300 flex items-center gap-1"
                        >
                          <TrendingUp className="w-3.5 h-3.5" /> Trade {item.primaryPair}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              {/* 1-by-1 News Cadence Status + Interactive Scenario Simulator */}
              <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Berita Satu-per-Satu · Jadwal Rilis Acak
                  </div>
                  <span
                    data-testid="news-cooldown-badge"
                    className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 font-mono text-[11px] font-bold text-amber-300"
                  >
                    RILIS MENDADAK
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onTriggerScenario('EKONOMI', 'eu_industrial_boom')}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-sky-950/70 hover:bg-sky-900/80 border border-sky-500/50 text-xs font-bold text-sky-200 flex items-center justify-center gap-1.5"
                  >
                    <BarChart3 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                    <span>Uni Eropa: Industri Jerman &amp; PMI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerScenario('BANK_SENTRAL', 'china_pboc_gold_reserve')}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-amber-950/70 hover:bg-amber-900/80 border border-amber-500/50 text-xs font-bold text-amber-200 flex items-center justify-center gap-1.5"
                  >
                    <Landmark className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>Tiongkok: PBOC Borong 220t Emas</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerScenario('PERANG', 'war_gold_skyrocket')}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-indigo-950/70 hover:bg-indigo-900/80 border border-indigo-500/50 text-xs font-bold text-indigo-200 flex items-center justify-center gap-1.5"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
                    <span>Pasifik: Blokade Selat Taiwan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerScenario('PERANG', 'war_oil_skyrocket_gold_crash')}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/80 border border-rose-500/50 text-xs font-bold text-rose-200 flex items-center justify-center gap-1.5"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                    <span>Teluk: Serangan Kilang &amp; Cadangan</span>
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => onTriggerScenario('EKONOMI')}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-indigo-950/70 hover:bg-indigo-900/80 border border-indigo-700/60 text-xs font-semibold text-indigo-200 flex items-center justify-center gap-1.5"
                  >
                    <BarChart3 className="w-3.5 h-3.5 shrink-0" />
                    <span>Ekonomi</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerScenario('PERANG')}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-rose-950/70 hover:bg-rose-900/80 border border-rose-700/60 text-xs font-semibold text-rose-200 flex items-center justify-center gap-1.5"
                  >
                    <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                    <span>Perang Acak</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerScenario('TSUNAMI')}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-cyan-950/70 hover:bg-cyan-900/80 border border-cyan-700/60 text-xs font-semibold text-cyan-200 flex items-center justify-center gap-1.5"
                  >
                    <Waves className="w-3.5 h-3.5 shrink-0" />
                    <span>Tsunami</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerScenario('EKSPOR_IMPOR')}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-emerald-950/70 hover:bg-emerald-900/80 border border-emerald-700/60 text-xs font-semibold text-emerald-200 flex items-center justify-center gap-1.5"
                  >
                    <Ship className="w-3.5 h-3.5 shrink-0" />
                    <span>Ekspor/Impor</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerScenario('PENERBANGAN')}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-sky-950/70 hover:bg-sky-900/80 border border-sky-700/60 text-xs font-semibold text-sky-200 flex items-center justify-center gap-1.5"
                  >
                    <Plane className="w-3.5 h-3.5 shrink-0" />
                    <span>Penerbangan</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onTriggerScenario('BANK_SENTRAL')}
                    className="min-h-[38px] px-2.5 py-1.5 rounded-lg bg-amber-950/70 hover:bg-amber-900/80 border border-amber-700/60 text-xs font-semibold text-amber-200 flex items-center justify-center gap-1.5"
                  >
                    <Landmark className="w-3.5 h-3.5 shrink-0" />
                    <span>Bank Sentral</span>
                  </button>
                </div>
              </div>

              {/* Category Filter Chips */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                {(
                  [
                    ['ALL', 'Semua Berita'],
                    ['EKONOMI', 'Ekonomi Makro'],
                    ['PERANG', 'Perang & Rudal'],
                    ['TSUNAMI', 'Tsunami'],
                    ['EKSPOR_IMPOR', 'Ekspor/Impor'],
                    ['PENERBANGAN', 'Penerbangan'],
                    ['BANK_SENTRAL', 'Bank Sentral'],
                  ] as const
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setCategoryFilter(val)}
                    className={`min-h-[34px] px-2.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      categoryFilter === val
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-900 text-slate-300 border border-slate-800 hover:text-white'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>

          {/* Live News Feed */}
          {filteredFeed.length === 0 ? (
            <div className="p-5 rounded-xl bg-slate-900/60 border border-slate-800 text-center space-y-2">
              <p className="text-xs text-slate-400">
                Belum ada berita di kategori ini. Klik tombol skenario di atas untuk memicu berita real-time.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredFeed.map((item) => {
                const isActive = activeEvents.some((a) => a.id === item.id);
                const catStyle = getCategoryStyle(item.category);
                return (
                  <div
                    key={item.id}
                    className={`p-3.5 rounded-xl border space-y-2.5 ${
                      isActive
                        ? 'bg-slate-900 border-amber-500/60'
                        : 'bg-slate-900/65 border-slate-800 opacity-85'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded border text-[10px] font-bold ${catStyle.cls}`}>
                          {catStyle.label}
                        </span>
                        <span className="text-[11px] font-semibold text-slate-300">{item.countryName}</span>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400">
                        {isActive ? 'Sedang Berdampak' : 'Arsip Berita'}
                      </span>
                    </div>

                    <h3 className="font-display font-bold text-sm text-white leading-snug">{item.title}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{item.summary}</p>

                    {/* Synchronized Multi-Asset Pair Impact Matrix (Event-only, zero directional spoilers) */}
                    {item.pairImpacts && item.pairImpacts.length > 0 && (
                      <div className="p-2.5 rounded-xl bg-slate-950/90 border border-slate-800 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          <span>Dampak Lintas Semua Grafik ({item.pairImpacts.length} Pair + DXY)</span>
                          <span className="text-amber-300 font-mono">Volatilitas {item.volatilityMult}x</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {IMPACT_CATEGORIES.map((catMeta) => {
                            const itemsInCat = item.pairImpacts.filter((pi) => pi.category === catMeta.key);
                            if (itemsInCat.length === 0) return null;
                            return (
                              <div key={catMeta.key} className={`p-2 rounded-lg border space-y-1.5 ${catMeta.colorCls}`}>
                                <div className="text-[10px] font-bold tracking-wider">{catMeta.label}</div>
                                <div className="flex flex-wrap gap-1">
                                  {itemsInCat.map((imp) => (
                                    <button
                                      key={imp.pair}
                                      type="button"
                                      onClick={() => onTradePair(imp.pair)}
                                      title={imp.reason}
                                      className="px-2 py-1 rounded bg-slate-950/80 hover:bg-slate-900 border border-slate-800 hover:border-amber-400/50 font-mono text-[10px] font-bold text-slate-100 flex items-center gap-1 transition-colors"
                                    >
                                      <Activity className="w-3 h-3 text-amber-400 shrink-0" />
                                      <span>{imp.pair}</span>
                                    </button>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onFocusLocation(item.lat, item.lon, item.countryCode)}
                        className="min-h-[36px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-sky-300 flex items-center gap-1.5"
                      >
                        <Crosshair className="w-3.5 h-3.5" /> Fokus Peta 3D
                      </button>
                      <button
                        type="button"
                        onClick={() => onTradePair(item.affectedPair)}
                        className="min-h-[36px] px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-xs font-bold text-slate-950 flex items-center gap-1.5"
                      >
                        <BarChart3 className="w-3.5 h-3.5" /> Amati Grafik ({item.affectedPair})
                      </button>
                      <button
                        type="button"
                        onClick={onViewDxy}
                        className="min-h-[36px] px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-sky-500/40 text-xs font-semibold text-sky-300 flex items-center gap-1.5"
                      >
                        <BarChart3 className="w-3.5 h-3.5" /> Pantau DXY
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
            </>
          )}
        </div>
      </div>
    );
  }

  // mode === 'world': Countries & Global Fleet Telemetry
  return (
    <div className="flex flex-col h-full max-h-[56vh] sm:max-h-[65vh]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <Globe2 className="w-5 h-5 text-sky-400" />
          <div>
            <h2 className="font-display font-bold text-base">Peta Negara &amp; Armada Dunia</h2>
            <p className="text-xs text-slate-400">
              {WORLD_COUNTRIES.length} Negara Ekonomi, 14 Kapal Kargo/Tanker, 10 Pesawat &amp; Armada Tempur
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] px-3 rounded-lg bg-slate-800 text-xs font-semibold text-slate-200"
        >
          Tutup
        </button>
      </div>

      <div className="flex-1 overflow-y-auto drawer-scroll p-4 space-y-3">
        <>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-slate-400 flex items-center gap-1">
                  <Ship className="w-3.5 h-3.5 text-emerald-400" /> Kapal &amp; Tanker
                </div>
                <div className="font-mono font-bold text-sm text-white mt-0.5">14 Ekspor/Impor</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-slate-400 flex items-center gap-1">
                  <Plane className="w-3.5 h-3.5 text-sky-400" /> Penerbangan
                </div>
                <div className="font-mono font-bold text-sm text-white mt-0.5">10 Pesawat Sipil</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-slate-400 flex items-center gap-1">
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-400" /> Armada Tempur
                </div>
                <div className="font-mono font-bold text-sm text-white mt-0.5">2 Induk · 5 Perang · 6 Jet</div>
              </div>
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-slate-400 flex items-center gap-1">
                  <Landmark className="w-3.5 h-3.5 text-amber-400" /> Status Dunia
                </div>
                <div className="font-mono font-bold text-sm text-amber-300 mt-0.5">
                  {activeEvents.length > 0 ? activeEvents[0].category.replace('_', '/') : 'Normal Stabil'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {WORLD_COUNTRIES.map((c) => {
                const isSel = selectedCountryCode === c.code;
                const countryEv = activeEvents.find((e) => e.countryCode === c.code);
                return (
                  <div
                    key={c.code}
                    className={`p-3 rounded-xl border space-y-2 ${
                      isSel
                        ? 'bg-slate-900 border-sky-400/70'
                        : 'bg-slate-900/75 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="font-display font-bold text-sm text-white flex items-center gap-1.5">
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: c.baseColor }}
                          />
                          <span>{c.name}</span>
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {c.region} · Mata Uang <span className="font-mono text-slate-200">{c.currency}</span>
                        </div>
                      </div>
                      {countryEv ? (
                        <span className="px-2 py-0.5 rounded bg-rose-500/20 border border-rose-500/40 text-[10px] font-bold text-rose-300">
                          {countryEv.category}
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/30 text-[10px] font-semibold text-emerald-300">
                          AKTIF
                        </span>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-300 space-y-0.5">
                      <div>
                        <span className="text-emerald-400 font-semibold">Ekspor:</span> {c.mainExports}
                      </div>
                      <div>
                        <span className="text-sky-400 font-semibold">Impor:</span> {c.mainImports}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 pt-0.5">
                      <button
                        type="button"
                        onClick={() => onSelectCountry(c)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-sky-300 flex items-center gap-1"
                      >
                        <Crosshair className="w-3.5 h-3.5" /> Putar Globe
                      </button>
                      <button
                        type="button"
                        onClick={() => onTradePair(c.linkedPair)}
                        className="min-h-[34px] px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-300"
                      >
                        Trade {c.linkedPair}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
        </>
      </div>
    </div>
  );
}
