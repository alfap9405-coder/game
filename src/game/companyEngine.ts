import type { ClosedTrade, PairSymbol, Position } from './forexEngine';

export const STARTING_CASH = 10000;
export const MIN_INVESTMENT_UNLOCK = 50000;
export const MAX_LOAN_PER_STAGE = 5000;
export const MAX_TOTAL_DEBT = 50000;

export const COMPANY_SUFFIXES = [
  'Capital',
  'Investment',
  'Holdings',
  'Securities',
  'Ventures',
] as const;

export type CompanySuffix = (typeof COMPANY_SUFFIXES)[number];

export type CharacterStyleId = 'exec_suit' | 'quant_blazer' | 'mogul_gold' | 'cyber_analyst';
export type BuildingStyleId = 'glass_tower' | 'neoclassic_bank' | 'futuristic_hub' | 'twin_towers';

export interface CharacterOption {
  id: CharacterStyleId;
  name: string;
  roleTitle: string;
  outfitDesc: string;
  suitColor: string;
  accentColor: string;
  skinColor: string;
  hairColor: string;
  propType: 'briefcase' | 'tablet' | 'watch' | 'headset';
}

export interface BuildingOption {
  id: BuildingStyleId;
  name: string;
  archLabel: string;
  desc: string;
  facadeColor: string;
  accentColor: string;
  floorsLabel: string;
}

export const CHARACTER_OPTIONS: CharacterOption[] = [
  {
    id: 'exec_suit',
    name: 'Eksekutif Jas Klasik',
    roleTitle: 'Managing Director',
    outfitDesc: 'Jas biru tua rapi, dasi emas & koper eksekutif kulit.',
    suitColor: '#1e293b',
    accentColor: '#f59e0b',
    skinColor: '#e2b594',
    hairColor: '#1e1b18',
    propType: 'briefcase',
  },
  {
    id: 'quant_blazer',
    name: 'Strategis Kuantitatif',
    roleTitle: 'Chief Quant Officer',
    outfitDesc: 'Blazer merah marun modern, kacamata pintar & tablet analisis.',
    suitColor: '#7f1d1d',
    accentColor: '#38bdf8',
    skinColor: '#ecc5a5',
    hairColor: '#292524',
    propType: 'tablet',
  },
  {
    id: 'mogul_gold',
    name: 'Direktur Elit Emas',
    roleTitle: 'Chairman & Founder',
    outfitDesc: 'Mantel gading mewah beraksen zamrud & jam tangan emas.',
    suitColor: '#d6d3d1',
    accentColor: '#10b981',
    skinColor: '#d4a37f',
    hairColor: '#3f3f46',
    propType: 'watch',
  },
  {
    id: 'cyber_analyst',
    name: 'Analis Pasar Global',
    roleTitle: 'Head of Global Desk',
    outfitDesc: 'Jaket korporat obsidian ramping, kerah cyan & headset trading.',
    suitColor: '#0f172a',
    accentColor: '#22d3ee',
    skinColor: '#e8bea0',
    hairColor: '#171717',
    propType: 'headset',
  },
];

export const BUILDING_OPTIONS: BuildingOption[] = [
  {
    id: 'glass_tower',
    name: 'Menara Kaca Modern',
    archLabel: 'Pencakar Langit Kaca',
    desc: 'Menara kaca reflektif bertingkat dengan puncak menara & lobi kanopi bercahaya.',
    facadeColor: '#0ea5e9',
    accentColor: '#f59e0b',
    floorsLabel: '38 Lantai',
  },
  {
    id: 'neoclassic_bank',
    name: 'Gedung Neoklasik Pilar',
    archLabel: 'Istana Finansial Marmer',
    desc: 'Pilar marmer klasik, gerbang perunggu & fasad institusional bergengsi.',
    facadeColor: '#e2e8f0',
    accentColor: '#d97706',
    floorsLabel: '12 Lantai',
  },
  {
    id: 'futuristic_hub',
    name: 'Markas Futuristik Kubah',
    archLabel: 'Kampus Teknologi Global',
    desc: 'Cincin titanium kantilever dengan atrium kaca melingkar & helipad atap.',
    facadeColor: '#38bdf8',
    accentColor: '#10b981',
    floorsLabel: '26 Lantai',
  },
  {
    id: 'twin_towers',
    name: 'Menara Kembar Finansial',
    archLabel: 'Menara Kembar Skybridge',
    desc: 'Dua menara kembar terhubung jembatan langit kaca di jantung distrik keuangan.',
    facadeColor: '#60a5fa',
    accentColor: '#fbbf24',
    floorsLabel: '45 Lantai',
  },
];

