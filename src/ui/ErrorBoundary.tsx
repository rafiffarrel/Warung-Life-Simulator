import { Component, type JSX, type ReactNode } from 'react';
import { t } from '../i18n';
import { ExportCode } from './settings/KodeWarung';

/** Shown instead of the game after a crash: save the game as a Kode Warung, then reload. */
export function ErrorScreen(): JSX.Element {
  return (
    <main className="flex h-full w-full flex-col items-center overflow-y-auto bg-cream p-6">
      <div className="w-full max-w-md space-y-4">
        <h1 className="text-center text-3xl font-black text-terracotta-dark">
          {t('errorScreen.title')}
        </h1>
        <p className="text-center text-base leading-relaxed">{t('errorScreen.body')}</p>
        <ExportCode />
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="min-h-12 w-full rounded-2xl bg-paddy-dark px-4 text-lg font-extrabold text-cream shadow-md"
        >
          {t('errorScreen.reload')}
        </button>
      </div>
    </main>
  );
}

interface State {
  readonly failed: boolean;
}

/** Catches a render crash anywhere below and shows the error screen (brief §13). */
export class ErrorBoundary extends Component<{ readonly children: ReactNode }, State> {
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override render(): ReactNode {
    return this.state.failed ? <ErrorScreen /> : this.props.children;
  }
}
