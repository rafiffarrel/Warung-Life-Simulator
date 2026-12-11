/** Writes the app icons into the build, drawn from the shapes in `icon.ts`. */
import type { Plugin } from 'vite';
import { iconScene, type IconVariant } from './icon';
import { encodePng } from './png';
import { rasterize } from './raster';

export interface IconFile {
  readonly file: string;
  readonly size: number;
  readonly variant: IconVariant;
}

export const ICON_FILES: readonly IconFile[] = [
  { file: 'icons/icon-192.png', size: 192, variant: 'rounded' },
  { file: 'icons/icon-512.png', size: 512, variant: 'rounded' },
  { file: 'icons/maskable-512.png', size: 512, variant: 'maskable' },
  { file: 'icons/apple-touch-icon.png', size: 180, variant: 'square' },
];

export const APPLE_TOUCH_ICON = 'icons/apple-touch-icon.png';

export async function renderIcon(icon: IconFile): Promise<Uint8Array> {
  return encodePng(rasterize(iconScene(icon.variant), icon.size), icon.size, icon.size);
}

/** Build-only: emits every PNG icon and links the iOS home-screen icon from the page. */
export function iconsPlugin(): Plugin {
  return {
    name: 'warung-icons',
    apply: 'build',
    async generateBundle() {
      for (const icon of ICON_FILES) {
        this.emitFile({ type: 'asset', fileName: icon.file, source: await renderIcon(icon) });
      }
    },
    transformIndexHtml: {
      order: 'post',
      handler: () => [
        {
          tag: 'link',
          attrs: { rel: 'apple-touch-icon', href: `/${APPLE_TOUCH_ICON}` },
          injectTo: 'head',
        },
      ],
    },
  };
}