export type InvestmentKind = 'SAHAM' | 'HEDGING';

export interface InvestmentInstrument {
  id: string;
  ticker: string;
  name: string;
  kind: InvestmentKind;
  sector: string;
  basePrice: number;
  annualYieldPct: number;
  volatility: number;
  linkedPair: PairSymbol;
  correlation: number;
  description: string;
}

export const INVESTMENT_INSTRUMENTS: InvestmentInstrument[] = [
  {
    id: 'bnus_bank',
    ticker: 'BNUS',
    name: 'PT Bank Nusantara Sentosa Tbk',
    kind: 'SAHAM',
    sector: 'Perbankan & Keuangan',
    basePrice: 8950,
    annualYieldPct: 9.8,
    volatility: 18,
    linkedPair: 'USD/IDR',
    correlation: -0.68,
    description: 'Bank komersial swasta terkemuka dengan pertumbuhan kredit ritel dan dividen tahunan konsisten.',
  },
  {
    id: 'tkom_infra',
    ticker: 'TKOM',
    name: 'PT Telekomindo Jaringan Tbk',
    kind: 'SAHAM',
    sector: 'Telekomunikasi & Data Center',
    basePrice: 3640,
    annualYieldPct: 11.4,
    volatility: 12,
    linkedPair: 'EUR/USD',
    correlation: 0.72,
    description: 'Operator infrastruktur serat optik, menara seluler, dan pusat data korporasi nasional.',
  },
  {
    id: 'inma_ind',
    ticker: 'INMA',
    name: 'PT Indomotor Manufaktur Tbk',
    kind: 'SAHAM',
    sector: 'Otomotif & Industri Berat',
    basePrice: 5420,
    annualYieldPct: 12.6,
    volatility: 15,
    linkedPair: 'GBP/JPY',
    correlation: 0.65,
    description: 'Produsen komponen otomotif, perakitan kendaraan niaga, dan alat berat pertambangan.',
  },
  {
    id: 'lmak_metal',
    ticker: 'LMAK',
    name: 'PT Logam Makmur Tambang Tbk',
    kind: 'HEDGING',
    sector: 'Pertambangan Emas & Lindung Nilai',
    basePrice: 2680,
    annualYieldPct: 6.8,
    volatility: 1.25,
    linkedPair: 'XAU/USD',
    correlation: 1.0,
    description: 'Emiten tambang emas murni dan cadangan logam mulia untuk lindung nilai terhadap inflasi.',
  },
  {
    id: 'sbnr_bond',
    ticker: 'SBNR',
    name: 'Obligasi Ritel Negara Seri R-26',
    kind: 'HEDGING',
    sector: 'Surat Utang Negara Pendapatan Tetap',
    basePrice: 100.0,
    annualYieldPct: 5.4,
    volatility: 0.07,
    linkedPair: 'USD/CHF',
    correlation: 0.4,
    description: 'Surat berharga negara berkupon tetap dengan risiko terukur dan proteksi nilai tukar.',
  },
];

export interface InvestmentHolding {
  id: string;
  instrumentId: string;
  ticker: string;
  name: string;
  kind: InvestmentKind;
  investedUsd: number;
  units: number;
  entryPrice: number;
  openedAt: number;
}

export interface CompanyState {
  id: string;
  ownerFullName: string;
  companyBaseName: string;
  companySuffix: CompanySuffix;
  companyFullName: string;
  characterStyle: CharacterStyleId;
  buildingStyle: BuildingStyleId;
  cashBalance: number;
  tradingBalance: number;
  investments: InvestmentHolding[];
  investorDebt: number;
  totalDebtRepaid: number;
  loanStageCount: number;
  bankruptcyCount: number;
  isBankrupt: boolean;
  createdAt: number;
}

