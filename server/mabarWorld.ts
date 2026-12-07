import type { PublicCompanyPortfolio } from '../src/game/companyEngine';

const BOT_COMPANIES: PublicCompanyPortfolio[] = [
  {
    id: 'bot_garuda_cap',
    ownerFullName: 'Arief Rahardjo',
    companyFullName: 'Garuda Capital',
    characterStyle: 'exec_suit',
    buildingStyle: 'glass_tower',
    cashBalance: 84000,
    tradingBalance: 25000,
    tradingEquity: 26800,
    floatingPnl: 1800,
    investmentValue: 145000,
    netWorth: 255800,
    roiPct: 22.4,
    investorDebt: 0,
    isBankrupt: false,
    openPositions: [],
    recentTrades: [],
    investments: [
      {
        id: 'inv_bot_1',
        instrumentId: 'bnus_bank',
        ticker: 'BNUS',
        name: 'PT Bank Nusantara Sentosa Tbk',
        kind: 'SAHAM',
        investedUsd: 95000,
        units: 10.61,
        entryPrice: 8950,
        openedAt: Date.now() - 3600000,
      },
    ],
    winCount: 14,
    totalTrades: 18,
    isOnline: true,
    updatedAt: Date.now(),
  },
  {
    id: 'bot_nusantara_inv',
    ownerFullName: 'Siti Aminah',
    companyFullName: 'Nusantara Investment',
    characterStyle: 'quant_blazer',
    buildingStyle: 'neoclassic_bank',
    cashBalance: 62000,
    tradingBalance: 15000,
    tradingEquity: 15900,
    floatingPnl: 900,
    investmentValue: 98000,
    netWorth: 175900,
    roiPct: 18.2,
    investorDebt: 0,
    isBankrupt: false,
    openPositions: [],
    recentTrades: [],
    investments: [
      {
        id: 'inv_bot_2',
        instrumentId: 'tkom_infra',
        ticker: 'TKOM',
        name: 'PT Telekomindo Jaringan Tbk',
        kind: 'SAHAM',
        investedUsd: 65000,
        units: 17.85,
        entryPrice: 3640,
        openedAt: Date.now() - 7200000,
      },
    ],
    winCount: 11,
    totalTrades: 15,
    isOnline: true,
    updatedAt: Date.now(),
  },
  {
    id: 'bot_batavia_hold',
    ownerFullName: 'Hendrik Wijaya',
    companyFullName: 'Batavia Holdings',
    characterStyle: 'mogul_gold',
    buildingStyle: 'twin_towers',
    cashBalance: 115000,
    tradingBalance: 40000,
    tradingEquity: 43200,
    floatingPnl: 3200,
    investmentValue: 210000,
    netWorth: 368200,
    roiPct: 34.6,
    investorDebt: 0,
    isBankrupt: false,
    openPositions: [],
    recentTrades: [],
    investments: [
      {
        id: 'inv_bot_3',
        instrumentId: 'lmak_metal',
        ticker: 'LMAK',
        name: 'PT Logam Makmur Tambang Tbk',
        kind: 'HEDGING',
        investedUsd: 130000,
        units: 48.5,
        entryPrice: 2680.0,
        openedAt: Date.now() - 10800000,
      },
    ],
    winCount: 22,
    totalTrades: 27,
    isOnline: true,
    updatedAt: Date.now(),
  },
  {
    id: 'bot_java_sec',
    ownerFullName: 'Dewi Lestari',
    companyFullName: 'Java Securities',
    characterStyle: 'cyber_analyst',
    buildingStyle: 'futuristic_hub',
    cashBalance: 48000,
    tradingBalance: 20000,
    tradingEquity: 19400,
    floatingPnl: -600,
    investmentValue: 74000,
    netWorth: 141400,
    roiPct: 9.8,
    investorDebt: 0,
    isBankrupt: false,
    openPositions: [],
    recentTrades: [],
    investments: [
      {
        id: 'inv_bot_4',
        instrumentId: 'inma_ind',
        ticker: 'INMA',
        name: 'PT Indomotor Manufaktur Tbk',
        kind: 'SAHAM',
        investedUsd: 50000,
        units: 9.22,
        entryPrice: 5420,
        openedAt: Date.now() - 5000000,
      },
    ],
    winCount: 9,
    totalTrades: 14,
    isOnline: true,
    updatedAt: Date.now(),
  },
  {
    id: 'bot_borneo_vent',
    ownerFullName: 'Bambang Sutrisno',
    companyFullName: 'Borneo Ventures',
    characterStyle: 'exec_suit',
    buildingStyle: 'glass_tower',
    cashBalance: 31000,
    tradingBalance: 10000,
    tradingEquity: 11100,
    floatingPnl: 1100,
    investmentValue: 52000,
    netWorth: 94100,
    roiPct: 14.1,
    investorDebt: 0,
    isBankrupt: false,
    openPositions: [],
    recentTrades: [],
    investments: [
      {
        id: 'inv_bot_5',
        instrumentId: 'sbnr_bond',
        ticker: 'SBNR',
        name: 'Obligasi Ritel Negara Seri R-26',
        kind: 'HEDGING',
        investedUsd: 35000,
        units: 350,
        entryPrice: 100,
        openedAt: Date.now() - 4000000,
      },
    ],
    winCount: 7,
    totalTrades: 10,
    isOnline: true,
    updatedAt: Date.now(),
  },
];

