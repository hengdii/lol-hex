import { countOf, type Family, type Group, type Match } from './evidence'
import { cardChoice, conversions, type Enemy, type Selection } from './rules'

export type Intent = 'balance' | 'guard' | 'pressure'
export interface Link {
  card: Selection
  targets: number[]
  text: string
  stageN: number
  matched: boolean
  required: boolean
  impact: number
}
type Tag = 'card' | 'enemy' | 'style'
export interface Hint {
  id: number
  weight: number
  text: string
  tag: Tag
}

function otherEffect(card: Selection) {
  if ([12317, 1237, 1238, 1243].includes(card.id)) return '结果未知，抽取后可用实际获得的符文替换这一格'
  if (card.id === 3081)
    return card.round <= 2 ? '留意首件传说装，尽早完成强化' : '核对已经标记的成装，避免重复购买'
  if (card.id === 1004) return '禁用大招，排除依赖大招的装备'
  if (card.id === 1134) return '变为近战，移除远程专属的飓风'
  if (card.id === 1384) return '改变成装时点，不限定装备种类'
  return '这条路线没有为它指定单件装备'
}

function linkCard(
  c: Selection,
  kind: Family,
  e: Enemy,
  group: Group,
  matches: Match[],
  heroId: number,
): Link {
  const choice = cardChoice(c, kind, e, heroId)
  const targets = conversions[c.id] || (choice ? [choice[0]] : [])
  const required = Boolean(conversions[c.id]) || [1361, 1319, 1996, 2141].includes(c.id)
  const stageN = countOf(group.stages[c.round - 1], c.id)
  // A pair or trio verifies co-occurrence only. Cap it at a small, non-stacking
  // tie-break for its member cards; it is never a rating of the associated item.
  const bonus = matches.reduce(
    (max, m) => (m.ids.includes(c.id) ? Math.max(max, Math.min(1.3, Math.log10(1 + m.n) * 0.34)) : max),
    0,
  )
  let impact = required ? 52 : 9
  if ([1044, 1045, 1029, 1048, 1311, 1181, 1390, 1030, 1028, 1375, 3123].includes(c.id)) impact += 2.5
  if (c.round === 2 && [1390, 1375].includes(c.id)) impact += 4
  if (c.id === 1030 && c.round === 4) impact += 2.2
  if (c.round >= 3 && [1030, 1048, 1097, 1028, 3123].includes(c.id)) impact += 1.5
  if (c.round >= 3 && choice?.[0] === 3084 && !required) impact -= 3
  const text =
    c.id === 1004
      ? otherEffect(c)
      : c.id === 1390 && c.round === 2
        ? '第二轮额外获得 40 法强，后续再用帽子放大收益'
        : c.id === 1375 && c.round === 2
          ? '第二轮额外获得 300 生命值，优先考虑生命值联动'
          : c.id === 1152 && c.round >= 3
            ? '任务拿得晚，已有层数和剩余时间会影响收益'
            : choice?.[1] || otherEffect(c)
  return {
    card: c,
    targets,
    text,
    stageN,
    matched: bonus > 0,
    required,
    impact: impact + bonus + Math.min(0.4, Math.log10(stageN + 1) * 0.08),
  }
}

