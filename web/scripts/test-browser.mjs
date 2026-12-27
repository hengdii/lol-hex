import { demo, file, offline, launch, engine } from './browser.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import QRCode from 'qrcode'
const lan = process.argv.find((arg) => arg.startsWith('http://'))
if (lan) {
  assert.match(lan, /^http:\/\/(?:192\.168\.|10\.|172\.)(?:[0-9.]+):4173\/$/)
  assert.deepEqual(await QRCode.toBuffer(lan, { width: 512, margin: 4 }), fs.readFileSync('phone-qr.png'))
  const d = await fetch(lan + 'hex-workshop.html')
  assert.deepEqual(Buffer.from(await d.arrayBuffer()), fs.readFileSync(file))
  assert.equal((await fetch(lan + 'src/catalog.json')).status, 404)
  assert.equal((await fetch(lan, { method: 'POST' })).status, 405)
  assert.equal((await fetch(lan + '?test')).status, 404)
  console.log('LAN QR matches; offline download verified; other paths and POST rejected')
}
const browser = await launch()
console.log(engine, demo ? 'demo' : 'local snapshot')
try {
  for (const [url, w] of [
    [offline, 1366],
    [lan || offline, 390],
  ]) {
    const p = await browser.newPage({
      viewport: { width: w, height: 830 },
      isMobile: w < 600,
      hasTouch: w < 600,
      deviceScaleFactor: 1,
      reducedMotion: 'reduce',
    })
    const errors = [],
      requests = []
    p.on('pageerror', (e) => errors.push(e.message))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text().slice(0, 160))
    })
    p.on('request', (r) => requests.push(r.url().slice(0, 120)))
    p.setDefaultTimeout(2800)
    try {
      await p.goto(url)
      await p.context().setOffline(true)
      const loc = (s) => p.locator(s)
      const click = async (s) => {
        await loc(s).first()[w < 600 ? 'tap' : 'click']()
      }
      const inSheet = async (text) => {
        await p.locator('.dialog button').filter({ hasText: text }).first()[w < 600 ? 'tap' : 'click']()
      }
      const close = () => click('.dialog-head .icon')
      const search = async (text) => {
        await loc('.dialog input[type="search"]').fill(text)
      }
      const items = () => loc('.purchase').innerText()
      const first = await items()
      const copy = () => p.locator('.reason p').innerText()
      await click('.owned-btn')
      await search('冰杖')
      await click('.shop-list button')
      await search('水银鞋')
      await click('.shop-list button')
      await search('法穿鞋')
      assert.ok(await loc('.shop-list button').first().isDisabled())
      await inSheet('保留 2 件')
      assert.equal(await loc('.purchase .locked').count(), 2)
      assert.match(await loc('.upcoming').innerText(), /还需/)
      await click('.modes button:nth-child(3)')
      assert.match(await loc('.purchase>div:first-child').innerText(), /冰晶节杖/)
      assert.match(await loc('.purchase>div:nth-child(2)').innerText(), /水银之靴/)
      await click('.band-switch button:nth-child(2)')
      assert.equal(await loc('.purchase .locked').count(), 2)
      await click('.upcoming')
      assert.match(await loc('.dialog').innerText(), /第 3 件/)
      await click('.small-gear button')
      assert.match(await loc('.dialog').innerText(), /已购锁定/)
      await close()
      await click('.owned-btn')
      await inSheet('清空已购')
      await inSheet('不锁定装备')
      await click('.reset')
      await inSheet('载入示例')
      assert.equal(await items(), first)
      if (demo) {
        assert.match(await loc('.demo-notice').innerText(), /虚构/)
        assert.equal(await loc('.purchase button').count(), 6)
        await click('.history-line')
        assert.match(await loc('.reference-panel').innerText(), /演示/)
        await click('.evidence-nav button:nth-child(2)')
        await click('.add-related')
        assert.match(await loc('.count').innerText(), /3 \/ 4/)
        await click('.explain-link')
        await click('.impact-toggle button:nth-child(3)')
        assert.match(await loc('.impact-caption').innerText(), /冰寒/)
        await close()
        await click('.switch')
        assert.equal(await loc('.characters button').count(), 7)
        await search('寒冰')
        await click('.characters button')
        await click('.select-style')
        await inSheet('暴击流')
        assert.match(await loc('.history-line').innerText(), /暴击流/)
        await click('nav button:nth-child(2)')
        await click('.my-rank')
        assert((await loc('.tier').count()) > 0)
        await click('nav button:nth-child(3)')
        assert.equal(await loc('.gallery button').count(), 6)
        await click('.gallery button')
        await inSheet('带入英雄')
        assert.equal(await loc('.slot.empty').count(), 1)
        assert.deepEqual(errors, [])
        assert.deepEqual(requests, [url])
        console.log(w, 'synthetic demo passed offline')
        continue
      }
      await click('.history-line')
      assert.match(await loc('.sample-total').innerText(), /721,995/)
      assert.match(await loc('.reference-panel').innerText(), /对应出门装/)
      await click('.evidence-nav button:nth-child(2)')
      assert.match(await loc('.reference-panel').innerText(), /147,953/)
      assert.match(await loc('.reference-panel').innerText(), /203 次/)
      await click('.evidence-nav button:nth-child(3)')
      assert.match(await loc('.delta').innerText(), /水银之靴/)
      await close()
      await click('.band-switch button:nth-child(2)')
      assert.match(await loc('.history-line').innerText(), /185,143/)
      assert.match(await loc('.count').innerText(), /2 \/ 4/)
      await click('.band-switch button:nth-child(1)')
      await click('.combo-line')
      await inSheet('填入超凡邪恶')
      assert.match(await loc('.slots').innerText(), /超凡邪恶/)
      assert.match(await loc('.combo-line').innerText(), /三符文/)
      await click('.slot:nth-child(3) .remove')
      assert.equal(await items(), first)
      await click('.share')
      if (url === lan) {
        await loc('.qr').waitFor()
        assert.equal(await loc('.link input').inputValue(), lan)
        await click('.link button')
        await p.waitForTimeout(150)
        console.log('share copy feedback', await loc('.toast').innerText())
      } else {
        assert.equal(await loc('.qr').count(), 0)
      }
      await close()
      await click('.plan-actions button')
      assert.equal(await loc('.compare').count(), 3)
      await click('.compare:nth-of-type(2)')
      await loc('.dialog').waitFor({ state: 'hidden' })
      const second = await items()
      assert.notEqual(first, second)
      await click('.modes button:nth-child(3)')
      assert(![first, second].includes(await items()))
      await click('.modes button:nth-child(1)')
      await click('.slot:nth-child(3) .slot-pick')
      await search('侵蚀')
      await inSheet('侵蚀')
      assert.notEqual(first, await items())
      const r3 = await copy()
      await click('.slot:nth-child(4) .slot-pick')
      await search('尤里卡')
      await inSheet('尤里卡')
      assert.match(await copy(), /尤里卡/)
      assert.notEqual(await copy(), r3)
      assert.match(await loc('.count').innerText(), /4 \/ 4/)
      await click('.explain-link')
      assert.equal(await loc('.impact-toggle button').count(), 5)
      await click('.impact-toggle button:nth-child(5)')
      assert.match(await loc('.impact-caption').innerText(), /尤里卡/)
      assert.match(await loc('.delta').innerText(), /影焰/)
      assert.match(await loc('.delta').innerText(), /死亡之帽/)
      await click('.evidence-nav button:nth-child(2)')
      assert.match(await loc('.reference-panel').innerText(), /未提供四符文/)
      await close()
      const hat = loc('.purchase button').filter({ hasText: '灭世者的死亡之帽' })
      assert.equal(await hat.count(), 1)
      const purchasePosition = (await hat.getAttribute('aria-label')).match(/第(\d+)件/)[1]
      await hat[w < 600 ? 'tap' : 'click']()
      assert.match(await loc('.specific').innerText(), /帽/)
      if (w > 800) await click('.specific')
      assert.match(await loc('.dialog').innerText(), new RegExp('第 ' + purchasePosition + ' 件 · 规则推演'))
      assert.match(await loc('.dialog').innerText(), /尤里卡/)
      await click('.dialog .small-gear button')
      await close()
      await click('.opponents .sub')
      await click('[aria-label="增加坦克"]')
      await inSheet('应用特征')
      assert.match(await loc('.tank b').innerText(), /3/)
      await click('.opponents .lineup button')
      await inSheet('清空阵容')
      for (const n of ['金克丝', '德莱文', '艾希', '薇恩', '凯特琳']) {
        await search(n)
        await click('.characters button')
      }
      const before = await items()
      await inSheet('完成选择')
      assert.notEqual(await items(), before)
      assert.equal(await loc('.ad b').innerText(), '5')
      await click('.switch')
      await search('艾希')
      await click('.characters button')
      await click('.select-style')
      await inSheet('特效流')
      assert.match(await loc('.select-style').innerText(), /特效流/)
      await click('.plan-actions button')
      for (const text of await loc('.compare-line').allTextContents()) assert.match(text, /特效/)
      await close()
      await click('.switch')
      await search('yasuo')
      await click('.characters button')
      assert.match(await loc('h1').innerText(), /亚索/)
      assert.match(await loc('.select-style').innerText(), /自动流派/)
      assert.equal(await loc('.slot.empty').count(), 4)
      await click('nav button:nth-child(2)')
      assert.equal(await loc('button.row').count(), 235)
      await click('.select')
      await search('火男')
      await click('.characters button')
      const rankCount = await loc('button.row').count()
      assert(rankCount < 235 && rankCount > 20)
      await click('.rank-tools>.rank-stages button:nth-child(3)')
      assert.match(await loc('button.row').first().innerText(), /炼狱导管/)
      assert.match(await loc('button.row').first().innerText(), /147,953/)
      await click('.rank-filters .rank-stages:last-child button:nth-child(2)')
      await click('button.row')
      assert.equal(await loc('.rank-detail>div').count(), 4)
      assert.match(await loc('.choose-round .active').innerText(), /第1轮/)
      await close()
      await click('.rank-tools>.rank-stages button:nth-child(1)')
      await click('.chips button:nth-child(4)')
      await loc('.tools input').fill('炼狱导管')
      await click('button.row')
      await inSheet('加入模拟器')
      assert.match(await loc('h1').innerText(), /布兰德/)
      await click('nav button:nth-child(3)')
      assert.equal(await loc('.gallery button').count(), 40)
      await loc('.tools input').fill('亚索')
      await click('.gallery button')
      await inSheet('带入英雄')
      assert.match(await loc('h1').innerText(), /亚索/)
      assert.equal(await loc('.slot.empty').count(), 1)
      await click('.reset')
      await inSheet('清空重选')
      assert.equal(await loc('.opponents .add').count(), 5)
      await click('.reset')
      await inSheet('载入示例')
      assert.equal(await items(), first)
      assert.deepEqual(
        await p.evaluate(() => [
          localStorage.length,
          sessionStorage.length,
          document.cookie,
          document.documentElement.scrollWidth,
        ]),
        [0, 0, '', w],
      )
      assert.deepEqual(errors, [])
      assert.deepEqual(requests, [url])
      console.log(
        w,
        'four rounds, gear, threats, 5 enemies, ranks, guides, reset passed with network OFF. Requests:',
        requests.length,
      )
    } catch (e) {
      console.log('Page errors', errors.slice(0, 4), requests.slice(0, 5))
      await p.screenshot({ path: 'build/failure.jpg' })
      throw e
    } finally {
      await p.close()
    }
  }
} finally {
  await browser.close()
}
