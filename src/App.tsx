import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  TrendingUp,
  Lock,
  ShieldCheck,
  Newspaper,
  Users,
  Landmark,
  Building2,
  Globe2,
  BarChart3,
  Volume2,
  VolumeX,
  Pause,
  Play,
  AlertTriangle,
  MapPin,
} from 'lucide-react';
import {
  PAIR_SPECS,
  PAIR_LIST,
  INITIAL_QUESTS,
  type PairSymbol,
  type ChartSymbol,
  type PairCategory,
  type TradeSide,
  type Candle,
  type Position,
  type ClosedTrade,
  type EconomicEvent,
  type GlobalEventCategory,
  type Quest,
  getBidAsk,
  calculatePositionPnl,
  calculateRequiredMargin,
  calculateAccountMetrics,
  calculateDxyFromPrices,
  generateInitialDxyCandles,
  checkPositionTriggers,
  generateInitialCandles,
  stepRealisticMarketTick,
  computeMarketModifiers,
  applyImmediateEventShock,
  applyPhaseBreakoutShock,
  pickRandomVolatilityPattern,
  getEventProgress,
  roundPrice,
} from './game/forexEngine';
import {
  GLOBAL_NEWS_TEMPLATES,
  WORLD_COUNTRIES,
  createInitialEconomicCalendar,
  pickRandomNewsIntervalSec,
  resolveCalendarEventRelease,
  type CountryNode,
  type EconomicCalendarItem,
} from './game/worldData';
import {
  STARTING_CASH,
  createNewCompany,
  createInitialInvestmentPrices,
  stepInvestmentPrices,
  allocateTradingCapital,
  withdrawTradingCapital,
  allocateInvestment,
  liquidateInvestment,
  evaluateCompanyBankruptcy,
  takeInvestorLoan,
  repayInvestorDebt,
  canUnlockInvestment,
  computeInvestmentPortfolioValue,
  computeCompanyNetWorth,
  formatCompanyFullName,
  type CompanyState,
  type PublicCompanyPortfolio,
} from './game/companyEngine';
import { soundEngine } from './game/soundEngine';
import { CompanyHQ3D } from './components/CompanyHQ3D';
import { ForexWorld3D } from './components/ForexWorld3D';
import { GoogleSatelliteMap } from './components/GoogleSatelliteMap';
import { WorldNewsDrawer } from './components/WorldNewsDrawer';
import { TradeTerminalDrawer } from './components/TradeTerminalDrawer';
import { OnboardingFlow, type OnboardingDraft } from './components/OnboardingFlow';
import { InvestmentDrawer } from './components/InvestmentDrawer';
import { PublicPortfolioDrawer } from './components/PublicPortfolioDrawer';
import { TradingAllocationModal, BankruptcyLoanModal } from './components/FinanceModals';

type GameState = 'onboarding' | 'playing' | 'paused';
type ViewMode = 'hq' | '3d' | 'gmaps';
type DrawerTab = 'trade' | 'invest' | 'mabar' | 'news' | null;

const STORAGE_KEY = 'fx_empire_company_v2';

const DEFAULT_DRAFT: OnboardingDraft = {
  ownerFullName: '',
  companyBaseName: '',
  companySuffix: 'Capital',
  characterStyle: 'exec_suit',
  buildingStyle: 'glass_tower',
};

function buildInitialCandleMap(): Record<PairSymbol, Candle[]> {
  const map = {} as Record<PairSymbol, Candle[]>;
  PAIR_LIST.forEach((sym, idx) => {
    map[sym] = generateInitialCandles(PAIR_SPECS[sym], 48, 11 + idx * 13);
  });
  return map;
}

function loadSavedCompany(): CompanyState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CompanyState;
    if (parsed && parsed.id && parsed.companyFullName && typeof parsed.cashBalance === 'number') {
      return parsed;
    }
  } catch {
    // Ignore corrupt local state
  }
  return null;
}

