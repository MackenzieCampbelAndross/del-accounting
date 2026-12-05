export type Currency = 'USD' | 'EUR' | 'GBP' | 'CHF' | 'JPY';
export type AccountType = 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
export type NormalBalance = 'DEBIT' | 'CREDIT';
export type Direction = 'DEBIT' | 'CREDIT';

export interface Account {
  code: string;
  name: string;
  type: AccountType;
  currency: Currency;
  description?: string;
}

export interface JournalLineInput {
  accountCode: string;
  direction: Direction;
  amountMinor: number; // Positive integer in account/line currency minor units
  currency: Currency;
  memo?: string;
}

export interface JournalLine extends JournalLineInput {
  id: string;
  baseAmountMinor: number; // Converted to baseCurrency (USD) minor units
  fxRateUsed: number;
}

export interface JournalEntry {
  id: string;
  seq: number;
  date: string; // YYYY-MM-DD
  reference: string;
  description: string;
  lines: readonly JournalLine[];
  totalBaseDebitMinor: number;
  totalBaseCreditMinor: number;
  createdAt: string;
  reversedEntryId?: string;
  isReversal?: boolean;
  prevHash: string;
  hash: string;
}

export type FxRates = Record<Currency, number>; // Rate to 1 USD (base currency)

export interface LedgerState {
  entityName: string;
  baseCurrency: Currency;
  fxRates: FxRates;
  accounts: Account[];
  entries: JournalEntry[];
  seq: number;
}

export interface TrialBalanceRow {
  account: Account;
  nativeDebitMinor: number;
  nativeCreditMinor: number;
  nativeNetMinor: number;
  baseDebitMinor: number;
  baseCreditMinor: number;
  baseNetMinor: number; // Positive if normal balance, negative if contra
}

export interface FinancialStatements {
  trialBalance: TrialBalanceRow[];
  totalTrialDebitMinor: number;
  totalTrialCreditMinor: number;
  isTrialBalanced: boolean;

  revenues: TrialBalanceRow[];
  expenses: TrialBalanceRow[];
  totalRevenueMinor: number;
  totalExpenseMinor: number;
  netIncomeMinor: number;

  assets: TrialBalanceRow[];
  liabilities: TrialBalanceRow[];
  equity: TrialBalanceRow[];
  totalAssetsMinor: number;
  totalLiabilitiesMinor: number;
  totalEquityMinor: number; // Includes Net Income
  accountingEquationDiffMinor: number;
  isBalanceSheetBalanced: boolean;
}

export interface BankStatementRow {
  id: string;
  date: string;
  description: string;
  reference: string;
  currency: Currency;
  amountMinor: number; // Signed: positive = deposit/inflow, negative = withdrawal/outflow
  matchedEntryId?: string;
  matchedLineId?: string;
  matchScore?: number;
  status: 'MATCHED' | 'UNMATCHED';
}

export const CURRENCY_DECIMALS: Record<Currency, number> = {
  USD: 2,
  EUR: 2,
  GBP: 2,
  CHF: 2,
  JPY: 0,
};

export function getUnitFactor(currency: Currency): number {
  return Math.pow(10, CURRENCY_DECIMALS[currency]);
}

export function toMinorUnits(value: string | number, currency: Currency): number {
  const num = typeof value === 'string' ? parseFloat(value) : value;
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * getUnitFactor(currency));
}

export function fromMinorUnits(amountMinor: number, currency: Currency): number {
  return amountMinor / getUnitFactor(currency);
}

export function formatMinor(amountMinor: number, currency: Currency, showSign = false): string {
  const decimals = CURRENCY_DECIMALS[currency];
  const val = Math.abs(amountMinor) / getUnitFactor(currency);
  const formatted = val.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
  const prefix = amountMinor < 0 ? '-' : showSign && amountMinor > 0 ? '+' : '';
  const sym =
    currency === 'USD'
      ? '$'
      : currency === 'EUR'
        ? '€'
        : currency === 'GBP'
          ? '£'
          : currency === 'JPY'
            ? '¥'
            : 'CHF ';
  return `${prefix}${sym}${formatted}`;
}

