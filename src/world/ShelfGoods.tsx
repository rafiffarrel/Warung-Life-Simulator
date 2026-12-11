import { useEffect, useMemo, type JSX } from 'react';
import { isItemId } from '../content/items';
import { useGameStore } from '../store/gameStore';
import { worldMaterials } from './materials';
import { buildShelfGoods, shelfLayout } from './props/shelfGoods';

/** The goods on the warung's shelf rack, rebuilt only when the packs on show change. */
export function ShelfGoods(): JSX.Element | null {
  const key = useGameStore((s) => shelfLayout(s.sim.shop.shelf).join(','));
  const geometry = useMemo(() => buildShelfGoods(key.split(',').filter(isItemId)), [key]);
  useEffect(() => () => geometry?.dispose(), [geometry]);
  if (!geometry) return null;
  return <mesh geometry={geometry} material={worldMaterials().flat} castShadow receiveShadow />;
}
