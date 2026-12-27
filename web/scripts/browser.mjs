// Use Playwright's installed browser by default. CI can supply an executable
// or a separate WebKit download through standard Playwright environment vars.
import { existsSync } from 'node:fs'
import { homedir } from 'node:os'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
export const demo = process.argv.includes('--demo') || !existsSync('offline/hex-workshop.html')
export const file = (demo ? 'build/demo/' : '') + 'offline/hex-workshop.html'
export const offline = pathToFileURL(file).href
export const engine = process.argv.includes('--webkit') ? 'webkit' : 'chromium'
export async function launch() {
  if (engine === 'webkit' && existsSync('build/browsers') && !process.env.PLAYWRIGHT_BROWSERS_PATH) {
    process.env.PLAYWRIGHT_BROWSERS_PATH = resolve('build/browsers')
  }
  const playwright = await import('playwright')
  const local =
    homedir() + '/Library/Caches/ms-playwright/chromium_headless_shell-1178/chrome-mac/headless_shell'
  const executablePath =
    engine === 'webkit'
      ? undefined
      : process.env.CHROMIUM_PATH ||
        (!existsSync(playwright.chromium.executablePath()) && existsSync(local) ? local : undefined)
  return playwright[engine].launch({ executablePath, headless: true })
}
