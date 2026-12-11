import { formatClock } from '../i18n';
import type { TextVars } from '../i18n';
import { SECONDS_PER_DAY, SECONDS_PER_MINUTE } from '../sim/time';

const NUMBER = new Intl.NumberFormat('id-ID');

/** Rupiah as Indonesians write it: `Rp 1.250.000`, `-Rp 5.000`. */
export function formatRupiah(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}Rp ${NUMBER.format(Math.abs(Math.round(amount)))}`;
}

/** Clock time of an absolute game second, e.g. `07:00`. */
export function formatGameTime(t: number): string {
  return formatClock(Math.floor((t % SECONDS_PER_DAY) / SECONDS_PER_MINUTE));
}

/** Toast variables named `amount` carry Rupiah from the sim; everything else is shown as-is. */
export function formatToastVars(vars: TextVars | undefined): TextVars | undefined {
  if (!vars || typeof vars.amount !== 'number') return vars;
  return { ...vars, amount: formatRupiah(vars.amount) };
}
