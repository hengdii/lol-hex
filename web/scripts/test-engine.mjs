// Run with node scripts/test-engine.mjs. Bundle the local TS and static JSON only.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const fixture = process.argv.includes('--demo')
const src = new URL(fixture ? '../build/demo/src/' : '../src/', import.meta.url)
const stats = JSON.parse(readFileSync(new URL('statistics.stats', src), 'utf8'))
const output = new URL(fixture ? '../build/demo-tests.mjs' : '../build/engine.mjs', import.meta.url)
mkdirSync(new URL('.', output), { recursive: true })
assert.equal(stats.demo, fixture)
assert.doesNotMatch(JSON.stringify(stats), /winRate|wins|puuid|summonerName/i)
const { champions, items, augments } = JSON.parse(readFileSync(new URL('catalog.json', src), 'utf8'))
await build({
  entryPoints: [fileURLToPath(new URL('engine.ts', src))],
  bundle: true,
  loader: { '.stats': 'text' },
  outfile: fileURLToPath(output),
  format: 'esm',
  platform: 'node',
})
const { buildPlans } = await import(output)
const shop = new Map(items.map((item) => [item.id, item]))
const demo = { tank: 2, ap: 3, ad: 1, cc: 4, heal: 2, dive: 1, poke: 2 }
const enemySets = [
  {},
  demo,
  { ad: 5, dive: 4 },
  { tank: 4, ap: 4, cc: 4 },
  { poke: 4, heal: 3 },
  { ad: 3, ap: 2, cc: 3, dive: 3, tank: 2 },
]
const exclusive = [
  [3033, 3036, 3071, 3302, 6694],
  [3135, 3137, 8010, 8020],
  [3074, 3748, 6631, 6698],
  [2510, 3078, 3100, 3508, 6662],
  [3053, 3156, 6673, 3003, 2525],
  [3003, 3004, 3119, 2526],
  [3068, 6664],
  [3033, 3165, 6609, 3075],
  [3102, 3814],
]
let checked = 0,
  locked = 0
