import { useEffect, useState, type JSX } from 'react';
import { MESSAGES, messageText, type MessageId } from '../../content/story';
import { t } from '../../i18n';
import type { MessageEntry } from '../../sim/state';
import { useGameStore } from '../../store/gameStore';
import { Scenery } from '../story/Scenery';

function MessageCard({
  entry,
  fresh,
}: {
  readonly entry: MessageEntry;
  readonly fresh: boolean;
}): JSX.Element {
  const postcard = MESSAGES[entry.id].postcard;
  const name = t(`story.pesan.from.${entry.from}`);
  return (
    <li className="space-y-2 rounded-2xl bg-white p-3 shadow-sm">
      <div className="flex items-center gap-2">
        <span
          aria-hidden
          className={`flex h-9 w-9 items-center justify-center rounded-full font-black text-cream ${
            entry.from === 'raka' ? 'bg-teal' : 'bg-terracotta'
          }`}
        >
          {name.charAt(0)}
        </span>
        <p className="flex-1 font-extrabold">{name}</p>
        {fresh && (
          <span className="rounded-full bg-terracotta px-2 text-[11px] font-bold text-cream">
            {t('story.pesan.unread')}
          </span>
        )}
        <p className="text-xs text-ink-soft">{t('story.pesan.dayAt', { day: entry.day })}</p>
      </div>
      <p className="text-sm leading-relaxed">{t(messageText(entry.id, entry.tone))}</p>
      {postcard && (
        <figure className="overflow-hidden rounded-xl border-2 border-ink">
          <Scenery id={postcard} className="block aspect-video w-full" />
          <figcaption className="bg-cream-dark px-2 py-1 text-xs font-bold text-ink-soft">
            {t('story.pesan.postcard', { name })}
          </figcaption>
        </figure>
      )}
    </li>
  );
}

/** Messages from Raka (and the odd letter from Haji Rohman), newest first. */
export function Pesan(): JSX.Element {
  const messages = useGameStore((s) => s.sim.story.messages);
  const dispatch = useGameStore((s) => s.dispatch);
  const [fresh] = useState<ReadonlySet<MessageId>>(
    () => new Set(messages.filter((m) => !m.read).map((m) => m.id)),
  );
  useEffect(() => {
    for (const id of fresh) dispatch({ type: 'message/read', id });
  }, [fresh, dispatch]);
  if (messages.length === 0) {
    return <p className="p-6 text-center text-ink-soft">{t('story.pesan.empty')}</p>;
  }
  return (
    <ul className="h-full space-y-3 overflow-y-auto px-3 pb-6">
      {[...messages].reverse().map((entry) => (
        <MessageCard key={`${entry.id}-${entry.day}`} entry={entry} fresh={fresh.has(entry.id)} />
      ))}
    </ul>
  );
}
