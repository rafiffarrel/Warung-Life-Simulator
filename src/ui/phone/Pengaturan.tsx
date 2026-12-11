import type { JSX } from 'react';
import { useUiStore } from '../../store/uiStore';
import { SettingsPanel } from '../settings/SettingsPanel';

/** The phone's Pengaturan app: the same settings as the pause menu. */
export function Pengaturan(): JSX.Element {
  const closeOverlay = useUiStore((s) => s.closeOverlay);
  return <SettingsPanel onReset={closeOverlay} onRescue={closeOverlay} />;
}
