import React, { useState } from 'react';
import { BookOpen, Plus } from 'lucide-react';
import {
  type Account,
  type AccountType,
  type Currency,
  formatMinor,
  getNormalBalance,
  type TrialBalanceRow,
} from '../engine/ledgerEngine';

interface ChartOfAccountsPanelProps {
  accounts: Account[];
  trialBalance: TrialBalanceRow[];
  baseCurrency: Currency;
  onAddAccount: (acc: Account) => void;
}

export const ChartOfAccountsPanel: React.FC<ChartOfAccountsPanelProps> = ({
  accounts,
  trialBalance,
  baseCurrency,
  onAddAccount,
}) => {
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [type, setType] = useState<AccountType>('ASSET');
  const [currency, setCurrency] = useState<Currency>('USD');
  const [error, setError] = useState('');

  const balanceMap = new Map(trialBalance.map((r) => [r.account.code, r]));

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = code.trim();
    const trimmedName = name.trim();
    if (!trimmedCode || !trimmedName) {
      setError('Account code and name are required.');
      return;
    }
    if (accounts.some((a) => a.code === trimmedCode)) {
      setError(`Account code ${trimmedCode} already exists.`);
      return;
    }
    setError('');
    onAddAccount({ code: trimmedCode, name: trimmedName, type, currency });
    setCode('');
    setName('');
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="rounded-lg border border-slate-800/80 bg-[#111827] p-4 lg:col-span-8">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-sky-400" />
            <h2 className="text-sm font-semibold text-slate-100">Chart of Accounts</h2>
          </div>
          <span className="tabular-nums text-xs text-slate-400">
            {accounts.length} Active Accounts
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="tabular-nums w-full text-left font-mono text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-[10px] text-slate-400 uppercase">
                <th className="py-2 pr-3">Code</th>
                <th className="py-2 pr-3">Account Name</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Normal</th>
                <th className="py-2 pr-3">CCY</th>
                <th className="py-2 pr-3 text-right">Native Balance</th>
                <th className="py-2 text-right">Base ({baseCurrency})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/50">
              {accounts
                .slice()
                .sort((a, b) => a.code.localeCompare(b.code))
                .map((acc) => {
                  const tb = balanceMap.get(acc.code);
                  return (
                    <tr key={acc.code} className="hover:bg-slate-800/30">
                      <td className="py-2 pr-3 font-semibold text-sky-300">{acc.code}</td>
                      <td className="py-2 pr-3 font-sans font-medium text-slate-200">
                        {acc.name}
                      </td>
                      <td className="py-2 pr-3">
                        <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                          {acc.type}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-[10px] text-slate-400">
                        {getNormalBalance(acc.type)}
                      </td>
                      <td className="py-2 pr-3 text-slate-300">{acc.currency}</td>
                      <td className="py-2 pr-3 text-right text-slate-300">
                        {formatMinor(tb?.nativeNetMinor ?? 0, acc.currency)}
                      </td>
                      <td className="py-2 text-right font-medium text-slate-100">
                        {formatMinor(tb?.baseNetMinor ?? 0, baseCurrency)}
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Account Form */}
      <form
        onSubmit={handleAdd}
        className="h-fit rounded-lg border border-slate-800/80 bg-[#111827] p-4 lg:col-span-4"
      >
        <h3 className="mb-3 text-sm font-semibold text-slate-100">Create Ledger Account</h3>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-[10px] font-medium text-slate-400 uppercase">
              Account Code
            </label>
            <input
              type="text"
              placeholder="e.g. 1040"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="w-full rounded border border-slate-700/80 bg-[#0a0f18] px-2.5 py-1.5 font-mono text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-[10px] font-medium text-slate-400 uppercase">
              Account Name
            </label>
            <input
              type="text"
              placeholder="e.g. Swiss Custody Cash — CHF"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded border border-slate-700/80 bg-[#0a0f18] px-2.5 py-1.5 text-xs text-slate-100 focus:border-sky-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-[10px] font-medium text-slate-400 uppercase">
                Account Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as AccountType)}
                className="w-full rounded border border-slate-700/80 bg-[#0a0f18] px-2 py-1.5 text-xs text-slate-100 focus:outline-none"
              >
                <option value="ASSET">ASSET</option>
                <option value="LIABILITY">LIABILITY</option>
                <option value="EQUITY">EQUITY</option>
                <option value="REVENUE">REVENUE</option>
                <option value="EXPENSE">EXPENSE</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[10px] font-medium text-slate-400 uppercase">
                Currency
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as Currency)}
                className="w-full rounded border border-slate-700/80 bg-[#0a0f18] px-2 py-1.5 font-mono text-xs text-slate-100 focus:outline-none"
              >
                {(['USD', 'EUR', 'GBP', 'CHF', 'JPY'] as Currency[]).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <p className="rounded border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-xs text-rose-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-md bg-sky-500 py-2 text-xs font-bold text-slate-950 uppercase hover:bg-sky-400"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Account
          </button>
        </div>
      </form>
    </div>
  );
};