export function getNormalBalance(type: AccountType): NormalBalance {
  return type === 'ASSET' || type === 'EXPENSE' ? 'DEBIT' : 'CREDIT';
}

/**
 * Converts an integer minor amount from `fromCcy` to `baseCcy` using `fxRates` (1 unit of CCY = fxRates[CCY] USD).
 */
export function convertToBaseMinor(
  amountMinor: number,
  fromCcy: Currency,
  baseCcy: Currency,
  fxRates: FxRates
): { baseAmountMinor: number; fxRateUsed: number } {
  if (fromCcy === baseCcy) {
    return { baseAmountMinor: amountMinor, fxRateUsed: 1 };
  }
  const rateFrom = fxRates[fromCcy];
  const rateBase = fxRates[baseCcy];
  const effectiveRate = rateFrom / rateBase;
  const major = amountMinor / getUnitFactor(fromCcy);
  const baseMinor = Math.round(major * effectiveRate * getUnitFactor(baseCcy));
  return { baseAmountMinor: baseMinor, fxRateUsed: effectiveRate };
}

/**
 * Deterministic FNV-1a 64-bit-like hex digest for tamper-evident ledger chaining.
 */
function computeHash(payload: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x811c9dc5;
  for (let i = 0; i < payload.length; i++) {
    const c = payload.charCodeAt(i);
    h1 ^= c;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= c + (i & 0xff);
    h2 = Math.imul(h2, 0x01000193);
  }
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export const DEFAULT_FX_RATES: FxRates = {
  USD: 1.0,
  EUR: 1.085,
  GBP: 1.268,
  CHF: 1.132,
  JPY: 0.00665,
};

export const DEFAULT_ACCOUNTS: Account[] = [
  { code: '1010', name: 'Operating Cash — USD', type: 'ASSET', currency: 'USD' },
  { code: '1020', name: 'Treasury Cash — EUR', type: 'ASSET', currency: 'EUR' },
  { code: '1030', name: 'Settlement Cash — GBP', type: 'ASSET', currency: 'GBP' },
  { code: '1200', name: 'Accounts Receivable', type: 'ASSET', currency: 'USD' },
  { code: '1500', name: 'Cloud & Hardware Equipment', type: 'ASSET', currency: 'USD' },
  { code: '2010', name: 'Accounts Payable', type: 'LIABILITY', currency: 'USD' },
  { code: '2100', name: 'Deferred Revenue', type: 'LIABILITY', currency: 'USD' },
  { code: '3010', name: 'Common Stock & Paid-In Capital', type: 'EQUITY', currency: 'USD' },
  { code: '4010', name: 'SaaS Subscription Revenue', type: 'REVENUE', currency: 'USD' },
  { code: '4020', name: 'FX Trading & Advisory Fees', type: 'REVENUE', currency: 'EUR' },
  { code: '5010', name: 'Cloud Infrastructure Expense', type: 'EXPENSE', currency: 'USD' },
  { code: '5020', name: 'Payroll & Contractor Expense', type: 'EXPENSE', currency: 'USD' },
  { code: '5030', name: 'EMEA Office & Legal Expense', type: 'EXPENSE', currency: 'GBP' },
  { code: '5900', name: 'FX Realized Gain / Loss', type: 'EXPENSE', currency: 'USD' },
];

export interface PostEntryInput {
  date: string;
  reference: string;
  description: string;
  lines: JournalLineInput[];
  reversedEntryId?: string;
  isReversal?: boolean;
}

export function validateJournalLines(
  lines: JournalLineInput[],
  accounts: Account[],
  baseCurrency: Currency,
  fxRates: FxRates
): {
  valid: boolean;
  error?: string;
  totalDebitMinor: number;
  totalCreditMinor: number;
  diffMinor: number;
  resolvedLines: JournalLine[];
} {
  if (lines.length < 2) {
    return {
      valid: false,
      error: 'A double-entry journal requires at least 2 lines.',
      totalDebitMinor: 0,
      totalCreditMinor: 0,
      diffMinor: 0,
      resolvedLines: [],
    };
  }

  const accountMap = new Map(accounts.map((a) => [a.code, a]));
  let totalDebitMinor = 0;
  let totalCreditMinor = 0;
  const resolvedLines: JournalLine[] = [];

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (!accountMap.has(l.accountCode)) {
      return {
        valid: false,
        error: `Line ${i + 1}: Unknown account code ${l.accountCode}.`,
        totalDebitMinor,
        totalCreditMinor,
        diffMinor: totalDebitMinor - totalCreditMinor,
        resolvedLines: [],
      };
    }
    if (!Number.isSafeInteger(l.amountMinor) || l.amountMinor <= 0) {
      return {
        valid: false,
        error: `Line ${i + 1}: Amount must be a positive integer in minor units.`,
        totalDebitMinor,
        totalCreditMinor,
        diffMinor: totalDebitMinor - totalCreditMinor,
        resolvedLines: [],
      };
    }

    const { baseAmountMinor, fxRateUsed } = convertToBaseMinor(
      l.amountMinor,
      l.currency,
      baseCurrency,
      fxRates
    );

    if (l.direction === 'DEBIT') {
      totalDebitMinor += baseAmountMinor;
    } else {
      totalCreditMinor += baseAmountMinor;
    }

    resolvedLines.push({
      ...l,
      id: `LN-${i + 1}`,
      baseAmountMinor,
      fxRateUsed,
    });
  }

  const diffMinor = totalDebitMinor - totalCreditMinor;
  if (diffMinor !== 0) {
    return {
      valid: false,
      error: `Unbalanced entry: Debits (${formatMinor(totalDebitMinor, baseCurrency)}) !== Credits (${formatMinor(totalCreditMinor, baseCurrency)}).`,
      totalDebitMinor,
      totalCreditMinor,
      diffMinor,
      resolvedLines,
    };
  }

  return {
    valid: true,
    totalDebitMinor,
    totalCreditMinor,
    diffMinor: 0,
    resolvedLines,
  };
}

