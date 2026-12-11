import { useEffect, useRef, useState, type ChangeEvent, type JSX } from 'react';
import { t } from '../../i18n';
import type { SaveFile } from '../../save/schema';
import { summarize } from '../../save/storage';
import { decodeWarungCode, encodeWarungCode, type CodeError } from '../../save/warungCode';
import { useUiStore } from '../../store/uiStore';
import { saveSummaryText } from '../format';
import { currentSave } from '../session';

type CopyState = 'idle' | 'copied' | 'failed';

function downloadText(name: string, text: string): void {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** "Salin Kode Warung": the whole game as text, to copy or download (brief §9). */
export function ExportCode(): JSX.Element {
  const [file] = useState(() => currentSave());
  const [code, setCode] = useState<string | null>(null);
  const [copy, setCopy] = useState<CopyState>('idle');
  const area = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let live = true;
    encodeWarungCode(file).then(
      (made) => {
        if (live) setCode(made);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [file]);

  const copyCode = (): void => {
    if (code === null) return;
    area.current?.select();
    navigator.clipboard.writeText(code).then(
      () => setCopy('copied'),
      () => setCopy('failed'),
    );
  };

  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed">{t('warungCode.exportBody')}</p>
      <textarea
        ref={area}
        readOnly
        value={code ?? t('warungCode.making')}
        aria-label={t('warungCode.exportTitle')}
        className="h-36 w-full resize-none break-all rounded-xl border-2 border-cream-dark bg-white p-2 font-mono text-xs"
        onFocus={(e) => e.currentTarget.select()}
      />
      <div className="flex gap-2">
        <button
          type="button"
          disabled={code === null}
          onClick={copyCode}
          className="min-h-11 flex-1 rounded-xl bg-teal px-3 font-extrabold text-cream shadow disabled:opacity-50"
        >
          {t('warungCode.copy')}
        </button>
        <button
          type="button"
          disabled={code === null}
          onClick={() => {
            if (code !== null) {
              downloadText(t('warungCode.fileName', { day: file.state.clock.day }), code);
            }
          }}
          className="min-h-11 flex-1 rounded-xl bg-cream-dark px-3 font-bold disabled:opacity-50"
        >
          {t('warungCode.download')}
        </button>
      </div>
      <p role="status" className="min-h-5 text-sm font-semibold text-teal-dark">
        {copy === 'copied' && t('warungCode.copied')}
        {copy === 'failed' && t('warungCode.copyFailed')}
      </p>
    </div>
  );
}

type Check =
  | { readonly kind: 'idle' }
  | { readonly kind: 'checking' }
  | { readonly kind: 'error'; readonly error: CodeError }
  | { readonly kind: 'valid'; readonly file: SaveFile };

/** "Masukkan Kode Warung": paste or pick a code, check it, then load it. */
export function ImportCode({ onUse }: { readonly onUse: (file: SaveFile) => void }): JSX.Element {
  const [text, setText] = useState('');
  const [check, setCheck] = useState<Check>({ kind: 'idle' });
  const inGame = useUiStore((s) => s.screen === 'game');

  const edit = (value: string): void => {
    setText(value);
    setCheck({ kind: 'idle' });
  };
  const verify = (): void => {
    setCheck({ kind: 'checking' });
    decodeWarungCode(text).then(
      (result) =>
        setCheck(
          result.ok ? { kind: 'valid', file: result.file } : { kind: 'error', error: result.error },
        ),
      () => setCheck({ kind: 'error', error: 'corrupt' }),
    );
  };
  const pick = (event: ChangeEvent<HTMLInputElement>): void => {
    const chosen = event.currentTarget.files?.[0];
    if (chosen) chosen.text().then(edit, () => setCheck({ kind: 'error', error: 'corrupt' }));
  };

  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed">{t('warungCode.importBody')}</p>
      <textarea
        value={text}
        onChange={(e) => edit(e.currentTarget.value)}
        placeholder={t('warungCode.placeholder')}
        aria-label={t('warungCode.importTitle')}
        spellCheck={false}
        autoCapitalize="off"
        autoCorrect="off"
        className="h-32 w-full resize-none break-all rounded-xl border-2 border-cream-dark bg-white p-2 font-mono text-xs"
      />
      <div className="flex gap-2">
        <button
          type="button"
          disabled={text.trim() === '' || check.kind === 'checking'}
          onClick={verify}
          className="min-h-11 flex-1 rounded-xl bg-teal px-3 font-extrabold text-cream shadow disabled:opacity-50"
        >
          {check.kind === 'checking' ? t('warungCode.checking') : t('warungCode.check')}
        </button>
        <label className="flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl bg-cream-dark px-3 text-center font-bold">
          {t('warungCode.pickFile')}
          <input type="file" accept=".txt,text/plain" className="sr-only" onChange={pick} />
        </label>
      </div>
      <div role="status" className="min-h-5">
        {check.kind === 'error' && (
          <p className="text-sm font-semibold text-terracotta-dark">
            {t(`warungCode.errors.${check.error}`)}
          </p>
        )}
        {check.kind === 'valid' && (
          <div className="space-y-2 rounded-xl border-2 border-paddy bg-white p-3">
            <p className="text-sm font-bold">
              {t('warungCode.valid', {
                summary: saveSummaryText(summarize(check.file)),
                level: check.file.state.progression.level,
              })}
            </p>
            {inGame && <p className="text-sm text-ink-soft">{t('warungCode.replaceNote')}</p>}
            <button
              type="button"
              onClick={() => onUse(check.file)}
              className="min-h-11 w-full rounded-xl bg-paddy-dark px-3 font-extrabold text-cream shadow"
            >
              {t('warungCode.useCode')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
