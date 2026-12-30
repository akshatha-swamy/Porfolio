// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';

// https://astro.build/config
export default defineConfig({
  // Links marked data-astro-prefetch load their page on hover.
  prefetch: true,

  // Downloaded at build time and served from this site, so pages don't wait for Google Fonts.
  fonts: [
    { name: 'Poppins', cssVariable: '--font-poppins', weights: [400, 500, 600], fallbacks: ['sans-serif'] },
    { name: 'Otomanopee One', cssVariable: '--font-otomanopee', weights: [400], fallbacks: ['cursive'] },
    { name: 'Plaster', cssVariable: '--font-plaster', weights: [400], fallbacks: ['cursive'] }
  ].map((font) => ({
    ...font,
    provider: fontProviders.fontsource(),
    styles: ['normal'],
    subsets: ['latin']
  })),
  vite: {
    plugins: [tailwindcss()]
  }
});