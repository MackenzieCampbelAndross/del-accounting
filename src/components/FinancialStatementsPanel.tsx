import React, { useState } from 'react';
import { CheckCircle2, FileSpreadsheet, Scale, TrendingUp } from 'lucide-react';
import { type Currency, type FinancialStatements, formatMinor } from '../engine/ledgerEngine';

interface FinancialStatementsPanelProps {
  statements: FinancialStatements;
  baseCurrency: Currency;
}

type StmtTab = 'TRIAL_BALANCE' | 'PNL' | 'BALANCE_SHEET';

export const FinancialStatementsPanel: React.FC<FinancialStatementsPanelProps> = ({
  statements,
  baseCurrency,
}) => {
  const [tab, setTab] = useState<StmtTab>('TRIAL_BALANCE');

  return (
    <div className="rounded-lg border border-slate-800/80 bg-[#111827] p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTab('TRIAL_BALANCE')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'TRIAL_BALANCE'
                ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <Scale className="h-3.5 w-3.5" />
            Trial Balance
          </button>
          <button
            type="button"
            onClick={() => setTab('PNL')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'PNL'
                ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <TrendingUp className="h-3.5 w-3.5" />
            Income Statement (P&amp;L)
          </button>
          <button
            type="button"
            onClick={() => setTab('BALANCE_SHEET')}
            className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
              tab === 'BALANCE_SHEET'
                ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            Balance Sheet
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-1 font-medium text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            {statements.isBalanceSheetBalanced ? 'A = L + E Verified' : 'Imbalance Detected'}
          </span>
        </div>
      </div>

      {tab === 'TRIAL_BALANCE' && (
        <div className="overflow-x-auto">
          <table className="tabular-nums w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                <th className="py-2 pr-3">Code</th>
                <th className="py-2 pr-3">Account</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3 text-right">Native Net</th>
                <th className="py-2 pr-3 text-right">Debit ({baseCurrency})</th>
                <th className="py-2 text-right">Credit ({baseCurrency})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {statements.trialBalance.map((row) => (
                <tr key={row.account.code} className="hover:bg-slate-800/30">
                  <td className="py-2 pr-3 text-slate-400">{row.account.code}</td>
                  <td className="py-2 pr-3 font-sans font-medium text-slate-200">
                    {row.account.name}
                  </td>
                  <td className="py-2 pr-3">
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                      {row.account.type}
                    </span>
                  </td>
                  <td className="py-2 pr-3 text-right text-slate-400">
                    {formatMinor(row.nativeNetMinor, row.account.currency)}
                  </td>
                  <td className="py-2 pr-3 text-right text-sky-300">
                    {row.baseDebitMinor > 0 ? formatMinor(row.baseDebitMinor, baseCurrency) : '—'}
                  </td>
                  <td className="py-2 text-right text-emerald-300">
                    {row.baseCreditMinor > 0 ? formatMinor(row.baseCreditMinor, baseCurrency) : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-700 font-bold">
                <td colSpan={4} className="py-2.5 font-sans text-slate-200">
                  Total Trial Balance ({baseCurrency})
                </td>
                <td className="py-2.5 text-right text-sky-300">
                  {formatMinor(statements.totalTrialDebitMinor, baseCurrency)}
                </td>
                <td className="py-2.5 text-right text-emerald-300">
                  {formatMinor(statements.totalTrialCreditMinor, baseCurrency)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}

      {tab === 'PNL' && (
        <div className="tabular-nums mx-auto max-w-2xl space-y-5 font-mono text-xs">
          <div>
            <h3 className="mb-2 border-b border-slate-800 pb-1 font-sans text-xs font-semibold tracking-wider text-emerald-400 uppercase">
              Revenue
            </h3>
            <div className="space-y-1.5">
              {statements.revenues.map((r) => (
                <div key={r.account.code} className="flex justify-between py-1">
                  <span className="font-sans text-slate-300">
                    {r.account.code} — {r.account.name}
                  </span>
                  <span className="text-slate-100">
                    {formatMinor(r.baseNetMinor, baseCurrency)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between border-t border-slate-800 pt-1.5 font-bold text-emerald-300">
                <span className="font-sans">Total Revenue</span>
                <span>{formatMinor(statements.totalRevenueMinor, baseCurrency)}</span>
              </div>
            </div>
          </div>

          <div>
            <h3 className="mb-2 border-b border-slate-800 pb-1 font-sans text-xs font-semibold tracking-wider text-rose-400 uppercase">
              Operating Expenses
            </h3>
            <div className="space-y-1.5">
              {statements.expenses.map((e) => (
                <div key={e.account.code} className="flex justify-between py-1">
                  <span className="font-sans text-slate-300">
                    {e.account.code} — {e.account.name}
                  </span>
                  <span className="text-slate-100">
                    {formatMinor(e.baseNetMinor, baseCurrency)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between border-t border-slate-800 pt-1.5 font-bold text-rose-300">
                <span className="font-sans">Total Expenses</span>
                <span>{formatMinor(statements.totalExpenseMinor, baseCurrency)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-md border border-slate-700 bg-[#0a0f18] px-4 py-3 text-sm font-bold">
            <span className="font-sans text-slate-100">Net Income ({baseCurrency})</span>
            <span
              className={
                statements.netIncomeMinor >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }
            >
              {formatMinor(statements.netIncomeMinor, baseCurrency, true)}
            </span>
          </div>
        </div>
      )}

      {tab === 'BALANCE_SHEET' && (
        <div className="tabular-nums grid grid-cols-1 gap-6 font-mono text-xs md:grid-cols-2">
          {/* Assets */}
          <div className="rounded border border-slate-800/80 bg-[#0a0f18]/70 p-4">
            <h3 className="mb-3 border-b border-slate-800 pb-1.5 font-sans text-xs font-semibold tracking-wider text-sky-400 uppercase">
              Assets
            </h3>
            <div className="space-y-2">
              {statements.assets.map((a) => (
                <div key={a.account.code} className="flex justify-between">
                  <span className="font-sans text-slate-300">
                    {a.account.code} — {a.account.name}
                  </span>
                  <span className="text-slate-100">
                    {formatMinor(a.baseNetMinor, baseCurrency)}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4 flex justify-between border-t-2 border-slate-700 pt-2 text-sm font-bold text-sky-300">
              <span className="font-sans">Total Assets</span>
              <span>{formatMinor(statements.totalAssetsMinor, baseCurrency)}</span>
            </div>
          </div>

          {/* Liabilities & Equity */}
          <div className="rounded border border-slate-800/80 bg-[#0a0f18]/70 p-4">
            <h3 className="mb-3 border-b border-slate-800 pb-1.5 font-sans text-xs font-semibold tracking-wider text-amber-400 uppercase">
              Liabilities
            </h3>
            <div className="mb-4 space-y-2">
              {statements.liabilities.map((l) => (
                <div key={l.account.code} className="flex justify-between">
                  <span className="font-sans text-slate-300">
                    {l.account.code} — {l.account.name}
                  </span>
                  <span className="text-slate-100">
                    {formatMinor(l.baseNetMinor, baseCurrency)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between border-t border-slate-800 pt-1.5 font-semibold text-amber-300">
                <span className="font-sans">Total Liabilities</span>
                <span>{formatMinor(statements.totalLiabilitiesMinor, baseCurrency)}</span>
              </div>
            </div>

            <h3 className="mb-3 border-b border-slate-800 pb-1.5 font-sans text-xs font-semibold tracking-wider text-emerald-400 uppercase">
              Equity &amp; Retained Earnings
            </h3>
            <div className="space-y-2">
              {statements.equity.map((eq) => (
                <div key={eq.account.code} className="flex justify-between">
                  <span className="font-sans text-slate-300">
                    {eq.account.code} — {eq.account.name}
                  </span>
                  <span className="text-slate-100">
                    {formatMinor(eq.baseNetMinor, baseCurrency)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between text-emerald-300">
                <span className="font-sans">Current Period Net Income</span>
                <span>{formatMinor(statements.netIncomeMinor, baseCurrency)}</span>
              </div>
            </div>

            <div className="mt-4 flex justify-between border-t-2 border-slate-700 pt-2 text-sm font-bold text-emerald-300">
              <span className="font-sans">Total Liabilities + Equity</span>
              <span>
                {formatMinor(
                  statements.totalLiabilitiesMinor + statements.totalEquityMinor,
                  baseCurrency
                )}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
