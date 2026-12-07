import { useState } from 'react';
import { Wallet, AlertTriangle, Landmark, RotateCcw, ArrowRightLeft } from 'lucide-react';
import {
  MAX_LOAN_PER_STAGE,
  MAX_TOTAL_DEBT,
  canRequestInvestorLoan,
  mustCloseCompanyDueToDebt,
  type CompanyState,
} from '../game/companyEngine';

interface TradingAllocationModalProps {
  company: CompanyState;
  freeTradingMargin: number;
  onAllocate: (amountUsd: number) => void;
  onWithdraw: (amountUsd: number) => void;
  onClose: () => void;
}

export function TradingAllocationModal({
  company,
  freeTradingMargin,
  onAllocate,
  onWithdraw,
  onClose,
}: TradingAllocationModalProps) {
  const [mode, setMode] = useState<'deposit' | 'withdraw'>('deposit');
  const [amount, setAmount] = useState<string>(
    String(Math.min(Math.max(1000, Math.floor(company.cashBalance * 0.5)), Math.floor(company.cashBalance)) || 1000)
  );

  const presets = [1000, 2500, 5000, 10000].filter((p) =>
    mode === 'deposit' ? p <= company.cashBalance : p <= freeTradingMargin
  );

  const submit = () => {
    const val = Number(amount) || 0;
    if (mode === 'deposit') onAllocate(val);
    else onWithdraw(val);
  };

  return (
    <div className="fixed inset-0 z-30 bg-[#05080f]/80 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#0c1322] border border-slate-800 shadow-2xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Wallet className="w-5 h-5 text-emerald-400 shrink-0" />
            <div>
              <h2 className="font-display font-bold text-lg text-white">
                Alokasi Saldo Trading
              </h2>
              <p className="text-xs text-slate-400">
                Masukkan nominal saldo yang ingin dipakai untuk trading (otomatis memotong kas utama).
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[36px] px-3 rounded-lg bg-slate-800 text-xs font-semibold text-slate-300"
          >
            Tutup
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-slate-400">Kas Perusahaan</div>
            <div className="font-mono font-bold text-base text-white tabular-nums">
              ${Math.round(company.cashBalance).toLocaleString()}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-slate-400">Saldo Meja Trading</div>
            <div className="font-mono font-bold text-base text-emerald-400 tabular-nums">
              ${Math.round(company.tradingBalance).toLocaleString()}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setMode('deposit')}
            className={`min-h-[40px] rounded-xl text-xs font-bold ${
              mode === 'deposit'
                ? 'bg-emerald-500 text-slate-950'
                : 'bg-slate-900 text-slate-300 border border-slate-800'
            }`}
          >
            Setor ke Trading
          </button>
          <button
            type="button"
            onClick={() => setMode('withdraw')}
            className={`min-h-[40px] rounded-xl text-xs font-bold flex items-center justify-center gap-1 ${
              mode === 'withdraw'
                ? 'bg-sky-500 text-slate-950'
                : 'bg-slate-900 text-slate-300 border border-slate-800'
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" /> Tarik ke Kas
          </button>
        </div>

        <div className="space-y-2">
          <label htmlFor="trading-alloc-input" className="block text-xs font-semibold text-slate-300">
            {mode === 'deposit' ? 'Nominal Saldo yang Ditradingkan (USD)' : 'Nominal Ditarik ke Kas Utama (USD)'}
          </label>
          <input
            id="trading-alloc-input"
            type="number"
            min={100}
            step={100}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full min-h-[46px] px-3.5 rounded-xl bg-slate-950 border border-slate-700 font-mono text-base font-bold text-white"
          />
          <div className="flex flex-wrap gap-1.5">
            {presets.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setAmount(String(p))}
                className="min-h-[36px] px-3 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 font-mono text-xs font-bold text-slate-200"
              >
                ${p.toLocaleString()}
              </button>
            ))}
            <button
              type="button"
              onClick={() =>
                setAmount(
                  String(Math.floor(mode === 'deposit' ? company.cashBalance : freeTradingMargin))
                )
              }
              className="min-h-[36px] px-3 rounded-lg bg-amber-500/20 border border-amber-500/40 font-mono text-xs font-bold text-amber-300"
            >
              Semua
            </button>
          </div>
        </div>

        <button
          type="button"
          data-testid="confirm-trading-allocation"
          onClick={submit}
          className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm"
        >
          {mode === 'deposit' ? 'Potong Kas & Mulai Trading' : 'Tarik Dana ke Kas Perusahaan'}
        </button>
      </div>
    </div>
  );
}

interface BankruptcyLoanModalProps {
  company: CompanyState;
  openPositionsCount: number;
  onTakeLoan: (amountUsd: number) => void;
  onRepayDebt: (amountUsd: number) => void;
  onCloseCompany: () => void;
  onCloseModal: () => void;
}

export function BankruptcyLoanModal({
  company,
  openPositionsCount,
  onTakeLoan,
  onRepayDebt,
  onCloseCompany,
  onCloseModal,
}: BankruptcyLoanModalProps) {
  const [loanAmount, setLoanAmount] = useState<number>(MAX_LOAN_PER_STAGE);
  const [repayInput, setRepayInput] = useState<string>(
    String(Math.min(company.cashBalance, company.investorDebt))
  );

  const forcedClose = mustCloseCompanyDueToDebt(company);
  const canBorrow = canRequestInvestorLoan(company, openPositionsCount);
  const remainingDebtCap = Math.max(0, MAX_TOTAL_DEBT - company.investorDebt);

  return (
    <div className="fixed inset-0 z-40 bg-[#05080f]/85 flex items-center justify-center p-4">
      <div
        data-testid="bankruptcy-loan-modal"
        className="w-full max-w-md rounded-2xl bg-[#0c1322] border border-slate-800 shadow-2xl p-5 space-y-4"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            {company.isBankrupt ? (
              <AlertTriangle className="w-6 h-6 text-rose-400 shrink-0" />
            ) : (
              <Landmark className="w-5 h-5 text-amber-400 shrink-0" />
            )}
            <div>
              <div className="text-xs font-semibold text-rose-400">
                {company.isBankrupt ? 'Status: Perusahaan Bangkrut' : 'Keuangan & Pinjaman Investor'}
              </div>
              <h2 className="font-display font-bold text-xl text-white">
                {forcedClose
                  ? 'Batas Hutang $50.000 Tercapai'
                  : company.isBankrupt
                  ? 'Saldo Habis — Mulai dari Nol'
                  : company.companyFullName}
              </h2>
            </div>
          </div>
          {!company.isBankrupt && (
            <button
              type="button"
              onClick={onCloseModal}
              className="min-h-[36px] px-3 rounded-lg bg-slate-800 text-xs font-semibold text-slate-300"
            >
              Tutup
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-slate-400">Kas Saat Ini</div>
            <div className="font-mono font-bold text-base text-white tabular-nums">
              ${Math.round(company.cashBalance).toLocaleString()}
            </div>
          </div>
          <div className="p-3 rounded-xl bg-slate-900 border border-slate-800">
            <div className="text-slate-400">Hutang Investor</div>
            <div className="font-mono font-bold text-base text-rose-400 tabular-nums">
              ${Math.round(company.investorDebt).toLocaleString()} / ${MAX_TOTAL_DEBT.toLocaleString()}
            </div>
          </div>
        </div>

        {forcedClose ? (
          <div className="p-3.5 rounded-xl bg-rose-950/60 border border-rose-700/60 text-xs text-rose-200 leading-relaxed">
            Perusahaan Anda mengalami kebangkrutan dengan total pinjaman investor mencapai batas maksimal{' '}
            <strong className="font-mono">${MAX_TOTAL_DEBT.toLocaleString()}</strong>. Anda wajib menutup perusahaan dan membangun nama perusahaan baru dari awal.
          </div>
        ) : canBorrow ? (
          <div className="p-3.5 rounded-xl bg-slate-900 border border-amber-500/40 space-y-3">
            <div className="text-xs text-slate-300 leading-relaxed">
              Trading gagal dan saldo habis. Anda dapat mengajukan{' '}
              <strong className="text-amber-300">Dana Pinjaman Investor bertahap maksimal $5.000</strong>{' '}
              (wajib dikembalikan saat profit) atau memilih menutup perusahaan.
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[1000, 2500, 5000]
                .filter((amt) => amt <= remainingDebtCap)
                .map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setLoanAmount(amt)}
                    className={`min-h-[42px] rounded-xl font-mono text-xs font-bold border ${
                      loanAmount === amt
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-950 text-slate-200 border-slate-700'
                    }`}
                  >
                    ${amt.toLocaleString()}
                  </button>
                ))}
            </div>
            <button
              type="button"
              data-testid="take-investor-loan-btn"
              onClick={() => onTakeLoan(Math.min(loanAmount, MAX_LOAN_PER_STAGE, remainingDebtCap))}
              className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm"
            >
              Ambil Pinjaman Investor (${Math.min(loanAmount, MAX_LOAN_PER_STAGE, remainingDebtCap).toLocaleString()})
            </button>
          </div>
        ) : company.investorDebt > 0 ? (
          <div className="p-3.5 rounded-xl bg-slate-900 border border-emerald-500/40 space-y-3">
            <div className="text-xs text-slate-300">
              Wajib lunasi pinjaman investor dari hasil profit Anda untuk membersihkan neraca perusahaan.
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                min={100}
                max={Math.min(company.cashBalance, company.investorDebt)}
                value={repayInput}
                onChange={(e) => setRepayInput(e.target.value)}
                aria-label="Nominal Bayar Hutang"
                className="flex-1 min-h-[44px] px-3 rounded-xl bg-slate-950 border border-slate-700 font-mono text-sm text-white"
              />
              <button
                type="button"
                onClick={() => onRepayDebt(Number(repayInput) || 0)}
                className="min-h-[44px] px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                Lunasi Hutang
              </button>
            </div>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-300">
            Neraca perusahaan sehat tanpa hutang investor. Anda dapat terus mengembangkan kas lewat Trading dan Investasi.
          </div>
        )}

        <button
          type="button"
          data-testid="close-company-reset-btn"
          onClick={onCloseCompany}
          className="w-full min-h-[44px] rounded-xl bg-rose-950/70 hover:bg-rose-900/80 border border-rose-700/60 text-rose-200 font-semibold text-xs flex items-center justify-center gap-2"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Tutup Perusahaan &amp; Bangun Nama Baru dari Awal</span>
        </button>
      </div>
    </div>
  );
}
