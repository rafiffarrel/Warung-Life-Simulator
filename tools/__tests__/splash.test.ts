import type { IndexHtmlTransformContext } from 'vite';
import { describe, expect, it } from 'vitest';
import { splashPlugin } from '../splash';

type Result = { html: string; tags: { tag: string; children: string }[] };

function run(html: string): Result {
  const hook = splashPlugin().transformIndexHtml;
  if (typeof hook !== 'function') throw new Error('expected a plain transformIndexHtml hook');
  const context = {} as IndexHtmlTransformContext;
  return hook.call({} as never, html, context) as unknown as Result;
}

describe('splash plugin', () => {
  it('paints the splash inside #root and adds its styles to the head', () => {
    const out = run('<body><div id="root"></div></body>');
    expect(out.html).toContain('<div id="root"><div class="wk-splash"');
    expect(out.html).toContain('Warung Kampung');
    expect(out.html).toContain('<svg class="wk-splash-icon"');
    expect(out.tags[0]?.tag).toBe('style');
    expect(out.tags[0]?.children).toContain('.wk-splash{');
  });

  it('refuses a page without an empty root', () => {
    expect(() => run('<body><main></main></body>')).toThrow(/root/);
  });
});
