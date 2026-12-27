import {
  combinations,
  countOf,
  families,
  groupFor,
  itemEvidence,
  same,
  sameSet,
  type Band,
  type Family,
  type Group,
  type ItemEvidence,
  type Preference,
  type Reference,
} from './evidence'
import {
  canOwn,
  cards,
  explainItem,
  heroes,
  isBoot,
  itemName,
  keys,
  suitability,
  validItem,
  type Enemy,
  type Hero,
  type Selection,
} from './rules'
import { signals, type Intent, type Link, type Signals } from './signals'

export interface Plan {
  name: string
  subtitle: string
  intent: Intent
  items: number[]
  reasons: string[]
  summary: string
  reference: Reference
  exact: boolean
  evidence: ItemEvidence[]
  links: Link[]
  exceptions: string[]
}

type Options = { band?: Band; family?: Preference; owned?: number[] }
type Context = { hero: Hero; choices: Selection[]; ids: number[]; e: Enemy; group: Group; owned: number[] }
type Candidate = Reference & { score: number; signals: Signals }

const reserves: Record<Family, number[]> = {
  ap: [3089, 3135, 3157, 4645, 4629, 3116, 3102, 4633, 6653],
  tank: [6665, 3143, 4401, 3065, 2502, 2504, 3075, 3742, 3190],
  bruiser: [6610, 6333, 3053, 3071, 3161, 2517, 3748, 3065, 3143],
  lethality: [3142, 3814, 6694, 6676, 6698, 6333, 3156, 6692],
  on_hit: [3153, 3124, 6672, 3302, 3091, 3139, 3072, 6673, 6333],
  crit: [3031, 3036, 3072, 3046, 3094, 6673, 3153, 3139, 6333],
  utility: [6617, 3107, 6621, 2065, 3504, 3190, 3222, 6616, 3109],
  hybrid: [3153, 3124, 3115, 2510, 3302, 3157, 3146, 6672, 3072],
  ad: [3508, 3161, 3071, 3072, 6692, 3153, 3156, 6333, 3091],
}
const intents: Intent[] = ['balance', 'guard', 'pressure']

// Three independent populations matter here: the archetype, the unordered core,
// then a particular purchase order. Never multiply rates or add their counts.
function candidates(
  ctx: Context,
  band: Band,
  pref: Preference,
  intent: Intent,
  previous: Plan[],
): Candidate[] {
  const { group, hero, choices, ids, e } = ctx
  const matches = combinations(hero.id, band, ids).filter((m) => !m.missing.length)
  const byKind = new Map<Family, Signals>()
  const locked = pref !== 'auto' && group.profiles.some((p) => p.kind === pref)
  const results: Candidate[] = []
  for (const profile of group.profiles) {
    const kind = profile.kind
    if (locked && kind !== pref) continue
    if (!byKind.has(kind)) byKind.set(kind, signals(kind, intent, choices, e, group, matches, hero.id))
    const hints = byKind.get(kind)!
    let score = 0.62 * Math.log1p(profile.familyN) + 1.17 * Math.log1p(profile.n)
    score += suitability(kind, ids)
    if (intent === 'guard' && ['bruiser', 'tank', 'utility'].includes(kind)) score += 1.35
    if (intent === 'pressure' && ['crit', 'on_hit', 'lethality', 'ap'].includes(kind)) score += 0.95
    const core = profile.orders[0].ids
    // Different play styles are useful, unless the second style is too rare.
    score -= previous.filter((p) => p.reference.profile === profile).length * 1.9
    score -= previous.filter((p) => p.reference.profile.kind === kind).length * 0.6
    const seen: number[] = []
    for (const id of core) {
      if (!validItem(id, seen, hero.id, ids)) score -= 12
      else seen.push(id)
      score += Math.min(21, hints.weights.get(id) || 0) * 0.145
      if (hero.core.includes(id)) score += 0.12
    }
    for (const order of profile.orders) {
      let value = score + 0.76 * Math.log1p(order.n)
      // Use the reported order, with at most a modest preference for getting a
      // directly relevant item early. Missing orders are not reconstructed.
      order.ids.forEach((id, i) => {
        value += (2 - i) * 0.018 * Math.min(20, hints.weights.get(id) || 0)
      })
      results.push({ profile, order, signals: hints, score: value })
    }
  }
  // Compare routes with the *same* known non-boot prefix first. A shoe
  // record does not prove when it was purchased. If the prefix is missing,
  // keep a clearly labeled reference and let the locks take precedence.
  const prefix = ctx.owned.filter((id) => !isBoot(id)).slice(0, 3)
  const aligned = prefix.length ? results.filter((r) => prefix.every((id, i) => r.order.ids[i] === id)) : []
  if (!aligned.length && prefix.length) {
    for (const r of results) {
      for (const [i, id] of prefix.entries()) {
        if (r.order.ids[i] === id) r.score += 4
        else if (r.order.ids.includes(id)) r.score += 1.6
      }
    }
  }
  return (aligned.length ? aligned : results).sort((a, b) => b.score - a.score || b.order.n - a.order.n)
}

