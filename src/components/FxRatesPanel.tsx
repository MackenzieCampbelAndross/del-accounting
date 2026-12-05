import React from 'react';
import { Globe, RotateCcw } from 'lucide-react';
import { type Currency, DEFAULT_FX_RATES, type FxRates } from '../engine/ledgerEngine';

interface FxRatesPanelProps {
  fxRates: FxRates;
  baseCurrency: Currency;
  onUpdateRate: (ccy: Currency, rate: number) => void;
  onResetRates: () => void;
}

const CURRENCIES: { code: Currency; name: string }[] = [
  { code: 'USD', name: 'US Dollar (Base)' },
  { code: 'EUR', name: 'Euro' },
  { code: 'GBP', name: 'British Pound' },
  { code: 'CHF', name: 'Swiss Franc' },
  { code: 'JPY', name: 'Japanese Yen' },
];

export const FxRatesPanel: React.FC<FxRatesPanelProps> = ({
  fxRates,
  baseCurrency,
  onUpdateRate,
  onResetRates,
}) => {
  return (
    <div className="mx-auto max-w-2xl rounded-lg border border-slate-800/80 bg-[#111827] p-5">
      <div className="mb-4 flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-2">
          <Globe className="h-4 w-4 text-amber-400" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100">FX Spot Rates Editor</h2>
            <p className="text-[11px] text-slate-400">
              Spot conversion rates quoted as 1 CCY = X {baseCurrency}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onResetRates}
          className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-slate-700"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Defaults
        </button>
      </div>

      <div className="space-y-2.5">
        {CURRENCIES.map((c) => {
          const isBase = c.code === baseCurrency;
          return (
            <div
              key={c.code}
              className="flex items-center justify-between rounded border border-slate-800/80 bg-[#0a0f18] px-3.5 py-2.5"
            >
              <div>
                <div className="font-mono text-xs font-bold text-slate-100">{c.code}</div>
                <div className="text-[11px] text-slate-400">{c.name}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">1 {c.code} =</span>
                <input
                  type="number"
                  step="0.0001"
                  min="0.0001"
                  disabled={isBase}
                  value={fxRates[c.code]}
                  onChange={(e) => {
                    const v = parseFloat(e.target.value);
                    if (Number.isFinite(v) && v > 0) {
                      onUpdateRate(c.code, v);
                    }
                  }}
                  className="tabular-nums w-28 rounded border border-slate-700 bg-[#111827] px-2.5 py-1 text-right font-mono text-xs text-slate-100 focus:border-amber-500 focus:outline-none disabled:opacity-50"
                />
                <span className="font-mono text-xs text-slate-400">{baseCurrency}</span>
              </div>
            </div>
          );
        })}
      </div>

      <p className="mt-4 text-[11px] text-slate-500">
        Default spot rates: EUR {DEFAULT_FX_RATES.EUR}, GBP {DEFAULT_FX_RATES.GBP}, CHF{' '}
        {DEFAULT_FX_RATES.CHF}, JPY {DEFAULT_FX_RATES.JPY}. New journal postings use the active spot rate and lock in base minor units immutably.
      </p>
    </div>
  );
};
