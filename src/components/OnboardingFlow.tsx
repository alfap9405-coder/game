import { useState } from 'react';
import { Building2, UserCheck, ArrowRight, ArrowLeft, Users } from 'lucide-react';
import {
  BUILDING_OPTIONS,
  CHARACTER_OPTIONS,
  COMPANY_SUFFIXES,
  STARTING_CASH,
  formatCompanyFullName,
  type BuildingStyleId,
  type CharacterStyleId,
  type CompanySuffix,
} from '../game/companyEngine';

export interface OnboardingDraft {
  ownerFullName: string;
  companyBaseName: string;
  companySuffix: CompanySuffix;
  characterStyle: CharacterStyleId;
  buildingStyle: BuildingStyleId;
}

interface OnboardingFlowProps {
  draft: OnboardingDraft;
  onlineCount: number;
  onChangeDraft: (next: OnboardingDraft) => void;
  onComplete: (finalDraft: OnboardingDraft) => void;
}

export function OnboardingFlow({
  draft,
  onlineCount,
  onChangeDraft,
  onComplete,
}: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2>(1);
  const [error, setError] = useState<string | null>(null);

  const previewCompanyName = formatCompanyFullName(draft.companyBaseName, draft.companySuffix);

  const handleStep1Next = () => {
    const cleanOwner = draft.ownerFullName.trim();
    const cleanCompany = draft.companyBaseName.trim();
    if (cleanOwner.length < 2) {
      setError('Masukkan nama lengkap Anda (minimal 2 huruf).');
      return;
    }
    if (cleanCompany.length < 2) {
      setError('Masukkan nama perusahaan Anda (minimal 2 huruf).');
      return;
    }
    setError(null);
    setStep(2);
  };

  const handleFinish = () => {
    setError(null);
    onComplete(draft);
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none flex flex-col justify-end lg:justify-center lg:items-start p-3 sm:p-8">
      <div className="pointer-events-auto w-full max-w-lg max-h-[72vh] lg:max-h-[90vh] overflow-y-auto drawer-scroll rounded-2xl bg-[#0a101d]/95 border border-slate-800 shadow-2xl p-4 sm:p-6 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-xs font-semibold text-amber-400">
              {step === 1 ? 'Langkah 1 dari 2 · Identitas Perusahaan' : 'Langkah 2 dari 2 · Karakter & Gedung'}
            </div>
            <h1 className="font-display font-bold text-xl sm:text-2xl text-white mt-0.5">
              {step === 1 ? 'Bangun Perusahaan Mabar Anda' : 'Pilih Karakter & Bentuk Gedung'}
            </h1>
            <p className="text-xs text-slate-400 mt-1">
              Semua trader terhubung langsung di bursa mabar global dengan modal awal ${STARTING_CASH.toLocaleString()}.
            </p>
          </div>
          <div className="shrink-0 text-right font-mono text-xs text-sky-300">
            <div className="flex items-center justify-end gap-1">
              <Users className="w-3.5 h-3.5" />
              <span className="tabular-nums">{onlineCount} Aktif</span>
            </div>
          </div>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-700/60 text-xs text-rose-200">
            {error}
          </div>
        )}

        {step === 1 ? (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="owner-fullname" className="block text-xs font-semibold text-slate-300">
                Nama Lengkap Anda
              </label>
              <input
                id="owner-fullname"
                type="text"
                value={draft.ownerFullName}
                maxLength={40}
                onChange={(e) => onChangeDraft({ ...draft, ownerFullName: e.target.value })}
                placeholder="Contoh: Budi Santoso"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="company-basename" className="block text-xs font-semibold text-slate-300">
                Nama Perusahaan
              </label>
              <input
                id="company-basename"
                type="text"
                value={draft.companyBaseName}
                maxLength={28}
                onChange={(e) => onChangeDraft({ ...draft, companyBaseName: e.target.value })}
                placeholder="Contoh: Garuda / Nusantara"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-slate-950 border border-slate-700 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-300">Pilih 5 Akhiran Nama Perusahaan</div>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {COMPANY_SUFFIXES.map((suffix) => {
                  const active = draft.companySuffix === suffix;
                  return (
                    <button
                      key={suffix}
                      type="button"
                      onClick={() => onChangeDraft({ ...draft, companySuffix: suffix })}
                      className={`min-h-[42px] px-2 rounded-xl text-xs font-bold transition-colors border ${
                        active
                          ? 'bg-amber-500 text-slate-950 border-amber-400'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:text-white'
                      }`}
                    >
                      {suffix}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
              <span className="text-xs text-slate-400">Nama Resmi di Papan Gedung</span>
              <span className="font-display font-bold text-sm text-white truncate">{previewCompanyName}</span>
            </div>

            <button
              type="button"
              data-testid="onboarding-login-next"
              onClick={handleStep1Next}
              className="w-full min-h-[48px] px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors"
            >
              <span>Login &amp; Pilih Karakter</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Character Selection */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <UserCheck className="w-4 h-4 text-sky-400" />
                <span>Pilih Karakter Animasi (Tampil Live di Plaza)</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {CHARACTER_OPTIONS.map((char) => {
                  const selected = draft.characterStyle === char.id;
                  return (
                    <button
                      key={char.id}
                      type="button"
                      onClick={() => onChangeDraft({ ...draft, characterStyle: char.id })}
                      className={`min-h-[56px] p-2.5 rounded-xl border text-left transition-colors ${
                        selected
                          ? 'bg-sky-950/60 border-sky-400 text-white'
                          : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{char.name}</span>
                        <span
                          className="w-3.5 h-3.5 rounded-sm shrink-0 border border-white/20"
                          style={{ backgroundColor: char.accentColor }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{char.outfitDesc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Building Style Selection */}
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Building2 className="w-4 h-4 text-amber-400" />
                <span>Pilih Bentuk Properti Gedung Perusahaan</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BUILDING_OPTIONS.map((bld) => {
                  const selected = draft.buildingStyle === bld.id;
                  return (
                    <button
                      key={bld.id}
                      type="button"
                      onClick={() => onChangeDraft({ ...draft, buildingStyle: bld.id })}
                      className={`min-h-[56px] p-2.5 rounded-xl border text-left transition-colors ${
                        selected
                          ? 'bg-amber-950/50 border-amber-400 text-white'
                          : 'bg-slate-900/90 border-slate-800 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">{bld.name}</span>
                        <span className="text-[10px] font-mono text-amber-300">{bld.floorsLabel}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5 line-clamp-1">{bld.desc}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="min-h-[48px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" /> Kembali
              </button>
              <button
                type="button"
                data-testid="onboarding-enter-hq"
                onClick={handleFinish}
                className="flex-1 min-h-[48px] px-5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-display font-bold text-sm"
              >
                Masuk Markas · Modal $10.000
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
