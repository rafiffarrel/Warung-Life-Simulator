import type { BufferGeometry } from 'three';
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../../content/items';
import { FURNITURE } from '../../content/village';
import { bareState, withStock } from '../../sim/__tests__/support/fixtures';
import { buildBoxStack, buildCourier } from '../props/delivery';
import { NPC_LIST, type BodyKind } from '../../content/npcs';
import { buildCat } from '../props/cat';
import { buildPerson, buildWarga, wargaLook } from '../props/people';
import { SHELF_SPOTS, buildShelfGoods, shelfLayout } from '../props/shelfGoods';
import { buildCelengan, buildWarungDressing } from '../props/warungLook';
import { LEVELS, levelDef } from '../../content/levels';
import { UPGRADE_IDS } from '../../content/upgrades';

function vertices(geometry: BufferGeometry): number {
  const count = geometry.getAttribute('position').count;
  expect(geometry.getAttribute('color').count).toBe(count);
  return count;
}

describe('warga', () => {
  it('picks a stable look from a seed and covers every kind', () => {
    expect(wargaLook(42)).toEqual(wargaLook(42));
    const kinds = new Set<BodyKind>();
    for (let seed = 0; seed < 64; seed += 1) kinds.add(wargaLook(seed).kind);
    expect([...kinds].sort()).toEqual(['anak', 'bapak', 'ibu', 'pemuda']);
  });

  it('builds a coloured body for each kind, children smaller than adults', () => {
    const heights = new Map<BodyKind, number>();
    for (let seed = 0; seed < 8; seed += 1) {
      const geometry = buildWarga(seed);
      expect(vertices(geometry)).toBeGreaterThan(0);
      heights.set(wargaLook(seed).kind, geometry.boundingBox?.max.y ?? 0);
      geometry.dispose();
    }
    expect(heights.get('anak')).toBeLessThan(heights.get('bapak') ?? 0);
  });
});

describe('residents and Belang', () => {
  it('builds every resident with their own headwear', () => {
    for (const def of NPC_LIST) {
      const geometry = buildPerson(def.look);
      expect(vertices(geometry)).toBeGreaterThan(0);
      geometry.dispose();
    }
    const base = wargaLook(0);
    const counts = (['default', 'peci', 'caping', 'helm', 'hair'] as const).map((headwear) => {
      const geometry = buildPerson({ ...base, kind: 'bapak', headwear });
      const n = vertices(geometry);
      geometry.dispose();
      return n;
    });
    expect(new Set(counts).size).toBeGreaterThan(1);
  });

  it('builds the cat standing and curled up for a nap, lower when curled', () => {
    const standing = buildCat();
    const curled = buildCat(true);
    standing.computeBoundingBox();
    curled.computeBoundingBox();
    expect(vertices(standing)).toBeGreaterThan(0);
    expect(curled.boundingBox?.max.y ?? 1).toBeLessThan(standing.boundingBox?.max.y ?? 0);
  });
});

describe('delivery props', () => {
  it('builds the courier and a box stack of at most six boxes', () => {
    expect(vertices(buildCourier())).toBeGreaterThan(0);
    const one = vertices(buildBoxStack(1));
    expect(vertices(buildBoxStack(0))).toBe(one);
    expect(vertices(buildBoxStack(3))).toBe(one * 3);
    expect(vertices(buildBoxStack(20))).toBe(one * 6);
  });
});

describe('shelf goods', () => {
  it('lays out one spot per shelf slot in catalogue order', () => {
    const state = withStock(bareState(), { kopi_sachet: 25, mi_instan_goreng: 3 });
    const layout = shelfLayout(state.shop.shelf);
    const mie = Math.ceil(3 / ITEMS.mi_instan_goreng.packSize) * ITEMS.mi_instan_goreng.shelfSlots;
    const kopi = Math.ceil(25 / ITEMS.kopi_sachet.packSize) * ITEMS.kopi_sachet.shelfSlots;
    expect(layout).toHaveLength(mie + kopi);
    expect(layout[0]).toBe('mi_instan_goreng');
    expect(layout.at(-1)).toBe('kopi_sachet');
  });

  it('never shows more packs than the rack holds', () => {
    const state = withStock(bareState(), { permen: 10_000 });
    expect(shelfLayout(state.shop.shelf)).toHaveLength(SHELF_SPOTS);
  });

  it('builds nothing for an empty shelf and keeps goods inside the rack', () => {
    expect(buildShelfGoods([])).toBeNull();
    const full = buildShelfGoods(Array.from({ length: SHELF_SPOTS }, () => 'gula_pasir' as const));
    expect(full).not.toBeNull();
    const box = full?.boundingBox;
    const rack = FURNITURE.find((f) => f.kind === 'shelfRack')?.rect;
    expect(box && rack).toBeTruthy();
    if (!box || !rack) return;
    expect(box.min.x).toBeGreaterThanOrEqual(rack.minX);
    expect(box.max.x).toBeLessThanOrEqual(rack.maxX);
    expect(box.max.y).toBeLessThan(1.8);
    expect(vertices(full)).toBe(vertices(buildShelfGoods(['gula_pasir']) ?? full) * SHELF_SPOTS);
  });
});

describe('warung dressing', () => {
  it('grows with the level: paint, a new roof, tiles and lights', () => {
    const counts = LEVELS.map((level) => {
      const d = buildWarungDressing({ look: level.look, upgrades: [], owned: false });
      const n = vertices(d.solid);
      expect(d.roof === null).toBe(level.look.roof === 'tarp');
      expect(d.lamps === null).toBe(!level.look.lights);
      expect(d.south === null).toBe(d.southLow === null);
      for (const g of [d.solid, d.lamps, d.roof, d.south, d.southLow]) g?.dispose();
      return n;
    });
    expect(counts.at(-1)).toBeGreaterThan(counts[0] ?? 0);
  });

  it('shows every renovation and the owner’s plaque', () => {
    const look = levelDef(1).look;
    const bare = buildWarungDressing({ look, upgrades: [], owned: false });
    const full = buildWarungDressing({ look, upgrades: UPGRADE_IDS, owned: true });
    expect(vertices(full.solid)).toBeGreaterThan(vertices(bare.solid));
    expect(full.lamps).not.toBeNull();
    for (const d of [bare, full]) {
      for (const g of [d.solid, d.lamps, d.roof, d.south, d.southLow]) g?.dispose();
    }
  });

  it('puts coins by the celengan once it holds money', () => {
    const empty = buildCelengan(false);
    const full = buildCelengan(true);
    expect(vertices(full)).toBeGreaterThan(vertices(empty));
    empty.dispose();
    full.dispose();
  });
});
