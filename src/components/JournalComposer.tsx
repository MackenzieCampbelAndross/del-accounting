import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Plus, Send, Trash2 } from 'lucide-react';
import {
  type Account,
  type Currency,
  type Direction,
  formatMinor,
  type FxRates,
  type JournalLineInput,
  type PostEntryInput,
  toMinorUnits,
  validateJournalLines,
} from '../engine/ledgerEngine';

interface DraftLine {
  key: string;
  accountCode: string;
  direction: Direction;
  amountStr: string;
  currency: Currency;
  memo: string;
}

interface JournalComposerProps {
  accounts: Account[];
  baseCurrency: Currency;
  fxRates: FxRates;
  onPostEntry: (input: PostEntryInput) => void;
  prefill?: {
    date: string;
    reference: string;
    description: string;
    amountStr: string;
    currency: Currency;
    direction: Direction;
  } | null;
  onClearPrefill?: () => void;
}

export const JournalComposer: React.FC<JournalComposerProps> = ({
  accounts,
  baseCurrency,
  fxRates,
  onPostEntry,
  prefill,
  onClearPrefill,
}) => {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reference, setReference] = useState('');
  const [description, setDescription] = useState('');
  const [lines, setLines] = useState<DraftLine[]>([
    { key: '1', accountCode: '1010', direction: 'DEBIT', amountStr: '1000.00', currency: 'USD', memo: '' },
    { key: '2', accountCode: '4010', direction: 'CREDIT', amountStr: '1000.00', currency: 'USD', memo: '' },
  ]);

  // Apply prefill when triggered from Bank Reconciliation
  React.useEffect(() => {
    if (!prefill) return;
    setDate(prefill.date || new Date().toISOString().slice(0, 10));
    setReference(prefill.reference);
    setDescription(prefill.description);
    const cashAcc =
      accounts.find((a) => a.code.startsWith('10') && a.currency === prefill.currency)?.code ||
      '1010';
    const offsetAcc = prefill.direction === 'DEBIT' ? '4010' : '5010';
    setLines([
      {
        key: `${Date.now()}-1`,
        accountCode: cashAcc,
        direction: prefill.direction,
        amountStr: prefill.amountStr,
        currency: prefill.currency,
        memo: 'Bank statement cash leg',
      },
      {
        key: `${Date.now()}-2`,
        accountCode: offsetAcc,
        direction: prefill.direction === 'DEBIT' ? 'CREDIT' : 'DEBIT',
        amountStr: prefill.amountStr,
        currency: prefill.currency,
        memo: 'Offsetting account',
      },
    ]);
    onClearPrefill?.();
  }, [prefill, accounts, onClearPrefill]);

  const parsedLines: JournalLineInput[] = useMemo(
    () =>
      lines.map((l) => ({
        accountCode: l.accountCode,
        direction: l.direction,
        amountMinor: toMinorUnits(l.amountStr, l.currency),
        currency: l.currency,
        memo: l.memo || undefined,
      })),
    [lines]
  );

  const validation = useMemo(
    () => validateJournalLines(parsedLines, accounts, baseCurrency, fxRates),
    [parsedLines, accounts, baseCurrency, fxRates]
  );

  const handleAddLine = () => {
    const defaultAcc = accounts[0]?.code ?? '1010';
    const defaultCcy = accounts[0]?.currency ?? 'USD';
    setLines((prev) => [
      ...prev,
      {
        key: `${Date.now()}-${Math.random()}`,
        accountCode: defaultAcc,
        direction: 'DEBIT',
        amountStr: '0.00',
        currency: defaultCcy,
        memo: '',
      },
    ]);
  };

  const handleUpdateLine = (key: string, patch: Partial<DraftLine>) => {
    setLines((prev) =>
      prev.map((l) => {
        if (l.key !== key) return l;
        const next = { ...l, ...patch };
        if (patch.accountCode) {
          const acc = accounts.find((a) => a.code === patch.accountCode);
          if (acc) next.currency = acc.currency;
        }
        return next;
      })
    );
  };

  const handleRemoveLine = (key: string) => {
    if (lines.length <= 2) return;
    setLines((prev) => prev.filter((l) => l.key !== key));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validation.valid) return;
    onPostEntry({
      date,
      reference: reference || `MAN-${Date.now().toString().slice(-4)}`,
      description: description || 'Manual Journal Entry',
      lines: parsedLines,
    });
    setReference('');
    setDescription('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col rounded-lg border border-slate-800/80 bg-[#111827] p-4"
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-100">Journal Entry Composer</h2>
          <p className="text-[11px] text-slate-400">
            Immutable double-entry posting in integer minor units
          </p>
        </div>
        <div
          className={`tabular-nums flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
            validation.valid
              ? 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30'
              : 'bg-rose-500/15 text-rose-300 ring-1 ring-rose-500/30'
          }`}
        >
          {validation.valid ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5" />
              BALANCED
            </>
          ) : (
            <>
              <AlertCircle className="h-3.5 w-3.5" />
              Δ {formatMinor(Math.abs(validation.diffMinor), baseCurrency)}
            </>
          )}
        </div>
      </div>

      {/* Header Fields */}
      <div className="mb-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div>
          <label className="mb-1 block text-[10px] font-medium text-slate-400 uppercase">
            Posting Date
          </label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            required
            className="tabular-nums w-full rounded border border-slate-700/80 bg-[#0a0f18] px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-medium text-slate-400 uppercase">
            Reference
          </label>
          <input
            type="text"
            placeholder="e.g. INV-2041"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            className="w-full rounded border border-slate-700/80 bg-[#0a0f18] px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-[10px] font-medium text-slate-400 uppercase">
            Description
          </label>
          <input
            type="text"
            placeholder="Narrative memo..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full rounded border border-slate-700/80 bg-[#0a0f18] px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:border-sky-500 focus:outline-none"
          />
        </div>
      </div>

      {/* Lines */}
      <div className="mb-3 space-y-2">
        {lines.map((line) => (
          <div
            key={line.key}
            className="grid grid-cols-12 items-center gap-1.5 rounded border border-slate-800/80 bg-[#0a0f18]/70 p-2"
          >
            <select
              value={line.accountCode}
              onChange={(e) => handleUpdateLine(line.key, { accountCode: e.target.value })}
              className="col-span-5 rounded border border-slate-700/80 bg-[#111827] px-2 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
            >
              {accounts.map((a) => (
                <option key={a.code} value={a.code}>
                  {a.code} — {a.name} ({a.currency})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                handleUpdateLine(line.key, {
                  direction: line.direction === 'DEBIT' ? 'CREDIT' : 'DEBIT',
                })
              }
              className={`col-span-2 rounded py-1.5 font-mono text-[11px] font-bold transition-colors ${
                line.direction === 'DEBIT'
                  ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-500/40'
                  : 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40'
              }`}
            >
              {line.direction}
            </button>

            <input
              type="number"
              step="0.01"
              min="0.01"
              value={line.amountStr}
              onChange={(e) => handleUpdateLine(line.key, { amountStr: e.target.value })}
              className="tabular-nums col-span-3 rounded border border-slate-700/80 bg-[#111827] px-2 py-1.5 text-right font-mono text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
            />

            <select
              value={line.currency}
              onChange={(e) =>
                handleUpdateLine(line.key, { currency: e.target.value as Currency })
              }
              className="col-span-1 rounded border border-slate-700/80 bg-[#111827] px-1 py-1.5 font-mono text-[11px] text-slate-200 focus:outline-none"
            >
              {(['USD', 'EUR', 'GBP', 'CHF', 'JPY'] as Currency[]).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={lines.length <= 2}
              onClick={() => handleRemoveLine(line.key)}
              title="Remove line"
              className="col-span-1 flex justify-center text-slate-500 hover:text-rose-400 disabled:opacity-25"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Live Totals & Actions */}
      <div className="tabular-nums mb-3 flex flex-wrap items-center justify-between gap-2 rounded border border-slate-800 bg-[#0a0f18] px-3 py-2 text-xs">
        <div className="flex items-center gap-4">
          <span>
            <span className="text-slate-500">Base Debits: </span>
            <span className="font-mono font-semibold text-sky-300">
              {formatMinor(validation.totalDebitMinor, baseCurrency)}
            </span>
          </span>
          <span>
            <span className="text-slate-500">Base Credits: </span>
            <span className="font-mono font-semibold text-emerald-300">
              {formatMinor(validation.totalCreditMinor, baseCurrency)}
            </span>
          </span>
        </div>
        <button
          type="button"
          onClick={handleAddLine}
          className="inline-flex items-center gap-1 rounded bg-slate-800 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-700"
        >
          <Plus className="h-3 w-3" />
          Add Line
        </button>
      </div>

      {!validation.valid && validation.error && (
        <p className="mb-3 rounded border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-300">
          {validation.error}
        </p>
      )}

      <button
        type="submit"
        disabled={!validation.valid}
        className="flex w-full items-center justify-center gap-2 rounded-md bg-sky-500 py-2 text-xs font-bold tracking-wide text-slate-950 uppercase transition-all hover:bg-sky-400 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Send className="h-3.5 w-3.5" />
        Post Immutable Journal Entry
      </button>
    </form>
  );
};
