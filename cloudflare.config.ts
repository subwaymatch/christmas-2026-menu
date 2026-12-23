import { defineConfig } from 'cf/config'

// A static, single-page site: no Worker code, so requests are free and there is nothing to run.
export default defineConfig({
  worker: {
    name: 'christmas-2026-menu',
    compatibilityDate: '2026-12-17',
    assets: { notFoundHandling: 'single-page-application' },
  },
})
