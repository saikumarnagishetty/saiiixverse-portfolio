import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The 3D pages ask for their heavy files (three.js, the scene, the first fonts) in the first moment,
// next to the page itself, instead of only after the small start script has arrived and run.
const FIRST_FONTS = {
  'new/index.html': [/mona-sans-latin-wdth-normal-[^/]+\.woff2$/],
  'pooja/index.html': [/cormorant-garamond-latin-wght-normal-[^/]+\.woff2$/, /manrope-latin-wght-normal-[^/]+\.woff2$/],
  'aurelia/index.html': [/playfair-display-latin-wght-normal-[^/]+\.woff2$/, /dm-sans-latin-wght-normal-[^/]+\.woff2$/],
};
const startStageEarly = () => ({
  name: 'start-stage-early',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle, chunk }) {
      const page = Object.keys(FIRST_FONTS).find((p) => chunk?.facadeModuleId?.endsWith(p));
      if (!bundle || !page) return html;
      const files = new Set(), walk = (name) => { const c = bundle[name]; if (!c || files.has(name)) return; files.add(name); (c.imports ?? []).forEach(walk) };
      (chunk.dynamicImports ?? []).filter((f) => !/lenis/.test(f)).forEach(walk); // smooth wheel scrolling is only for big screens: not preloaded
      const fonts = FIRST_FONTS[page].map((re) => Object.keys(bundle).find((f) => re.test(f))).filter(Boolean);
      return [
        ...[...files].map((f) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: '', href: '/' + f }, injectTo: 'head' })),
        ...fonts.map((f) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: '', href: '/' + f }, injectTo: 'head' })),
      ];
    },
  },
});

// The live page, the new design at /new/, and the Pooja Beauty Parlour demo at /pooja/ with its dashboard.
export default defineConfig({plugins:[react(),startStageEarly()],build:{rollupOptions:{input:{main:'index.html',new:'new/index.html',pooja:'pooja/index.html',poojaDashboard:'pooja/dashboard/index.html',aurelia:'aurelia/index.html'}},chunkSizeWarningLimit:900}});
