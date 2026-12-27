import raw from './statistics.stats?raw'

export const bands = { all: '全分段', high: '高分段' } as const
export type Band = keyof typeof bands
export const families = {
  ap: '法强',
  tank: '坦克',
  crit: '暴击',
  bruiser: '战士',
  lethality: '穿甲',
  on_hit: '特效',
  utility: '辅助',
  ad: '物攻',
  hybrid: '混伤',
} as const
export type Family = keyof typeof families
export type Preference = Family | 'auto'
type Count = [number, number] // item or card ID, number observed
export type Rank = [number, number, 'S' | 'A' | 'B' | 'C' | 'D'] // in source rank order
export interface Order {
  start: [number[], number][]
  ids: number[]
  n: number
  boots: Count[]
  later: Count[]
}
export interface Profile {
  kind: Family
  familyN: number
  n: number
  orders: Order[]
}
export interface Group {
  profiles: Profile[]
  overall: Rank[]
  stages: Rank[][]
  pairs: [number, number, number][]
}
export interface HeroRecord {
  all: Group
  high: Group
  trios: [number, number, number, number][]
  modifiers: { key: string; unit: 'number' | 'percent'; value: number }[]
}
interface Snapshot {
  schema: number
  demo: boolean
  patch: string
  rankDate: string
  kitDate: string
  kitVersion: string
  standardVersion: string
  series: Record<number, HeroRecord>
}

const { series, ...info }: Snapshot = JSON.parse(raw)
if (info.schema !== 2) throw Error('不支持当前数据格式')
export const meta = info
export const records = (hero: number) => series[hero]
export const groupFor = (hero: number, band: Band) => series[hero][band]
export const number = (n: number) => n.toLocaleString('zh-CN')
export const countOf = (pairs: (Count | Rank)[], id: number) => pairs.find(([key]) => key === id)?.[1] || 0
export const familyOptions = (g: Group) =>
  Array.from(new Map(g.profiles.map((p) => [p.kind, p.familyN]))).sort((a, b) => b[1] - a[1])
export const same = (a: number[], b: number[]) => a.length === b.length && a.every((n, i) => n === b[i])
export const sameSet = (a: number[], b: number[]) => a.length === b.length && a.every((n) => b.includes(n))

export interface Match {
  ids: number[]
  n: number
  band: Band | 'standard'
  missing: number[]
}

// A kit pair and a standard trio are different samples. Their counts are never added.
// A subset of a four-card selection is never reported as a match for all four.
export function combinations(hero: number, band: Band, selections: number[]) {
  const { trios } = records(hero)
  const seen = new Set(selections.filter(Boolean))
  const result: Match[] = []
  for (const row of [...groupFor(hero, band).pairs, ...trios]) {
    const ids = row.slice(0, -1)
    result.push({
      ids,
      n: row[row.length - 1],
      band: ids.length === 2 ? band : 'standard',
      missing: ids.filter((id) => !seen.has(id)),
    })
  }
  return result.sort(
    (a, b) => a.missing.length - b.missing.length || b.ids.length - a.ids.length || b.n - a.n,
  )
}

export interface Reference {
  profile: Profile
  order: Order
}
export type Origin = 'core' | 'shoe' | 'later' | 'rule'
export interface ItemEvidence {
  origin: Origin
  n: number
  // Why this slot was selected, independently of historical presence or absence.
  rule: string
}
export const labels = { core: '核心顺序', shoe: '鞋子记录', later: '后续记录', rule: '规则推演' } as const

export function itemEvidence(reference: Reference, id: number, isShoe: boolean, rule: string): ItemEvidence {
  const { order } = reference
  if (order.ids.includes(id)) return { origin: 'core', n: order.n, rule }
  const n = countOf(isShoe ? order.boots : order.later, id)
  return { origin: n ? (isShoe ? 'shoe' : 'later') : 'rule', n, rule }
}

const modifierNames: Record<string, string> = {
  damageDealt: '造成伤害',
  damageTaken: '承受伤害',
  abilityHaste: '技能急速',
  healing: '治疗效果',
  shielding: '护盾效果',
  tenacity: '韧性',
  attackSpeed: '攻击速度',
  energyRegen: '能量回复',
}
export function modifierText(m: HeroRecord['modifiers'][number]) {
  const numeric = m.unit === 'percent' ? Math.round(m.value * 1000) / 10 : m.value
  return (
    (modifierNames[m.key] || m.key) +
    ' ' +
    (numeric > 0 ? '+' : '') +
    numeric +
    (m.unit === 'percent' ? '%' : '')
  )
}
