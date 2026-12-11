import { EVENT_IDS, type EventId } from '../content/events';
import { FISH_IDS, type FishId } from '../content/fish';
import { CATEGORIES, ITEMS, type Category } from '../content/items';
import { MISSIONS } from '../content/missions';
import { NPCS } from '../content/npcs';
import { UPGRADES } from '../content/upgrades';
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

/** An upgrade's display name, or the raw id if it isn't one. */
export function upgradeName(id: string): string {
  return id in UPGRADES ? t(`upgrades.names.${id as keyof typeof UPGRADES}`) : id;
}

/** A mission's title, or the raw id if it isn't one. */
export function missionTitle(id: string): string {
  return id in MISSIONS ? t(`missions.title.${id as keyof typeof MISSIONS}`) : id;
}

/** A fish's name, or the raw id if it isn't one. */
export function fishName(id: string): string {
  return (FISH_IDS as readonly string[]).includes(id) ? t(`fishing.names.${id as FishId}`) : id;
}

/** A village event's name, or the raw id if it isn't one. */
export function eventName(id: string): string {
  return (EVENT_IDS as readonly string[]).includes(id) ? t(`events.names.${id as EventId}`) : id;
}

/** A goods category's name, or the raw id if it isn't one. */
export function categoryName(id: string): string {
  return (CATEGORIES as readonly string[]).includes(id) ? t(`categories.${id as Category}`) : id;
}

/**
 * Turns the sim's toast variables into display text: `amount` is Rupiah,
 * `npc` adds the resident's `name`, `itemId` the item's name as `item`,
 * `upgradeId` the upgrade's name as `upgrade`, `mission` its `title`,
 * `fishId` the fish as `fish`, `eventId` the event as `event` and
 * `category` is replaced by the category's name.
 */
export function formatToastVars(vars: TextVars | undefined): TextVars | undefined {
  if (!vars) return vars;
  const out: Record<string, string | number> = { ...vars };
  if (typeof vars.amount === 'number') out.amount = formatRupiah(vars.amount);
  if (typeof vars.npc === 'string') out.name = npcName(vars.npc);
  if (typeof vars.itemId === 'string') out.item = itemName(vars.itemId);
  if (typeof vars.upgradeId === 'string') out.upgrade = upgradeName(vars.upgradeId);
  if (typeof vars.mission === 'string') out.title = missionTitle(vars.mission);
  if (typeof vars.fishId === 'string') out.fish = fishName(vars.fishId);
  if (typeof vars.eventId === 'string') out.event = eventName(vars.eventId);
  if (typeof vars.category === 'string') out.category = categoryName(vars.category);
  return out;
}

/** The player's local calendar date as `YYYY-MM-DD`, for the daily check-in (D-14). */
export function localDateString(date: Date): string {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const SAVED_AT = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' });

/** When a save was written, in local time, e.g. `5 Agu 2026, 14.30`. */
export const formatSavedAt = (iso: string): string => SAVED_AT.format(new Date(iso));

/** "Hari ke-5 · Rp 900.000" for a save in a slot or a Kode Warung. */
export const saveSummaryText = (summary: {
  readonly day: number;
  readonly money: number;
}): string => t('saves.summary', { day: summary.day, money: formatRupiah(summary.money) });