export function postJournalEntry(prevState: LedgerState, input: PostEntryInput): LedgerState {
  const check = validateJournalLines(
    input.lines,
    prevState.accounts,
    prevState.baseCurrency,
    prevState.fxRates
  );

  if (!check.valid) {
    throw new Error(check.error || 'Invalid journal entry');
  }

  const nextSeq = prevState.seq + 1;
  const id = `JE-${String(nextSeq).padStart(5, '0')}`;
  const prevHash =
    prevState.entries.length > 0 ? prevState.entries[0].hash : '0000000000000000';
  const createdAt = new Date().toISOString();

  const resolvedLines = check.resolvedLines.map((l, idx) => ({
    ...l,
    id: `${id}-L${idx + 1}`,
  }));

  const payload = JSON.stringify({
    id,
    seq: nextSeq,
    date: input.date,
    reference: input.reference,
    lines: resolvedLines.map((l) => ({
      a: l.accountCode,
      d: l.direction,
      m: l.amountMinor,
      c: l.currency,
      b: l.baseAmountMinor,
    })),
    prevHash,
  });

  const entry: JournalEntry = {
    id,
    seq: nextSeq,
    date: input.date,
    reference: input.reference.trim() || id,
    description: input.description.trim() || 'Journal Entry',
    lines: resolvedLines,
    totalBaseDebitMinor: check.totalDebitMinor,
    totalBaseCreditMinor: check.totalCreditMinor,
    createdAt,
    reversedEntryId: input.reversedEntryId,
    isReversal: input.isReversal,
    prevHash,
    hash: computeHash(payload),
  };

  return {
    ...prevState,
    seq: nextSeq,
    entries: [entry, ...prevState.entries],
  };
}

