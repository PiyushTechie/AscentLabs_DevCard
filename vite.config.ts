import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const PRODUCTION_CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' https://fonts.gstatic.com",
  "img-src 'self' https://avatars.githubusercontent.com data:",
  "connect-src 'self' https://api.github.com https://github-contributions-api.jogruber.de",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ')

function productionCspPlugin(): Plugin {
  return {
    name: 'production-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return html.replace(
        '<head>',
        `<head>\n    <meta http-equiv="Content-Security-Policy" content="${PRODUCTION_CSP}" />`,
      )
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), productionCspPlugin()],
})
