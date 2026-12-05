import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, FileUp, GitCompare, PlusCircle, XCircle } from 'lucide-react';
import {
  type BankStatementRow,
  type Currency,
  type Direction,
  formatMinor,
  fromMinorUnits,
  type LedgerState,
  reconcileBankCsv,
  SAMPLE_BANK_CSV,
} from '../engine/ledgerEngine';

interface BankReconciliationPanelProps {
  ledgerState: LedgerState;
  onBookUnmatched: (prefill: {
    date: string;
    reference: string;
    description: string;
    amountStr: string;
    currency: Currency;
    direction: Direction;
  }) => void;
}

export const BankReconciliationPanel: React.FC<BankReconciliationPanelProps> = ({
  ledgerState,
  onBookUnmatched,
}) => {
  const [csvText, setCsvText] = useState<string>(SAMPLE_BANK_CSV);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const { rows, parseError } = useMemo(() => {
    try {
      return { rows: reconcileBankCsv(csvText, ledgerState), parseError: null };
    } catch (err) {
      return {
        rows: [] as BankStatementRow[],
        parseError: err instanceof Error ? err.message : 'Failed to parse CSV',
      };
    }
  }, [csvText, ledgerState]);

  const matchedCount = rows.filter((r) => r.status === 'MATCHED').length;
  const unmatchedCount = rows.length - matchedCount;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ''));
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-800/80 bg-[#111827] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <GitCompare className="h-4 w-4 text-sky-400" />
            <div>
              <h2 className="text-sm font-semibold text-slate-100">
                CSV Bank-Statement Reconciliation
              </h2>
              <p className="text-[11px] text-slate-400">
                Matches bank statement cash flows against 10xx Cash ledger lines by minor-unit amount, currency, date proximity &amp; reference
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCsvText(SAMPLE_BANK_CSV)}
              className="rounded border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              Load Sample CSV
            </button>
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex items-center gap-1.5 rounded bg-sky-500/20 px-2.5 py-1.5 text-xs font-semibold text-sky-300 ring-1 ring-sky-500/40 hover:bg-sky-500/30"
            >
              <FileUp className="h-3.5 w-3.5" />
              Upload CSV
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,text/csv"
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
        </div>

        <textarea
          rows={5}
          value={csvText}
          onChange={(e) => setCsvText(e.target.value)}
          placeholder="date,reference,description,currency,amount"
          className="tabular-nums w-full rounded border border-slate-800 bg-[#0a0f18] p-2.5 font-mono text-xs text-slate-300 focus:border-sky-500 focus:outline-none"
        />

        {parseError && (
          <p className="mt-2 rounded border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs text-rose-300">
            {parseError}
          </p>
        )}
      </div>

      {/* Results Table */}
      <div className="rounded-lg border border-slate-800/80 bg-[#111827] p-4">
        <div className="tabular-nums mb-3 flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-200">
            Reconciliation Results ({rows.length} rows)
          </span>
          <div className="flex items-center gap-3">
            <span className="text-emerald-400">{matchedCount} Matched</span>
            <span className="text-amber-400">{unmatchedCount} Unmatched</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="tabular-nums w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Ref</th>
                <th className="py-2 pr-3">Bank Description</th>
                <th className="py-2 pr-3 text-right">Amount</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2 pr-3">Matched JE</th>
                <th className="py-2 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {rows.map((r) => (
                <tr key={r.id} className="hover:bg-slate-800/30">
                  <td className="py-2 pr-3 text-slate-400">{r.date}</td>
                  <td className="py-2 pr-3 text-slate-300">{r.reference || '—'}</td>
                  <td className="py-2 pr-3 font-sans text-slate-200">{r.description}</td>
                  <td
                    className={`py-2 pr-3 text-right font-medium ${
                      r.amountMinor >= 0 ? 'text-emerald-300' : 'text-rose-300'
                    }`}
                  >
                    {formatMinor(r.amountMinor, r.currency, true)}
                  </td>
                  <td className="py-2 pr-3">
                    {r.status === 'MATCHED' ? (
                      <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                        <CheckCircle2 className="h-3 w-3" />
                        MATCHED ({r.matchScore}%)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                        <XCircle className="h-3 w-3" />
                        UNMATCHED
                      </span>
                    )}
                  </td>
                  <td className="py-2 pr-3 text-sky-300">{r.matchedEntryId || '—'}</td>
                  <td className="py-2 text-right">
                    {r.status === 'UNMATCHED' && (
                      <button
                        type="button"
                        onClick={() =>
                          onBookUnmatched({
                            date: r.date,
                            reference: r.reference || r.id,
                            description: r.description || 'Bank statement item',
                            amountStr: Math.abs(fromMinorUnits(r.amountMinor, r.currency)).toFixed(2),
                            currency: r.currency,
                            direction: r.amountMinor >= 0 ? 'DEBIT' : 'CREDIT',
                          })
                        }
                        className="inline-flex items-center gap-1 rounded bg-sky-500/20 px-2 py-0.5 text-[10px] font-semibold text-sky-300 hover:bg-sky-500/30"
                      >
                        <PlusCircle className="h-3 w-3" />
                        Book Entry
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
