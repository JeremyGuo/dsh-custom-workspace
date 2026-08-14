/** Browser smoke test for a running DSH Web profile with this plugin installed. */

import { mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'

const args = process.argv.slice(2)
const url = args.find(arg => !arg.startsWith('--')) ?? 'http://127.0.0.1:3081'
const screenshotFlag = args.indexOf('--screenshot')
const screenshotDir = screenshotFlag === -1 ? undefined : args[screenshotFlag + 1]
if (screenshotFlag !== -1 && screenshotDir === undefined) {
  throw new Error('--screenshot requires a directory')
}
if (screenshotDir !== undefined) await mkdir(screenshotDir, { recursive: true })

const macChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const browser = await chromium.launch({
  headless: true,
  ...(existsSync(macChrome) ? { executablePath: macChrome } : {}),
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
const errors = []
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text())
})
page.on('pageerror', error => errors.push(String(error)))

try {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60_000 })
  await page.waitForSelector('style[data-plugin-css="dsh-custom-workspace/styles"]', {
    state: 'attached',
    timeout: 15_000,
  })

  const openSidebar = page.getByRole('button', { name: '打开侧边栏', exact: true })
  if (await openSidebar.count() > 0) await openSidebar.click()
  await page.getByRole('button', { name: '设置', exact: true }).click()

  const settingsDialog = page.getByRole('dialog', { name: '设置', exact: true })
  await settingsDialog.waitFor({ state: 'visible', timeout: 5_000 })
  if (screenshotDir !== undefined) {
    await page.screenshot({ path: `${screenshotDir}/settings.png` })
  }

  const row = settingsDialog.getByRole('button', { name: /Workspace 外观/ })
  await row.click()
  const appearanceDialog = page.getByRole('dialog', { name: 'Workspace 外观', exact: true })
  await appearanceDialog.waitFor({ state: 'visible', timeout: 5_000 })
  await appearanceDialog.getByText('行间距', { exact: true }).waitFor({ state: 'visible', timeout: 5_000 })
  const workspaces = await appearanceDialog.locator('select option').count()
  if (workspaces === 0) throw new Error('workspace selector has no options')
  if (screenshotDir !== undefined) {
    await page.screenshot({ path: `${screenshotDir}/workspace-appearance.png` })
  }
  if (errors.length > 0) throw new Error(`browser errors:\n${errors.join('\n')}`)
  console.log(`verified dsh-custom-workspace at ${url} (${String(workspaces)} workspace option(s))`)
} finally {
  await browser.close()
}
