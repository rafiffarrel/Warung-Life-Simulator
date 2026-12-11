/**
 * Integer Rupiah helpers. Cash in the drawer is kept as counts per
 * denomination, so running out of small change is a real constraint.
 */

export type Rupiah = number;

export const DENOMS = [500, 1000, 2000, 5000, 10000, 20000, 50000, 100000] as const;
export type Denom = (typeof DENOMS)[number];
export type DenomCounts = Readonly<Record<Denom, number>>;

const DESCENDING: readonly Denom[] = [...DENOMS].reverse();
const BIGGEST: Denom = 100000;

export function emptyDenoms(): DenomCounts {
  return { 500: 0, 1000: 0, 2000: 0, 5000: 0, 10000: 0, 20000: 0, 50000: 0, 100000: 0 };
}

export function denomTotal(counts: DenomCounts): Rupiah {
  return DENOMS.reduce((sum, d) => sum + d * counts[d], 0);
}

export function noteCount(counts: DenomCounts): number {
  return DENOMS.reduce((sum, d) => sum + counts[d], 0);
}

/** Adds `n` (may be negative) of one denomination. */
export function addDenom(counts: DenomCounts, denom: Denom, n: number): DenomCounts {
  return { ...counts, [denom]: counts[denom] + n };
}

export function addDenoms(a: DenomCounts, b: DenomCounts): DenomCounts {
  const out = { ...a };
  for (const d of DENOMS) out[d] += b[d];
  return out;
}

/** `a − b`, or null if `a` does not hold every note in `b`. */
export function subtractDenoms(a: DenomCounts, b: DenomCounts): DenomCounts | null {
  const out = { ...a };
  for (const d of DENOMS) {
    out[d] -= b[d];
    if (out[d] < 0) return null;
  }
  return out;
}

export function denomsFromList(notes: readonly Denom[]): DenomCounts {
  return notes.reduce((counts, d) => addDenom(counts, d, 1), emptyDenoms());
}

export function denomList(counts: DenomCounts): Denom[] {
  return DESCENDING.flatMap((d) => Array.from({ length: counts[d] }, () => d));
}

/** Largest notes first, with an unlimited supply: how exact money is usually counted out. */
export function exactNotes(amount: Rupiah): DenomCounts {
  let rest = amount;
  let counts = emptyDenoms();
  for (const d of DESCENDING) {
    const n = Math.floor(rest / d);
    if (n > 0) {
      counts = addDenom(counts, d, n);
      rest -= n * d;
    }
  }
  return counts;
}

function greedyChange(amount: Rupiah, available: DenomCounts): DenomCounts | null {
  let rest = amount;
  let counts = emptyDenoms();
  for (const d of DESCENDING) {
    const n = Math.min(available[d], Math.floor(rest / d));
    if (n > 0) {
      counts = addDenom(counts, d, n);
      rest -= n * d;
    }
  }
  return rest === 0 ? counts : null;
}

/** Bounded change-making by dynamic programming over Rp 500 units (fewest notes). */
function dpChange(amount: Rupiah, available: DenomCounts): DenomCounts | null {
  const unit = DENOMS[0];
  if (amount % unit !== 0) return null;
  const target = amount / unit;
  const best = new Array<number>(target + 1).fill(Infinity);
  const used: DenomCounts[] = new Array<DenomCounts>(target + 1).fill(emptyDenoms());
  best[0] = 0;
  for (const d of DENOMS) {
    const step = d / unit;
    for (let copy = 0; copy < available[d]; copy += 1) {
      let changed = false;
      for (let v = target; v >= step; v -= 1) {
        const from = best[v - step] ?? Infinity;
        const prev = used[v - step] ?? emptyDenoms();
        if (from + 1 < (best[v] ?? Infinity)) {
          best[v] = from + 1;
          used[v] = addDenom(prev, d, 1);
          changed = true;
        }
      }
      if (!changed) break;
    }
  }
  const result = used[target];
  return best[target] === Infinity || !result ? null : result;
}

/**
 * Notes from `available` that add up to exactly `amount`, or null when the
 * drawer can't make it. Greedy works for most drawers; bounded DP catches the
 * rest (e.g. Rp 6.000 from three 2.000s and one 5.000).
 */
export function makeChange(amount: Rupiah, available: DenomCounts): DenomCounts | null {
  if (amount < 0) return null;
  if (amount === 0) return emptyDenoms();
  return greedyChange(amount, available) ?? dpChange(amount, available);
}

export interface Wallet {
  readonly savings: Rupiah;
  readonly drawer: DenomCounts;
}

export function walletTotal(wallet: Wallet): Rupiah {
  return wallet.savings + denomTotal(wallet.drawer);
}

/**
 * Spends `amount` from savings first, then from drawer notes largest-first.
 * Any overpayment from a big note goes back into savings. Null if broke.
 */
export function pay(wallet: Wallet, amount: Rupiah): Wallet | null {
  if (amount < 0 || walletTotal(wallet) < amount) return null;
  if (wallet.savings >= amount) return { ...wallet, savings: wallet.savings - amount };
  let rest = amount - wallet.savings;
  let drawer = wallet.drawer;
  for (const d of DESCENDING) {
    while (rest > 0 && drawer[d] > 0) {
      drawer = addDenom(drawer, d, -1);
      rest -= d;
    }
  }
  return { savings: -rest, drawer };
}

/** Rounds to the nearest multiple of `step` (halves round up). */
export function roundTo(amount: number, step: number): Rupiah {
  return Math.floor(amount / step + 0.5) * step;
}

export type TenderStyle = 'exact' | 'smallest' | 'nextUp' | 'big';

/**
 * The cash a customer hands over for `total`: exact money, the smallest
 * single note that covers it, the note above that, or 100k notes.
 */
export function tenderFor(total: Rupiah, style: TenderStyle): DenomCounts {
  if (style === 'exact') return exactNotes(total);
  if (style === 'big' || total > BIGGEST) {
    return addDenom(emptyDenoms(), BIGGEST, Math.max(1, Math.ceil(total / BIGGEST)));
  }
  const notes = DENOMS.filter((d) => d >= 1000);
  const index = notes.findIndex((d) => d >= total);
  const pick = style === 'nextUp' ? Math.min(index + 1, notes.length - 1) : index;
  const note = notes[pick] ?? BIGGEST;
  return addDenom(emptyDenoms(), note, 1);
}
