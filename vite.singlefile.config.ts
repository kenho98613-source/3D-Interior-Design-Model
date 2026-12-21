import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * Strip external Google Fonts <link> tags in the standalone single-file build
 * so the resulting HTML has zero external <link href> or <script src> dependencies
 * and loads cleanly offline via file:// or sandboxed artifact webviews.
 */
function stripExternalLinksPlugin(): Plugin {
  return {
    name: 'strip-external-links-for-singlefile',
    enforce: 'post',
    transformIndexHtml(html) {
      return html
        .replace(/<link[^>]*rel=["']preconnect["'][^>]*>\s*/gi, '')
        .replace(/<link[^>]*href=["']https?:\/\/fonts\.googleapis\.com[^"']*["'][^>]*>\s*/gi, '');
    },
  };
}

export default defineConfig({
  plugins: [react(), viteSingleFile(), stripExternalLinksPlugin()],
  build: {
    outDir: 'dist-single',
    emptyOutDir: true,
    target: 'es2020',
    sourcemap: false,
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