for (const h of champions) {
  const choices = [
    [],
    h.popular.slice(0, 1),
    h.popular.slice(0, 2),
    h.popular.slice(0, 3),
    h.popular.slice(0, 4),
    h.popular.slice(3, 7),
    h.popular.slice(-4),
    [0, 0, 0, 1004],
    [1045, 1044, 0, 0],
  ]
  for (const band of ['all', 'high']) {
    const rec = stats.series[h.id],
      group = rec[band]
    assert.equal(group.stages.length, 4)
    for (const family of new Set(group.profiles.map((p) => p.kind))) {
      const base = buildPlans(h.id, [], {}, { band, family })[0].items
      for (const length of [1, 2, 3, 4]) {
        const owned = base.slice(0, length)
        for (const a of [[1152, 1041, 1181, 1028], [1004, 1134, 1156, 1318], h.popular.slice(-4)]) {
          const scenario = [h.id, a, demo, { band, family, owned }]
          const proposed = buildPlans(...scenario)
          for (const p of proposed) {
            const msg = JSON.stringify([scenario, p.items])
            assert.equal(p.items.length, 6, msg)
            assert.equal(new Set(p.items).size, 6, msg)
            assert.equal(
              p.items.filter((id) => shop.get(id).categories.includes('Boots')).length,
              h.id === 350 ? 0 : 1,
              msg,
            )
            assert.deepEqual(p.items.slice(0, length), owned, msg)
            assert.ok(
              p.evidence.slice(0, length).every((r) => r.rule.includes('实际购买')),
              msg,
            )
            for (const ex of exclusive) assert.ok(p.items.filter((x) => ex.includes(x)).length < 2, msg)
            const core = p.items.filter((id) => !shop.get(id).categories.includes('Boots')).slice(0, 3)
            assert.equal(p.exact, String(core) === String(p.reference.order.ids), msg)
            if (a.includes(1004))
              assert.ok(!p.items.slice(length).some((id) => [3118, 6696, 3050, 3073, 2512].includes(id)), msg)
            if (a.includes(1134)) assert.ok(!p.items.slice(length).includes(3085), msg)
            locked++
          }
        }
      }
    }
    const cases = choices.flatMap((a) => enemySets.map((e) => [a, e, 'auto']))
    for (const f of new Set(group.profiles.map((r) => r.kind)))
      for (const e of enemySets) {
        cases.push([h.popular.slice(0, 4), e, f], [[1004, 1134, 1152, 1156], e, f])
      }
    // Exercise every known augment in a round for each champion and bracket.
    if (process.argv.includes('--stress'))
      for (const [i, card] of augments.entries()) {
        const a = Array(4).fill(0)
        a[i % 4] = card.id
        cases.push([a, enemySets[i % enemySets.length], 'auto'])
      }
    for (const [a, enemy, family] of cases) {
      const plans = buildPlans(h.id, a, enemy, { band, family })
      const msg = JSON.stringify([h.name, a, enemy, band, family, plans.map((p) => p.items)])
      assert.equal(plans.length, 3, msg)
      assert.equal(new Set(plans.map((p) => p.name)).size, 3, msg)
      assert.equal(new Set(plans.map((p) => [...p.items].sort().join(','))).size, 3, msg)
      for (const p of plans) {
        assert.equal(p.items.length, 6, msg)
        assert.equal(new Set(p.items).size, 6, msg)
        assert.equal(
          p.items.filter((id) => shop.get(id)?.categories.includes('Boots')).length,
          h.id === 350 ? 0 : 1,
          msg,
        )
        assert.ok(
          p.items.every((id) => shop.get(id)?.cost > 0),
          msg,
        )
        for (const group of exclusive) assert.ok(p.items.filter((id) => group.includes(id)).length < 2, msg)
        assert.equal(p.reasons.length, 6, msg)
        assert.ok(
          p.reasons.every((r) => r && r.length >= 18 && r.length <= 100 && !r.includes('undefined')),
          msg,
        )
        assert.ok(p.summary.length >= 24 && p.summary.length <= 145 && !p.summary.includes('undefined'), msg)
        assert.ok(p.name.length >= 4 && p.name.length <= 7 && p.subtitle.length <= 20, msg)
        if (a.includes(1004))
          assert.ok(!p.items.some((id) => [3118, 6696, 3050, 3073, 2512].includes(id)), msg)
        if (a.includes(1134)) assert.ok(!p.items.includes(3085), msg)
        const { profile, order } = p.reference
        if (family !== 'auto') assert.equal(profile.kind, family, msg)
        const original = group.profiles.find(
          (pr) =>
            pr.kind === profile.kind &&
            pr.n === profile.n &&
            pr.orders.some((o) => o.ids.join(',') === order.ids.join(',')),
        )
        assert.ok(original, msg)
        assert.equal(original.familyN, profile.familyN, msg)
        const source = original.orders.find((o) => String(o.ids) === String(order.ids))
        assert.equal(source.n, order.n, msg)
        const core = p.items.filter((id) => !shop.get(id).categories.includes('Boots')).slice(0, 3)
        assert.equal(p.exact, String(core) === String(order.ids), msg)
        assert.equal(p.evidence.length, 6, msg)
        for (const [i, id] of p.items.entries()) {
          const ev = p.evidence[i],
            shoe = shop.get(id).categories.includes('Boots')
          const seen = source.ids.includes(id)
          const n = seen ? source.n : ((shoe ? source.boots : source.later).find(([k]) => k === id)?.[1] ?? 0)
          const origin = seen ? 'core' : n ? (shoe ? 'shoe' : 'later') : 'rule'
          assert.equal(ev.origin, origin, msg)
          assert.equal(ev.n, n, msg)
          assert.doesNotMatch(ev.rule, /undefined|NaN|胜率/, msg)
        }
        for (const link of p.links) {
          const { id, round } = link.card
          assert.equal(a[round - 1], id, msg)
          const stage = group.stages[round - 1].find(([k]) => k === id)
          assert.equal(link.stageN, stage?.[1] ?? 0, msg)
          assert.ok(
            link.targets.every((x) => shop.has(x)),
            msg,
          )
          const hit = [...group.pairs, ...rec.trios].some(
            (row) => row.slice(0, -1).includes(id) && row.slice(0, -1).every((x) => a.includes(x)),
          )
          assert.equal(link.matched, hit, msg)
        }
        checked++
      }
    }
  }
}
const brand = (...choices) => buildPlans(63, choices, demo)[0]
if (!fixture) {
  // Regression anchors for the 16.24 snapshots. A new patch has different counts.
  if (stats.standardVersion === '16.24.2' && stats.kitDate === '2026-12-17') {
    const ref = brand(1045, 1044)
    assert.equal(ref.reference.order.n, 721995)
    assert.equal(ref.reference.profile.n, 1176753)
    assert.equal(buildPlans(63, [1045, 1044], demo, { band: 'high' })[0].reference.order.n, 185143)
    assert.equal(ref.links[0].stageN, 147953)
    assert.equal(ref.links[0].matched, false)
    assert.ok(brand(1045, 1044, 1390).links.every((l) => l.matched))
    assert.ok(brand(1045, 1028).links.every((l) => l.matched))
  }
  assert.ok(brand(1045, 1044).items.includes(3116))
  assert.ok(brand(1045, 1044).items.includes(3165))
  assert.ok(brand(1045, 1044, 1028).items.includes(4645))
  assert.ok(brand(1045, 1044, 1028, 1030).items.includes(3089))
  assert.ok(brand(0, 1390, 0, 0).reasons.some((r) => r.includes('四十法强')))
  assert.ok(!brand(0, 0, 1390, 0).reasons.some((r) => r.includes('四十法强')))
  assert.ok(buildPlans(516, [0, 1375, 0, 0], demo)[0].reasons.some((r) => r.includes('三百生命值')))
  assert.ok(buildPlans(63, [1045, 1044], { ad: 5, dive: 3 })[0].items.includes(3157))
  assert.ok(buildPlans(36, [1041, 1152, 1181], demo).every((p) => p.items[0] === 3084))
  assert.ok(buildPlans(63, [1156], demo).every((p) => p.items.includes(3157) && p.items.includes(3089)))
  assert.ok(buildPlans(63, [1045, 1044, 1028, 1030], { ...demo, tank: 3 })[0].items.includes(3135))
  assert.ok(buildPlans(63, [1045, 1044], { ap: 5, poke: 4 })[0].items.includes(3102))
  assert.ok(
    buildPlans(22, [1029, 1225], { tank: 3, heal: 3 }, { family: 'on_hit' }).some((p) =>
      p.items.includes(3033),
    ),
  )
}
console.log(
  'Passed',
  checked,
  'generated and',
  locked,
  'locked',
  'equipment plans across',
  champions.length,
  'champions and multi-round scenarios.',
)