export function signals(
  kind: Family,
  intent: Intent,
  choices: Selection[],
  e: Enemy,
  group: Group,
  matches: Match[],
  heroId: number,
) {
  const links = choices.map((c) => linkCard(c, kind, e, group, matches, heroId))
  const hints: Hint[] = []
  const has = (id: number) => choices.some((c) => c.id === id)
  const add = (tag: Tag, id: number, weight: number, text: string) => {
    if (id && weight > 0) hints.push({ id, weight, text, tag })
  }
  const counter = (id: number, weight: number, text: string) => add('enemy', id, weight, text)
  const style = (id: number, weight: number, text: string) => add('style', id, weight, text)
  const synergy = (id: number, weight: number, text: string) => add('card', id, weight, text)
  for (const link of links)
    for (const id of link.targets) {
      synergy(id, link.impact, '第' + link.card.round + '轮「' + link.card.name + '」' + link.text)
    }
  const ap = kind === 'ap',
    support = kind === 'utility',
    tank = kind === 'tank',
    melee = kind === 'bruiser'
  const auto = ['on_hit', 'hybrid', 'crit', 'ad'].includes(kind)
  const guard = intent === 'guard',
    pressure = intent === 'pressure'
  const pen = ap
    ? 3135
    : kind === 'on_hit' || kind === 'hybrid'
      ? 3302
      : auto
        ? 3036
        : melee
          ? 3071
          : kind === 'lethality'
            ? 6694
            : 0
  const antiheal = ap || support ? 3165 : tank ? (e.ad ? 3075 : 0) : auto ? 3033 : 6609
  const protect = ap ? 3157 : support ? 3190 : tank ? 3143 : auto ? 6673 : 6333
  const magic = ap ? 3102 : support ? 3222 : tank ? 4401 : auto && e.cc >= 3 ? 3139 : 3156
  if (ap) {
    if (has(1045) && has(1044) && heroId !== 22) synergy(3116, 4, '灼烧配合冰寒，先让技能附带减速')
    if (has(1045) && has(1028)) synergy(4645, 3, '炼狱导管持续叠侵蚀，再用影焰收尾')
    if (has(1030) && [1390, 1045, 1097, 1389].some(has))
      synergy(3089, 5, '法强兼顾尤里卡的急速转化与技能伤害')
    if (has(1048) && has(1415)) synergy(123430, 4, '珠光护手和双生火焰都能利用暴击几率')
    if (has(1311) && has(1056)) synergy(3003, 4, '法力池既能支撑溢流，也能给由心及物提供生命值')
  }
  if (has(1152) && has(1181)) synergy(3084, 5, '心之钢积累生命，兼顾钢化你心与重量级打击手')
  if (has(1225) && has(1029) && auto) synergy(3153, 4, '双刀流与虚幻武器都能从攻击特效中获益')

  if (e.tank) {
    const front = e.tank + ' 名坦克挡在前排'
    const high = e.tank >= 3
    // Only discount a portion of penetration for Erosion; it requires uptime.
    const base = e.tank === 1 ? 6 : high ? 21 : 15
    const offset = has(1028) && !high && !pressure ? 4 : 0
    if (pen) counter(pen, base + (pressure ? 4 : guard ? -4 : 0) - offset, front + '，若开始堆抗性就补穿透')
    if (ap) counter(6653, high ? 15 : 9, front + '，用最大生命值灼烧压血线')
    if (auto || melee) counter(3153, high ? 16 : 10, front + '，先用当前生命值伤害消耗')
    if (tank) counter(2502, high ? 14 : 8, front + '，贴身拉长换血')
    if (support) counter(3504, high ? 13 : 7, front + '，用攻速增益帮助队友持续输出')
  }
  if (e.heal) {
    const strength = (e.heal >= 3 ? 2 : 0) + (e.heal >= 2 ? (guard ? 17 : pressure ? 13 : 22.4) : 9)
    counter(
      antiheal,
      strength + (guard ? -3 : 0),
      e.heal + ' 人能回复，' + (tank ? '被普攻时反弹重伤' : '趁治疗生效前挂上重伤'),
    )
    if (auto && e.tank >= 2) {
      counter(3033, strength + 5, e.tank + ' 名坦克、' + e.heal + ' 人能回复，兼顾重伤和百分比护甲穿透')
    }
    if (auto && e.heal >= 2 && !pressure) {
      // Alternative if the build cannot fit another crit/penetration item.
      counter(6609, guard ? 15 : 17, '其他穿透装备占用栏位，用物理伤害挂重伤并补生命值')
    }
  }
  if (e.dive) {
    const w = (e.dive >= 2 ? 18 : 7) + (guard ? 5 : pressure ? -7 : 0)
    counter(protect, w, e.dive + ' 人能突进，给自己留一轮反打机会')
    if (ap) counter(3116, w * 0.55, '用持续减速限制对手追击')
    if (support) counter(2065, w * 0.8, '带队撤出突进范围')
  }
  if (e.ap >= 2) {
    const w = (e.ap >= 4 ? 18 : e.ap === 3 ? 12 : 7) + (guard ? 5 : pressure ? -5 : 0)
    counter(magic, w, e.ap + ' 名法伤英雄，先减轻魔法爆发')
    if (tank) counter(2504, w * 0.84, '用魔法护盾挡先手伤害')
    if (melee || tank) counter(3065, w * 0.75, '提高魔抗并加强自身回复')
  }
  if (e.ad >= 2) {
    const w = (e.ad >= 4 ? 16 : e.ad === 3 ? 12 : 6) + (guard ? 5 : pressure ? -5 : 0)
    counter(protect, w, e.ad + ' 名物伤英雄，给近身爆发留保护')
    if (tank) counter(3110, w * 0.93, '对面物伤集中，近身削减敌方攻速')
    if (melee || tank) counter(3143, w * 0.85, '如果对手走暴击路线，可以补护甲和暴击减伤')
  }
  if (e.cc >= 2) {
    counter(
      support ? 3222 : ap ? 3102 : auto ? 3139 : tank ? 6665 : 3053,
      (e.cc >= 3 ? 11 : 6) + (guard ? 4 : 0),
      e.cc + ' 人有控制，优先保护第一轮进场',
    )
  }
  if (e.poke >= 2) {
    const w = (e.poke >= 3 ? 15 : 8) + (guard ? 5 : pressure ? -4 : 0)
    counter(
      ap ? 3102 : support ? 3107 : tank ? 3083 : auto ? 3072 : melee ? 3742 : 3814,
      w,
      e.poke + ' 名长手英雄，尽量保住开团前的状态',
    )
    if (ap) counter(4629, w * 0.8, '用移速避开远距离消耗')
    if (tank && e.ap >= 2) counter(2504, w, '先用魔法护盾接远程消耗')
  }
  if (guard) {
    style(e.ap > e.ad && e.dive < 2 ? magic : protect, 15, '这套优先为被集火的回合留保护')
    style(ap ? 3157 : tank ? 6665 : support ? 3107 : auto ? 3072 : 3053, 12, '保住血线，等下一轮技能')
  } else if (pressure) {
    style(
      ap ? 3089 : tank ? 2502 : support ? 3504 : melee ? 3161 : auto ? (kind === 'crit' ? 3031 : 3124) : 6694,
      15,
      '这套优先提高持续施压能力',
    )
    style(
      ap ? 4645 : tank ? 3068 : support ? 6616 : melee ? 6610 : auto ? 3153 : 6676,
      11,
      '尽量在输出窗口内打出更多伤害',
    )
  }

  const byItem = new Map<number, Hint[]>()
  for (const h of hints) {
    const group = byItem.get(h.id) || []
    group.push(h)
    byItem.set(h.id, group)
  }
  // Duplicate reasons have diminishing returns. Avoid counting one opponent three
  // times for being an AP mage with CC and poke, or summing overlapping samples.
  const weights = new Map<number, number>()
  for (const [id, list] of byItem) {
    list.sort((a, b) => b.weight - a.weight)
    const extra = list.slice(1).reduce((sum, h) => sum + h.weight, 0)
    weights.set(id, list[0].weight + Math.min(4.5, extra * 0.22))
  }
  return { links, byItem, weights, hints }
}
export type Signals = ReturnType<typeof signals>