function footwear(ref: Reference, ctx: Context, intent: Intent): [number, string] {
  const { hero, e } = ctx
  const owned = ctx.owned.find(isBoot)
  if (owned) return [owned, '保留你已经购买的鞋子']
  if (hero.id === 350) return [0, '']
  const { kind } = ref.profile
  const boots = ref.order.boots
  const preferred = kind === 'ap' ? 3020 : ['ad', 'crit', 'on_hit', 'hybrid'].includes(kind) ? 3006 : 3158
  const best = boots.find(([id]) => id !== 0)?.[0] || preferred
  if (intent !== 'pressure') {
    if (e.cc >= 3 || (e.ap >= 3 && e.ap >= e.ad))
      return [3111, e.cc >= 3 ? e.cc + ' 人带控制，韧性可缩短部分控制时间' : e.ap + ' 名法伤英雄，前期补魔抗']
    if (e.ad >= 3) return [3047, e.ad + ' 名物伤英雄，侧重抵挡普攻']
    if (e.poke >= 3 && intent === 'guard') return [3009, e.poke + ' 名长手英雄，借移动速度躲开消耗']
  }
  if (intent === 'pressure' && kind === 'ap') return [3020, '选择法穿鞋，把预算用在前期爆发']
  if (hero.id === 202 && best === 3006) return [3009, '保留移速，方便换弹时拉开距离']
  return [
    best,
    countOf(boots, best) ? '参考该顺序下样本较多的鞋子，购买时机可调整' : '按当前流派补足移速和输出',
  ]
}

