import { computed, ref, watch, nextTick } from 'vue'
import { toDataURL } from 'qrcode'
import catalog from './catalog.json'
import { buildPlans } from './engine'
import { canOwn, validItem } from './rules'
import { notes } from './notes'
import { combinations, familyOptions, groupFor, number, type Band, type Preference } from './evidence'
import { guides as catalogGuides } from './guides'

export const art = window.__art
function indexed<T extends { id: number }>(rows: T[]): Record<number, T> {
  return Object.fromEntries(rows.map((row) => [row.id, row]))
}
export const heroes = indexed(catalog.champions),
  augs = indexed(catalog.augments),
  gear = indexed(catalog.items)
export const guides = catalogGuides.filter(
  (g) => heroes[g.hero] && g.items.every((id) => gear[id]) && g.augments.every((id) => augs[id]),
)
export const roles: Record<string, string> = {
  all: '全部',
  fighter: '战士',
  mage: '法师',
  marksman: '射手',
  assassin: '刺客',
  tank: '坦克',
  support: '辅助',
}
export const rarity = ['白银', '黄金', '棱彩']
export const features: Record<string, string> = {
  tank: '坦克',
  ap: '法伤',
  poke: '长手',
  heal: '回复',
  cc: '控制',
  ad: '物伤',
  dive: '突进',
}
export const percent = (rate: number) => (rate < 0 ? '暂无数据' : (rate * 100).toFixed(2) + '%')
const normalize = (value: string) => value.toLowerCase().replace(/[\s·'’\-：:]/g, '')
function match(text: string, q: string) {
  return normalize(text).includes(normalize(q))
}
const allAugs = [...catalog.augments].sort((a, b) => b.pick - a.pick)
const sortedHeroes = [...catalog.champions].sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))
const demoEnemies = [36, 516, 101, 99, 16]
const demoCards = [1045, 1044, 0, 0]
export const heroId = ref(63),
  chosen = ref([...demoCards]),
  enemies = ref([...demoEnemies])
export const hero = computed(() => heroes[heroId.value])
export const owned = ref<number[]>([]),
  purchaseDraft = ref<number[]>([])
export const manual = ref<Record<string, number> | null>(null)
export const auto = computed(() =>
  Object.fromEntries(
    Object.keys(features).map((k) => [
      k,
      enemies.value.filter((id) => id && heroes[id].tags.includes(k)).length,
    ]),
  ),
)
export const threats = computed(() => manual.value || auto.value)
export const demo = computed(
  () =>
    heroId.value === 63 &&
    !owned.value.length &&
    !manual.value &&
    String(enemies.value) === String(demoEnemies) &&
    String(chosen.value) === String(demoCards),
)
export const band = ref<Band>('all'),
  family = ref<Preference>('auto')
export const stats = computed(() => groupFor(heroId.value, band.value))
export const styles = computed(() => familyOptions(stats.value))
export const samples = computed(() => combinations(heroId.value, band.value, chosen.value))
export const matches = computed(() => samples.value.filter((m) => m.missing.length === 0))
export const oneAway = computed(() => samples.value.filter((m) => m.missing.length === 1))
export const comboLabel = computed(() => {
  const size = chosen.value.filter(Boolean).length
  if (!size) return '查看组合记录'
  if (matches.value.length) {
    const triples = matches.value.filter((m) => m.ids.length === 3).length
    const pairs = matches.value.length - triples
    return [pairs ? '双符文 ' + pairs + ' 组' : '', triples ? '三符文 ' + triples + ' 组' : '']
      .filter(Boolean)
      .join(' · ')
  }
  if (oneAway.value.length && size < 4) return oneAway.value.length + ' 组还差一张'
  return '暂无匹配组合'
})
export const plans = computed(() =>
  buildPlans(heroId.value, chosen.value, threats.value, {
    band: band.value,
    family: family.value,
    owned: owned.value,
  }),
)
// A comparison holds every other slot fixed, including the round number of
// later cards. It never changes what is currently selected in the simulator.
export function planWithout(round: number) {
  const otherCards = chosen.value.map((id, i) => (i + 1 === round ? 0 : id))
  return buildPlans(heroId.value, otherCards, round ? threats.value : {}, {
    band: band.value,
    family: family.value,
    owned: owned.value,
  })[selectedPlan.value]
}
export const selectedPlan = ref(0),
  selectedItem = ref(0)
