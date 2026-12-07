import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMPANY_SUFFIXES,
  STARTING_CASH,
  MIN_INVESTMENT_UNLOCK,
  MAX_LOAN_PER_STAGE,
  MAX_TOTAL_DEBT,
  formatCompanyFullName,
  createNewCompany,
  allocateTradingCapital,
  withdrawTradingCapital,
  canUnlockInvestment,
  allocateInvestment,
  liquidateInvestment,
  evaluateCompanyBankruptcy,
  takeInvestorLoan,
  repayInvestorDebt,
  mustCloseCompanyDueToDebt,
  createInitialInvestmentPrices,
  computeCompanyNetWorth,
} from './companyEngine';

test('Company registration supports 5 suffixes and starts with $10,000 cash balance', () => {
  assert.equal(COMPANY_SUFFIXES.length, 5);
  assert.deepEqual([...COMPANY_SUFFIXES], ['Capital', 'Investment', 'Holdings', 'Securities', 'Ventures']);

  const company = createNewCompany({
    ownerFullName: 'Budi Santoso',
    companyBaseName: 'Garuda',
    companySuffix: 'Capital',
    characterStyle: 'exec_suit',
    buildingStyle: 'glass_tower',
  });

  assert.equal(company.ownerFullName, 'Budi Santoso');
  assert.equal(company.companyFullName, 'Garuda Capital');
  assert.equal(company.cashBalance, STARTING_CASH);
  assert.equal(company.cashBalance, 10000);
  assert.equal(company.tradingBalance, 0);
  assert.equal(company.investorDebt, 0);
  assert.equal(formatCompanyFullName('Merdeka Capital', 'Holdings'), 'Merdeka Holdings');
});

test('Trading allocation deducts exact amount from $10,000 cash and returns profits cleanly', () => {
  const cmp = createNewCompany({
    ownerFullName: 'Sari Dewi',
    companyBaseName: 'Nusantara',
    companySuffix: 'Securities',
    characterStyle: 'quant_blazer',
    buildingStyle: 'twin_towers',
  });

  const tooMuch = allocateTradingCapital(cmp, 12000);
  assert.equal(tooMuch.ok, false);

  const alloc = allocateTradingCapital(cmp, 4000);
  assert.equal(alloc.ok, true);
  assert.equal(alloc.company.cashBalance, 6000);
  assert.equal(alloc.company.tradingBalance, 4000);

  const withdraw = withdrawTradingCapital(alloc.company, 1500, 3500);
  assert.equal(withdraw.ok, true);
  assert.equal(withdraw.company.cashBalance, 7500);
  assert.equal(withdraw.company.tradingBalance, 2500);
});

test('Investment & Hedging is strictly locked below $50,000 and unlocks at >= $50,000', () => {
  const prices = createInitialInvestmentPrices();
  let cmp = createNewCompany({
    ownerFullName: 'Raka Pratama',
    companyBaseName: 'Mandala',
    companySuffix: 'Investment',
    characterStyle: 'mogul_gold',
    buildingStyle: 'neoclassic_bank',
  });

  assert.equal(canUnlockInvestment(cmp), false);
  const blocked = allocateInvestment(cmp, 'lmak_metal', 10000, prices['lmak_metal']);
  assert.equal(blocked.ok, false);

  // Simulate profitable trading withdrawal bringing cash to $52,000
  cmp = { ...cmp, cashBalance: 52000 };
  assert.equal(canUnlockInvestment(cmp), true);

  const belowMinEntry = allocateInvestment(cmp, 'lmak_metal', 30000, prices['lmak_metal']);
  assert.equal(belowMinEntry.ok, false);

  const okInvest = allocateInvestment(cmp, 'lmak_metal', MIN_INVESTMENT_UNLOCK, prices['lmak_metal']);
  assert.equal(okInvest.ok, true);
  assert.equal(okInvest.company.cashBalance, 2000);
  assert.equal(okInvest.company.investments.length, 1);

  const sold = liquidateInvestment(okInvest.company, okInvest.company.investments[0].id, prices['lmak_metal'] * 1.1);
  assert.equal(sold.ok, true);
  assert.ok(sold.realizedPnl > 4900);
  assert.ok(sold.company.cashBalance > 56900);
});

test('Bankruptcy resets from zero, staged investor loans cap at $5,000/stage, require repayment, and force closure at $50,000 debt', () => {
  const prices = createInitialInvestmentPrices();
  let cmp = createNewCompany({
    ownerFullName: 'Dimas Wijaya',
    companyBaseName: 'Elang',
    companySuffix: 'Ventures',
    characterStyle: 'cyber_analyst',
    buildingStyle: 'futuristic_hub',
  });

  // Wipe out trading and cash -> declared bankrupt
  cmp = { ...cmp, cashBalance: 0, tradingBalance: 0 };
  cmp = evaluateCompanyBankruptcy(cmp, 0);
  assert.equal(cmp.isBankrupt, true);
  assert.equal(cmp.bankruptcyCount, 1);

  // Loan strictly capped at $5,000 per stage
  const overCap = takeInvestorLoan(cmp, MAX_LOAN_PER_STAGE + 1000, 0);
  assert.equal(overCap.ok, false);

  const loan1 = takeInvestorLoan(cmp, MAX_LOAN_PER_STAGE, 0);
  assert.equal(loan1.ok, true);
  cmp = loan1.company;
  assert.equal(cmp.cashBalance, 5000);
  assert.equal(cmp.investorDebt, 5000);
  assert.equal(cmp.isBankrupt, false);

  // Simulate success -> repay loan from cash profits
  cmp = { ...cmp, cashBalance: 9000 };
  const repaid = repayInvestorDebt(cmp, 5000);
  assert.equal(repaid.ok, true);
  cmp = repaid.company;
  assert.equal(cmp.investorDebt, 0);
  assert.equal(cmp.cashBalance, 4000);
  assert.equal(cmp.totalDebtRepaid, 5000);

  // Simulate repeated failures reaching $50,000 debt cap
  for (let i = 0; i < 10; i++) {
    cmp = evaluateCompanyBankruptcy({ ...cmp, cashBalance: 0, tradingBalance: 0 }, 0);
    assert.equal(cmp.isBankrupt, true);
    const l = takeInvestorLoan(cmp, 5000, 0);
    assert.equal(l.ok, true);
    cmp = l.company;
  }
  assert.equal(cmp.investorDebt, MAX_TOTAL_DEBT);

  // Next bankruptcy at $50,000 debt forbids more borrowing and forces company closure
  cmp = evaluateCompanyBankruptcy({ ...cmp, cashBalance: 0, tradingBalance: 0 }, 0);
  assert.equal(mustCloseCompanyDueToDebt(cmp), true);
  const rejected = takeInvestorLoan(cmp, 5000, 0);
  assert.equal(rejected.ok, false);
  assert.equal(computeCompanyNetWorth(cmp, 0, prices), -50000);
});