export class MabarWorldManager {
  public companies = new Map<string, PublicCompanyPortfolio>();
  private socketToCompany = new Map<string, string>();

  constructor(startWithBots = true) {
    if (startWithBots) {
      for (const bot of BOT_COMPANIES) {
        this.companies.set(bot.id, { ...bot });
      }
    }
  }

  public registerOrSync(playerId: string, portfolio: PublicCompanyPortfolio): PublicCompanyPortfolio[] {
    const clean: PublicCompanyPortfolio = {
      ...portfolio,
      ownerFullName: String(portfolio.ownerFullName || 'Trader').slice(0, 40),
      companyFullName: String(portfolio.companyFullName || 'Nusantara Capital').slice(0, 48),
      isOnline: true,
      updatedAt: Date.now(),
    };
    this.companies.set(clean.id, clean);
    this.socketToCompany.set(playerId, clean.id);
    return this.getSortedDirectory();
  }

  public disconnectSocket(playerId: string): PublicCompanyPortfolio[] | null {
    const companyId = this.socketToCompany.get(playerId);
    this.socketToCompany.delete(playerId);
    if (!companyId) return null;
    const existing = this.companies.get(companyId);
    if (!existing) return null;
    this.companies.set(companyId, {
      ...existing,
      isOnline: false,
      updatedAt: Date.now(),
    });
    return this.getSortedDirectory();
  }

  public closeCompany(playerId: string, companyId: string): PublicCompanyPortfolio[] {
    this.companies.delete(companyId);
    if (this.socketToCompany.get(playerId) === companyId) {
      this.socketToCompany.delete(playerId);
    }
    return this.getSortedDirectory();
  }

  public getCompanyPortfolio(companyId: string): PublicCompanyPortfolio | null {
    return this.companies.get(companyId) ?? null;
  }

  public getSortedDirectory(): PublicCompanyPortfolio[] {
    for (const [id, comp] of this.companies.entries()) {
      if (id.startsWith('bot_')) {
        const delta = (Math.random() - 0.48) * 450;
        const newNet = Math.max(50000, comp.netWorth + delta);
        const newRoi = Number((comp.roiPct + (delta > 0 ? 0.05 : -0.04)).toFixed(1));
        this.companies.set(id, {
          ...comp,
          netWorth: Number(newNet.toFixed(2)),
          roiPct: newRoi,
          updatedAt: Date.now(),
        });
      }
    }

    return Array.from(this.companies.values()).sort((a, b) => {
      if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
      return b.netWorth - a.netWorth;
    });
  }
}
