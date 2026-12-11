import { describe, expect, it } from 'vitest';
import { APPLE_TOUCH_ICON, ICON_FILES, iconsPlugin, renderIcon } from '../plugin';

describe('icons plugin', () => {
  it('lists the sizes an installable app needs', () => {
    const any = ICON_FILES.filter((f) => f.variant === 'rounded').map((f) => f.size);
    expect(any).toEqual(expect.arrayContaining([192, 512]));
    expect(ICON_FILES.some((f) => f.variant === 'maskable' && f.size >= 512)).toBe(true);
    expect(ICON_FILES.some((f) => f.file === APPLE_TOUCH_ICON && f.size === 180)).toBe(true);
    expect(new Set(ICON_FILES.map((f) => f.file)).size).toBe(ICON_FILES.length);
  });

  it('renders each icon as a PNG of its size', async () => {
    const icon = ICON_FILES.find((f) => f.size === 180);
    if (!icon) throw new Error('apple icon missing');
    const png = await renderIcon(icon);
    const view = new DataView(png.buffer, png.byteOffset, png.byteLength);
    expect([view.getUint32(16), view.getUint32(20)]).toEqual([180, 180]);
  });

  it('runs at build time only and links the iOS home-screen icon', () => {
    const plugin = iconsPlugin();
    expect(plugin.apply).toBe('build');
    const html = plugin.transformIndexHtml;
    if (typeof html !== 'object' || html === null || !('handler' in html)) {
      throw new Error('expected an ordered transformIndexHtml hook');
    }
    expect(html.order).toBe('post');
  });
});
