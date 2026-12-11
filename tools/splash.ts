/** Paints the loading splash from the first byte of index.html, before any script has loaded. */
import type { Plugin } from 'vite';
import { t } from '../src/i18n';
import { SPLASH_CSS, splashHtml } from '../src/ui/screens/splash';
import { iconScene, iconSvg } from './icons/icon';

const ROOT = '<div id="root"></div>';

export function splashPlugin(): Plugin {
  return {
    name: 'warung-splash',
    transformIndexHtml(html) {
      if (!html.includes(ROOT)) throw new Error('index.html needs an empty <div id="root"></div>');
      return {
        html: html.replace(
          ROOT,
          `<div id="root">${splashHtml(t('app.name'), t('loading.label'), iconSvg(iconScene('rounded')))}</div>`,
        ),
        tags: [{ tag: 'style', children: SPLASH_CSS, injectTo: 'head' }],
      };
    },
  };
}
