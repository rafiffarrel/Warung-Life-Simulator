import { useState, type JSX } from 'react';
import { t } from '../../i18n';
import type { SaveFile } from '../../save/schema';
import {
  clearSlot,
  listSlots,
  MANUAL_SLOTS,
  summarize,
  type SlotEntry,
  type SlotId,
} from '../../save/storage';
import { Confirm } from '../components/Confirm';
import { formatSavedAt, saveSummaryText } from '../format';
import { saveTo } from '../session';

const slotName = (slot: SlotId): string =>
  slot === 'auto' ? t('saves.auto') : t('saves.slot', { n: slot });

function SlotInfo({ entry }: { readonly entry: SlotEntry }): JSX.Element {
  const { read } = entry;
  return (
    <div className="min-w-0 flex-1">
      <p className="font-extrabold">{slotName(entry.slot)}</p>
      {read.kind === 'ok' ? (
        <>
          <p className="text-sm font-semibold">
            {saveSummaryText(summarize(read.file))} ·{' '}
            {t('saves.level', { level: read.file.state.progression.level })}
          </p>
          <p className="text-xs text-ink-soft">
            {t('saves.savedAt', { when: formatSavedAt(read.file.updatedAt) })}
          </p>
        </>
      ) : (
        <p className="text-sm text-ink-soft">
          {read.kind === 'broken' ? t('saves.broken') : t('saves.empty')}
        </p>
      )}
    </div>
  );
}

const ROW = 'flex items-center gap-2 rounded-2xl bg-white/80 p-3 shadow-sm';
const BUTTON = 'min-h-11 shrink-0 rounded-xl px-3 text-sm font-extrabold shadow';

/** Every slot with what is in it, to load or delete (title screen). */
export function LoadList({
  onLoad,
  onChange,
}: {
  readonly onLoad: (file: SaveFile) => void;
  /** Called after a slot was deleted. */
  readonly onChange: () => void;
}): JSX.Element {
  const [entries, setEntries] = useState(listSlots);
  const [deleting, setDeleting] = useState<SlotEntry | null>(null);
  return (
    <ul className="space-y-2">
      {entries.map((entry) => (
        <li key={entry.slot} className={ROW}>
          <SlotInfo entry={entry} />
          {entry.read.kind === 'ok' && (
            <button
              type="button"
              onClick={() => {
                if (entry.read.kind === 'ok') onLoad(entry.read.file);
              }}
              className={`${BUTTON} bg-paddy-dark text-cream`}
            >
              {t('saves.loadButton')}
            </button>
          )}
          {entry.read.kind !== 'empty' && (
            <button
              type="button"
              onClick={() => setDeleting(entry)}
              className={`${BUTTON} bg-cream-dark`}
              aria-label={`${t('saves.deleteButton')} ${slotName(entry.slot)}`}
            >
              {t('saves.deleteButton')}
            </button>
          )}
        </li>
      ))}
      {deleting && (
        <Confirm
          title={t('saves.deleteTitle', { slot: slotName(deleting.slot) })}
          confirmLabel={t('saves.deleteButton')}
          danger
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            clearSlot(deleting.slot);
            setDeleting(null);
            setEntries(listSlots());
            onChange();
          }}
        >
          {t('saves.deleteBody', {
            summary:
              deleting.read.kind === 'ok'
                ? saveSummaryText(summarize(deleting.read.file))
                : t('saves.broken'),
          })}
        </Confirm>
      )}
    </ul>
  );
}

type Status = { readonly slot: SlotId; readonly ok: boolean } | null;

/** The three manual slots, to save the current game into (pause menu). */
export function SaveList(): JSX.Element {
  const [entries, setEntries] = useState(() =>
    listSlots().filter((entry) => entry.slot !== 'auto'),
  );
  const [overwriting, setOverwriting] = useState<SlotEntry | null>(null);
  const [status, setStatus] = useState<Status>(null);

  const save = (slot: SlotId): void => {
    setStatus({ slot, ok: saveTo(slot) });
    setEntries(listSlots().filter((entry) => entry.slot !== 'auto'));
  };

  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {MANUAL_SLOTS.map((slot) => {
          const entry = entries.find((e) => e.slot === slot) ?? { slot, read: { kind: 'empty' } };
          return (
            <li key={slot} className={ROW}>
              <SlotInfo entry={entry} />
              <button
                type="button"
                onClick={() => (entry.read.kind === 'ok' ? setOverwriting(entry) : save(slot))}
                className={`${BUTTON} bg-teal text-cream`}
                aria-label={`${t('saves.saveButton')} ${slotName(slot)}`}
              >
                {t('saves.saveButton')}
              </button>
            </li>
          );
        })}
      </ul>
      <p role="status" className="min-h-5 text-sm font-semibold text-teal-dark">
        {status && (status.ok ? t('saves.saved', { n: status.slot }) : t('saves.saveFailed'))}
      </p>
      {overwriting && (
        <Confirm
          title={t('saves.overwriteTitle', { n: overwriting.slot })}
          confirmLabel={t('saves.saveButton')}
          onCancel={() => setOverwriting(null)}
          onConfirm={() => {
            save(overwriting.slot);
            setOverwriting(null);
          }}
        >
          {t('saves.overwriteBody', {
            summary:
              overwriting.read.kind === 'ok'
                ? saveSummaryText(summarize(overwriting.read.file))
                : t('saves.empty'),
          })}
        </Confirm>
      )}
    </div>
  );
}