export function reverseJournalEntry(prevState: LedgerState, entryId: string): LedgerState {
  const target = prevState.entries.find((e) => e.id === entryId);
  if (!target) {
    throw new Error(`Entry ${entryId} not found`);
  }

  const flippedLines: JournalLineInput[] = target.lines.map((l) => ({
    accountCode: l.accountCode,
    direction: l.direction === 'DEBIT' ? 'CREDIT' : 'DEBIT',
    amountMinor: l.amountMinor,
    currency: l.currency,
    memo: `Reversal of ${target.id}`,
  }));

  return postJournalEntry(prevState, {
    date: new Date().toISOString().slice(0, 10),
    reference: `REV-${target.reference}`,
    description: `Reversal of ${target.id}: ${target.description}`,
    lines: flippedLines,
    reversedEntryId: target.id,
    isReversal: true,
  });
}

export function deriveFinancialStatements(state: LedgerState): FinancialStatements {
  const accum = new Map<
    string,
    {
      account: Account;
      nativeDebitMinor: number;
      nativeCreditMinor: number;
      baseDebitMinor: number;
      baseCreditMinor: number;
    }
  >();

  for (const acc of state.accounts) {
    accum.set(acc.code, {
      account: acc,
      nativeDebitMinor: 0,
      nativeCreditMinor: 0,
      baseDebitMinor: 0,
      baseCreditMinor: 0,
    });
  }

  for (const entry of state.entries) {
    for (const line of entry.lines) {
      const bucket = accum.get(line.accountCode);
      if (!bucket) continue;
      if (line.direction === 'DEBIT') {
        bucket.nativeDebitMinor += line.amountMinor;
        bucket.baseDebitMinor += line.baseAmountMinor;
      } else {
        bucket.nativeCreditMinor += line.amountMinor;
        bucket.baseCreditMinor += line.baseAmountMinor;
      }
    }
  }

  const trialBalance: TrialBalanceRow[] = [];
  let totalTrialDebitMinor = 0;
  let totalTrialCreditMinor = 0;

  for (const bucket of accum.values()) {
    const normal = getNormalBalance(bucket.account.type);
    const nativeNetMinor =
      normal === 'DEBIT'
        ? bucket.nativeDebitMinor - bucket.nativeCreditMinor
        : bucket.nativeCreditMinor - bucket.nativeDebitMinor;
    const baseNetMinor =
      normal === 'DEBIT'
        ? bucket.baseDebitMinor - bucket.baseCreditMinor
        : bucket.baseCreditMinor - bucket.baseDebitMinor;

    totalTrialDebitMinor += bucket.baseDebitMinor;
    totalTrialCreditMinor += bucket.baseCreditMinor;

    trialBalance.push({
      account: bucket.account,
      nativeDebitMinor: bucket.nativeDebitMinor,
      nativeCreditMinor: bucket.nativeCreditMinor,
      nativeNetMinor,
      baseDebitMinor: bucket.baseDebitMinor,
      baseCreditMinor: bucket.baseCreditMinor,
      baseNetMinor,
    });
  }

  trialBalance.sort((a, b) => a.account.code.localeCompare(b.account.code));

  const revenues = trialBalance.filter((r) => r.account.type === 'REVENUE');
  const expenses = trialBalance.filter((r) => r.account.type === 'EXPENSE');
  const totalRevenueMinor = revenues.reduce((s, r) => s + r.baseNetMinor, 0);
  const totalExpenseMinor = expenses.reduce((s, r) => s + r.baseNetMinor, 0);
  const netIncomeMinor = totalRevenueMinor - totalExpenseMinor;

  const assets = trialBalance.filter((r) => r.account.type === 'ASSET');
  const liabilities = trialBalance.filter((r) => r.account.type === 'LIABILITY');
  const equity = trialBalance.filter((r) => r.account.type === 'EQUITY');

  const totalAssetsMinor = assets.reduce((s, r) => s + r.baseNetMinor, 0);
  const totalLiabilitiesMinor = liabilities.reduce((s, r) => s + r.baseNetMinor, 0);
  const totalEquityBaseMinor = equity.reduce((s, r) => s + r.baseNetMinor, 0);
  const totalEquityMinor = totalEquityBaseMinor + netIncomeMinor;

  const accountingEquationDiffMinor =
    totalAssetsMinor - (totalLiabilitiesMinor + totalEquityMinor);

  return {
    trialBalance,
    totalTrialDebitMinor,
    totalTrialCreditMinor,
    isTrialBalanced: totalTrialDebitMinor === totalTrialCreditMinor,
    revenues,
    expenses,
    totalRevenueMinor,
    totalExpenseMinor,
    netIncomeMinor,
    assets,
    liabilities,
    equity,
    totalAssetsMinor,
    totalLiabilitiesMinor,
    totalEquityMinor,
    accountingEquationDiffMinor,
    isBalanceSheetBalanced: accountingEquationDiffMinor === 0,
  };
}

