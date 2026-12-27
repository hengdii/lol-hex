import { launch, offline, demo, engine } from './browser.mjs'
import assert from 'node:assert/strict'
const browser = await launch()
const prefix = 'build/' + engine + (demo ? '-demo' : '')
const widths = process.argv.includes('--short')
  ? [320, 390, 820, 1440]
  : [320, 360, 375, 390, 430, 600, 768, 800, 820, 912, 1024, 1280, 1440]
try {
  for (const w of widths) {
    const p = await browser.newPage({
      viewport: { width: w, height: w === 320 ? 640 : w > 800 ? 920 : 844 },
      isMobile: w <= 800,
      hasTouch: w <= 800,
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    })
    const errors = [],
      requests = []
    p.setDefaultTimeout(3500)
    p.on('pageerror', (e) => errors.push(e.message.slice(0, 180)))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 140))
    })
    p.on('request', (r) => requests.push(r.url().slice(0, 150)))
    await p.goto(offline)
    await p.waitForSelector('.hero')
    const report = async (where) => {
      const failures = await p.evaluate(() => {
        const problems = []
        if (document.documentElement.scrollWidth > innerWidth + 1) problems.push('page overflow')
        for (const el of document.querySelectorAll(
          '.dialog,.scroll,.modes button,.plan-actions,.history-line,.plans .heading,.combo-line,.source-actions,.source-kicker,.rank-tools,.rank-stages,.rank-detail,.card .rate,.impact-toggle,.purchase-row,.family-row,.owned-slots,.shop-list,.upcoming,.gallery',
        )) {
          const rect = el.getBoundingClientRect()
          if (el.scrollWidth > el.clientWidth + 2 || rect.x < -2 || rect.right > innerWidth + 2)
            problems.push(el.className + ' ' + el.scrollWidth + '/' + el.clientWidth)
        }
        const modal = document.querySelector('.dialog')
        if (modal) {
          const area = modal.querySelector('.scroll')
          if (area && area.clientHeight < 48) problems.push('insufficient scroll space')
          if (modal.getBoundingClientRect().bottom > innerHeight + 2) problems.push('modal cutoff')
        }
        if (document.body.innerText.match(/undefined|NaN|\[object Object\]/)) problems.push('missing data')
        return problems
      })
      if (failures.length) errors.push(where + ' ' + failures.join(', '))
      if ([320, 390, 820, 1440].includes(w) || failures.length)
        await p.screenshot({
          path: prefix + '-' + w + '-' + where + '.jpg',
          quality: 85,
          fullPage: where === 'home' && w > 800,
        })
    }
    const click = async (selector) => {
      await p.locator(selector).first().click()
      await p.waitForTimeout(30)
    }
    await report('home')
    if (w <= 800) {
      await p.locator('.plans').scrollIntoViewIfNeeded()
      await report('plans')
    }
    const modals = {
      data: '.history-line',
      combinations: '.combo-line',
      explain: '.explain-link',
      preferences: '.select-style',
      compare: '.plan-actions button',
      gear: w <= 800 ? '.purchase button' : '.specific',
      owned: '.owned-btn',
      picker: '.slot:nth-child(3) .slot-pick',
      enemies: '.opponents .lineup button',
      adjust: '.opponents .sub',
      info: '.foot',
    }
    for (const [key, selector] of Object.entries(modals)) {
      await click(selector)
      await p.locator('.dialog').waitFor()
      await report(key)
      await p.keyboard.press('Escape')
      await p.locator('.dialog').waitFor({ state: 'hidden' })
    }
    await click('nav button:nth-child(2)')
    await report('rank')
    await click('.my-rank')
    await report('stage')
    await click('button.row')
    await report('rank-card')
    await p.keyboard.press('Escape')
    await p.locator('.dialog').waitFor({ state: 'hidden' })
    await click('nav button:nth-child(3)')
    await report('guide')
    if (errors.length) console.log(w, errors.slice(0, 5))
    assert.deepEqual(errors, [])
    assert.deepEqual(requests, [offline])
    console.log(engine, w, 'layout OK')
    await p.close()
  }
} finally {
  await browser.close()
}