// A six-slot arrangement is always a proposal. Only the ordered non-boot core,
// individual boot and later item frequencies have source observations.
function arrange(candidate: Candidate, ctx: Context, intent: Intent, previous: Plan[]) {
  const { hero, choices, ids } = ctx
  const { profile, order, signals: s } = candidate
  const [boot, bootWhy] = footwear(candidate, ctx, intent)
  const limit = boot ? 5 : 6
  const early = choices.find((c) => c.round <= 2 && [1152, 2141].includes(c.id))
  const first = early?.id === 1152 ? 3084 : early?.id === 2141 ? 3074 : 0
  const pool = new Set([
    ...order.ids,
    ...s.weights.keys(),
    ...order.later.map(([id]) => id),
    ...reserves[profile.kind],
  ])
  const maxLater = Math.max(1, ...order.later.map(([, n]) => n))
  const weighted = Array.from(pool, (id) => {
    const index = order.ids.indexOf(id)
    const observed = countOf(order.later, id)
    const signal = s.weights.get(id) || 0
    // Keep the first two observed purchases when possible, with two flex slots
    // for situational buys. Urgent tasks can legitimately displace a core item.
    const base = index < 0 ? (observed ? 2 + 4.5 * Math.sqrt(observed / maxLater) : 0) : [32, 29, 23][index]
    const affinity = hero.core.includes(id) ? 0.4 : 0
    const repetition = previous.filter((p) => p.items.includes(id)).length
    const diversity = index < 0 && signal < 45 ? 1.5 * repetition : 0
    return { id, score: base + signal + affinity - diversity }
  }).sort((a, b) => b.score - a.score)
  const picks = ctx.owned.filter((id) => !isBoot(id))
  for (const { id } of weighted) {
    if (validItem(id, picks, hero.id, ids)) picks.push(id)
    if (picks.length === limit) break
  }
  if (picks.length !== limit) throw Error('候选装备不足 ' + hero.id + ' ' + profile.kind)
  // For physical carries, Mortal Reminder can cover two demands in the same
  // slot. A competing penetration item may be part of the observed core. Make
  // this swap only in the balanced variant and mark any displaced core.
  if (
    intent === 'balance' &&
    ctx.e.heal >= 2 &&
    ['crit', 'on_hit', 'hybrid', 'ad'].includes(profile.kind) &&
    !picks.includes(3033)
  ) {
    const index = picks.findIndex((id) => !ctx.owned.includes(id) && [3036, 3302, 6694, 3071].includes(id))
    if (
      index >= 0 &&
      validItem(
        3033,
        picks.filter((_, i) => i !== index),
        hero.id,
        ids,
      )
    )
      picks[index] = 3033
  }
  const duplicate = (list: number[]) =>
    previous.some((p) => (!boot || p.items.includes(boot)) && list.every((id) => p.items.includes(id)))
  if (duplicate(picks)) {
    // Prefer a different real purchase route. Let the caller try it before
    // opting for a different final item on the same base.
    return null
  }
  const remaining = [...new Set([first, ...order.ids, ...picks])].filter(
    (id) => picks.includes(id) && !ctx.owned.includes(id),
  )
  const reordered = [...ctx.owned, ...remaining]
  if (boot && !ctx.owned.includes(boot)) reordered.splice(Math.max(ctx.owned.length, 1), 0, boot)
  return { items: reordered, boot, bootWhy }
}

function planTitle(intent: Intent, kind: Family, has: (id: number) => boolean): [string, string] {
  if (intent === 'guard') {
    if (kind === 'utility') return ['保护队友', '留好治疗和解控，反制突进']
    if (kind === 'tank' || kind === 'bruiser') return ['前排承伤', '扛住集火，等队友跟上']
    return [has(3116) ? '控场自保' : '反手自保', '先躲过强开，再打第二轮']
  }
  if (intent === 'pressure') {
    if (kind === 'utility') return ['增益助攻', '跟紧主力，扩大输出窗口']
    if (kind === 'tank') return ['贴身施压', '贴近敌人干扰后排']
    if (has(3135) || has(3033) || has(3036) || has(3302) || has(3071)) return ['穿透强攻', '集中火力处理前排']
    return [kind === 'ap' ? '法强爆发' : '正面强攻', '集中资源提高输出']
  }
  if (has(2503) && has(6653)) return ['双灼烧消耗', '用持续伤害压低血线']
  if (has(3084) && kind === 'tank') return ['重装成长', '积累血量，延长承伤时间']
  return [families[kind] + '均衡', '兼顾常见出装和对局需求']
}

