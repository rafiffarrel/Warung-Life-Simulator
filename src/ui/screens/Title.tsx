import { useEffect, useState, type JSX } from 'react';
import { t } from '../../i18n';
import { latestSave, listSlots, summarize } from '../../save/storage';
import { Confirm } from '../components/Confirm';
import { Sheet } from '../components/Sheet';
import { saveSummaryText } from '../format';
import { importGame, loadGame, startNewGame } from '../session';
import { Credits } from '../settings/Credits';
import { ImportCode } from '../settings/KodeWarung';
import { SettingsPanel } from '../settings/SettingsPanel';
import { whenIdle } from '../lazyScreen';
import { GameScreen } from './GameScreen';
import { LoadList } from './SlotList';

type Panel = 'none' | 'load' | 'import' | 'settings' | 'credits';

/** The warung at golden hour, drawn in SVG for the title screen. */
function TitleArt(): JSX.Element {
  const scallops = Array.from({ length: 10 }, (_, i) => 92 + i * 15.2);
  const jars = ['#e08a63', '#f2b632', '#a3cf72', '#5fb8b2', '#e08a63', '#f2b632'];
  return (
    <svg viewBox="0 0 320 200" className="w-full max-w-sm drop-shadow-md" aria-hidden>
      <defs>
        <linearGradient id="title-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5fb8b2" />
          <stop offset="0.75" stopColor="#f4e9d4" />
        </linearGradient>
      </defs>
      <rect width="320" height="200" rx="24" fill="url(#title-sky)" />
      <circle cx="254" cy="52" r="22" fill="#f2b632" opacity="0.9" />
      <path d="M0 130 Q60 96 120 122 T240 112 T320 120 V200 H0Z" fill="#a3cf72" />
      <path d="M0 146 H320 V200 H0Z" fill="#6fa84a" />
      {[154, 162, 170].map((y) => (
        <path key={y} d={`M0 ${y} H320`} stroke="#4f7f33" strokeWidth="1.5" strokeDasharray="6 5" />
      ))}
      <path d="M0 178 H320 V200 H0Z" fill="#cbb994" />
      <rect x="22" y="96" width="6" height="66" rx="3" fill="#9c4a2c" />
      {[-60, -20, 20, 60].map((angle) => (
        <ellipse
          key={angle}
          cx="25"
          cy="84"
          rx="26"
          ry="8"
          fill="#4f7f33"
          transform={`rotate(${angle} 25 96)`}
        />
      ))}
      <rect x="276" y="92" width="4" height="72" fill="#5a4d44" />
      <circle cx="278" cy="90" r="6" fill="#f2b632" stroke="#2b2420" strokeWidth="1.5" />
      <rect x="92" y="94" width="136" height="70" fill="#f4e9d4" stroke="#2b2420" strokeWidth="2" />
      <path
        d="M78 98 L160 60 L242 98Z"
        fill="#c4643f"
        stroke="#2b2420"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect
        x="124"
        y="70"
        width="72"
        height="17"
        rx="4"
        fill="#f2b632"
        stroke="#2b2420"
        strokeWidth="1.5"
      />
      <text x="160" y="82.5" textAnchor="middle" fontSize="11" fontWeight="900" fill="#2b2420">
        WARUNG
      </text>
      <rect
        x="84"
        y="100"
        width="152"
        height="12"
        fill="#2f8f8a"
        stroke="#2b2420"
        strokeWidth="1.5"
      />
      {scallops.map((x, i) => (
        <path
          key={x}
          d={`M${x - 7.6} 112 A7.6 7.6 0 0 0 ${x + 7.6} 112Z`}
          fill={i % 2 === 0 ? '#2f8f8a' : '#f4e9d4'}
          stroke="#2b2420"
          strokeWidth="1"
        />
      ))}
      <rect x="104" y="120" width="112" height="22" fill="#5a4d44" />
      {jars.map((color, i) => (
        <rect
          key={i}
          x={110 + i * 17}
          y="126"
          width="11"
          height="14"
          rx="3"
          fill={color}
          stroke="#2b2420"
        />
      ))}
      <rect
        x="98"
        y="140"
        width="124"
        height="7"
        fill="#9c4a2c"
        stroke="#2b2420"
        strokeWidth="1.5"
      />
      <ellipse cx="203" cy="135" rx="9" ry="5.5" fill="#f4e9d4" stroke="#2b2420" />
      <circle cx="210" cy="129" r="5" fill="#e08a63" stroke="#2b2420" />
      <path
        d="M206.5 125.5 L207.5 120.5 L210 124.5Z M211 124.5 L213.5 120.5 L214 125.5Z"
        fill="#e08a63"
        stroke="#2b2420"
        strokeWidth="0.8"
      />
      <path
        d="M194 135 Q188 128 192 124"
        fill="none"
        stroke="#2b2420"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

const MAIN_BUTTON =
  'min-h-14 w-full rounded-2xl px-4 text-lg font-extrabold shadow-md transition-transform active:scale-95';

/** Title screen (brief §9): Lanjutkan, Main Baru, Muat, Pengaturan and the credits. */
export function Title(): JSX.Element {
  const [entries, setEntries] = useState(listSlots);
  const [panel, setPanel] = useState<Panel>('none');
  const [askNew, setAskNew] = useState(false);
  // Fetch the 3D village's code while the player reads the menu.
  useEffect(() => whenIdle(() => void GameScreen.preload().catch(() => undefined)), []);
  const latest = latestSave(entries);
  const auto = entries.find((entry) => entry.slot === 'auto')?.read;
  const refresh = (): void => setEntries(listSlots());
  const close = (): void => setPanel('none');

  const newGame = (): void => {
    if (auto?.kind === 'ok') setAskNew(true);
    else startNewGame();
  };

  const sheetTitle: Readonly<Record<Exclude<Panel, 'none'>, string>> = {
    load: t('saves.loadTitle'),
    import: t('warungCode.importTitle'),
    settings: t('settings.title'),
    credits: t('credits.title'),
  };

  return (
    <main className="relative flex h-full w-full flex-col items-center overflow-y-auto bg-cream px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))]">
      <div className="flex w-full max-w-md flex-1 flex-col items-center justify-center gap-5">
        <TitleArt />
        <div className="text-center">
          <h1 className="text-4xl font-black tracking-tight text-terracotta-dark">
            {t('app.name')}
          </h1>
          <p className="mt-1 text-base text-ink-soft">{t('title.tagline')}</p>
        </div>
        <nav className="flex w-full max-w-xs flex-col gap-3" aria-label={t('app.name')}>
          {latest && (
            <button
              type="button"
              onClick={() => loadGame(latest.file)}
              className={`${MAIN_BUTTON} bg-paddy-dark text-cream`}
            >
              {t('title.continue')}{' '}
              <span className="block text-sm font-semibold opacity-90">
                {saveSummaryText(summarize(latest.file))}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={newGame}
            className={`${MAIN_BUTTON} ${latest ? 'bg-teal' : 'bg-paddy-dark'} text-cream`}
          >
            {t('title.newGame')}
          </button>
          <button
            type="button"
            onClick={() => setPanel('load')}
            className={`${MAIN_BUTTON} bg-cream-dark`}
          >
            {t('title.load')}
          </button>
          <button
            type="button"
            onClick={() => setPanel('settings')}
            className={`${MAIN_BUTTON} bg-cream-dark`}
          >
            {t('title.settings')}
          </button>
        </nav>
      </div>
      <footer className="mt-6 flex max-w-md flex-col items-center text-center text-xs text-ink-soft">
        <p>{t('title.footer')}</p>
        <button
          type="button"
          onClick={() => setPanel('credits')}
          className="min-h-11 px-3 font-bold text-teal-dark underline"
        >
          {t('title.credits')}
        </button>
      </footer>

      {panel !== 'none' && (
        <Sheet
          title={sheetTitle[panel]}
          onClose={close}
          onBack={panel === 'import' ? () => setPanel('load') : undefined}
        >
          {panel === 'load' && (
            <div className="flex h-full flex-col gap-3 overflow-y-auto px-3 pb-4">
              {latest === null && (
                <p className="text-center text-sm text-ink-soft">{t('saves.none')}</p>
              )}
              <LoadList onLoad={loadGame} onChange={refresh} />
              <button
                type="button"
                onClick={() => setPanel('import')}
                className="min-h-11 w-full rounded-xl bg-teal px-3 font-extrabold text-cream shadow"
              >
                {t('saves.importCode')}
              </button>
            </div>
          )}
          {panel === 'import' && (
            <div className="h-full overflow-y-auto px-3 pb-4">
              <ImportCode onUse={importGame} />
            </div>
          )}
          {panel === 'settings' && <SettingsPanel onReset={refresh} />}
          {panel === 'credits' && (
            <div className="h-full overflow-y-auto px-4 pb-4">
              <Credits />
            </div>
          )}
        </Sheet>
      )}
      {askNew && auto?.kind === 'ok' && (
        <Confirm
          title={t('title.newGameTitle')}
          confirmLabel={t('title.start')}
          onCancel={() => setAskNew(false)}
          onConfirm={() => startNewGame()}
        >
          {t('title.newGameBody', { summary: saveSummaryText(summarize(auto.file)) })}
        </Confirm>
      )}
    </main>
  );
}