export default function App() {
  const initialAutostart = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('autostart') === '1';
  }, []);

  const [company, setCompany] = useState<CompanyState | null>(() => {
    const saved = loadSavedCompany();
    if (saved) return saved;
    if (initialAutostart) {
      return createNewCompany({
        ownerFullName: 'Alvaro Pratama',
        companyBaseName: 'Nusantara',
        companySuffix: 'Capital',
        characterStyle: 'exec_suit',
        buildingStyle: 'glass_tower',
      });
    }
    return null;
  });

  const [onboardingDraft, setOnboardingDraft] = useState<OnboardingDraft>(DEFAULT_DRAFT);
  const [gameState, setGameState] = useState<GameState>(() =>
    company ? 'playing' : 'onboarding'
  );
  const [viewMode, setViewMode] = useState<ViewMode>('hq');
  const [activeDrawer, setActiveDrawer] = useState<DrawerTab>(null);
  const [showAllocModal, setShowAllocModal] = useState(false);
  const [showLoanModal, setShowLoanModal] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);
  const [muted, setMuted] = useState(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  // Real-time Multiplayer Global World State
  const wsRef = useRef<WebSocket | null>(null);
  const [wsConnected, setWsConnected] = useState(false);
  const [worldCompanies, setWorldCompanies] = useState<PublicCompanyPortfolio[]>([]);

  // Market & Portfolio State
  const [activePair, setActivePair] = useState<PairSymbol>('EUR/USD');
  const [chartSymbol, setChartSymbol] = useState<ChartSymbol>('EUR/USD');
  const [pairFilter, setPairFilter] = useState<PairCategory | 'ALL' | 'INDEX'>('ALL');
  const [tradeSubTab, setTradeSubTab] = useState<'order' | 'positions' | 'history'>('order');
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false
  );
  const [newsSubTab, setNewsSubTab] = useState<'news' | 'calendar'>('news');
  const [candleMap, setCandleMap] = useState<Record<PairSymbol, Candle[]>>(() => buildInitialCandleMap());
  const [dxyCandles, setDxyCandles] = useState<Candle[]>(() => generateInitialDxyCandles(candleMap));
  const [assetPrices, setAssetPrices] = useState<Record<string, number>>(() => createInitialInvestmentPrices());
  const [calendarItems, setCalendarItems] = useState<EconomicCalendarItem[]>(() => createInitialEconomicCalendar());
  const [positions, setPositions] = useState<Position[]>([]);
  const [closedTrades, setClosedTrades] = useState<ClosedTrade[]>([]);
  const [selectedCountryCode, setSelectedCountryCode] = useState<string | null>('IDN');
  const [focusTarget, setFocusTarget] = useState<{ lat: number; lon: number; nonce: number } | null>(null);
  const [quests, setQuests] = useState<Quest[]>(() => INITIAL_QUESTS.map((q) => ({ ...q })));

  const initialNewsWindowSec = useMemo(() => pickRandomNewsIntervalSec(), []);
  const initialVolatilityPattern = useMemo(() => pickRandomVolatilityPattern(), []);
  const [activeEvents, setActiveEvents] = useState<EconomicEvent[]>(() => {
    const initialTpl = GLOBAL_NEWS_TEMPLATES.find((t) => t.idKey === 'eu_industrial_boom') ?? GLOBAL_NEWS_TEMPLATES[0];
    return [
      {
        ...initialTpl,
        id: 'news_init_1',
        volatilityPattern: initialVolatilityPattern,
        phaseShockTriggered: false,
        durationTicks: initialNewsWindowSec,
        remainingTicks: initialNewsWindowSec,
        timestamp: Date.now(),
      },
    ];
  });
  const [newsHistory, setNewsHistory] = useState<EconomicEvent[]>(() => {
    const initialTpl = GLOBAL_NEWS_TEMPLATES.find((t) => t.idKey === 'eu_industrial_boom') ?? GLOBAL_NEWS_TEMPLATES[0];
    return [
      {
        ...initialTpl,
        id: 'news_init_1',
        volatilityPattern: initialVolatilityPattern,
        phaseShockTriggered: false,
        durationTicks: initialNewsWindowSec,
        remainingTicks: initialNewsWindowSec,
        timestamp: Date.now(),
      },
    ];
  });
  const [pulseTrigger, setPulseTrigger] = useState(0);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Order ticket controls
  const [lots, setLots] = useState<number>(0.1);
  const [leverage, setLeverage] = useState<number>(100);
  const [slPips, setSlPips] = useState<number>(15);
  const [tpPips, setTpPips] = useState<number>(30);
  const [useRiskGuards, setUseRiskGuards] = useState<boolean>(true);

  const subTickCounterRef = useRef(0);
  const nextNewsSecRef = useRef(initialNewsWindowSec);
  const newsCycleIdxRef = useRef(1);
  const momentumRef = useRef<Partial<Record<PairSymbol, number>>>({});
  const activeEventsRef = useRef<EconomicEvent[]>(activeEvents);
  activeEventsRef.current = activeEvents;
  const calendarItemsRef = useRef<EconomicCalendarItem[]>(calendarItems);
  calendarItemsRef.current = calendarItems;

  // Derived prices from latest candles
  const prices = useMemo(() => {
    const map = {} as Record<PairSymbol, number>;
    for (const sym of PAIR_LIST) {
      const arr = candleMap[sym];
      map[sym] = arr[arr.length - 1].close;
    }
    return map;
  }, [candleMap]);
  const prevPricesRef = useRef<Record<PairSymbol, number>>(prices);

  const dxyPrice = useMemo(() => calculateDxyFromPrices(prices), [prices]);
  const maxLeverage = 500;
  const maxLotAllowed = 5.0;

  const tradingBalance = company?.tradingBalance ?? 0;
  const metrics = useMemo(
    () => calculateAccountMetrics(tradingBalance, positions, prices),
    [tradingBalance, positions, prices]
  );

  const activeSpec = PAIR_SPECS[activePair];
  const { bid, ask } = getBidAsk(prices[activePair], activeSpec);

  const investmentValue = useMemo(
    () => computeInvestmentPortfolioValue(company?.investments ?? [], assetPrices),
    [company?.investments, assetPrices]
  );

  const netWorth = useMemo(() => {
    if (!company) return STARTING_CASH;
    return computeCompanyNetWorth(company, metrics.equity, assetPrices);
  }, [company, metrics.equity, assetPrices]);

  // Persist company state locally
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (company) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(company));
    } else {
      window.localStorage.removeItem(STORAGE_KEY);
    }
  }, [company]);

  // Build public portfolio payload for live multiplayer sync
  const buildPublicPortfolio = useCallback(
    (cmp: CompanyState): PublicCompanyPortfolio => {
      const nw = computeCompanyNetWorth(cmp, metrics.equity, assetPrices);
      const roiPct = ((nw - STARTING_CASH) / STARTING_CASH) * 100;
      const winCount = closedTrades.filter((t) => t.pnlUsd > 0).length;
      return {
        id: cmp.id,
        ownerFullName: cmp.ownerFullName,
        companyFullName: cmp.companyFullName,
        characterStyle: cmp.characterStyle,
        buildingStyle: cmp.buildingStyle,
        cashBalance: cmp.cashBalance,
        tradingBalance: cmp.tradingBalance,
        tradingEquity: metrics.equity,
        floatingPnl: metrics.floatingPnl,
        investmentValue,
        netWorth: nw,
        roiPct: Number(roiPct.toFixed(2)),
        investorDebt: cmp.investorDebt,
        isBankrupt: cmp.isBankrupt,
        openPositions: positions,
        recentTrades: closedTrades.slice(0, 12),
        investments: cmp.investments,
        winCount,
        totalTrades: closedTrades.length,
        isOnline: true,
        updatedAt: Date.now(),
      };
    },
    [metrics.equity, metrics.floatingPnl, assetPrices, investmentValue, positions, closedTrades]
  );

  // Global WebSocket connection for real-time Mabar & Public Portfolio sync
  useEffect(() => {
    let closedByCleanup = false;
    let reconnectTimer: number | null = null;

    const connect = () => {
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        ws.send(JSON.stringify({ type: 'list_companies' }));
      };
      ws.onclose = () => {
        setWsConnected(false);
        if (!closedByCleanup) {
          reconnectTimer = window.setTimeout(connect, 2500);
        }
      };
      ws.onmessage = (event) => {
        try {
          const msg = JSON.parse(event.data);
          if (msg.type === 'welcome' && Array.isArray(msg.companies)) {
            setWorldCompanies(msg.companies);
          } else if (msg.type === 'world_companies' && Array.isArray(msg.companies)) {
            setWorldCompanies(msg.companies);
          }
        } catch {
          // Ignore malformed packets
        }
      };
    };

    connect();
    return () => {
      closedByCleanup = true;
      if (reconnectTimer) window.clearTimeout(reconnectTimer);
      wsRef.current?.close();
    };
  }, []);

  // Sync own portfolio to multiplayer server whenever company/trades/investments update
  useEffect(() => {
    if (!company || !wsConnected || wsRef.current?.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(
      JSON.stringify({
        type: 'sync_portfolio',
        portfolio: buildPublicPortfolio(company),
      })
    );
  }, [company, wsConnected, buildPublicPortfolio]);

  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  useEffect(() => {
    const onResize = () => setIsCompactViewport(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const onQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  const handleCompleteOnboarding = useCallback(
    (finalDraft: OnboardingDraft) => {
      const created = createNewCompany(finalDraft);
      setCompany(created);
      setPositions([]);
      setClosedTrades([]);
      setQuests(INITIAL_QUESTS.map((q) => ({ ...q })));
      setViewMode('hq');
      setActiveDrawer(null);
      setShowLoanModal(false);
      setShowAllocModal(false);
      setGameState('playing');
      soundEngine.playUpgrade();
      showToast(`Selamat datang di ${created.companyFullName}! Modal awal $${STARTING_CASH.toLocaleString()}.`);
    },
    [showToast]
  );

  // Check if bankrupt right after trading updates
  const checkAndMarkBankruptcy = useCallback(
    (candidate: CompanyState, openPosCount: number) => {
      const checked = evaluateCompanyBankruptcy(candidate, openPosCount);
      if (checked.isBankrupt && !candidate.isBankrupt) {
        setActiveDrawer(null);
        setShowAllocModal(false);
        setShowLoanModal(true);
        soundEngine.playTradeLoss();
        showToast('Saldo perusahaan habis! Perusahaan dinyatakan bangkrut.');
      }
      return checked;
    },
    [showToast]
  );

  const updateQuestProgress = useCallback(
    (questId: string, newProgress: number, isIncrement = false) => {
      setQuests((prev) =>
        prev.map((q) => {
          if (q.id !== questId || q.completed) return q;
          const nextProg = isIncrement ? q.progress + newProgress : Math.max(q.progress, newProgress);
          const done = nextProg >= q.target;
          if (done) {
            setCompany((c) =>
              c ? { ...c, cashBalance: Number((c.cashBalance + q.rewardUsd).toFixed(2)) } : c
            );
            soundEngine.playUpgrade();
            showToast(`Misi Selesai: ${q.title} (+$${q.rewardUsd} ke Kas)`);
          }
          return { ...q, progress: Math.min(q.target, nextProg), completed: done };
        })
      );
    },
    [showToast]
  );

  const applyShockUpdate = useCallback((ev: EconomicEvent, mode: 'immediate' | 'breakout') => {
    const nowSec = Math.floor(Date.now() / 1000);
    setCandleMap((prevMap) => {
      const nextMap =
        mode === 'breakout'
          ? applyPhaseBreakoutShock(prevMap, ev, nowSec)
          : applyImmediateEventShock(prevMap, ev, nowSec);
      const nextDxy = calculateDxyFromPrices({
        'EUR/USD': nextMap['EUR/USD'][nextMap['EUR/USD'].length - 1].close,
        'USD/JPY': nextMap['USD/JPY'][nextMap['USD/JPY'].length - 1].close,
        'GBP/USD': nextMap['GBP/USD'][nextMap['GBP/USD'].length - 1].close,
        'USD/CHF': nextMap['USD/CHF'][nextMap['USD/CHF'].length - 1].close,
      });
      setDxyCandles((prevDxy) => {
        const arr = [...prevDxy];
        const last = arr[arr.length - 1];
        if (!last) return prevDxy;
        arr.push({
          time: Math.max(last.time + 60, nowSec),
          open: last.close,
          high: Math.max(last.close, nextDxy),
          low: Math.min(last.close, nextDxy),
          close: nextDxy,
          volume: Math.round(360 + Math.abs(nextDxy - last.close) * 440),
        });
        if (arr.length > 64) arr.shift();
        return arr;
      });
      return nextMap;
    });
  }, []);

  const spawnGlobalNews = useCallback(
    (category?: GlobalEventCategory, templateIdKey?: string) => {
      let tpl = templateIdKey
        ? GLOBAL_NEWS_TEMPLATES.find((t) => t.idKey === templateIdKey)
        : undefined;
      if (!tpl) {
        if (category) {
          const pool = GLOBAL_NEWS_TEMPLATES.filter((t) => t.category === category);
          tpl = pool[Math.floor(Math.random() * pool.length)] ?? GLOBAL_NEWS_TEMPLATES[0];
        } else {
          tpl = GLOBAL_NEWS_TEMPLATES[newsCycleIdxRef.current % GLOBAL_NEWS_TEMPLATES.length];
          newsCycleIdxRef.current += 1;
        }
      }
      const nextWindowSec = pickRandomNewsIntervalSec();
      const volatilityPattern = pickRandomVolatilityPattern();
      const newEv: EconomicEvent = {
        ...tpl,
        id: `news_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        volatilityPattern,
        phaseShockTriggered: false,
        durationTicks: nextWindowSec,
        remainingTicks: nextWindowSec,
        timestamp: Date.now(),
      };
      setActiveEvents([newEv]);
      nextNewsSecRef.current = nextWindowSec;
      setNewsHistory((prev) => [newEv, ...prev].slice(0, 16));
      setSelectedCountryCode(newEv.countryCode);
      setFocusTarget((prev) => ({ lat: newEv.lat, lon: newEv.lon, nonce: (prev?.nonce ?? 0) + 1 }));
      applyShockUpdate(newEv, 'immediate');

      if (newEv.category === 'PERANG') {
        soundEngine.playWarAlert();
        showToast(newEv.title);
      } else if (newEv.category === 'TSUNAMI') {
        soundEngine.playTsunamiAlert();
        showToast(`${newEv.countryName}: ${newEv.title}`);
      } else {
        soundEngine.playAlert();
        showToast(`${newEv.countryName}: ${newEv.title}`);
      }
    },
    [showToast, applyShockUpdate]
  );

  const publishReleasedEvents = useCallback(
    (releasedEvents: EconomicEvent[]) => {
      if (releasedEvents.length === 0) return;
      const nextWindowSec = pickRandomNewsIntervalSec();
      const volatilityPattern = pickRandomVolatilityPattern();
      const latest = {
        ...releasedEvents[releasedEvents.length - 1],
        volatilityPattern,
        phaseShockTriggered: false,
        durationTicks: nextWindowSec,
        remainingTicks: nextWindowSec,
      };
      setActiveEvents([latest]);
      nextNewsSecRef.current = nextWindowSec;
      setNewsHistory((prev) => [latest, ...prev].slice(0, 20));
      setSelectedCountryCode(latest.countryCode);
      setFocusTarget((prev) => ({ lat: latest.lat, lon: latest.lon, nonce: (prev?.nonce ?? 0) + 1 }));
      applyShockUpdate(latest, 'immediate');
      soundEngine.playAlert();
      showToast(latest.title);
    },
    [showToast, applyShockUpdate]
  );

  const handleTriggerCalendarRelease = useCallback(
    (id: string) => {
      const target = calendarItemsRef.current.find((c) => c.id === id);
      if (!target) return;
      const { updatedItem, economicEvent } = resolveCalendarEventRelease(target);
      setCalendarItems((prev) => prev.map((c) => (c.id === id ? updatedItem : c)));
      publishReleasedEvents([economicEvent]);
    },
    [publishReleasedEvents]
  );

  // Market Simulation Tick (500ms intra-candle + 1s event/calendar + investment price sync)
  useEffect(() => {
    if (gameState !== 'playing') return;

    const timer = window.setInterval(() => {
      subTickCounterRef.current += 1;
      const subTick = subTickCounterRef.current;
      const isSecondTick = subTick % 2 === 0;

      if (isSecondTick) {
        const eventsToBreakout: EconomicEvent[] = [];
        const nextActive = activeEventsRef.current
          .map((ev) => {
            const nextRem = ev.remainingTicks - 1;
            const updatedEv = { ...ev, remainingTicks: nextRem };
            const prog = getEventProgress(updatedEv);
            const shouldBreakout =
              !updatedEv.phaseShockTriggered &&
              ((updatedEv.volatilityPattern === 'SLOW_DRIFT_REVERSAL' && prog >= 0.48) ||
                (updatedEv.volatilityPattern === 'SIDEWAYS_THEN_BREAKOUT' && prog >= 0.58));
            if (shouldBreakout && nextRem > 0) {
              updatedEv.phaseShockTriggered = true;
              eventsToBreakout.push(updatedEv);
            }
            return updatedEv;
          })
          .filter((ev) => ev.remainingTicks > 0);
        setActiveEvents(nextActive);
        for (const bEv of eventsToBreakout) {
          applyShockUpdate(bEv, 'breakout');
        }

        let releasedOne: EconomicEvent | null = null;
        const nextCalendar = calendarItemsRef.current.map((item) => {
          const nextSec = item.countdownSec - 1;
          if (nextSec <= 0) {
            if (!releasedOne) {
              const { updatedItem, economicEvent } = resolveCalendarEventRelease(item);
              releasedOne = economicEvent;
              return updatedItem;
            }
            return { ...item, countdownSec: pickRandomNewsIntervalSec() + 12 };
          }
          return { ...item, countdownSec: nextSec };
        });
        setCalendarItems(nextCalendar);

        if (releasedOne) {
          publishReleasedEvents([releasedOne]);
        } else {
          nextNewsSecRef.current -= 1;
          if (nextNewsSecRef.current <= 0) {
            spawnGlobalNews();
          }
        }
      }

      const eventsNow = activeEventsRef.current;
      const nowSec = Math.floor(Date.now() / 1000);
      const startNewCandle = subTick % 10 === 0;

      setCandleMap((prevMap) => {
        const nextMap = { ...prevMap };
        const nextPairPrices = {} as Record<PairSymbol, number>;

        for (const sym of PAIR_LIST) {
          const spec = PAIR_SPECS[sym];
          const arr = [...prevMap[sym]];
          const last = arr[arr.length - 1];
          const { bias, volatilityMult } = computeMarketModifiers(eventsNow, sym);
          const prevMom = momentumRef.current[sym] ?? 0;
          const { price: nextPrice, momentum: nextMom } = stepRealisticMarketTick(
            last.close,
            spec,
            bias,
            prevMom,
            Math.random(),
            subTick,
            volatilityMult
          );
          momentumRef.current[sym] = nextMom;
          nextPairPrices[sym] = nextPrice;
          const pipMove = Math.abs(nextPrice - last.close) / spec.pipSize;

          if (startNewCandle) {
            arr.push({
              time: Math.max(last.time + 60, nowSec),
              open: last.close,
              high: Math.max(last.close, nextPrice),
              low: Math.min(last.close, nextPrice),
              close: nextPrice,
              volume: Math.round(95 + Math.random() * 180 + pipMove * 18),
            });
            if (arr.length > 64) arr.shift();
          } else {
            arr[arr.length - 1] = {
              ...last,
              high: Math.max(last.high, nextPrice),
              low: Math.min(last.low, nextPrice),
              close: nextPrice,
              volume: (last.volume ?? 150) + Math.round(12 + Math.random() * 26 + pipMove * 8),
            };
          }
          nextMap[sym] = arr;
        }

        const prevSnap = prevPricesRef.current;
        prevPricesRef.current = nextPairPrices;
        setAssetPrices((prevAssets) => stepInvestmentPrices(prevAssets, nextPairPrices, prevSnap));

        const nextDxy = calculateDxyFromPrices({
          'EUR/USD': nextMap['EUR/USD'][nextMap['EUR/USD'].length - 1].close,
          'USD/JPY': nextMap['USD/JPY'][nextMap['USD/JPY'].length - 1].close,
          'GBP/USD': nextMap['GBP/USD'][nextMap['GBP/USD'].length - 1].close,
          'USD/CHF': nextMap['USD/CHF'][nextMap['USD/CHF'].length - 1].close,
        });
        setDxyCandles((prevDxy) => {
          const arr = [...prevDxy];
          const last = arr[arr.length - 1];
          if (!last) return prevDxy;
          if (startNewCandle) {
            arr.push({
              time: Math.max(last.time + 60, nowSec),
              open: last.close,
              high: Math.max(last.close, nextDxy),
              low: Math.min(last.close, nextDxy),
              close: nextDxy,
              volume: Math.round(140 + Math.random() * 200),
            });
            if (arr.length > 64) arr.shift();
          } else {
            arr[arr.length - 1] = {
              ...last,
              high: Math.max(last.high, nextDxy),
              low: Math.min(last.low, nextDxy),
              close: nextDxy,
              volume: (last.volume ?? 150) + Math.round(10 + Math.random() * 22),
            };
          }
          return arr;
        });

        return nextMap;
      });
    }, 500);

    return () => window.clearInterval(timer);
  }, [gameState, spawnGlobalNews, publishReleasedEvents, applyShockUpdate]);

  // Check SL/TP triggers and Margin Call / Bankruptcy
  useEffect(() => {
    if (gameState !== 'playing' || !company) return;

    if (positions.length > 0) {
      const triggered: Array<{
        pos: Position;
        reason: 'STOP_LOSS' | 'TAKE_PROFIT';
        exitPrice: number;
        pips: number;
        pnlUsd: number;
      }> = [];

      for (const pos of positions) {
        const spec = PAIR_SPECS[pos.symbol];
        const { bid: pBid, ask: pAsk } = getBidAsk(prices[pos.symbol], spec);
        const trig = checkPositionTriggers(pos, pBid, pAsk);
        if (trig) {
          const { pips, pnlUsd } = calculatePositionPnl(pos, pBid, pAsk, spec);
          const exitPrice = pos.side === 'BUY' ? pBid : pAsk;
          triggered.push({ pos, reason: trig, exitPrice, pips, pnlUsd });
        }
      }

      if (triggered.length > 0) {
        const trigIds = new Set(triggered.map((t) => t.pos.id));
        const totalPnl = triggered.reduce((s, t) => s + t.pnlUsd, 0);
        const remainingCount = positions.length - triggered.length;
        setPositions((prev) => prev.filter((p) => !trigIds.has(p.id)));
        setClosedTrades((prev) => [
          ...triggered.map((t) => ({
            id: t.pos.id,
            symbol: t.pos.symbol,
            side: t.pos.side,
            lots: t.pos.lots,
            entryPrice: t.pos.entryPrice,
            exitPrice: t.exitPrice,
            pips: t.pips,
            pnlUsd: t.pnlUsd,
            reason: t.reason,
            closedAt: Date.now(),
          })),
          ...prev.slice(0, 24),
        ]);
        setCompany((prev) => {
          if (!prev) return prev;
          const nextTrading = Math.max(0, Number((prev.tradingBalance + totalPnl).toFixed(2)));
          return checkAndMarkBankruptcy({ ...prev, tradingBalance: nextTrading }, remainingCount);
        });

        triggered.forEach((t) => {
          if (t.pnlUsd >= 0) {
            soundEngine.playTradeProfit();
            showToast(`TP Tercapai ${t.pos.symbol}: +$${t.pnlUsd.toFixed(2)} (+${t.pips} pips)`);
            if (t.pips > 0) updateQuestProgress('q_profit_pips', t.pips, true);
          } else {
            soundEngine.playTradeLoss();
            showToast(`SL Tersentuh ${t.pos.symbol}: -$${Math.abs(t.pnlUsd).toFixed(2)}`);
          }
        });
      }

      // Margin Call Stop Out (marginLevel < 25%)
      if (metrics.marginUsed > 0 && metrics.marginLevel < 25) {
        const closedAll: ClosedTrade[] = positions.map((pos) => {
          const spec = PAIR_SPECS[pos.symbol];
          const { bid: pBid, ask: pAsk } = getBidAsk(prices[pos.symbol], spec);
          const { pips, pnlUsd } = calculatePositionPnl(pos, pBid, pAsk, spec);
          return {
            id: pos.id,
            symbol: pos.symbol,
            side: pos.side,
            lots: pos.lots,
            entryPrice: pos.entryPrice,
            exitPrice: pos.side === 'BUY' ? pBid : pAsk,
            pips,
            pnlUsd,
            reason: 'MARGIN_CALL',
            closedAt: Date.now(),
          };
        });
        setPositions([]);
        setClosedTrades((prev) => [...closedAll, ...prev].slice(0, 24));
        setCompany((prev) => {
          if (!prev) return prev;
          const nextTrading = Math.max(0, Number((prev.tradingBalance + metrics.floatingPnl).toFixed(2)));
          return checkAndMarkBankruptcy({ ...prev, tradingBalance: nextTrading }, 0);
        });
        soundEngine.playTradeLoss();
        showToast('Margin Call! Posisi trading dilikuidasi otomatis.');
      }
    }
  }, [prices, positions, gameState, company, metrics, showToast, updateQuestProgress, checkAndMarkBankruptcy]);

  // Trading Allocation Handlers
  const handleAllocateTrading = (amountUsd: number) => {
    if (!company) return;
    const res = allocateTradingCapital(company, amountUsd);
    if (!res.ok) {
      soundEngine.playTradeLoss();
      showToast(res.error ?? 'Alokasi gagal.');
      return;
    }
    setCompany(res.company);
    setShowAllocModal(false);
    setActiveDrawer('trade');
    soundEngine.playUpgrade();
    showToast(`$${amountUsd.toLocaleString()} dipindahkan ke meja trading. Sisa kas: $${res.company.cashBalance.toLocaleString()}.`);
  };

  const handleWithdrawTrading = (amountUsd: number) => {
    if (!company) return;
    const res = withdrawTradingCapital(company, amountUsd, metrics.freeMargin);
    if (!res.ok) {
      soundEngine.playTradeLoss();
      showToast(res.error ?? 'Penarikan gagal.');
      return;
    }
    setCompany(res.company);
    setShowAllocModal(false);
    soundEngine.playTradeProfit();
    showToast(`$${amountUsd.toLocaleString()} ditarik ke Kas Perusahaan.`);
  };

  const handleOpenOrder = (side: TradeSide) => {
    if (!company) return;
    const safeLots = Math.min(maxLotAllowed, Math.max(0.01, lots));
    const safeLev = Math.min(maxLeverage, leverage);
    const marginNeeded = calculateRequiredMargin(safeLots, safeLev, activePair);

    if (metrics.freeMargin < marginNeeded) {
      soundEngine.playTradeLoss();
      showToast(`Saldo Trading tidak cukup (butuh margin $${marginNeeded.toFixed(0)}).`);
      return;
    }

    const entryPrice = side === 'BUY' ? ask : bid;
    let stopLoss: number | null = null;
    let takeProfit: number | null = null;
    if (useRiskGuards) {
      const slDist = slPips * activeSpec.pipSize;
      const tpDist = tpPips * activeSpec.pipSize;
      stopLoss = roundPrice(side === 'BUY' ? entryPrice - slDist : entryPrice + slDist, activeSpec.decimals);
      takeProfit = roundPrice(side === 'BUY' ? entryPrice + tpDist : entryPrice - tpDist, activeSpec.decimals);
      updateQuestProgress('q_risk_sl', 1, true);
    }

    const newPos: Position = {
      id: `pos_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      symbol: activePair,
      side,
      lots: safeLots,
      entryPrice,
      stopLoss,
      takeProfit,
      openedAt: Date.now(),
      leverage: safeLev,
      marginUsed: marginNeeded,
    };

    setPositions((prev) => [newPos, ...prev]);
    setPulseTrigger((p) => p + 1);
    updateQuestProgress('q_news_mastery', 1, true);
    soundEngine.playOrderOpen(side);
    showToast(`Order ${side} ${safeLots} ${activePair} @ ${entryPrice.toFixed(activeSpec.decimals)}`);
  };

  const handleClosePosition = (pos: Position) => {
    if (!company) return;
    const spec = PAIR_SPECS[pos.symbol];
    const { bid: pBid, ask: pAsk } = getBidAsk(prices[pos.symbol], spec);
    const { pips, pnlUsd } = calculatePositionPnl(pos, pBid, pAsk, spec);
    const exitPrice = pos.side === 'BUY' ? pBid : pAsk;
    const remaining = positions.length - 1;

    setPositions((prev) => prev.filter((p) => p.id !== pos.id));
    setClosedTrades((prev) => [
      {
        id: pos.id,
        symbol: pos.symbol,
        side: pos.side,
        lots: pos.lots,
        entryPrice: pos.entryPrice,
        exitPrice,
        pips,
        pnlUsd,
        reason: 'MANUAL',
        closedAt: Date.now(),
      },
      ...prev.slice(0, 24),
    ]);
    setCompany((prev) => {
      if (!prev) return prev;
      const nextTrading = Math.max(0, Number((prev.tradingBalance + pnlUsd).toFixed(2)));
      return checkAndMarkBankruptcy({ ...prev, tradingBalance: nextTrading }, remaining);
    });
    setPulseTrigger((p) => p + 1);

    if (pnlUsd >= 0) {
      soundEngine.playTradeProfit();
      if (pips > 0) updateQuestProgress('q_profit_pips', pips, true);
      showToast(`Profit ${pos.symbol}: +$${pnlUsd.toFixed(2)} (+${pips} pips)`);
    } else {
      soundEngine.playTradeLoss();
      showToast(`Tutup ${pos.symbol}: -$${Math.abs(pnlUsd).toFixed(2)} (${pips} pips)`);
    }
  };

  const handleCloseAllPositions = () => {
    if (!company || positions.length === 0) return;
    let totalPnl = 0;
    const closedBatch: ClosedTrade[] = positions.map((pos) => {
      const spec = PAIR_SPECS[pos.symbol];
      const { bid: pBid, ask: pAsk } = getBidAsk(prices[pos.symbol], spec);
      const { pips, pnlUsd } = calculatePositionPnl(pos, pBid, pAsk, spec);
      const exitPrice = pos.side === 'BUY' ? pBid : pAsk;
      totalPnl += pnlUsd;
      if (pips > 0) updateQuestProgress('q_profit_pips', pips, true);
      return {
        id: pos.id,
        symbol: pos.symbol,
        side: pos.side,
        lots: pos.lots,
        entryPrice: pos.entryPrice,
        exitPrice,
        pips,
        pnlUsd,
        reason: 'MANUAL',
        closedAt: Date.now(),
      };
    });
    setPositions([]);
    setClosedTrades((prev) => [...closedBatch, ...prev].slice(0, 24));
    setCompany((prev) => {
      if (!prev) return prev;
      const nextTrading = Math.max(0, Number((prev.tradingBalance + totalPnl).toFixed(2)));
      return checkAndMarkBankruptcy({ ...prev, tradingBalance: nextTrading }, 0);
    });
    setPulseTrigger((p) => p + 1);
    if (totalPnl >= 0) soundEngine.playTradeProfit();
    else soundEngine.playTradeLoss();
    showToast(`Semua ${closedBatch.length} posisi ditutup (${totalPnl >= 0 ? '+' : '-'}$${Math.abs(totalPnl).toFixed(2)})`);
  };

  // Investment & Hedging Handlers
  const handleInvest = (instrumentId: string, amountUsd: number) => {
    if (!company) return;
    const curPrice = assetPrices[instrumentId] ?? 100;
    const res = allocateInvestment(company, instrumentId, amountUsd, curPrice);
    if (!res.ok) {
      soundEngine.playTradeLoss();
      showToast(res.error ?? 'Investasi gagal.');
      return;
    }
    setCompany(res.company);
    soundEngine.playUpgrade();
    showToast(`Investasi $${amountUsd.toLocaleString()} berhasil ditempatkan!`);
  };

  const handleLiquidateInvestment = (holdingId: string) => {
    if (!company) return;
    const target = company.investments.find((i) => i.id === holdingId);
    if (!target) return;
    const curPrice = assetPrices[target.instrumentId] ?? target.entryPrice;
    const res = liquidateInvestment(company, holdingId, curPrice);
    if (res.ok) {
      setCompany(res.company);
      if (res.realizedPnl >= 0) soundEngine.playTradeProfit();
      else soundEngine.playTradeLoss();
      showToast(
        `${target.ticker} dicairkan: +$${res.proceeds.toLocaleString()} ke Kas (${res.realizedPnl >= 0 ? '+' : '-'}$${Math.abs(res.realizedPnl).toFixed(0)}).`
      );
    }
  };

  // Investor Loan, Repayment & Close Company Handlers
  const handleTakeInvestorLoan = (amountUsd: number) => {
    if (!company) return;
    const res = takeInvestorLoan(company, amountUsd, positions.length);
    if (!res.ok) {
      soundEngine.playTradeLoss();
      showToast(res.error ?? 'Pinjaman ditolak.');
      return;
    }
    setCompany(res.company);
    setShowLoanModal(false);
    soundEngine.playUpgrade();
    showToast(
      `Pinjaman investor +$${amountUsd.toLocaleString()} cair ke Kas (Total Hutang: $${res.company.investorDebt.toLocaleString()}).`
    );
  };

  const handleRepayDebt = (amountUsd: number) => {
    if (!company) return;
    const res = repayInvestorDebt(company, amountUsd);
    if (!res.ok) {
      soundEngine.playTradeLoss();
      showToast(res.error ?? 'Pelunasan gagal.');
      return;
    }
    setCompany(res.company);
    soundEngine.playTradeProfit();
    showToast(
      res.company.investorDebt === 0
        ? 'Seluruh hutang investor telah lunas!'
        : `Dibayar $${res.paid.toLocaleString()} · Sisa hutang: $${res.company.investorDebt.toLocaleString()}.`
    );
  };

  const handleCloseCompany = () => {
    if (company && wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ type: 'close_company', companyId: company.id }));
    }
    setCompany(null);
    setPositions([]);
    setClosedTrades([]);
    setShowLoanModal(false);
    setShowAllocModal(false);
    setActiveDrawer(null);
    setOnboardingDraft(DEFAULT_DRAFT);
    setGameState('onboarding');
    showToast('Perusahaan ditutup. Silakan bangun nama perusahaan baru dari awal.');
  };

  const handleClickTradingMenu = () => {
    if (!company) return;
    if (company.isBankrupt) {
      setShowLoanModal(true);
      return;
    }
    if (company.tradingBalance < 1 && positions.length === 0) {
      setShowAllocModal(true);
      return;
    }
    setActiveDrawer((d) => (d === 'trade' ? null : 'trade'));
  };

  const primaryNews = activeEvents[0] ?? null;
  const hqDisplayCompanyName =
    company?.companyFullName ??
    formatCompanyFullName(onboardingDraft.companyBaseName, onboardingDraft.companySuffix);
  const hqDisplayOwnerName = company?.ownerFullName ?? (onboardingDraft.ownerFullName || 'Calon CEO');
  const hqCharStyle = company?.characterStyle ?? onboardingDraft.characterStyle;
  const hqBuildingStyle = company?.buildingStyle ?? onboardingDraft.buildingStyle;
  const invUnlocked = company ? canUnlockInvestment(company) : false;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#040812]">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2 text-xs text-center sticky top-0 z-50">
          <span>
            Google Maps Platform quota reached.{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold"
            >
              maps developer site
            </a>
          </span>
        </div>
      )}

      {/* Primary Viewport: 3D Company HQ (default), 3D Global World, or Google Satellite Maps */}
      {viewMode === 'hq' || gameState === 'onboarding' ? (
        <CompanyHQ3D
          companyFullName={hqDisplayCompanyName}
          ownerFullName={hqDisplayOwnerName}
          characterStyle={hqCharStyle}
          buildingStyle={hqBuildingStyle}
          isBankrupt={company?.isBankrupt ?? false}
          investorDebt={company?.investorDebt ?? 0}
          floatingPnl={metrics.floatingPnl}
          pulseTrigger={pulseTrigger}
        />
      ) : viewMode === '3d' ? (
        <ForexWorld3D
          gameState={gameState === 'playing' ? 'playing' : 'paused'}
          activeEvents={activeEvents}
          selectedCountryCode={selectedCountryCode}
          focusTarget={focusTarget}
          onSelectCountry={(code) => {
            const found = WORLD_COUNTRIES.find((c) => c.code === code);
            setSelectedCountryCode(code);
            if (found) setFocusTarget((p) => ({ lat: found.lat, lon: found.lon, nonce: (p?.nonce ?? 0) + 1 }));
            setActiveDrawer('news');
          }}
          onMissileImpact={() => soundEngine.playExplosion()}
          pulseTrigger={pulseTrigger}
        />
      ) : (
        <GoogleSatelliteMap
          activeEvents={activeEvents}
          selectedCountryCode={selectedCountryCode}
          focusTarget={focusTarget}
          onSelectCountry={(code) => {
            const found = WORLD_COUNTRIES.find((c) => c.code === code);
            setSelectedCountryCode(code);
            if (found) setFocusTarget((p) => ({ lat: found.lat, lon: found.lon, nonce: (p?.nonce ?? 0) + 1 }));
          }}
          onTradePair={(pair) => {
            setActivePair(pair);
            setChartSymbol(pair);
            handleClickTradingMenu();
          }}
          onSwitchToGlobe3D={() => setViewMode('3d')}
        />
      )}

      {/* ONBOARDING: MANDATORY LOGIN + COMPANY NAME + CHARACTER & BUILDING */}
      {gameState === 'onboarding' && (
        <OnboardingFlow
          draft={onboardingDraft}
          onlineCount={worldCompanies.filter((c) => c.isOnline).length}
          onChangeDraft={setOnboardingDraft}
          onComplete={handleCompleteOnboarding}
        />
      )}

      {/* MAIN PLAYING HUD */}
      {gameState === 'playing' && company && (
        <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between">
          {/* TOP BAR + NEWS BANNER */}
          <div className="flex flex-col items-stretch">
            <div className="p-2.5 sm:p-4 flex flex-wrap items-start justify-between gap-2">
              {!hudHidden ? (
                <div className="pointer-events-auto flex flex-wrap items-center gap-x-3 gap-y-1 sm:gap-5 px-3 py-2 rounded-xl bg-[#0a0f1d]/92 border border-slate-800 shadow-lg max-w-full">
                  <div className="min-w-0">
                    <div className="text-[10px] font-semibold text-amber-400 truncate">
                      {company.companyFullName}
                    </div>
                    <div className="text-xs font-bold text-white truncate">
                      CEO {company.ownerFullName}
                    </div>
                  </div>
                  <div className="h-6 w-px bg-slate-800 hidden sm:block" />
                  <div>
                    <div className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      KAS PERUSAHAAN
                    </div>
                    <div
                      data-testid="hud-cash-balance"
                      className="font-mono font-bold text-sm sm:text-lg text-white tabular-nums leading-tight"
                    >
                      ${Math.round(company.cashBalance).toLocaleString()}
                    </div>
                  </div>
                  <div className="h-6 w-px bg-slate-800 hidden sm:block" />
                  <button
                    type="button"
                    onClick={handleClickTradingMenu}
                    className="text-left rounded-lg px-1.5 py-0.5 hover:bg-slate-800/70 transition-colors"
                  >
                    <div className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
                      TRADING
                    </div>
                    <div
                      data-testid="hud-trading-balance"
                      className="font-mono font-bold text-xs sm:text-base text-emerald-300 tabular-nums"
                    >
                      ${Math.round(metrics.equity).toLocaleString()}
                    </div>
                  </button>
                  <div className="h-6 w-px bg-slate-800 hidden sm:block" />
                  <button
                    type="button"
                    onClick={() => setActiveDrawer('invest')}
                    className="text-left rounded-lg px-1.5 py-0.5 hover:bg-slate-800/70 transition-colors"
                  >
                    <div className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-sky-400 flex items-center gap-1">
                      {!invUnlocked && <Lock className="w-2.5 h-2.5" />}
                      <span>INVESTASI</span>
                    </div>
                    <div className="font-mono font-bold text-xs sm:text-base text-sky-200 tabular-nums">
                      {invUnlocked ? `$${Math.round(investmentValue).toLocaleString()}` : 'Min $50k'}
                    </div>
                  </button>
                  {company.investorDebt > 0 && (
                    <>
                      <div className="h-6 w-px bg-slate-800 hidden sm:block" />
                      <button
                        type="button"
                        onClick={() => setShowLoanModal(true)}
                        className="text-left rounded-lg px-1.5 py-0.5 hover:bg-rose-950/60 transition-colors"
                      >
                        <div className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-wider text-rose-400">
                          HUTANG INVESTOR
                        </div>
                        <div className="font-mono font-bold text-xs sm:text-base text-rose-300 tabular-nums">
                          -${Math.round(company.investorDebt).toLocaleString()}
                        </div>
                      </button>
                    </>
                  )}
                  <div className="h-6 w-px bg-slate-800 hidden md:block" />
                  <button
                    type="button"
                    onClick={() => {
                      setChartSymbol('DXY');
                      handleClickTradingMenu();
                    }}
                    className="hidden md:block text-left px-1.5 py-0.5 rounded-lg hover:bg-slate-800/70"
                  >
                    <div className="text-[10px] font-semibold text-sky-400 flex items-center gap-1">
                      <BarChart3 className="w-3 h-3" /> DXY
                    </div>
                    <div className="font-mono font-bold text-sm text-sky-200 tabular-nums">
                      {dxyPrice.toFixed(2)}
                    </div>
                  </button>
                </div>
              ) : (
                <div />
              )}

              {/* Top-Right View Mode + Utility Controls */}
              <div className="pointer-events-auto flex items-center gap-1.5 ml-auto">
                <div className="flex items-center p-1 rounded-xl bg-[#0a0f1d]/92 border border-slate-800 gap-1">
                  <button
                    type="button"
                    onClick={() => setViewMode('hq')}
                    className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap ${
                      viewMode === 'hq' ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Building2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Markas 3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('3d')}
                    className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap ${
                      viewMode === '3d' ? 'bg-sky-500 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Globe2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Globe 3D</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('gmaps')}
                    className={`min-h-[36px] px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap ${
                      viewMode === 'gmaps' ? 'bg-emerald-500 text-slate-950' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Maps</span>
                  </button>
                </div>

                <button
                  type="button"
                  aria-label={muted ? 'Nyalakan Suara' : 'Bisukan Suara'}
                  onClick={() =>
                    setMuted((prev) => {
                      soundEngine.setMuted(!prev);
                      return !prev;
                    })
                  }
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#0a0f1d]/92 border border-slate-800 text-slate-200 hover:text-white"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
                <button
                  type="button"
                  aria-label={hudHidden ? 'Tampilkan HUD' : 'Sembunyikan HUD'}
                  onClick={() => setHudHidden((prev) => !prev)}
                  className="min-h-[40px] px-2.5 flex items-center justify-center rounded-xl bg-[#0a0f1d]/92 border border-slate-800 text-xs font-semibold text-slate-200 hover:text-white"
                >
                  {hudHidden ? 'HUD' : 'Fokus'}
                </button>
                <button
                  type="button"
                  aria-label="Jeda Game"
                  onClick={() => setGameState('paused')}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl bg-[#0a0f1d]/92 border border-slate-800 text-slate-200 hover:text-white"
                >
                  <Pause className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Live News Banner */}
            <div className="px-3 sm:px-4 w-full flex flex-col items-center gap-1.5 pointer-events-none">
              {!hudHidden && (
                <button
                  type="button"
                  onClick={() => setActiveDrawer('news')}
                  className={`pointer-events-auto w-full max-w-lg min-w-0 overflow-hidden px-3 py-1.5 rounded-lg border text-xs flex items-center gap-2 shadow-md transition-colors ${
                    primaryNews?.category === 'PERANG'
                      ? 'bg-rose-950/92 border-rose-500/60 text-rose-100'
                      : primaryNews?.category === 'TSUNAMI'
                      ? 'bg-cyan-950/92 border-cyan-500/60 text-cyan-100'
                      : 'bg-amber-950/90 border-amber-500/50 text-amber-200'
                  }`}
                >
                  <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                  <span className="min-w-0 flex-1 text-left truncate font-medium">
                    {primaryNews
                      ? `[${primaryNews.countryName}] ${primaryNews.title}`
                      : 'Menunggu rilis berita ekonomi global...'}
                  </span>
                  <span className="font-mono text-[10px] font-bold text-amber-300 shrink-0">
                    LIVE
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* BOTTOM THUMB-ZONE DOCK + SLIDE-UP DRAWERS */}
          {!hudHidden && (
            <div className="p-2.5 sm:p-4 flex-1 min-h-0 flex flex-col justify-end items-center gap-2 pointer-events-none">
              {activeDrawer && (
                <div className="pointer-events-auto w-full max-w-2xl max-h-full rounded-2xl bg-[#0b111e]/96 border border-slate-800 shadow-2xl overflow-hidden flex flex-col">
                  {activeDrawer === 'trade' && (
                    <TradeTerminalDrawer
                      activePair={activePair}
                      chartSymbol={chartSymbol}
                      pairFilter={pairFilter}
                      tradeSubTab={tradeSubTab}
                      isCompactViewport={isCompactViewport}
                      candleMap={candleMap}
                      dxyCandles={dxyCandles}
                      dxyPrice={dxyPrice}
                      prices={prices}
                      activeEvents={activeEvents}
                      positions={positions}
                      closedTrades={closedTrades}
                      metrics={metrics}
                      lots={lots}
                      leverage={leverage}
                      slPips={slPips}
                      tpPips={tpPips}
                      useRiskGuards={useRiskGuards}
                      maxLeverage={maxLeverage}
                      maxLotAllowed={maxLotAllowed}
                      onChangeFilter={setPairFilter}
                      onSelectPair={(sym) => {
                        setActivePair(sym);
                        setChartSymbol(sym);
                      }}
                      onSelectDxy={() => setChartSymbol('DXY')}
                      onChangeSubTab={setTradeSubTab}
                      onChangeLots={setLots}
                      onChangeLeverage={setLeverage}
                      onChangeSlPips={setSlPips}
                      onChangeTpPips={setTpPips}
                      onToggleRiskGuards={() => setUseRiskGuards((v) => !v)}
                      onOpenOrder={handleOpenOrder}
                      onClosePosition={handleClosePosition}
                      onCloseAllPositions={handleCloseAllPositions}
                      onOpenCalendar={() => {
                        setNewsSubTab('calendar');
                        setActiveDrawer('news');
                      }}
                      onOpenAllocation={() => setShowAllocModal(true)}
                      onCloseDrawer={() => setActiveDrawer(null)}
                    />
                  )}

                  {activeDrawer === 'invest' && (
                    <InvestmentDrawer
                      company={company}
                      assetPrices={assetPrices}
                      onInvest={handleInvest}
                      onLiquidate={handleLiquidateInvestment}
                      onGoToTrading={() => {
                        setActiveDrawer(null);
                        handleClickTradingMenu();
                      }}
                      onClose={() => setActiveDrawer(null)}
                    />
                  )}

                  {activeDrawer === 'mabar' && (
                    <PublicPortfolioDrawer
                      myCompanyId={company.id}
                      worldCompanies={worldCompanies}
                      wsConnected={wsConnected}
                      onRefreshDirectory={() => {
                        if (wsRef.current?.readyState === WebSocket.OPEN) {
                          wsRef.current.send(JSON.stringify({ type: 'list_companies' }));
                        }
                      }}
                      onRewardBonus={(bonus) => {
                        setCompany((c) =>
                          c ? { ...c, cashBalance: Number((c.cashBalance + bonus).toFixed(2)) } : c
                        );
                        showToast(`Hadiah Arena Mabar cair ke Kas: +$${bonus}!`);
                      }}
                      onClose={() => setActiveDrawer(null)}
                    />
                  )}

                  {activeDrawer === 'news' && (
                    <WorldNewsDrawer
                      mode="news"
                      onClose={() => setActiveDrawer(null)}
                      activeEvents={activeEvents}
                      newsHistory={newsHistory}
                      calendarItems={calendarItems}
                      newsSubTab={newsSubTab}
                      onChangeNewsSubTab={setNewsSubTab}
                      onTriggerCalendarRelease={handleTriggerCalendarRelease}
                      onViewDxy={() => {
                        setChartSymbol('DXY');
                        setTradeSubTab('order');
                        setActiveDrawer('trade');
                      }}
                      selectedCountryCode={selectedCountryCode}
                      onSelectCountry={(c: CountryNode) => {
                        setSelectedCountryCode(c.code);
                        setFocusTarget((p) => ({ lat: c.lat, lon: c.lon, nonce: (p?.nonce ?? 0) + 1 }));
                      }}
                      onFocusLocation={(lat, lon, countryCode) => {
                        if (countryCode) setSelectedCountryCode(countryCode);
                        setFocusTarget((p) => ({ lat, lon, nonce: (p?.nonce ?? 0) + 1 }));
                        setViewMode('3d');
                        setActiveDrawer(null);
                      }}
                      onTriggerScenario={(cat, templateIdKey) => spawnGlobalNews(cat, templateIdKey)}
                      onTradePair={(pair) => {
                        setActivePair(pair);
                        setChartSymbol(pair);
                        setTradeSubTab('order');
                        handleClickTradingMenu();
                      }}
                    />
                  )}
                </div>
              )}

              {toastMsg && !activeDrawer && (
                <div className="max-w-full truncate px-3.5 py-1.5 rounded-lg bg-[#0c1424]/95 border border-slate-700 text-xs font-medium text-white shadow-lg">
                  {toastMsg}
                </div>
              )}

              {/* Bottom 5-Action Corporate & MOBA Navigation Dock */}
              <nav
                aria-label="Menu Utama Perusahaan"
                className="pointer-events-auto w-full max-w-2xl grid grid-cols-5 gap-1 p-1.5 rounded-2xl bg-[#0a0f1d]/95 border border-slate-800 shadow-2xl"
              >
                <button
                  type="button"
                  data-testid="menu-trading"
                  onClick={handleClickTradingMenu}
                  className={`min-h-[48px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    activeDrawer === 'trade'
                      ? 'bg-emerald-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <TrendingUp className="w-4 h-4" />
                  <span>Trading</span>
                </button>

                <button
                  type="button"
                  data-testid="menu-investasi"
                  onClick={() => setActiveDrawer((prev) => (prev === 'invest' ? null : 'invest'))}
                  className={`min-h-[48px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    activeDrawer === 'invest'
                      ? 'bg-sky-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {invUnlocked ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4 text-amber-400" />}
                  <span>Investasi</span>
                </button>

                <button
                  type="button"
                  data-testid="menu-mabar"
                  onClick={() => setActiveDrawer((prev) => (prev === 'mabar' ? null : 'mabar'))}
                  className={`min-h-[48px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    activeDrawer === 'mabar'
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Mabar ({worldCompanies.length})</span>
                </button>

                <button
                  type="button"
                  data-testid="menu-berita"
                  onClick={() => setActiveDrawer((prev) => (prev === 'news' ? null : 'news'))}
                  className={`min-h-[48px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    activeDrawer === 'news'
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Newspaper className="w-4 h-4" />
                  <span>Berita</span>
                </button>

                <button
                  type="button"
                  data-testid="menu-keuangan"
                  onClick={() => setShowLoanModal(true)}
                  className={`min-h-[48px] px-1 py-1.5 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] sm:text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    company.isBankrupt || company.investorDebt > 0
                      ? 'text-rose-300 hover:text-rose-200'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Landmark className="w-4 h-4" />
                  <span>{company.isBankrupt ? 'Bangkrut' : 'Pinjaman'}</span>
                </button>
              </nav>
            </div>
          )}
        </div>
      )}

      {/* TRADING CAPITAL ALLOCATION MODAL */}
      {showAllocModal && company && (
        <TradingAllocationModal
          company={company}
          freeTradingMargin={metrics.freeMargin}
          onAllocate={handleAllocateTrading}
          onWithdraw={handleWithdrawTrading}
          onClose={() => setShowAllocModal(false)}
        />
      )}

      {/* BANKRUPTCY / STAGED INVESTOR LOAN / CLOSE COMPANY MODAL */}
      {(showLoanModal || (company?.isBankrupt && gameState === 'playing')) && company && (
        <BankruptcyLoanModal
          company={company}
          openPositionsCount={positions.length}
          onTakeLoan={handleTakeInvestorLoan}
          onRepayDebt={handleRepayDebt}
          onCloseCompany={handleCloseCompany}
          onCloseModal={() => setShowLoanModal(false)}
        />
      )}

      {/* PAUSED MODAL */}
      {gameState === 'paused' && company && (
        <div className="fixed inset-0 z-30 bg-[#05080f]/80 flex items-center justify-center p-4">
          <div className="w-full max-w-sm p-6 rounded-2xl bg-[#0c1322] border border-slate-800 shadow-2xl space-y-5 text-center">
            <h2 className="font-display font-bold text-2xl text-white">
              {company.companyFullName}
            </h2>
            <div className="grid grid-cols-2 gap-3 text-left">
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] text-slate-400">Kekayaan Bersih</div>
                <div className="font-mono font-bold text-lg text-white tabular-nums">
                  ${Math.round(netWorth).toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
                <div className="text-[11px] text-slate-400">Misi Akademi</div>
                <div className="font-mono font-bold text-lg text-emerald-400 tabular-nums">
                  {quests.filter((q) => q.completed).length}/{quests.length}
                </div>
              </div>
            </div>
            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => setGameState('playing')}
                className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4" /> Lanjutkan
              </button>
              <button
                type="button"
                onClick={handleCloseCompany}
                className="w-full min-h-[44px] rounded-xl bg-rose-950/70 hover:bg-rose-900 text-rose-200 border border-rose-700/60 font-semibold text-sm"
              >
                Tutup Perusahaan &amp; Mulai Baru
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
