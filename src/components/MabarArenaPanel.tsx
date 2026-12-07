import { useEffect, useRef, useState } from 'react';
import { Swords, Users, Play, LogOut, Trophy, Send, TrendingUp, TrendingDown } from 'lucide-react';
import { PAIR_SPECS, type PairSymbol, type Position, type TradeSide } from '../game/forexEngine';
import { soundEngine } from '../game/soundEngine';

interface MabarLeaderboardRow {
  id: string;
  name: string;
  balance: number;
  equity: number;
  roiPct: number;
  openPositions: number;
  closedCount: number;
  wins: number;
  lastReaction?: string;
  positions: Position[];
}

interface MabarRoomState {
  code: string;
  hostId: string;
  status: 'LOBBY' | 'RUNNING' | 'FINISHED';
  durationSec: number;
  remainingSec: number;
  startingBalance: number;
  prices: Record<PairSymbol, number>;
  leaderboard: MabarLeaderboardRow[];
}

interface RoomSummary {
  code: string;
  status: string;
  players: number;
  durationSec: number;
}

interface MabarArenaPanelProps {
  onClose: () => void;
  onRewardBonus: (amountUsd: number) => void;
}

export function MabarArenaPanel({ onClose, onRewardBonus }: MabarArenaPanelProps) {
  const wsRef = useRef<WebSocket | null>(null);
  const [connected, setConnected] = useState(false);
  const [playerId, setPlayerId] = useState<string>('');
  const [playerName, setPlayerName] = useState<string>('TraderNusantara');
  const [joinCode, setJoinCode] = useState<string>('');
  const [durationSec, setDurationSec] = useState<number>(180);
  const [rooms, setRooms] = useState<RoomSummary[]>([]);
  const [activeRoom, setActiveRoom] = useState<MabarRoomState | null>(null);
  const [selectedPair, setSelectedPair] = useState<PairSymbol>('EUR/USD');
  const [lots, setLots] = useState<number>(0.1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const rewardedRef = useRef<string | null>(null);

  useEffect(() => {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onopen = () => {
      setConnected(true);
      setErrorMsg(null);
    };
    ws.onclose = () => {
      setConnected(false);
    };
    ws.onerror = () => {
      setErrorMsg('Koneksi WebSocket Mabar terputus. Mencoba menyambung ulang...');
    };
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'welcome') {
          setPlayerId(msg.playerId);
        } else if (msg.type === 'room_list') {
          setRooms(msg.rooms || []);
        } else if (msg.type === 'room_state') {
          setActiveRoom(msg.room);
          setErrorMsg(null);
        } else if (msg.type === 'error') {
          setErrorMsg(msg.message);
        }
      } catch {
        // Ignore
      }
    };

    return () => {
      ws.close();
    };
  }, []);

  // Grant career bonus once when a Mabar match finishes
  useEffect(() => {
    if (activeRoom && activeRoom.status === 'FINISHED' && rewardedRef.current !== activeRoom.code) {
      rewardedRef.current = activeRoom.code;
      const myRank = activeRoom.leaderboard.findIndex((p) => p.id === playerId);
      const basePrize = myRank === 0 ? 1200 : myRank === 1 ? 650 : 300;
      onRewardBonus(basePrize);
      soundEngine.playUpgrade();
    }
  }, [activeRoom, playerId, onRewardBonus]);

  const send = (payload: Record<string, unknown>) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    } else {
      setErrorMsg('Server Mabar sedang menghubungkan...');
    }
  };

  const myData = activeRoom?.leaderboard.find((p) => p.id === playerId);
  const spec = PAIR_SPECS[selectedPair];
  const livePrice = activeRoom?.prices[selectedPair] ?? spec.basePrice;

  const handleTrade = (side: TradeSide) => {
    soundEngine.playOrderOpen(side);
    send({ type: 'open_trade', symbol: selectedPair, side, lots });
  };

  return (
    <div className="flex flex-col h-full text-slate-100">
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <Swords className="w-5 h-5 text-sky-400 shrink-0" />
          <div>
            <h2 className="font-display font-bold text-base leading-tight">Arena Mabar Forex</h2>
            <p className="text-xs text-slate-400">
              {connected ? 'WebSocket Terhubung' : 'Menghubungkan...'} · Duel Live Multi-Trader
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800/80 rounded-lg whitespace-nowrap"
        >
          Tutup
        </button>
      </div>

      <div className="flex-1 overflow-y-auto drawer-scroll p-4 space-y-4">
        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-950/70 border border-rose-700/60 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        {!activeRoom ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="mabar-name" className="block text-xs font-medium text-slate-300">
                Nama Trader Anda
              </label>
              <input
                id="mabar-name"
                type="text"
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                maxLength={18}
                className="w-full min-h-[44px] px-3 rounded-lg bg-slate-900 border border-slate-700 text-sm text-white focus:outline-none focus:border-sky-400"
                placeholder="Nama panggilan..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="text-sm font-semibold text-white">Buat Room Duel</div>
                <div className="flex items-center gap-2">
                  {[120, 180, 300].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => setDurationSec(sec)}
                      className={`flex-1 min-h-[40px] text-xs font-semibold rounded-lg border transition-colors ${
                        durationSec === sec
                          ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                          : 'bg-slate-800/70 border-slate-700 text-slate-300'
                      }`}
                    >
                      {sec / 60} Menit
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => send({ type: 'create_room', playerName, durationSec })}
                  className="w-full min-h-[44px] px-4 py-2 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm transition-colors"
                >
                  Buat Room Baru
                </button>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-3">
                <div className="text-sm font-semibold text-white">Gabung Pakai Kode</div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    maxLength={6}
                    aria-label="Kode Room Mabar"
                    placeholder="KODE5"
                    className="flex-1 min-h-[44px] px-3 rounded-lg bg-slate-950 border border-slate-700 font-mono text-sm uppercase text-white focus:outline-none focus:border-emerald-400"
                  />
                  <button
                    type="button"
                    onClick={() => send({ type: 'join_room', code: joinCode, playerName })}
                    className="min-h-[44px] px-4 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm whitespace-nowrap"
                  >
                    Gabung
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => send({ type: 'quick_join', playerName })}
                  className="w-full min-h-[44px] px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm border border-slate-700"
                >
                  Quick Join Arena Publik
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="font-semibold text-slate-300">Room Aktif</span>
                <button
                  type="button"
                  onClick={() => send({ type: 'list_rooms' })}
                  className="text-sky-400 hover:text-sky-300 font-medium"
                >
                  Segarkan
                </button>
              </div>
              {rooms.length === 0 ? (
                <p className="text-xs text-slate-500 py-3">Belum ada room aktif. Buat room baru untuk mulai mabar!</p>
              ) : (
                <div className="space-y-2">
                  {rooms.map((r) => (
                    <div
                      key={r.code}
                      className="flex items-center justify-between p-3 rounded-lg bg-slate-900 border border-slate-800"
                    >
                      <div className="text-xs">
                        <span className="font-mono font-bold text-sm text-white mr-2">{r.code}</span>
                        <span className="text-slate-400">
                          {r.players} Pemain · {r.durationSec / 60}m · {r.status}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => send({ type: 'join_room', code: r.code, playerName })}
                        className="min-h-[40px] px-3 rounded-lg bg-sky-500/20 text-sky-300 border border-sky-500/40 text-xs font-semibold"
                      >
                        Masuk
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Room Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-900 border border-slate-800">
              <div>
                <div className="text-xs text-slate-400">
                  Kode Room: <span className="font-mono font-bold text-white text-sm">{activeRoom.code}</span> ·{' '}
                  <span>{activeRoom.status}</span>
                </div>
                <div className="font-mono font-bold text-lg text-amber-400 tabular-nums">
                  {Math.floor(activeRoom.remainingSec / 60)}:
                  {String(activeRoom.remainingSec % 60).padStart(2, '0')}
                </div>
              </div>
              <div className="flex items-center gap-2">
                {activeRoom.status === 'LOBBY' && activeRoom.hostId === playerId && (
                  <button
                    type="button"
                    onClick={() => send({ type: 'start_room' })}
                    className="min-h-[44px] px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Play className="w-4 h-4" /> Mulai Duel
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    send({ type: 'leave_room' });
                    setActiveRoom(null);
                  }}
                  className="min-h-[44px] px-3 py-2 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5"
                >
                  <LogOut className="w-4 h-4" /> Keluar
                </button>
              </div>
            </div>

            {activeRoom.status === 'LOBBY' && (
              <div className="p-3.5 rounded-xl bg-sky-950/35 border border-sky-800/50 text-xs text-sky-200 flex items-center gap-2.5">
                <Users className="w-4 h-4 shrink-0 text-sky-400" />
                <span>
                  Bagikan kode <strong className="font-mono text-white">{activeRoom.code}</strong> ke teman untuk mabar, atau tekan Mulai Duel untuk memulai langsung!
                </span>
              </div>
            )}

            {activeRoom.status === 'RUNNING' && (
              <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-1.5 overflow-x-auto pb-1 min-w-0 flex-1">
                    {(Object.keys(PAIR_SPECS) as PairSymbol[]).map((sym) => (
                      <button
                        key={sym}
                        type="button"
                        onClick={() => setSelectedPair(sym)}
                        className={`min-h-[38px] px-2.5 rounded-lg text-xs font-mono font-bold whitespace-nowrap shrink-0 transition-colors ${
                          selectedPair === sym
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-800 text-slate-300 hover:text-white'
                        }`}
                      >
                        {sym}
                      </button>
                    ))}
                  </div>
                  <div className="font-mono text-base font-bold text-white tabular-nums shrink-0">
                    {livePrice.toFixed(spec.decimals)}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Lot:</span>
                  {[0.05, 0.1, 0.25, 0.5].map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLots(l)}
                      className={`min-h-[38px] px-2.5 rounded-md font-mono text-xs font-semibold ${
                        lots === l ? 'bg-slate-200 text-slate-950' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {l}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleTrade('BUY')}
                    className="min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-1.5"
                  >
                    <TrendingUp className="w-4 h-4" /> BUY {selectedPair}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTrade('SELL')}
                    className="min-h-[48px] rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-sm flex items-center justify-center gap-1.5"
                  >
                    <TrendingDown className="w-4 h-4" /> SELL {selectedPair}
                  </button>
                </div>

                {myData && myData.positions.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-slate-800">
                    <div className="text-xs font-semibold text-slate-400">Posisi Mabar Aktif</div>
                    {myData.positions.map((pos) => (
                      <div key={pos.id} className="flex items-center justify-between text-xs p-2 rounded-lg bg-slate-950">
                        <span className="font-mono">
                          <strong className={pos.side === 'BUY' ? 'text-emerald-400' : 'text-rose-400'}>
                            {pos.side}
                          </strong>{' '}
                          {pos.symbol} ({pos.lots}) @ {pos.entryPrice.toFixed(PAIR_SPECS[pos.symbol].decimals)}
                        </span>
                        <button
                          type="button"
                          onClick={() => send({ type: 'close_trade', positionId: pos.id })}
                          className="min-h-[34px] px-2.5 rounded bg-slate-800 hover:bg-slate-700 text-white font-semibold"
                        >
                          Tutup
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-1">
                  {['Bullish!', 'Gas TP!', 'Waspada SL!'].map((msg) => (
                    <button
                      key={msg}
                      type="button"
                      onClick={() => send({ type: 'reaction', text: msg })}
                      className="min-h-[36px] px-2.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-xs text-slate-300 flex items-center gap-1"
                    >
                      <Send className="w-3 h-3" /> {msg}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Live Leaderboard */}
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
                <Trophy className="w-4 h-4 text-amber-400" /> Peringkat Live ({activeRoom.leaderboard.length} Pemain)
              </div>
              <div className="space-y-1.5">
                {activeRoom.leaderboard.map((p, idx) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between p-3 rounded-xl border ${
                      p.id === playerId
                        ? 'bg-sky-950/40 border-sky-500/50'
                        : 'bg-slate-900 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono font-bold text-sm text-amber-400 w-5">#{idx + 1}</span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">
                          {p.name} {p.id === playerId ? '(Anda)' : ''}
                        </div>
                        <div className="text-xs text-slate-400">
                          {p.openPositions} aktif · {p.wins}/{p.closedCount} win
                          {p.lastReaction ? ` · "${p.lastReaction}"` : ''}
                        </div>
                      </div>
                    </div>
                    <div className="text-right font-mono tabular-nums">
                      <div className="text-sm font-bold text-white">${p.equity.toFixed(0)}</div>
                      <div className={`text-xs font-semibold ${p.roiPct >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {p.roiPct >= 0 ? '+' : ''}
                        {p.roiPct.toFixed(2)}%
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