function finish(
  candidate: Candidate,
  ctx: Context,
  intent: Intent,
  selection: NonNullable<ReturnType<typeof arrange>>,
): Plan {
  const { profile, order, signals: s } = candidate
  const { items, boot, bootWhy } = selection
  const { hero, e, choices, ids } = ctx
  const has = (id: number) => items.includes(id)
  const [name, subtitle] = planTitle(intent, profile.kind, has)
  const reference = { profile, order }
  const core = items.filter((id) => id !== boot).slice(0, 3)
  const exact = same(core, order.ids)
  const evidence = items.map((id) => {
    const why = s.byItem.get(id)?.find((x) => x.tag !== 'style') || s.byItem.get(id)?.[0]
    let rule = why?.text || ''
    if (id === boot) rule = bootWhy
    if (id === items[0] && ids.includes(3081)) rule = '命运之武器会标记第一件传说装，请以局内实际标记为准'
    if (ctx.owned.includes(id)) rule = '已按你的实际购买次序保留，后续推演不会替换这件装备'
    return itemEvidence(reference, id, id === boot, rule)
  })
  const reasons = items.map((id, i) => explainItem(id, i, hero, choices, e))
  const exceptions: string[] = []
  if (!exact) {
    const removed = order.ids.filter((id) => !core.includes(id))
    const added = core.filter((id) => !order.ids.includes(id))
    exceptions.push(
      removed.length
        ? '与参考顺序相比，前三件核心装用' +
            added.map(itemName).join('、') +
            '替换了' +
            removed.map(itemName).join('、') +
            '。'
        : ctx.owned.length
          ? '按已购位置调整了三件套的顺序。'
          : '任务优先，三件套顺序已调整。',
    )
  }
  const clashes = ctx.owned.filter((id) => !validItem(id, [], hero.id, ids))
  if (clashes.length)
    exceptions.push(
      '已购的' +
        clashes.map(itemName).join('、') +
        '与当前符文或英雄不适配，仍按你的输入保留。请核对是否需要更换。',
    )
  if (ids.includes(1004)) exceptions.push('回归基本功会禁用大招，后续避开依赖终极技能的装备。')
  if (ids.includes(1134)) exceptions.push('亮出你的剑会让英雄变为近战，后续避开卢安娜的飓风。')
  if (ids.includes(1361) || ids.includes(2141))
    exceptions.push('合成任务仅展示第一件组件。请按任务提示继续合成，完成后再安排余下格子。')
  if (ids.some((id) => [12317, 1237, 1238, 1243].includes(id)))
    exceptions.push('随机符文的结果未知。请抽取后把实际符文填回对应轮次。')
  if (e.heal >= 2 && !items.some((id) => [3033, 3165, 3075, 6609].includes(id))) {
    exceptions.push(
      profile.kind === 'tank' && !e.ad
        ? '对手回复较强。反甲需要被普攻才能触发，建议由更容易持续命中的队友补重伤。'
        : '这套没有重伤。对面有 ' + e.heal + ' 人能回复，若队友没有减疗，可把后续输出装换成重伤装。',
    )
  }
  if (has(3075) && e.heal >= 2)
    exceptions.push('荆棘之甲只能对普攻你的目标挂重伤，碰到远程治疗时，仍需队友配合覆盖。')
  if (s.links.some((l) => l.required && l.targets.some((id) => !has(id)))) {
    exceptions.push('已购、装备冲突或剩余格子限制了任务装备，请优先核对未采用的任务或升级要求。')
  }
  const used = s.links.filter((l) => l.targets.some(has))
  const single = (l: Link) => '第 ' + l.card.round + ' 轮选了「' + l.card.name + '」，' + l.text
  let source = hero.name + '先围绕' + itemName(items[0]) + '成型'
  if (used.length) {
    const last = used[used.length - 1]
    source = single(last)
    const pair = used.find((l) => l !== last && l.targets[0] !== last.targets[0])
    if (pair && !last.required && !pair.required && pair.text !== last.text && source.length < 29) {
      source += '。' + single(pair)
    }
  } else if (choices.length) source = '当前符文没有限定具体装备，先围绕' + itemName(items[0]) + '成型'
  if (ids.includes(1045) && ids.includes(1044) && has(3116) && has(6653) && hero.id !== 22) {
    source = '炼狱导管借灼烧缩短技能空档，冰杖让冰寒的额外减速生效'
  }
  if (ids.includes(1045) && ids.includes(1028) && has(4645))
    source = '炼狱导管的持续伤害有助于叠加侵蚀，等对手血量降低再靠影焰收尾'
  if (ids.includes(1029) && ids.includes(1225) && has(3153))
    source = '虚幻武器让技能触发攻击特效，双刀流的额外箭矢也能利用破败的当前生命值伤害'
  if (ids.includes(1156) && has(3089) && has(3157))
    source = '巫师帽任务需要中娅和死亡之帽，先完成这两件，再利用合成后空出的栏位'
  if (ids.includes(1030) && ids.includes(1045) && has(3089))
    source = '帽子提高法强，尤里卡把法强转为技能急速，再靠炼狱导管缩短施法间隔'
  if (ids.includes(1152) && ids.includes(1181) && has(3084))
    source = '心之钢为钢化你心积累层数，同时用额外生命强化重量级打击手'
  if (!used.length && s.links.some((l) => l.targets.length))
    source = '优先保证' + itemName(items[0]) + '成型，符文关联装暂留作备选'
  const counters = s.hints
    .filter((x) => x.tag === 'enemy' && has(x.id) && !ctx.owned.includes(x.id))
    .sort((a, b) => b.weight - a.weight)
  const primary = counters.find((h) => !order.ids.includes(h.id)) || counters[0]
  const threat = primary ? primary.text : ''
  const adjustment =
    boot && bootWhy && Object.values(e).some(Boolean)
      ? bootWhy
      : Object.values(e).some(Boolean)
        ? '当前流派优先保证核心装成型'
        : '尚未指定敌方特征，先参考该英雄的常见路线'
  if (ctx.owned.length && !used.length)
    source = '保留已买的 ' + ctx.owned.length + ' 件，接下来先出' + itemName(items[ctx.owned.length])
  const summary = source + '。' + (primary ? threat + '，可选' + itemName(primary.id) : adjustment) + '。'
  return {
    name,
    subtitle,
    items,
    reasons,
    intent,
    summary,
    reference,
    exact,
    evidence,
    links: s.links,
    exceptions,
  }
}

