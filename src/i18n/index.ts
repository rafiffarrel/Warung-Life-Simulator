import { id } from './id';

type Widen<T> = { readonly [K in keyof T]: T[K] extends string ? string : Widen<T[K]> };

/** Shape every language dictionary must satisfy. */
export type Dict = Widen<typeof id>;

type Paths<T, Prefix extends string = ''> = {
  [K in keyof T & string]: T[K] extends string ? `${Prefix}${K}` : Paths<T[K], `${Prefix}${K}.`>;
}[keyof T & string];

/** Dotted path to a string in the dictionary, e.g. `'ui.tagline'`. */
export type TextKey = Paths<Dict>;

export type TextVars = Readonly<Record<string, string | number>>;

const active: Dict = id;

/** Replaces `{name}` placeholders with values; unknown placeholders are left as-is. */
export function interpolate(template: string, vars: TextVars): string {
  return template.replace(/\{(\w+)\}/g, (match: string, name: string) => {
    const value = vars[name];
    return value === undefined ? match : String(value);
  });
}

function lookup(dict: Dict, key: TextKey): string {
  let node: unknown = dict;
  for (const part of key.split('.')) {
    if (typeof node !== 'object' || node === null) return key;
    node = (node as Record<string, unknown>)[part];
  }
  return typeof node === 'string' ? node : key;
}

/** Translates a key in the active language, filling `{placeholders}` from `vars`. */
export function t(key: TextKey, vars?: TextVars): string {
  const raw = lookup(active, key);
  return vars ? interpolate(raw, vars) : raw;
}

/** Formats a minute of the day (0..1439) as a 24-hour clock, e.g. `05:07`. */
export function formatClock(minuteOfDay: number): string {
  const hours = Math.floor(minuteOfDay / 60);
  const minutes = minuteOfDay % 60;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}
