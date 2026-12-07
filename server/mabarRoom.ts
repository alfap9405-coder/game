import {
  PAIR_SPECS,
  PAIR_LIST,
  PairSymbol,
  TradeSide,
  Position,
  createInitialPriceMap,
  getBidAsk,
  calculatePositionPnl,
  calculateRequiredMargin,
  stepMarketPrice,
} from '../src/game/forexEngine';

export interface MabarPlayer {
  id: string;
  name: string;
  balance: number;
  equity: number;
  roiPct: number;
  positions: Position[];
  closedCount: number;
  wins: number;
  lastReaction?: string;
}

export interface MabarRoom {
  code: string;
  hostId: string;
  status: 'LOBBY' | 'RUNNING' | 'FINISHED';
  durationSec: number;
  remainingSec: number;
  startingBalance: number;
  prices: Record<PairSymbol, number>;
  players: Map<string, MabarPlayer>;
}

export class MabarRoomManager {
  public rooms = new Map<string, MabarRoom>();

  public generateRoomCode(): string {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    return code;
  }

  public createRoom(hostId: string, hostName: string, durationSec = 180): MabarRoom {
    let code = this.generateRoomCode();
    while (this.rooms.has(code)) {
      code = this.generateRoomCode();
    }
    const room: MabarRoom = {
      code,
      hostId,
      status: 'LOBBY',
      durationSec,
      remainingSec: durationSec,
      startingBalance: 5000,
      prices: createInitialPriceMap(),
      players: new Map(),
    };
    this.joinRoom(code, hostId, hostName);
    this.rooms.set(code, room);
    return room;
  }

  public joinRoom(code: string, playerId: string, playerName: string): MabarRoom | null {
    const room = this.rooms.get(code.toUpperCase());
    const target = room ?? Array.from(this.rooms.values()).find((r) => r.code === code.toUpperCase());
    if (!target) {
      return null;
    }
    if (!target.players.has(playerId)) {
      target.players.set(playerId, {
        id: playerId,
        name: playerName.trim().slice(0, 18) || 'Trader',
        balance: target.startingBalance,
        equity: target.startingBalance,
        roiPct: 0,
        positions: [],
        closedCount: 0,
        wins: 0,
      });
    }
    return target;
  }

  public openRoomAndJoin(hostId: string, hostName: string, durationSec = 180): MabarRoom {
    const room = this.createRoom(hostId, hostName, durationSec);
    room.players.set(hostId, {
      id: hostId,
      name: hostName.trim().slice(0, 18) || 'Host',
      balance: room.startingBalance,
      equity: room.startingBalance,
      roiPct: 0,
      positions: [],
      closedCount: 0,
      wins: 0,
    });
    return room;
  }

  public startRoom(code: string, requesterId: string): MabarRoom | null {
    const room = this.rooms.get(code.toUpperCase());
    if (!room || room.hostId !== requesterId) return null;
    room.status = 'RUNNING';
    room.remainingSec = room.durationSec;
    return room;
  }

  public openTrade(
    code: string,
    playerId: string,
    symbol: PairSymbol,
    side: TradeSide,
    lots: number
  ): { ok: boolean; error?: string } {
    const room = this.rooms.get(code.toUpperCase());
    if (!room) return { ok: false, error: 'Room tidak ditemukan.' };
    if (room.status !== 'RUNNING') return { ok: false, error: 'Pertandingan belum dimulai.' };
    const player = room.players.get(playerId);
    if (!player) return { ok: false, error: 'Pemain tidak ada di room.' };

    const safeLots = Math.max(0.01, Math.min(2.0, lots));
    const margin = calculateRequiredMargin(safeLots, 100, symbol);
    const usedMargin = player.positions.reduce((s, p) => s + p.marginUsed, 0);
    if (player.equity - usedMargin < margin) {
      return { ok: false, error: 'Free margin tidak cukup.' };
    }

    const spec = PAIR_SPECS[symbol];
    const { bid, ask } = getBidAsk(room.prices[symbol], spec);
    const entryPrice = side === 'BUY' ? ask : bid;

    player.positions.push({
      id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      symbol,
      side,
      lots: safeLots,
      entryPrice,
      stopLoss: null,
      takeProfit: null,
      openedAt: Date.now(),
      leverage: 100,
      marginUsed: margin,
    });

    this.recomputePlayerEquity(room, player);
    return { ok: true };
  }

  public closeTrade(code: string, playerId: string, positionId: string): boolean {
    const room = this.rooms.get(code.toUpperCase());
    if (!room) return false;
    const player = room.players.get(playerId);
    if (!player) return false;
    const idx = player.positions.findIndex((p) => p.id === positionId);
    if (idx === -1) return false;

    const pos = player.positions[idx];
    const spec = PAIR_SPECS[pos.symbol];
    const { bid, ask } = getBidAsk(room.prices[pos.symbol], spec);
    const { pnlUsd } = calculatePositionPnl(pos, bid, ask, spec);

    player.balance = Number((player.balance + pnlUsd).toFixed(2));
    player.closedCount += 1;
    if (pnlUsd > 0) player.wins += 1;
    player.positions.splice(idx, 1);
    this.recomputePlayerEquity(room, player);
    return true;
  }

  public tickRoom(code: string, elapsedSec = 1): MabarRoom | null {
    const room = this.rooms.get(code.toUpperCase());
    if (!room || room.status !== 'RUNNING') return null;

    for (const sym of PAIR_LIST) {
      room.prices[sym] = stepMarketPrice(room.prices[sym], PAIR_SPECS[sym], 0, Math.random());
    }

    room.remainingSec = Math.max(0, room.remainingSec - elapsedSec);
    for (const player of room.players.values()) {
      this.recomputePlayerEquity(room, player);
    }

    if (room.remainingSec <= 0) {
      for (const player of room.players.values()) {
        for (const pos of [...player.positions]) {
          this.closeTrade(room.code, player.id, pos.id);
        }
      }
      room.status = 'FINISHED';
    }
    return room;
  }

  private recomputePlayerEquity(room: MabarRoom, player: MabarPlayer): void {
    let floating = 0;
    for (const pos of player.positions) {
      const spec = PAIR_SPECS[pos.symbol];
      const { bid, ask } = getBidAsk(room.prices[pos.symbol], spec);
      floating += calculatePositionPnl(pos, bid, ask, spec).pnlUsd;
    }
    player.equity = Number((player.balance + floating).toFixed(2));
    player.roiPct = Number((((player.equity - room.startingBalance) / room.startingBalance) * 100).toFixed(2));
  }

  public serializeRoom(room: MabarRoom) {
    const leaderboard = Array.from(room.players.values())
      .map((p) => ({
        id: p.id,
        name: p.name,
        balance: p.balance,
        equity: p.equity,
        roiPct: p.roiPct,
        openPositions: p.positions.length,
        closedCount: p.closedCount,
        wins: p.wins,
        lastReaction: p.lastReaction,
        positions: p.positions,
      }))
      .sort((a, b) => b.equity - a.equity);

    return {
      code: room.code,
      hostId: room.hostId,
      status: room.status,
      durationSec: room.durationSec,
      remainingSec: room.remainingSec,
      startingBalance: room.startingBalance,
      prices: room.prices,
      leaderboard,
    };
  }
}
