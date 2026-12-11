import { useState, type JSX, type ReactNode } from 'react';
import { t } from '../../i18n';
import {
  QUALITIES,
  TEXT_SPEEDS,
  type Quality,
  type TextSpeed,
  type VolumeKey,
} from '../../save/settings';
import { clearSlot, SLOT_IDS } from '../../save/storage';
import { useGameStore } from '../../store/gameStore';
import { useSettingsStore } from '../../store/settingsStore';
import { useUiStore } from '../../store/uiStore';
import { Confirm } from '../components/Confirm';
import { exitToTitle, importGame } from '../session';
import { Credits } from './Credits';
import { ExportCode, ImportCode } from './KodeWarung';

type View = 'main' | 'export' | 'import' | 'credits';

function Section({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}): JSX.Element {
  return (
    <section className="space-y-2 rounded-2xl bg-white/70 p-3 shadow-sm">
      <h3 className="text-xs font-extrabold uppercase tracking-wide text-terracotta-dark">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Volume({ id }: { readonly id: VolumeKey }): JSX.Element {
  const value = useSettingsStore((s) => Math.round(s.settings[id] * 100));
  const update = useSettingsStore((s) => s.update);
  return (
    <label className="flex min-h-11 items-center gap-3">
      <span className="w-28 text-sm font-bold">{t(`settings.${id}`)}</span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        onChange={(e) => update({ [id]: Number(e.currentTarget.value) / 100 })}
        className="h-11 flex-1 accent-teal"
      />
      <span className="w-11 text-right text-sm tabular-nums text-ink-soft">
        {t('settings.volumeValue', { value })}
      </span>
    </label>
  );
}

function Choice<T extends string>({
  label,
  options,
  value,
  name,
  onPick,
}: {
  readonly label: string;
  readonly options: readonly T[];
  readonly value: T;
  readonly name: (option: T) => string;
  readonly onPick: (option: T) => void;
}): JSX.Element {
  return (
    <div className="space-y-1" role="group" aria-label={label}>
      <p className="text-sm font-bold">{label}</p>
      <div className="flex gap-1.5">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === value}
            onClick={() => onPick(option)}
            className={`min-h-11 flex-1 rounded-xl px-2 text-sm font-bold transition-colors ${
              option === value ? 'bg-teal text-cream shadow' : 'bg-cream-dark'
            }`}
          >
            {name(option)}
          </button>
        ))}
      </div>
    </div>
  );
}

const LINK = 'min-h-11 w-full rounded-xl bg-cream-dark px-3 text-left text-sm font-bold';

/**
 * Settings (brief §10): volumes, text speed, graphics and language; in a game
 * also the stuck rescue and the Kode Warung; deleting saves and the credits.
 */
export function SettingsPanel({
  onReset,
  onRescue,
}: {
  /** Called after every save was deleted. */
  readonly onReset: () => void;
  /** Called after Pak Darmo was moved home; only offered during a game. */
  readonly onRescue?: () => void;
}): JSX.Element {
  const [view, setView] = useState<View>('main');
  const [askReset, setAskReset] = useState(false);
  const settings = useSettingsStore((s) => s.settings);
  const update = useSettingsStore((s) => s.update);
  const inGame = useUiStore((s) => s.screen === 'game');

  if (view !== 'main') {
    return (
      <div className="flex h-full flex-col gap-3 overflow-y-auto px-3 pb-4">
        <button
          type="button"
          onClick={() => setView('main')}
          className="min-h-11 self-start rounded-full px-2 font-bold text-teal-dark"
        >
          ‹ {t('settings.title')}
        </button>
        {view === 'export' && <ExportCode />}
        {view === 'import' && <ImportCode onUse={importGame} />}
        {view === 'credits' && <Credits />}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto px-3 pb-4">
      <Section title={t('settings.sound')}>
        <Volume id="master" />
        <Volume id="music" />
        <Volume id="sfx" />
      </Section>
      <Section title={t('settings.display')}>
        <Choice<TextSpeed>
          label={t('settings.textSpeed')}
          options={TEXT_SPEEDS}
          value={settings.textSpeed}
          name={(speed) => t(`settings.textSpeeds.${speed}`)}
          onPick={(textSpeed) => update({ textSpeed })}
        />
        <Choice<Quality>
          label={t('settings.graphics')}
          options={QUALITIES}
          value={settings.graphics}
          name={(quality) => t(`settings.qualities.${quality}`)}
          onPick={(graphics) => update({ graphics })}
        />
        <p className="text-xs text-ink-soft">{t('settings.graphicsNote')}</p>
      </Section>
      <Section title={t('settings.language')}>
        <p className="flex min-h-11 items-center justify-between text-sm font-bold">
          {t('settings.languageValue')}
          <span className="text-xs font-normal text-ink-soft">{t('settings.languageNote')}</span>
        </p>
      </Section>
      {inGame && onRescue && (
        <Section title={t('settings.help')}>
          <button
            type="button"
            onClick={() => {
              useGameStore.getState().dispatch({ type: 'player/rescue' });
              onRescue();
            }}
            className={LINK}
          >
            {t('settings.rescue')}
          </button>
          <p className="text-xs text-ink-soft">{t('settings.rescueNote')}</p>
        </Section>
      )}
      <Section title={t('settings.backup')}>
        {inGame && (
          <button type="button" onClick={() => setView('export')} className={LINK}>
            {t('settings.exportCode')}
          </button>
        )}
        <button type="button" onClick={() => setView('import')} className={LINK}>
          {t('settings.importCode')}
        </button>
      </Section>
      <Section title={t('settings.data')}>
        <button
          type="button"
          onClick={() => setAskReset(true)}
          className="min-h-11 w-full rounded-xl bg-terracotta-light px-3 text-left text-sm font-bold"
        >
          {t('settings.reset')}
        </button>
        <button type="button" onClick={() => setView('credits')} className={LINK}>
          {t('settings.credits')}
        </button>
      </Section>
      {askReset && (
        <Confirm
          title={t('settings.resetTitle')}
          confirmLabel={t('settings.resetConfirm')}
          danger
          onCancel={() => setAskReset(false)}
          onConfirm={() => {
            for (const slot of SLOT_IDS) clearSlot(slot);
            setAskReset(false);
            if (inGame) exitToTitle();
            onReset();
          }}
        >
          {t('settings.resetBody')}
        </Confirm>
      )}
    </div>
  );
}
