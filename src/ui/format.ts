import { ITEMS } from '../content/items';
import { NPCS } from '../content/npcs';
import { formatClock, t } from '../i18n';
import type { TextVars } from '../i18n';
import { SECONDS_PER_DAY, SECONDS_PER_MINUTE } from '../sim/time';

const NUMBER = new Intl.NumberFormat('id-ID');

/** Rupiah as Indonesians write it: `Rp 1.250.000`, `-Rp 5.000`. */
export function formatRupiah(amount: number): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}Rp ${NUMBER.format(Math.abs(Math.round(amount)))}`;
}

/** Clock time of an absolute game second, e.g. `07:00`. */
export function formatGameTime(time: number): string {
  return formatClock(Math.floor((time % SECONDS_PER_DAY) / SECONDS_PER_MINUTE));
}

/** A resident's display name, or the raw id if it isn't one. */
export function npcName(id: string): string {
  return id in NPCS ? t(`npcs.names.${id as keyof typeof NPCS}`) : id;
}

/** An item's display name, or the raw id if it isn't one. */
export function itemName(id: string): string {
  return id in ITEMS ? t(`items.${id as keyof typeof ITEMS}`) : id;
}

/**
 * Turns the sim's toast variables into display text: `amount` is Rupiah,
 * `npc` adds the resident's `name` and `itemId` adds the item's name as `item`.
 */
export function formatToastVars(vars: TextVars | undefined): TextVars | undefined {
  if (!vars) return vars;
  const out: Record<string, string | number> = { ...vars };
  if (typeof vars.amount === 'number') out.amount = formatRupiah(vars.amount);
  if (typeof vars.npc === 'string') out.name = npcName(vars.npc);
  if (typeof vars.itemId === 'string') out.item = itemName(vars.itemId);
  return out;
}