export interface PublicCompanyPortfolio {
  id: string;
  ownerFullName: string;
  companyFullName: string;
  characterStyle: CharacterStyleId;
  buildingStyle: BuildingStyleId;
  cashBalance: number;
  tradingBalance: number;
  tradingEquity: number;
  floatingPnl: number;
  investmentValue: number;
  netWorth: number;
  roiPct: number;
  investorDebt: number;
  isBankrupt: boolean;
  openPositions: Position[];
  recentTrades: ClosedTrade[];
  investments: InvestmentHolding[];
  winCount: number;
  totalTrades: number;
  isOnline: boolean;
  updatedAt: number;
}

export function formatCompanyFullName(baseName: string, suffix: CompanySuffix): string {
  const cleaned = baseName
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/\b(Capital|Investment|Holdings|Securities|Ventures)\b$/i, '')
    .trim();
  const safeBase = cleaned || 'Nusantara';
  return `${safeBase} ${suffix}`;
}

export function createNewCompany(params: {
  id?: string;
  ownerFullName: string;
  companyBaseName: string;
  companySuffix: CompanySuffix;
  characterStyle: CharacterStyleId;
  buildingStyle: BuildingStyleId;
}): CompanyState {
  const fullName = params.ownerFullName.trim().slice(0, 40) || 'Trader CEO';
  const companyFullName = formatCompanyFullName(params.companyBaseName, params.companySuffix);
  return {
    id: params.id ?? `cmp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    ownerFullName: fullName,
    companyBaseName: params.companyBaseName.trim().slice(0, 28) || 'Nusantara',
    companySuffix: params.companySuffix,
    companyFullName,
    characterStyle: params.characterStyle,
    buildingStyle: params.buildingStyle,
    cashBalance: STARTING_CASH,
    tradingBalance: 0,
    investments: [],
    investorDebt: 0,
    totalDebtRepaid: 0,
    loanStageCount: 0,
    bankruptcyCount: 0,
    isBankrupt: false,
    createdAt: Date.now(),
  };
}

export function createInitialInvestmentPrices(): Record<string, number> {
  const map: Record<string, number> = {};
  for (const inst of INVESTMENT_INSTRUMENTS) {
    map[inst.id] = inst.basePrice;
  }
  return map;
}

export function stepInvestmentPrices(
  current: Record<string, number>,
  pairPrices: Record<PairSymbol, number>,
  prevPairPrices: Record<PairSymbol, number>,
  randomFn = Math.random
): Record<string, number> {
  const next: Record<string, number> = {};
  for (const inst of INVESTMENT_INSTRUMENTS) {
    const prevAsset = current[inst.id] ?? inst.basePrice;
    const currFx = pairPrices[inst.linkedPair];
    const prevFx = prevPairPrices[inst.linkedPair] || currFx;
    const fxPctDelta = prevFx > 0 ? (currFx - prevFx) / prevFx : 0;
    const yieldDrift = (inst.annualYieldPct / 100) * 0.0004;
    const noise = (randomFn() - 0.49) * inst.volatility * 0.004;
    const factor = 1 + fxPctDelta * inst.correlation * 1.4 + yieldDrift + noise;
    const rawNext = Math.max(inst.basePrice * 0.35, prevAsset * factor);
    next[inst.id] = Number(rawNext.toFixed(inst.basePrice >= 1000 ? 0 : 2));
  }
  return next;
}

export function computeInvestmentPortfolioValue(
  investments: InvestmentHolding[],
  assetPrices: Record<string, number>
): number {
  let total = 0;
  for (const h of investments) {
    const price = assetPrices[h.instrumentId] ?? h.entryPrice;
    total += h.units * price;
  }
  return Number(total.toFixed(2));
}

export function canUnlockInvestment(company: Pick<CompanyState, 'cashBalance' | 'investments'>): boolean {
  return company.cashBalance >= MIN_INVESTMENT_UNLOCK || company.investments.length > 0;
}

export function allocateTradingCapital(
  company: CompanyState,
  amountUsd: number
): { ok: boolean; company: CompanyState; error?: string } {
  const amt = Number(amountUsd.toFixed(2));
  if (!Number.isFinite(amt) || amt <= 0) {
    return { ok: false, company, error: 'Masukkan nominal saldo trading yang valid.' };
  }
  if (amt > company.cashBalance) {
    return {
      ok: false,
      company,
      error: `Kas perusahaan tidak cukup (tersedia $${company.cashBalance.toLocaleString()}).`,
    };
  }
  return {
    ok: true,
    company: {
      ...company,
      cashBalance: Number((company.cashBalance - amt).toFixed(2)),
      tradingBalance: Number((company.tradingBalance + amt).toFixed(2)),
      isBankrupt: false,
    },
  };
}

export function withdrawTradingCapital(
  company: CompanyState,
  amountUsd: number,
  freeTradingMargin: number
): { ok: boolean; company: CompanyState; error?: string } {
  const amt = Number(amountUsd.toFixed(2));
  if (!Number.isFinite(amt) || amt <= 0) {
    return { ok: false, company, error: 'Nominal penarikan harus lebih dari $0.' };
  }
  const maxWithdrawable = Math.min(company.tradingBalance, Math.max(0, freeTradingMargin));
  if (amt > maxWithdrawable) {
    return {
      ok: false,
      company,
      error: `Dana bebas di meja trading hanya $${maxWithdrawable.toFixed(2)}.`,
    };
  }
  return {
    ok: true,
    company: {
      ...company,
      cashBalance: Number((company.cashBalance + amt).toFixed(2)),
      tradingBalance: Number((company.tradingBalance - amt).toFixed(2)),
    },
  };
}

export function allocateInvestment(
  company: CompanyState,
  instrumentId: string,
  amountUsd: number,
  currentPrice: number
): { ok: boolean; company: CompanyState; error?: string } {
  const amt = Number(amountUsd.toFixed(2));
  const inst = INVESTMENT_INSTRUMENTS.find((i) => i.id === instrumentId);
  if (!inst) {
    return { ok: false, company, error: 'Instrumen investasi tidak ditemukan.' };
  }
  if (!Number.isFinite(amt) || amt <= 0) {
    return { ok: false, company, error: 'Nominal investasi tidak valid.' };
  }
  if (company.investments.length === 0 && company.cashBalance < MIN_INVESTMENT_UNLOCK) {
    return {
      ok: false,
      company,
      error: `Investasi & Lindung Nilai dikunci. Kas perusahaan minimal $${MIN_INVESTMENT_UNLOCK.toLocaleString()}.`,
    };
  }
  if (company.investments.length === 0 && amt < MIN_INVESTMENT_UNLOCK) {
    return {
      ok: false,
      company,
      error: `Minimal masuk investasi & hedging pertama adalah $${MIN_INVESTMENT_UNLOCK.toLocaleString()}.`,
    };
  }
  if (amt > company.cashBalance) {
    return {
      ok: false,
      company,
      error: `Kas perusahaan tidak mencukupi (tersedia $${company.cashBalance.toLocaleString()}).`,
    };
  }

  const safePrice = Math.max(0.01, currentPrice);
  const units = Number((amt / safePrice).toFixed(6));
  const newHolding: InvestmentHolding = {
    id: `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
    instrumentId: inst.id,
    ticker: inst.ticker,
    name: inst.name,
    kind: inst.kind,
    investedUsd: amt,
    units,
    entryPrice: safePrice,
    openedAt: Date.now(),
  };

  return {
    ok: true,
    company: {
      ...company,
      cashBalance: Number((company.cashBalance - amt).toFixed(2)),
      investments: [newHolding, ...company.investments],
    },
  };
}