export const plan = computed(() => plans.value[selectedPlan.value])
export const item = computed(() => gear[plan.value.items[selectedItem.value]])
export const price = computed(() => plan.value.items.reduce((sum, id) => sum + gear[id].cost, 0))
export const budget = computed(() =>
  plan.value.items.slice(owned.value.length).reduce((sum, id) => sum + gear[id].cost, 0),
)
const itemAliases: Record<number, string> = {
  2503: '火炬 黑火',
  6653: '面具 大面具',
  3116: '冰杖',
  3089: '帽子 大帽',
  3157: '金身 中亚',
  3135: '法穿棒 法穿杖',
  3165: '鬼书 重伤',
  3020: '法穿鞋',
  3111: '水银鞋',
  3047: '布甲鞋 忍者足具',
  3006: '攻速鞋',
  3158: 'cd鞋 减cd鞋',
  3009: '三速鞋',
  3102: '女妖',
  3153: '破败',
  3033: '重伤 轻语',
  3036: '轻语 大穿甲',
  3071: '黑切',
  3084: '钢心 心之刚',
  3143: '兰顿',
  3065: '绿甲',
  3075: '反甲 荆棘 重伤',
  6609: '重伤',
  3124: '羊刀',
  3046: '绿叉',
  6673: '盾弓',
  3156: '饮魔刀',
  3508: '吸蓝刀',
}
export const shopItems = computed(() => {
  const list = [
    ...new Set([
      ...plan.value.items,
      ...plans.value.flatMap((p) => p.items),
      ...hero.value.core,
      ...Object.keys(notes).map(Number),
    ]),
  ]
  return list.filter(
    (id) => gear[id] && notes[id] && match(gear[id].name + ' ' + (itemAliases[id] || ''), query.value),
  )
})
export function purchaseAllowed(id: number) {
  return (
    canOwn(id, purchaseDraft.value, heroId.value) &&
    validItem(id, purchaseDraft.value, heroId.value, chosen.value)
  )
}
export function togglePurchase(id: number) {
  if (purchaseDraft.value.includes(id)) {
    purchaseDraft.value = purchaseDraft.value.filter((i) => i !== id)
  } else if (purchaseAllowed(id)) {
    purchaseDraft.value.push(id)
    query.value = ''
  }
}
export function applyPurchases() {
  owned.value = [...purchaseDraft.value]
  selectedItem.value = owned.value.length
  close()
  say(owned.value.length ? '已保留前 ' + owned.value.length + ' 件，后续方案已更新' : '已解除装备锁定')
}
export type Page = 'sim' | 'rank' | 'guides'
type Dialog =
  | 'owned'
  | 'hero'
  | 'enemy'
  | 'augment'
  | 'adjust'
  | 'info'
  | 'share'
  | 'card'
  | 'guide'
  | 'item'
  | 'compare'
  | 'source'
  | 'preference'
  | 'rankHero'
  | 'reset'
export const page = ref<Page>('sim'),
  sheet = ref<Dialog | null>(null),
  sheetEl = ref<HTMLElement>()
export const slot = ref(0),
  query = ref(''),
  filter = ref('all'),
  rar = ref(-1),
  guide = ref(guides[0])
export const guideQuery = ref(''),
  guideRole = ref('all')
export const rankQuery = ref(''),
  rankRarity = ref(-1),
  rankHero = ref(0),
  detail = ref(1045)
export const draft = ref<Record<string, number>>({}),
  enemyDraft = ref<number[]>([]),
  newSlot = ref(-1)
