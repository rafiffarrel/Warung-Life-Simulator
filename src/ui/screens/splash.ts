/**
 * The loading look, shared by the splash written into index.html (painted
 * before any script runs) and the in-game loading screen, so the hand-over
 * between them is invisible. Colours follow the Tailwind palette.
 */
import { BRAND } from '../../config/game';

export const SPLASH_CLASS = {
  root: 'wk-splash',
  leaving: 'wk-splash-out',
  icon: 'wk-splash-icon',
  title: 'wk-splash-title',
  label: 'wk-splash-label',
  bar: 'wk-splash-bar',
  tip: 'wk-splash-tip',
} as const;

export const SPLASH_ICON = '/favicon.svg';

export const SPLASH_CSS = [
  `.wk-splash{position:fixed;inset:0;z-index:60;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;background:${BRAND.background};color:#2b2420;font-family:ui-rounded,"SF Pro Rounded",system-ui,"Segoe UI",Roboto,sans-serif;text-align:center;transition:opacity .45s ease}`,
  '.wk-splash-out{opacity:0;pointer-events:none}',
  '.wk-splash-icon{width:96px;height:96px;animation:wk-bob 1.6s ease-in-out infinite}',
  `.wk-splash-title{margin:0;font-size:30px;font-weight:900;color:${BRAND.theme}}`,
  '.wk-splash-label{margin:0;font-size:15px;font-weight:700;color:#5a4d44}',
  '.wk-splash-bar{position:relative;display:block;width:160px;height:8px;overflow:hidden;border-radius:999px;background:#e3d3b3}',
  '.wk-splash-bar::after{content:"";position:absolute;inset:0 auto 0 0;width:40%;border-radius:999px;background:#2f8f8a;animation:wk-slide 1.2s ease-in-out infinite}',
  '.wk-splash-tip{max-width:22rem;margin:8px 0 0;font-size:14px;line-height:1.45;color:#5a4d44}',
  '@keyframes wk-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-8px)}}',
  '@keyframes wk-slide{from{transform:translateX(-100%)}to{transform:translateX(250%)}}',
  '@media (prefers-reduced-motion:reduce){.wk-splash,.wk-splash-icon,.wk-splash-bar::after{animation:none;transition:none}.wk-splash-bar::after{width:100%}}',
].join('');

const escapeHtml = (text: string): string =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * The first-paint splash as HTML, for index.html. The icon comes inline as
 * SVG markup, so it paints with the page instead of after a second request.
 */
export function splashHtml(title: string, label: string, iconSvg: string): string {
  const icon = iconSvg
    .trim()
    .replace('<svg ', `<svg class="${SPLASH_CLASS.icon}" aria-hidden="true" `);
  return [
    `<div class="${SPLASH_CLASS.root}" role="status" aria-live="polite">`,
    icon,
    `<p class="${SPLASH_CLASS.title}">${escapeHtml(title)}</p>`,
    `<p class="${SPLASH_CLASS.label}">${escapeHtml(label)}</p>`,
    `<span class="${SPLASH_CLASS.bar}"></span>`,
    '</div>',
  ].join('');
}
