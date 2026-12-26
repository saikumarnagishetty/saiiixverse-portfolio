import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The 3D page asks for its heavy files (three.js, the stage, the latin font) in the first moment,
// next to the page itself, instead of only after the small start script has arrived and run.
const startStageEarly = () => ({
  name: 'start-stage-early',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle, chunk }) {
      if (!bundle || !chunk || !/new\/index\.html$/.test(chunk.facadeModuleId ?? '')) return html;
      const files = new Set(), walk = (name) => { const c = bundle[name]; if (!c || files.has(name)) return; files.add(name); (c.imports ?? []).forEach(walk) };
      (chunk.dynamicImports ?? []).forEach(walk);
      const font = Object.keys(bundle).find((f) => /mona-sans-latin-wdth-normal-[^/]+\.woff2$/.test(f));
      return [
        ...[...files].map((f) => ({ tag: 'link', attrs: { rel: 'modulepreload', crossorigin: '', href: '/' + f }, injectTo: 'head' })),
        ...(font ? [{ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', crossorigin: '', href: '/' + font }, injectTo: 'head' }] : []),
      ];
    },
  },
});

// Two pages while the new design is being looked at: the live one and /new/.
export default defineConfig({plugins:[react(),startStageEarly()],build:{rollupOptions:{input:{main:'index.html',new:'new/index.html'}},chunkSizeWarningLimit:900}});