export const displayedHeroes = computed(() =>
  sortedHeroes.filter(
    (h) => (filter.value === 'all' || h.roles.includes(filter.value)) && match(h.search, query.value),
  ),
)
export const stageStats = computed(
  () => new Map((stats.value.stages[slot.value] || []).map(([id, n, tier]) => [id, { n, tier }])),
)
export const stageCounts = computed(
  () => new Map(Array.from(stageStats.value, ([id, entry]) => [id, entry.n])),
)
export const related = computed(() => {
  const others = chosen.value.map((id, i) => (i === slot.value ? 0 : id))
  const options = new Map<number, number>()
  for (const m of combinations(heroId.value, band.value, others)) {
    if (m.missing.length === 1) {
      const id = m.missing[0]
      options.set(id, Math.max(m.ids.length, options.get(id) || 0))
    }
  }
  return options
})
export const relatedOnly = ref(false)
export const displayedAugs = computed(() => {
  const freq = stageCounts.value
  const value = (id: number) => (chosen.value.includes(id) ? -1 : freq.get(id) || 0)
  return allAugs
    .filter(
      (a) =>
        (rar.value < 0 || a.rarity === rar.value) &&
        match(a.search + ' ' + a.desc, query.value) &&
        (!relatedOnly.value || related.value.has(a.id)),
    )
    .sort((a, b) => value(b.id) - value(a.id))
})
export const displayedGuides = computed(() =>
  guides.filter(
    (g) =>
      (guideRole.value === 'all' || heroes[g.hero].roles.includes(guideRole.value)) &&
      match(
        [
          heroes[g.hero].search,
          g.title,
          ...g.tags,
          ...g.augments.map((id) => augs[id].name),
          ...g.items.map((id) => gear[id].name),
        ].join(' '),
        guideQuery.value,
      ),
  ),
)
// -1 is the standard popularity snapshot, 0 is the unsegmented kit rank for this
// hero and bracket. Each of 1–4 describes a separate round, never a trajectory.
export const rankStage = ref(-1)
export const rankByCount = ref(false)
export const kitRanking = computed(() => !!rankHero.value && rankStage.value >= 0)
export const rankSource = computed(() => groupFor(rankHero.value || heroId.value, band.value))
const ranks = computed(() => {
  if (!kitRanking.value) {
    const rows = rankHero.value
      ? heroes[rankHero.value].picks.map(([id, pick]) => ({ ...augs[id], pick }))
      : allAugs
    return rows.map((a) => ({ ...a, n: 0, tier: '' }))
  }
  const data = rankSource.value
  const rows = rankStage.value === 0 ? data.overall : data.stages[rankStage.value - 1]
  const list = rows.map(([id, n, tier]) => ({ ...augs[id], n, tier }))
  return rankByCount.value ? list.sort((a, b) => b.n - a.n) : list
})
export const rankDetail = computed(() =>
  rankSource.value.stages.map((rows) => rows.find(([id]) => id === detail.value)),
)
watch(
  rankHero,
  (id) => {
    if (!id) rankStage.value = -1
  },
  { flush: 'sync' },
)
export const ranked = computed(() =>
  ranks.value
    .filter((a) => rankRarity.value < 0 || a.rarity === rankRarity.value)
    .map((a, i) => ({ ...a, pos: i + 1 }))
    .filter((a) => match(a.search + ' ' + a.desc, rankQuery.value)),
)
export const qr = ref(''),
  url =
    location.protocol === 'file:'
      ? ''
      : document.querySelector<HTMLMetaElement>('meta[name="lan-url"]')?.content || location.origin + '/'
