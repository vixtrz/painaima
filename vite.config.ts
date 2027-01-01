import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Build-only strict CSP guarantees at the browser engine level that user files
// can never be exfiltrated; only GoatCounter pageview counting is permitted.
const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self' https://gc.zgo.at",
  "worker-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://vixtrz.goatcounter.com",
  "connect-src https://vixtrz.goatcounter.com",
  "form-action 'none'",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ');

function injectCspPlugin(): Plugin {
  return {
    name: 'inject-production-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />`,
      );
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), injectCspPlugin()],
  worker: {
    format: 'es',
  },
  preview: {
    allowedHosts: ['.ts.net'],
  },
});
