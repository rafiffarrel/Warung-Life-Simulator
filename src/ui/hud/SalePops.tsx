import { useEffect, useState, type JSX } from 'react';
import { t } from '../../i18n';
import { simEvents } from '../../store/gameStore';
import { StarIcon } from '../components/Icons';
import { formatRupiah } from '../format';

interface Pop {
  readonly id: number;
  readonly amount: number;
  readonly stars: number;
}

const POP_MS = 1800;

/** "+Rp 7.500 ★★★★" floating up after each sale. */
export function SalePops(): JSX.Element {
  const [pops, setPops] = useState<readonly Pop[]>([]);

  useEffect(() => {
    let nextId = 0;
    const timers = new Set<ReturnType<typeof setTimeout>>();
    const off = simEvents.on('sale', (event) => {
      nextId += 1;
      const id = nextId;
      setPops((list) => [...list, { id, amount: event.amount, stars: event.stars }].slice(-3));
      const timer = setTimeout(() => {
        timers.delete(timer);
        setPops((list) => list.filter((pop) => pop.id !== id));
      }, POP_MS);
      timers.add(timer);
    });
    return () => {
      off();
      for (const timer of timers) clearTimeout(timer);
    };
  }, []);

  return (
    <div className="pointer-events-none absolute inset-x-0 top-[30%] z-40 flex flex-col items-center gap-1">
      {pops.map((pop) => (
        <p
          key={pop.id}
          className="flex motion-safe:animate-sale-pop items-center gap-2 rounded-full bg-cream/95 px-4 py-1.5 text-lg font-black text-teal-dark shadow-lg"
          aria-label={`+${formatRupiah(pop.amount)}, ${t('sale.stars', { stars: pop.stars })}`}
        >
          +{formatRupiah(pop.amount)}
          <span className="flex" aria-hidden>
            {Array.from({ length: 5 }, (_, i) => (
              <StarIcon key={i} size={16} filled={i < pop.stars} />
            ))}
          </span>
        </p>
      ))}
    </div>
  );
}