export function liquidateInvestment(
  company: CompanyState,
  holdingId: string,
  currentPrice: number
): { ok: boolean; company: CompanyState; realizedPnl: number; proceeds: number } {
  const target = company.investments.find((h) => h.id === holdingId);
  if (!target) {
    return { ok: false, company, realizedPnl: 0, proceeds: 0 };
  }
  const proceeds = Number((target.units * Math.max(0.01, currentPrice)).toFixed(2));
  const realizedPnl = Number((proceeds - target.investedUsd).toFixed(2));
  return {
    ok: true,
    realizedPnl,
    proceeds,
    company: {
      ...company,
      cashBalance: Number((company.cashBalance + proceeds).toFixed(2)),
      investments: company.investments.filter((h) => h.id !== holdingId),
    },
  };
}

export function evaluateCompanyBankruptcy(
  company: CompanyState,
  openPositionsCount: number
): CompanyState {
  if (openPositionsCount > 0) return company;
  const liquid = company.cashBalance + company.tradingBalance;
  if (liquid < 1) {
    return {
      ...company,
      cashBalance: 0,
      tradingBalance: 0,
      isBankrupt: true,
      bankruptcyCount: company.isBankrupt ? company.bankruptcyCount : company.bankruptcyCount + 1,
    };
  }
  return company;
}