export function buildPlans(
  championId: number,
  augmentIds: number[],
  threats: Record<string, number>,
  options: Options = {},
): Plan[] {
  const hero = heroes.get(championId) || heroes.get(63)!
  const band = options.band === 'high' ? 'high' : 'all'
  const group = groupFor(hero.id, band)
  const choices = augmentIds.slice(0, 4).flatMap((id, i) => {
    const card = cards.get(id)
    return card && augmentIds.indexOf(id) === i ? [{ ...card, round: i + 1 }] : []
  })
  const ids = choices.map((c) => c.id)
  const e = Object.fromEntries(
    keys.map((k) => [k, Math.max(0, Math.min(5, Math.round(threats[k] || 0)))]),
  ) as Enemy
  const owned: number[] = []
  for (const id of options.owned || []) if (canOwn(id, owned, hero.id)) owned.push(id)
  const ctx = { hero, choices, ids, e, group, owned }
  const plans: Plan[] = []
  for (const intent of intents) {
    const rows = candidates(ctx, band, options.family || 'auto', intent, plans)
    let next: Plan | undefined
    for (const row of rows) {
      if (row.score < rows[0].score - 3) break
      const slate = arrange(row, ctx, intent, plans)
      if (slate) {
        next = finish(row, ctx, intent, slate)
        break
      }
    }
    if (!next) {
      // Only one core may be available, e.g. in a manually selected low-volume
      // archetype. Keep the actual reference, vary an unconstrained flex slot.
      const row = rows[0]
      const slate = arrange(row, ctx, intent, [])!
      const flex = [...row.order.later.map(([id]) => id), ...reserves[row.profile.kind]]
      for (let i = slate.items.length - 1; i >= owned.length; i--) {
        const old = slate.items[i]
        if (old === slate.boot || row.signals.links.some((l) => l.required && l.targets.includes(old)))
          continue
        const rest = slate.items.filter((id) => id !== old)
        const alt = flex.find(
          (id) =>
            id !== old &&
            validItem(id, rest, hero.id, ids) &&
            !plans.some((p) => sameSet(p.items, [...rest, id])),
        )
        if (alt) {
          slate.items[i] = alt
          break
        }
      }
      next = finish(row, ctx, intent, slate)
    }
    if (plans.some((p) => sameSet(p.items, next!.items)))
      next.exceptions.push('已购装备和任务占用了大部分格子，这套与另一个方案的装备相同。')
    plans.push(next)
  }
  return plans
}
