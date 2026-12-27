import catalog from './catalog.json'
import type { Family } from './evidence'
import { notes } from './notes'

export type Hero = (typeof catalog.champions)[number]
export type Card = (typeof catalog.augments)[number]
export type Selection = Card & { round: number }
export type Threat = 'tank' | 'ad' | 'ap' | 'cc' | 'dive' | 'poke' | 'heal'
export type Enemy = Record<Threat, number>
export const heroes = new Map(catalog.champions.map((h) => [h.id, h]))
export const cards = new Map(catalog.augments.map((c) => [c.id, c]))
export const shop = new Map(catalog.items.map((i) => [i.id, i]))
export const isBoot = (id: number) => Boolean(shop.get(id)?.categories.includes('Boots'))
export const itemName = (id: number) => shop.get(id)?.name || ''
export const keys: Threat[] = ['tank', 'ad', 'ap', 'cc', 'dive', 'poke', 'heal']

// Same-family exclusions come before any historical or hand-written preferences.
const itemGroups = [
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
const manaFree = [
  8, 23, 36, 55, 58, 64, 68, 82, 84, 85, 86, 92, 98, 102, 107, 150, 154, 157, 200, 233, 234, 238, 240, 266,
  421, 777, 799, 875,
]
const usesMana = [2503, 3003, 3004, 3118, 6655, 6657, 3119, 2522, 2526, 3110, 3508]
const crit = [
  2512, 2523, 3031, 3032, 3033, 3036, 3039, 3046, 3085, 3094, 3095, 3508, 6673, 6675, 6676, 123430,
]
export const conversions: Record<number, number[]> = {
  1152: [3084],
  1156: [3157, 3089],
  1318: [3157],
  1320: [6676],
  1336: [3031],
  1379: [124011],
  2140: [3074],
  2143: [6610],
  2157: [6333],
  3150: [4646],
}

export const ultItems = [3118, 6696, 3050, 3073, 2512]
export function validItem(id: number, picked: number[], hero: number, choice: number[]) {
  if (!id || picked.includes(id) || !notes[id] || !shop.has(id)) return false
  if (manaFree.includes(hero) && !choice.includes(3059) && usesMana.includes(id)) return false
  if (choice.includes(1004) && ultItems.includes(id)) return false
  if (
    crit.includes(id) &&
    picked.filter((x) => crit.includes(x)).length >= ([157, 777].includes(hero) ? 2 : 4)
  )
    return false
  if (id === 3085 && choice.includes(1134)) return false
  return !itemGroups.some((group) => group.includes(id) && picked.some((x) => group.includes(x)))
}

// Locks describe purchases, separate from statistical observations. A later
// augment may make an earlier item unattractive. Preserve it and warn the user.
export function canOwn(id: number, picked: number[], hero: number) {
  if (picked.length >= 4 || !validItem(id, picked, hero, [3059])) return false
  return !(isBoot(id) && (hero === 350 || picked.some(isBoot)))
}

export function suitability(kind: Family, ids: number[]) {
  const count = (list: number[]) => ids.filter((id) => list.includes(id)).length
  // Family preferences can move the recommendation between real profiles.
  const physical = count([1007, 1206, 1320, 1336, 1134, 2140, 2143, 2157])
  const spell = count([1030, 1045, 1048, 1097, 1156, 1205, 1311, 1318, 1390, 3059, 3094, 3150])
  const defense = count([1001, 1013, 1041, 1149, 1152, 1181, 1319, 1353, 1361, 1375, 2102, 3263])
  const onHit = count([1029, 1036, 1051, 1058, 1087, 1225, 2016, 3016])
  const support = count([1037, 1076, 1095, 1141, 1324, 1379, 1420, 3149])
  const critical = count([1077, 1080, 1328, 1336, 2009])
  switch (kind) {
    case 'ap':
      return 1.45 * spell + 0.45 * count([1044, 1028, 1133, 3086, 1088, 3055])
    case 'tank':
      return 1.5 * defense
    case 'utility':
      return 1.65 * support
    case 'bruiser':
      return 1.05 * defense + physical
    case 'crit':
      return 1.6 * critical + physical
    case 'on_hit':
      return 1.55 * onHit + 0.65 * physical
    case 'hybrid':
      return 0.7 * (spell + physical + onHit)
    default:
      return physical
  }
}

// A rule contributes an item and explains which property of a card it uses.
// A compulsory quest takes precedence over a statistical preference.
export function cardChoice(
  card: Card,
  role: Family,
  enemy: Enemy,
  heroId: number,
): [number, string] | undefined {
  const id = card.id
  const ap = role === 'ap'
  const ranged = role === 'crit' || role === 'on_hit' || role === 'hybrid' || role === 'ad'
  const tank = role === 'tank'
  if (heroId === 22 && id === 1044) {
    if (ap || role === 'utility') return [4005, '艾希技能已有减速，优先挂帝国指令让队友触发']
    return [3153, '艾希普攻已有减速，优先补持续普攻伤害']
  }
  if (conversions[id]) return [conversions[id][0], '优先完成对应装备']
  if (id === 1319 || id === 1361) return [enemy.ap > enemy.ad ? 6664 : 3068, '先买对应抗性的献祭装']
  if (id === 2141) return [3074, '先用贪欲九头蛇起步']
  if (id === 1996) return [ap ? 3100 : tank ? 6662 : 3078, '用咒刃衔接普攻']
  // A random replacement cannot be inferred from the original slot.
  if ([12317, 1237, 1238, 1243, 1384, 3081].includes(id)) return
  if ((tank || role === 'bruiser') && id === 1080) return [3039, '利用生命值补暴击']
  if (id === 1056 && tank) return [3119, '用法力值提高生命值']
  if (ap) {
    if ([1045, 1092, 2127, 1104, 3086, 2054, 2055, 2062, 2102, 3116].includes(id))
      return [6653, '让持续伤害压低血线']
    if (id === 1044) return [3116, '用冰杖给伤害技能附上减速']
    if ([1030, 1097, 1180, 1205, 1389, 1390, 3094].includes(id)) return [3089, '放大法强收益']
    if ([1047, 1048, 1415, 3123, 2009].includes(id)) return [123430, '靠施法补暴击率']
    if ([1311, 1056, 3051, 3036].includes(id)) return [3003, '扩充法力池']
    if ([1029, 1054, 1129, 2016, 1087, 1225, 1058].includes(id)) return [3115, '强化攻击特效']
    if ([1088, 1194, 1211, 1344, 1349, 3055, 3118].includes(id)) return [3118, '用大招制造伤害区域']
    if ([1028, 1084, 2083, 1038].includes(id)) return [4645, '用影焰收割低血量目标']
    if ([1026, 1098, 1068, 1373, 1388, 3060, 2018].includes(id)) return [4629, '用移速调整施法距离']
    if ([1113, 1133, 2103, 2072].includes(id)) return [4628, '远程命中后追踪目标']
    if ([1002, 1325, 1332, 1333, 1310, 1006].includes(id)) return [3157, '留凝滞保命']
    if ([1013, 1041, 1067, 1138, 2132, 1353, 1375, 1001].includes(id)) return [4633, '拉长换血时间']
    if ([1004, 2087, 3059].includes(id) || /技能急速|重置|冷却时间/.test(card.desc))
      return [2503, '补法力支撑多次施法']
  }
  if (role === 'utility') {
    if ([1044, 1323].includes(id)) return [4005, '给队友标记定身目标']
    if (/护盾|治疗/.test(card.desc)) return [6617, '扩大保护范围']
    if (/移速|移动速度/.test(card.desc)) return [2065, '带队拉开距离']
    if (/攻击速度|攻击特效/.test(card.desc)) return [3504, '帮队友提升攻速']
    if (/伤害/.test(card.desc)) return [6620, '把消耗转成回复']
  }
  if (tank || role === 'bruiser') {
    if ([1181, 1041, 1353, 1375, 2102, 1013, 3053].includes(id)) return [3084, '尽早积累生命值']
    if ([1001, 1149, 1324, 3263, 2138, 2076].includes(id)) return [6665, '放大额外双抗']
    if (id === 3264) return [4401, '继续强化魔抗']
    if (id === 3265) return [3143, '继续强化护甲']
    if (/治疗|回复|护盾|吸血/.test(card.desc)) return [3065, '提升承伤后的恢复能力']
    if (/移动速度|冲刺/.test(card.desc)) return [3742, '缩短接近敌人的时间']
    if (/定身|减速/.test(card.desc)) return [6662, '把追兵留在减速区']
    if (/普攻|攻击特效/.test(card.desc)) return [3748, '用普攻衔接范围伤害']
  }
  if (ranged || role === 'lethality' || role === 'bruiser') {
    if (id === 1028) return [3153, '先用多次普攻压低前排血线']
    if (id === 1044) return [6694, '强化伤害技能的减速留人']
    if (id === 1045) return
    if ([1077, 1328, 1336].includes(id)) return [3031, '围绕暴击强化普攻']
    if (/暴击/.test(card.desc)) return [3031, '放大暴击收益']
    if ([1029, 1058, 1087, 1225, 1036, 1051, 3016, 3058, 2016, 3052].includes(id))
      return [3153, '提高每次普攻的伤害']
    if ([1071, 1115, 1170, 1081, 1022, 1079].includes(id)) return [6672, '多打几次三环']
    if (/吸血|护盾|受到伤害/.test(card.desc)) return [ranged ? 3072 : 6333, '增加换血余量']
    if (/终极技能/.test(card.desc) && id !== 1004) return [6696, '靠参与击杀加快大招回转']
    if (/技能急速|冷却|技能伤害/.test(card.desc))
      return [ranged ? 3508 : role === 'lethality' ? 6694 : 3161, '增加技能轮转次数']
    if (/移动速度|攻击距离/.test(card.desc)) return [ranged ? 3095 : 3142, '延长有效攻击时间']
  }
}

export function explainItem(id: number, position: number, h: Hero, choices: Selection[], e: Enemy) {
  const round = (id: number) => choices.find((c) => c.id === id)?.round ?? 0
  const has = (id: number) => round(id) > 0
  const is = (...ids: number[]) => ids.includes(h.id)
  if (id === 3033 && e.tank >= 2 && e.heal >= 2)
    return '敌方前排多，回复也强。凡性的提醒用一个格子同时补百分比护甲穿透和重伤，持续普攻维持减疗。'
  if (id === 4005 && is(22) && has(1044))
    return '艾希自带减速，先用万箭齐发给敌人挂上标记，队友跟进时触发指令的额外伤害。'
  if (position === 0 && round(3081) >= 3)
    return '后期拿到命运之武器时，先确认局内标记落在哪件成装上。保留标记装备，不用重买首件。'
  if (position === 0 && has(3081))
    return '命运之武器会强化第一件传说装备，先把' + itemName(id) + '做完，再跟队参与击杀，逐步提高属性。'
  if (id === 3074 && has(2141))
    return '终极九头蛇任务从贪欲九头蛇起步，按任务提示继续合成其余两件，合并后再补后续装备。'
  if ((id === 3068 || id === 6664) && has(1361))
    return '艾卡西亚的陷落会把日炎和璀璨回响合成虚空献祭，先做这件，再按任务合成另一件。'
  if (id === 3111 && e.cc >= 3)
    return '对面有' + e.cc + '名英雄带控制。水银鞋缩短眩晕和禁锢，击飞仍要交走位或位移躲开。'
  if (id === 3135 && e.tank >= 2)
    return '对面有' + e.tank + '名前排，魔抗起来后用百分比法穿打穿抗性，别为了追后排冒险越过他们。'
  if (id === 6653 && has(1045))
    return '炼狱导管靠灼烧缩短基础技能冷却，面具再按最大生命值灼烧，适合反复压低前排血线。'
  if (id === 3116 && has(1044))
    return '冰寒需要先有减速。冰杖让伤害技能附带减速，命中后更容易把敌人留在技能范围里。'
  if (id === 2503 && is(63))
    return '布兰德先用 W 点燃兵线，再用 E 扩散。火炬补蓝量和急速，烧到的英雄越多，法强越高。'
  if (id === 3165 && is(63)) return '先用湮灭宝珠过渡。布兰德的被动能反复刷新重伤，在对方交治疗前把火扩散开。'
  if (id === 3157 && has(1318))
    return '升级后的中娅能在凝滞中移动，躲掉集火时直接退向队友，让下一套技能安全出手。'
  if ((id === 3157 || id === 3089) && has(1156))
    return id === 3157
      ? '巫师帽任务需要中娅和死亡之帽，先利用凝滞躲掉一波爆发，给下一套技能争取时间。'
      : '完成死亡之帽与中娅后可合成沃格勒特的巫师帽，省出的格子按局势补穿透或防御。'
  if (id === 3084 && has(1152) && has(1181) && round(1152) <= 2)
    return '心之钢为钢化你心积累层数，叠出的生命值也能提高重量级打击手的普攻伤害。'
  if (id === 3084 && round(1152) >= 3)
    return '后期才拿到钢化你心，先看已有层数。离三百层还很远时，别为赶任务冒险追进人群。'
  if (id === 3084 && has(1152))
    return '钢化你心需要心之钢叠到三百层。尽早做完，轮换目标触发蓄力普攻，加快完成任务。'
  if (id === 3089 && has(1030))
    return '尤里卡会把部分法强转成技能急速。帽子放大总法强后，单次伤害和施法频率一起提高。'
  if (id === 3089 && round(1390) === 2)
    return '第二轮的超凡邪恶自带四十法强，之后技能命中还能继续叠加。帽子能同时放大这两部分收益。'
  if (id === 3089 && has(1390))
    return '超凡邪恶能永久叠加法强。先用技能频繁蹭到敌人，后期再用帽子放大积攒的法强。'
  if (id === 3115 && has(1029))
    return '虚幻武器让技能附带攻击特效，纳什之牙提供法强收益，优先让技能命中多个目标。'
  if (id === 4645 && has(1028))
    return '侵蚀在持续伤害中逐层削减魔抗，影焰补固定法穿，等目标低于四成血时用技能收尾。'
  if (id === 123430 && (has(1048) || has(3123)))
    return '符文允许技能暴击，毁坏仪式让连续施法叠起暴击率，先用短冷却技能铺垫再接爆发。'
  if (id === 3118 && has(1088))
    return '终极刷新让你有机会连放两次大招。先用第一轮残疫削低魔抗，再接第二轮爆发。'
  if (id === 4628 && has(1133))
    return '魔法飞弹飞得越远收益越高，远程命中后靠视界专注显形，及时调整下一次施法方向。'
  if (id === 3003 && has(1311))
    return '溢流让技能耗蓝翻倍。早点买女神之泪叠法力，既延长续航，也提高溢流的增幅。'
  if (id === 4646 && has(3150))
    return '升级后风啸能连锁引爆，在敌人靠近时集火一个目标，让爆炸覆盖到附近的后排。'
  if (id === 3084 && round(1375) === 2)
    return '第二轮的吞噬灵魂自带三百生命值，后续定身还能叠血。配合心之钢在前排持续积累血量。'
  if (id === 3084 && has(1181))
    return '重量级打击手的普攻附伤取决于最大生命值，尽早叠心之钢，血量和普攻伤害一起成长。'
  if (id === 3031 && has(1336))
    return '无尽升级卡让攻击获得随机暴击伤害，先补足暴击几率，再用连续普攻摊平波动。'
  if (id === 3153 && has(1225)) return '双刀流的额外箭矢能以较低效能施加破败特效，优先瞄准当前血量高的目标。'
  if (id === 3153 && has(1058))
    return '用破败贴住高血量目标，连续普攻触发秘术冲拳，争取在同一轮接战中多交一次技能。'
  if (id === 2503 && has(3059))
    return '没法力，没问题会把装备法力转成法强，火炬还能靠多人灼烧把法强继续推高。'
  if (id === 124011 && has(1379))
    return '花晓之剑升级会提高对英雄普攻时的治疗，跟紧缺血的队友，靠攻速连续触发。'
  if (id === 3157 && e.dive >= 2)
    return '对方有 ' + e.dive + ' 名突进英雄。等他们近身再开凝滞，把第二轮技能留到结束后反打。'
  return notes[id]
}
