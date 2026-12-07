import test from 'node:test';
import assert from 'node:assert/strict';
import { MabarRoomManager } from './mabarRoom';

test('MabarRoomManager creates room, allows join, starts battle, and ranks leaderboard', () => {
  const mgr = new MabarRoomManager();
  const room = mgr.openRoomAndJoin('p1', 'AlphaTrader', 60);
  assert.equal(room.players.size, 1);
  assert.equal(room.status, 'LOBBY');

  const joined = mgr.joinRoom(room.code, 'p2', 'BetaScalper');
  assert.ok(joined);
  assert.equal(joined.players.size, 2);

  const started = mgr.startRoom(room.code, 'p1');
  assert.ok(started);
  assert.equal(started.status, 'RUNNING');

  const tradeRes = mgr.openTrade(room.code, 'p1', 'EUR/USD', 'BUY', 0.2);
  assert.equal(tradeRes.ok, true);

  mgr.tickRoom(room.code, 1);
  const serialized = mgr.serializeRoom(room);
  assert.equal(serialized.leaderboard.length, 2);
  assert.equal(serialized.remainingSec, 59);
});

import { MabarWorldManager } from './mabarWorld';

test('MabarWorldManager syncs public stock/trading and investment portfolios across online players and removes closed companies', () => {
  const world = new MabarWorldManager(false);

  const dir1 = world.registerOrSync('sock_1', {
    id: 'cmp_1',
    ownerFullName: 'Budi Santoso',
    companyFullName: 'Garuda Capital',
    characterStyle: 'exec_suit',
    buildingStyle: 'glass_tower',
    cashBalance: 6000,
    tradingBalance: 4000,
    tradingEquity: 4650,
    floatingPnl: 650,
    investmentValue: 0,
    netWorth: 10650,
    roiPct: 6.5,
    investorDebt: 0,
    isBankrupt: false,
    openPositions: [],
    recentTrades: [],
    investments: [],
    winCount: 2,
    totalTrades: 3,
    isOnline: true,
    updatedAt: Date.now(),
  });
  assert.equal(dir1.length, 1);

  const dir2 = world.registerOrSync('sock_2', {
    id: 'cmp_2',
    ownerFullName: 'Rina Kusuma',
    companyFullName: 'Cakrawala Holdings',
    characterStyle: 'quant_blazer',
    buildingStyle: 'twin_towers',
    cashBalance: 4000,
    tradingBalance: 8000,
    tradingEquity: 10500,
    floatingPnl: 2500,
    investmentValue: 52000,
    netWorth: 66500,
    roiPct: 565,
    investorDebt: 0,
    isBankrupt: false,
    openPositions: [],
    recentTrades: [],
    investments: [
      {
        id: 'inv_1',
        instrumentId: 'hedge_xau',
        ticker: 'XAU-HEDGE',
        name: 'Brankas Lindung Nilai Emas',
        kind: 'HEDGING',
        investedUsd: 50000,
        units: 18.9,
        entryPrice: 2645,
        openedAt: Date.now(),
      },
    ],
    winCount: 6,
    totalTrades: 7,
    isOnline: true,
    updatedAt: Date.now(),
  });

  assert.equal(dir2.length, 2);
  assert.equal(dir2[0].companyFullName, 'Cakrawala Holdings');
  assert.equal(dir2[0].investments.length, 1);

  const afterDisconnect = world.disconnectSocket('sock_1');
  assert.ok(afterDisconnect);
  assert.equal(world.getCompanyPortfolio('cmp_1')?.isOnline, false);

  const afterClose = world.closeCompany('sock_2', 'cmp_2');
  assert.equal(afterClose.length, 1);
  assert.equal(world.getCompanyPortfolio('cmp_2'), null);
});