export function canRequestInvestorLoan(company: CompanyState, openPositionsCount: number): boolean {
  if (openPositionsCount > 0) return false;
  const liquid = company.cashBalance + company.tradingBalance;
  return (company.isBankrupt || liquid < 1) && company.investorDebt < MAX_TOTAL_DEBT;
}

export function mustCloseCompanyDueToDebt(company: CompanyState): boolean {
  return company.isBankrupt && company.investorDebt >= MAX_TOTAL_DEBT;
}

export function takeInvestorLoan(
  company: CompanyState,
  requestedAmount: number,
  openPositionsCount: number = 0
): { ok: boolean; company: CompanyState; error?: string } {
  if (openPositionsCount > 0) {
    return { ok: false, company, error: 'Tutup semua posisi trading terlebih dahulu.' };
  }
  const liquid = company.cashBalance + company.tradingBalance;
  if (!company.isBankrupt && liquid >= 1) {
    return { ok: false, company, error: 'Pinjaman investor hanya tersedia saat saldo perusahaan habis / bangkrut.' };
  }
  if (company.investorDebt >= MAX_TOTAL_DEBT) {
    return {
      ok: false,
      company,
      error: `Batas hutang investor $${MAX_TOTAL_DEBT.toLocaleString()} telah tercapai. Anda harus menutup perusahaan.`,
    };
  }
  const amt = Number(requestedAmount.toFixed(2));
  if (!Number.isFinite(amt) || amt <= 0) {
    return { ok: false, company, error: 'Nominal pinjaman tidak valid.' };
  }
  if (amt > MAX_LOAN_PER_STAGE) {
    return {
      ok: false,
      company,
      error: `Pinjaman investor diberikan bertahap maksimal $${MAX_LOAN_PER_STAGE.toLocaleString()} per pengajuan.`,
    };
  }
  const remainingRoom = MAX_TOTAL_DEBT - company.investorDebt;
  const granted = Math.min(amt, remainingRoom);

  return {
    ok: true,
    company: {
      ...company,
      cashBalance: Number((company.cashBalance + granted).toFixed(2)),
      investorDebt: Number((company.investorDebt + granted).toFixed(2)),
      loanStageCount: company.loanStageCount + 1,
      isBankrupt: false,
    },
  };
}

export function repayInvestorDebt(
  company: CompanyState,
  requestedAmount: number
): { ok: boolean; company: CompanyState; paid: number; error?: string } {
  if (company.investorDebt <= 0) {
    return { ok: false, company, paid: 0, error: 'Tidak ada hutang investor yang aktif.' };
  }
  const amt = Number(requestedAmount.toFixed(2));
  if (!Number.isFinite(amt) || amt <= 0) {
    return { ok: false, company, paid: 0, error: 'Masukkan nominal pelunasan yang valid.' };
  }
  if (amt > company.cashBalance) {
    return {
      ok: false,
      company,
      paid: 0,
      error: `Kas perusahaan tidak mencukupi (tersedia $${company.cashBalance.toLocaleString()}).`,
    };
  }
  const paid = Math.min(amt, company.investorDebt);
  return {
    ok: true,
    paid,
    company: {
      ...company,
      cashBalance: Number((company.cashBalance - paid).toFixed(2)),
      investorDebt: Number((company.investorDebt - paid).toFixed(2)),
      totalDebtRepaid: Number((company.totalDebtRepaid + paid).toFixed(2)),
    },
  };
}

export function computeCompanyNetWorth(
  company: Pick<CompanyState, 'cashBalance' | 'investments' | 'investorDebt'>,
  tradingEquity: number,
  assetPrices: Record<string, number>
): number {
  const invValue = computeInvestmentPortfolioValue(company.investments, assetPrices);
  return Number((company.cashBalance + tradingEquity + invValue - company.investorDebt).toFixed(2));
}