export const toast = ref('')
let timeout: number
export function say(s: string) {
  toast.value = s
  clearTimeout(timeout)
  timeout = window.setTimeout(() => (toast.value = ''), 2200)
}
export function go(p: Page) {
  close()
  page.value = p
  window.scrollTo(0, 0)
}
let previous: HTMLElement | null
export function show(d: Dialog, index = 0) {
  if (!sheet.value) previous = document.activeElement as HTMLElement
  slot.value = index
  filter.value = 'all'
  query.value = ''
  rar.value = -1
  relatedOnly.value = false
  if (d === 'owned') purchaseDraft.value = [...owned.value]
  if (d === 'adjust') draft.value = { ...threats.value }
  if (d === 'enemy') enemyDraft.value = [...enemies.value]
  if (d === 'card') {
    detail.value = index
    newSlot.value = kitRanking.value && rankStage.value > 0 ? rankStage.value - 1 : chosen.value.indexOf(0)
  }
  if (d === 'share' && url && !qr.value)
    toDataURL(url, { margin: 2, width: 360, color: { dark: '#101520' } })
      .then((s) => (qr.value = s))
      .catch(() => say('请复制链接分享'))
  sheet.value = d
  nextTick(() => {
    const dialog = sheetEl.value
    if (!dialog) return
    dialog.scrollTop = 0
    const focus = window.innerWidth > 720 ? dialog.querySelector('input') : null
    ;(focus || dialog).focus({ preventScroll: true })
  })
}
export function close() {
  if (!sheet.value) return
  sheet.value = null
  previous?.focus({ preventScroll: true })
}
watch(sheet, (d) => {
  document.documentElement.classList.toggle('open', !!d)
})
watch([query, filter, rar, relatedOnly], () => {
  const el = sheetEl.value?.querySelector('.scroll')
  if (el) el.scrollTop = 0
})
watch(
  [heroId, selectedPlan, band, family, chosen, threats],
  () => (selectedItem.value = owned.value.length),
  { deep: true },
)
watch(
  heroId,
  () => {
    family.value = 'auto'
    owned.value = []
  },
  { flush: 'sync' },
)
watch(
  band,
  () => {
    if (family.value !== 'auto' && !styles.value.some(([f]) => f === family.value)) {
      family.value = 'auto'
      say('该分段未收录原流派，已恢复自动匹配')
    }
  },
  { flush: 'sync' },
)
export function setFamily(f: Preference) {
  family.value = f
  selectedPlan.value = 0
  close()
}
export function fillEmpty(id: number) {
  const i = chosen.value.indexOf(0)
  if (i < 0 || chosen.value.includes(id)) return
  chosen.value[i] = id
  close()
  say('已填入第 ' + (i + 1) + ' 轮')
}
export const evidenceText = computed(() => {
  const ev = plan.value.evidence[selectedItem.value]
  const n = number(ev.n)
  if (ev.origin === 'core') {
    const pos = plan.value.reference.order.ids.indexOf(item.value.id) + 1
    return '该装备是参考三件套中的第 ' + pos + ' 件。整条三件顺序有 ' + n + ' 次记录，鞋子不计入顺序。'
  }
  if (ev.origin === 'rule' && selectedItem.value < owned.value.length)
    return '已按你的输入保留。这件装备没有出现在本条参考顺序的明细中。'
  if (ev.origin === 'rule') return '这件装备未出现在当前参考顺序对应的明细中，选择来自规则推演。'
  return ev.origin === 'shoe'
    ? '参考三件顺序下有 ' + n + ' 次该鞋记录。鞋子的购买时点由规则安排。'
    : '参考三件顺序下有 ' + n + ' 次该装备的后续记录。具体位置由规则安排。'
})
export function trap(ev: KeyboardEvent) {
  const buttons = Array.from(
    sheetEl.value!.querySelectorAll<HTMLElement>('input,button:not(:disabled),a[href]'),
  ).filter((el) => el.offsetHeight)
  const first = buttons[0],
    last = buttons[buttons.length - 1]
  if (ev.shiftKey && (document.activeElement === first || document.activeElement === sheetEl.value)) {
    ev.preventDefault()
    last?.focus()
  } else if (!ev.shiftKey && document.activeElement === last) {
    ev.preventDefault()
    first?.focus()
  }
}
export function selectHero(id: number) {
  if (sheet.value === 'rankHero') {
    rankHero.value = id
    close()
    return
  }
  if (sheet.value === 'hero') {
    if (heroId.value !== id) {
      heroId.value = id
      chosen.value = [0, 0, 0, 0]
      selectedPlan.value = 0
      say('已切换英雄，保留敌方阵容')
    }
    close()
    return
  }
  const ids = enemyDraft.value
  if (ids.includes(id)) {
    const i = ids.indexOf(id)
    ids[i] = 0
    slot.value = i
    return
  }
  ids[slot.value] = id
  const free = ids.findIndex((v, i) => !v && i > slot.value)
  if (free >= 0) slot.value = free
  else if (ids.includes(0)) slot.value = ids.indexOf(0)
  else slot.value = (slot.value + 1) % 5
  query.value = ''
}
export function confirmEnemies() {
  enemies.value = [...enemyDraft.value]
  manual.value = null
  close()
}
export function selectCard(id: number) {
  if (sheet.value === 'card') {
    if (newSlot.value < 0 || chosen.value.includes(id)) return
    if (rankHero.value) heroId.value = rankHero.value
    chosen.value[newSlot.value] = id
    selectedPlan.value = 0
    selectedItem.value = 0
    go('sim')
    say('已加入第 ' + (newSlot.value + 1) + ' 轮')
  } else {
    chosen.value[slot.value] = id
    close()
  }
}
export function applyGuide() {
  owned.value = []
  heroId.value = guide.value.hero
  family.value = 'auto'
  chosen.value = [...guide.value.augments, 0]
  selectedPlan.value = 0
  selectedItem.value = 0
  go('sim')
  say('已带入英雄和符文，按敌方阵容重新出装')
}
export function reset(restore: boolean) {
  if (restore) {
    heroId.value = 63
    band.value = 'all'
  }
  owned.value = []
  chosen.value = restore ? [...demoCards] : [0, 0, 0, 0]
  enemies.value = restore ? [...demoEnemies] : [0, 0, 0, 0, 0]
  manual.value = null
  family.value = 'auto'
  selectedPlan.value = 0
  selectedItem.value = 0
  close()
}
export async function copyURL() {
  try {
    await navigator.clipboard.writeText(url)
    say('链接已复制')
  } catch {
    const input = sheetEl.value?.querySelector<HTMLInputElement>('.link input')
    if (input) {
      input.focus()
      input.select()
      input.setSelectionRange(0, 999)
      say(document.execCommand('copy') ? '链接已复制' : '长按链接即可复制')
    }
  }
}
