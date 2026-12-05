import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  GitCompare,
  Globe,
  Landmark,
  RotateCcw,
  ShieldCheck,
  Undo2,
} from 'lucide-react';
import { BankReconciliationPanel } from './components/BankReconciliationPanel';
import { ChartOfAccountsPanel } from './components/ChartOfAccountsPanel';
import { FinancialStatementsPanel } from './components/FinancialStatementsPanel';
import { FxRatesPanel } from './components/FxRatesPanel';
import { JournalComposer } from './components/JournalComposer';
import {
  type Account,
  createDemoLedgerState,
  type Currency,
  DEFAULT_FX_RATES,
  deriveFinancialStatements,
  type Direction,
  formatMinor,
  fromMinorUnits,
  type LedgerState,
  postJournalEntry,
  type PostEntryInput,
  reverseJournalEntry,
} from './engine/ledgerEngine';

const STORAGE_KEY = 'fintech_double_entry_ledger_v1';

type MainTab = 'LEDGER' | 'STATEMENTS' | 'COA' | 'RECON' | 'FX';

export function App() {
  const [ledgerState, setLedgerState] = useState<LedgerState>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as LedgerState;
        if (parsed && Array.isArray(parsed.accounts) && Array.isArray(parsed.entries)) {
          return parsed;
        }
      }
    } catch {
      // Fallback to demo state
    }
    return createDemoLedgerState();
  });

  const [activeTab, setActiveTab] = useState<MainTab>('LEDGER');
  const [composerPrefill, setComposerPrefill] = useState<{
    date: string;
    reference: string;
    description: string;
    amountStr: string;
    currency: Currency;
    direction: Direction;
  } | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ledgerState));
    } catch {
      // Ignore storage quota errors
    }
  }, [ledgerState]);

  const statements = useMemo(
    () => deriveFinancialStatements(ledgerState),
    [ledgerState]
  );

  const accountMap = useMemo(
    () => new Map(ledgerState.accounts.map((a) => [a.code, a])),
    [ledgerState.accounts]
  );

  const handlePostEntry = (input: PostEntryInput) => {
    setLedgerState((prev) => postJournalEntry(prev, input));
  };

  const handleReverseEntry = (entryId: string) => {
    setLedgerState((prev) => reverseJournalEntry(prev, entryId));
  };

  const handleAddAccount = (acc: Account) => {
    setLedgerState((prev) => ({
      ...prev,
      accounts: [...prev.accounts, acc],
    }));
  };

  const handleUpdateFxRate = (ccy: Currency, rate: number) => {
    setLedgerState((prev) => ({
      ...prev,
      fxRates: { ...prev.fxRates, [ccy]: rate },
    }));
  };

  const handleResetDemo = () => {
    const fresh = createDemoLedgerState();
    setLedgerState(fresh);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(ledgerState, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ledger-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportTrialBalanceCsv = () => {
    const header = `Code,Account,Type,Currency,NativeNet,BaseDebit_${ledgerState.baseCurrency},BaseCredit_${ledgerState.baseCurrency}`;
    const rows = statements.trialBalance.map((r) =>
      [
        r.account.code,
        `"${r.account.name.replace(/"/g, '""')}"`,
        r.account.type,
        r.account.currency,
        fromMinorUnits(r.nativeNetMinor, r.account.currency).toFixed(2),
        fromMinorUnits(r.baseDebitMinor, ledgerState.baseCurrency).toFixed(2),
        fromMinorUnits(r.baseCreditMinor, ledgerState.baseCurrency).toFixed(2),
      ].join(',')
    );
    const csv = [header, ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `trial-balance-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const navTabs: { id: MainTab; label: string; icon: React.ReactNode }[] = [
    { id: 'LEDGER', label: 'Journal & Ledger', icon: <Landmark className="h-3.5 w-3.5" /> },
    { id: 'STATEMENTS', label: 'Financial Statements', icon: <FileSpreadsheet className="h-3.5 w-3.5" /> },
    { id: 'COA', label: 'Chart of Accounts', icon: <BookOpen className="h-3.5 w-3.5" /> },
    { id: 'RECON', label: 'Bank Reconciliation', icon: <GitCompare className="h-3.5 w-3.5" /> },
    { id: 'FX', label: 'FX Spot Rates', icon: <Globe className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="min-h-screen bg-[#0a0f18] text-slate-100">
      {/* Top Bar */}
      <header className="border-b border-slate-800/80 bg-[#111827] px-4 py-3">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400 ring-1 ring-sky-500/30">
              <Landmark className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-slate-100">
                  {ledgerState.entityName}
                </h1>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300 ring-1 ring-emerald-500/30">
                  <ShieldCheck className="h-3 w-3" />
                  Immutable Minor-Unit Ledger
                </span>
              </div>
              <p className="text-[11px] text-slate-400">
                Base: {ledgerState.baseCurrency} • {ledgerState.entries.length} Posted Entries • Auto-saved to localStorage
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportTrialBalanceCsv}
              className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              TB CSV
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <button
              type="button"
              onClick={handleResetDemo}
              className="flex items-center gap-1.5 rounded border border-slate-700 bg-slate-800/80 px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-slate-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Demo
            </button>
          </div>
        </div>
      </header>

      {/* KPI Summary Strip */}
      <div className="border-b border-slate-800/70 bg-[#0d131f] px-4 py-2.5">
        <div className="tabular-nums mx-auto grid max-w-[1440px] grid-cols-2 gap-4 sm:grid-cols-5">
          <div>
            <div className="text-[10px] text-slate-500 uppercase">Total Assets</div>
            <div className="font-mono text-sm font-semibold text-sky-300">
              {formatMinor(statements.totalAssetsMinor, ledgerState.baseCurrency)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 uppercase">Total Liabilities</div>
            <div className="font-mono text-sm font-semibold text-amber-300">
              {formatMinor(statements.totalLiabilitiesMinor, ledgerState.baseCurrency)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 uppercase">Total Equity</div>
            <div className="font-mono text-sm font-semibold text-emerald-300">
              {formatMinor(statements.totalEquityMinor, ledgerState.baseCurrency)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 uppercase">Net Income (P&amp;L)</div>
            <div
              className={`font-mono text-sm font-semibold ${
                statements.netIncomeMinor >= 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {formatMinor(statements.netIncomeMinor, ledgerState.baseCurrency, true)}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-500 uppercase">Accounting Equation</div>
            <div className="flex items-center gap-1.5 font-mono text-sm font-semibold text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              {statements.isBalanceSheetBalanced ? 'BALANCED (Δ $0.00)' : 'UNBALANCED'}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <nav className="border-b border-slate-800/80 bg-[#0a0f18] px-4 pt-2">
        <div className="mx-auto flex max-w-[1440px] flex-wrap gap-1">
          {navTabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`flex items-center gap-1.5 rounded-t-md border-b-2 px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeTab === t.id
                  ? 'border-sky-400 bg-[#111827] text-sky-300'
                  : 'border-transparent text-slate-400 hover:bg-slate-900/50 hover:text-slate-200'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto max-w-[1440px] p-4">
        {activeTab === 'LEDGER' && (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <JournalComposer
                accounts={ledgerState.accounts}
                baseCurrency={ledgerState.baseCurrency}
                fxRates={ledgerState.fxRates}
                onPostEntry={handlePostEntry}
                prefill={composerPrefill}
                onClearPrefill={() => setComposerPrefill(null)}
              />
            </div>

            <div className="rounded-lg border border-slate-800/80 bg-[#111827] p-4 lg:col-span-7">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-semibold text-slate-100">
                    Immutable General Journal
                  </h2>
                  <p className="text-[11px] text-slate-400">
                    Append-only hash-chained entries. Corrections require a reversing entry.
                  </p>
                </div>
                <span className="tabular-nums font-mono text-xs text-slate-400">
                  {ledgerState.entries.length} Entries
                </span>
              </div>

              <div className="max-h-[640px] space-y-3 overflow-y-auto pr-1">
                {ledgerState.entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-md border border-slate-800 bg-[#0a0f18] p-3"
                  >
                    <div className="mb-2 flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 pb-2">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-sky-300">
                          {entry.id}
                        </span>
                        <span className="tabular-nums font-mono text-[11px] text-slate-400">
                          {entry.date}
                        </span>
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-300">
                          {entry.reference}
                        </span>
                        {entry.isReversal && (
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                            REVERSAL
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <span
                          title={`Chain Hash: ${entry.hash}`}
                          className="font-mono text-[10px] text-slate-500"
                        >
                          #{entry.hash.slice(0, 8)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleReverseEntry(entry.id)}
                          title="Post a reversing journal entry"
                          className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300 hover:bg-slate-700 hover:text-amber-300"
                        >
                          <Undo2 className="h-3 w-3" />
                          Reverse
                        </button>
                      </div>
                    </div>

                    <p className="mb-2 text-xs text-slate-300">{entry.description}</p>

                    <table className="tabular-nums w-full font-mono text-[11px]">
                      <thead>
                        <tr className="text-[10px] text-slate-500 uppercase">
                          <th className="pb-1 text-left">Account</th>
                          <th className="pb-1 text-right">Native</th>
                          <th className="pb-1 text-right">Debit ({ledgerState.baseCurrency})</th>
                          <th className="pb-1 text-right">Credit ({ledgerState.baseCurrency})</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/40">
                        {entry.lines.map((line) => {
                          const acc = accountMap.get(line.accountCode);
                          return (
                            <tr key={line.id}>
                              <td className="py-1 font-sans text-slate-300">
                                <span className="font-mono text-slate-400">{line.accountCode}</span>{' '}
                                {acc?.name ?? ''}
                              </td>
                              <td className="py-1 text-right text-slate-400">
                                {formatMinor(line.amountMinor, line.currency)}
                              </td>
                              <td className="py-1 text-right text-sky-300">
                                {line.direction === 'DEBIT'
                                  ? formatMinor(line.baseAmountMinor, ledgerState.baseCurrency)
                                  : ''}
                              </td>
                              <td className="py-1 text-right text-emerald-300">
                                {line.direction === 'CREDIT'
                                  ? formatMinor(line.baseAmountMinor, ledgerState.baseCurrency)
                                  : ''}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'STATEMENTS' && (
          <FinancialStatementsPanel
            statements={statements}
            baseCurrency={ledgerState.baseCurrency}
          />
        )}

        {activeTab === 'COA' && (
          <ChartOfAccountsPanel
            accounts={ledgerState.accounts}
            trialBalance={statements.trialBalance}
            baseCurrency={ledgerState.baseCurrency}
            onAddAccount={handleAddAccount}
          />
        )}

        {activeTab === 'RECON' && (
          <BankReconciliationPanel
            ledgerState={ledgerState}
            onBookUnmatched={(prefill) => {
              setComposerPrefill(prefill);
              setActiveTab('LEDGER');
            }}
          />
        )}

        {activeTab === 'FX' && (
          <FxRatesPanel
            fxRates={ledgerState.fxRates}
            baseCurrency={ledgerState.baseCurrency}
            onUpdateRate={handleUpdateFxRate}
            onResetRates={() =>
              setLedgerState((prev) => ({ ...prev, fxRates: { ...DEFAULT_FX_RATES } }))
            }
          />
        )}
      </main>
    </div>
  );
}

export default App;