export function createDemoLedgerState(): LedgerState {
  let state: LedgerState = {
    entityName: 'Andross Capital & Treasury Ltd.',
    baseCurrency: 'USD',
    fxRates: { ...DEFAULT_FX_RATES },
    accounts: [...DEFAULT_ACCOUNTS],
    entries: [],
    seq: 0,
  };

  // 1. Seed initial capital injection
  state = postJournalEntry(state, {
    date: '2026-11-01',
    reference: 'CAP-001',
    description: 'Initial seed equity capitalization',
    lines: [
      { accountCode: '1010', direction: 'DEBIT', amountMinor: 25000000, currency: 'USD' },
      { accountCode: '3010', direction: 'CREDIT', amountMinor: 25000000, currency: 'USD' },
    ],
  });

  // 2. SaaS subscription revenue collected in USD
  state = postJournalEntry(state, {
    date: '2026-11-05',
    reference: 'INV-1042',
    description: 'Enterprise annual SaaS subscription — Meridian Hedge',
    lines: [
      { accountCode: '1010', direction: 'DEBIT', amountMinor: 4800000, currency: 'USD' },
      { accountCode: '4010', direction: 'CREDIT', amountMinor: 4800000, currency: 'USD' },
    ],
  });

  // 3. Multi-currency EUR advisory fee settled into EUR Treasury Cash
  state = postJournalEntry(state, {
    date: '2026-11-12',
    reference: 'EUR-2026-09',
    description: 'EMEA FX advisory fee settled in EUR',
    lines: [
      { accountCode: '1020', direction: 'DEBIT', amountMinor: 1500000, currency: 'EUR' },
      { accountCode: '4020', direction: 'CREDIT', amountMinor: 1500000, currency: 'EUR' },
    ],
  });

  // 4. Cloud infrastructure bill paid
  state = postJournalEntry(state, {
    date: '2026-11-18',
    reference: 'AWS-NOV',
    description: 'Monthly AWS & GPU cluster infrastructure',
    lines: [
      { accountCode: '5010', direction: 'DEBIT', amountMinor: 642550, currency: 'USD' },
      { accountCode: '1010', direction: 'CREDIT', amountMinor: 642550, currency: 'USD' },
    ],
  });

  // 5. UK legal expense paid from GBP Settlement Cash
  state = postJournalEntry(state, {
    date: '2026-11-24',
    reference: 'UK-LEG-11',
    description: 'FCA regulatory counsel retainer (GBP)',
    lines: [
      { accountCode: '5030', direction: 'DEBIT', amountMinor: 420000, currency: 'GBP' },
      { accountCode: '1030', direction: 'CREDIT', amountMinor: 420000, currency: 'GBP' },
    ],
  });

  // 6. Payroll run
  state = postJournalEntry(state, {
    date: '2026-11-30',
    reference: 'PAY-2026-11',
    description: 'November engineering & quant payroll',
    lines: [
      { accountCode: '5020', direction: 'DEBIT', amountMinor: 1850000, currency: 'USD' },
      { accountCode: '1010', direction: 'CREDIT', amountMinor: 1850000, currency: 'USD' },
    ],
  });

  return state;
}

