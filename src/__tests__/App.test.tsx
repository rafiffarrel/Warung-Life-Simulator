// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { App } from '../App';
import { GAME } from '../config/game';
import { t } from '../i18n';

vi.mock('../world/Scene', () => ({
  Scene: () => <div data-testid="scene" />,
}));

afterEach(cleanup);

describe('App', () => {
  it('renders the 3D scene with the title overlay', () => {
    render(<App />);
    expect(screen.getByTestId('scene')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(GAME.title);
    expect(screen.getByText(t('ui.tagline'))).toBeTruthy();
  });
});