export const SAMPLE_BANK_CSV = `date,reference,description,currency,amount
2026-11-05,INV-1042,MERIDIAN HEDGE WIRE DEPOSIT,USD,48000.00
2026-11-12,EUR-2026-09,EMEA ADVISORY SETTLEMENT,EUR,15000.00
2026-11-18,AWS-NOV,AMAZON WEB SERVICES BILLING,USD,-6425.50
2026-11-30,PAY-2026-11,GUSTO PAYROLL DEBIT,USD,-18500.00
2026-12-02,STRP-991,STRIPE PAYOUT UNRECORDED,USD,3250.00
2026-12-03,BANK-FEE,WIRE TRANSFER FEE,USD,-45.00`;

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function reconcileBankCsv(csvText: string, state: LedgerState): BankStatementRow[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const dateIdx = headers.findIndex((h) => h.includes('date'));
  const refIdx = headers.findIndex((h) => h.includes('ref'));
  const descIdx = headers.findIndex((h) => h.includes('desc') || h.includes('memo'));
  const ccyIdx = headers.findIndex((h) => h.includes('curr') || h === 'ccy');
  const amtIdx = headers.findIndex((h) => h.includes('amount') || h.includes('amt'));

  if (dateIdx === -1 || amtIdx === -1) {
    throw new Error('CSV must include at least "date" and "amount" columns.');
  }

  // Collect all cash/bank account lines (10xx) from ledger
  const cashCodes = new Set(
    state.accounts.filter((a) => a.code.startsWith('10')).map((a) => a.code)
  );
  const candidateLines: { entry: JournalEntry; line: JournalLine; signedMinor: number }[] = [];
  for (const entry of state.entries) {
    for (const line of entry.lines) {
      if (cashCodes.has(line.accountCode)) {
        const signedMinor = line.direction === 'DEBIT' ? line.amountMinor : -line.amountMinor;
        candidateLines.push({ entry, line, signedMinor });
      }
    }
  }

  const usedLineIds = new Set<string>();
  const rows: BankStatementRow[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const date = cols[dateIdx] || '';
    const reference = refIdx !== -1 ? cols[refIdx] || '' : '';
    const description = descIdx !== -1 ? cols[descIdx] || '' : '';
    const rawCcy = (ccyIdx !== -1 ? cols[ccyIdx] : 'USD').toUpperCase();
    const currency: Currency =
      rawCcy === 'EUR' || rawCcy === 'GBP' || rawCcy === 'CHF' || rawCcy === 'JPY'
        ? rawCcy
        : 'USD';
    const amountMinor = toMinorUnits(cols[amtIdx] || '0', currency);

    // Find best matching cash line
    let bestMatch: { entry: JournalEntry; line: JournalLine; score: number } | null = null;
    for (const cand of candidateLines) {
      if (usedLineIds.has(cand.line.id)) continue;
      if (cand.line.currency !== currency) continue;
      if (cand.signedMinor !== amountMinor) continue;

      let score = 60; // Exact currency + exact minor-unit amount
      const dayDiff = Math.abs(
        (new Date(date).getTime() - new Date(cand.entry.date).getTime()) / 86400000
      );
      if (!Number.isNaN(dayDiff) && dayDiff <= 3) {
        score += Math.max(0, 25 - dayDiff * 5);
      }
      if (
        reference &&
        cand.entry.reference.toLowerCase() === reference.toLowerCase()
      ) {
        score += 15;
      }

      if (!bestMatch || score > bestMatch.score) {
        bestMatch = { entry: cand.entry, line: cand.line, score };
      }
    }

    if (bestMatch) {
      usedLineIds.add(bestMatch.line.id);
      rows.push({
        id: `BNK-${i}`,
        date,
        description,
        reference,
        currency,
        amountMinor,
        matchedEntryId: bestMatch.entry.id,
        matchedLineId: bestMatch.line.id,
        matchScore: Math.round(bestMatch.score),
        status: 'MATCHED',
      });
    } else {
      rows.push({
        id: `BNK-${i}`,
        date,
        description,
        reference,
        currency,
        amountMinor,
        status: 'UNMATCHED',
      });
    }
  }

  return rows;
}
