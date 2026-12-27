// Public fixture. No local catalog, private statistics or art is read here.
// Frequencies, ratings, item prices and branches are synthetic, intentionally
// small and deterministic. Names and IDs allow exercising actual rule paths.
import { copyFileSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const itemsById = {
  2065: '舒瑞娅的战歌',
  2501: '霸王血铠',
  2502: '无终恨意',
  2503: '黯炎火炬',
  2504: '败魔',
  2510: '黄昏与黎明',
  3003: '大天使之杖',
  3004: '魔宗',
  3006: '狂战士胫甲',
  3008: '暴食胫甲',
  3009: '轻灵之靴',
  3020: '法师之靴',
  3031: '无尽之刃',
  3032: '育恩塔尔荒野箭',
  3033: '凡性的提醒',
  3036: '多米尼克领主的致意',
  3039: '阿塔玛的清算',
  3046: '幻影之舞',
  3047: '铁板靴',
  3053: '斯特拉克的挑战护手',
  3065: '振奋盔甲',
  3068: '日炎圣盾',
  3071: '黑色切割者',
  3072: '饮血剑',
  3074: '贪欲九头蛇',
  3075: '荆棘之甲',
  3078: '三相之力',
  3083: '狂徒铠甲',
  3084: '心之钢',
  3085: '卢安娜的飓风',
  3089: '灭世者的死亡之帽',
  3091: '智慧末刃',
  3094: '疾射火炮',
  3095: '岚切',
  3100: '巫妖之祸',
  3102: '女妖面纱',
  3107: '救赎',
  3109: '骑士之誓',
  3110: '冰霜之心',
  3111: '水银之靴',
  3115: '纳什之牙',
  3116: '瑞莱的冰晶节杖',
  3118: '残疫',
  3119: '凛冬之临',
  3124: '鬼索的狂暴之刃',
  3135: '虚空之杖',
  3139: '水银弯刀',
  3142: '幽梦之灵',
  3143: '兰顿之兆',
  3153: '破败王者之刃',
  3156: '玛莫提乌斯之噬',
  3157: '中娅沙漏',
  3158: '明朗之靴',
  3165: '莫雷洛秘典',
  3190: '钢铁烈阳之匣',
  3222: '米凯尔的祝福',
  3302: '界弓',
  3504: '炽热香炉',
  3508: '夺萃之镰',
  3742: '亡者的板甲',
  3748: '巨型九头蛇',
  3814: '夜之锋刃',
  4005: '帝国指令',
  4401: '自然之力',
  4628: '视界专注',
  4629: '星界驱驰',
  4633: '裂隙制造者',
  4645: '影焰',
  6333: '死亡之舞',
  6609: '炼金朋克链锯剑',
  6616: '流水法杖',
  6617: '月石再生器',
  6620: '海力亚的回响',
  6621: '黎明核心',
  6653: '兰德里的折磨',
  6655: '卢登的回声',
  6662: '冰脉护手',
  6664: '璀璨回响',
  6665: '千变者贾修',
  6672: '海妖杀手',
  6673: '不朽盾弓',
  6694: '赛瑞尔达的怨恨',
  6696: '公理圆弧',
  123430: '毁坏仪式',
  3802: '遗失的章节',
  1036: '长剑',
  1028: '红水晶',
  1004: '仙女护符',
}
const spells = [
  [1045, 2, '炼狱导管', '灼烧与基础技能冷却联动。'],
  [1044, 0, '冰寒', '加强已有的减速。'],
  [1028, 0, '侵蚀', '持续伤害可以叠加抗性削减。'],
  [1030, 2, '尤里卡', '法强能提供技能急速。'],
  [1390, 1, '超凡邪恶', '靠技能伤害积累法强，第二轮有额外收益。'],
  [1152, 1, '钢化你心', '围绕心之钢完成叠层任务。'],
  [1041, 2, '歌利亚巨人', '走生命成长路线。'],
  [1181, 0, '重量级打击手', '最大生命值强化普攻。'],
  [1113, 1, '老练狙神', '奖励远距离命中。'],
  [2103, 1, '狙神飞星', '完成远程技能任务。'],
  [1084, 1, '穿针引线', '提升穿透。'],
  [3055, 0, '终极循环往复', '围绕终极技能。'],
  [1048, 2, '珠光护手', '技能也能暴击。'],
  [1081, 2, '踢踏舞', '攻击与移动联动。'],
  [1071, 1, '更万用的瞄准镜', '提高攻击距离。'],
  [1037, 0, '急救用具', '改善治疗与护盾。'],
  [1095, 2, '风语者的祝福', '用治疗保护队友。'],
  [1141, 1, '全心为你', '提高单人治疗和护盾。'],
  [1004, 2, '回归基本功', '禁用大招并强化基础技能。'],
  [1134, 2, '亮出你的剑', '改为近战。'],
  [1156, 2, '沃格勒特的巫师帽', '任务需要中娅与帽子。'],
  [1375, 1, '吞噬灵魂', '定身后叠生命值。'],
  [1029, 1, '虚幻武器', '技能施加攻击特效。'],
  [1225, 2, '双刀流', '额外箭矢利用攻击特效。'],
  [3081, 1, '命运之武器', '强化首件传说装备。'],
]
const routes = {
  ap: { shoe: 3020, start: 3802, later: [3089, 3135, 3157, 4645, 3165, 3102] },
  crit: { shoe: 3006, start: 1036, later: [3036, 3072, 3094, 6673, 3046] },
  on_hit: { shoe: 3006, start: 1036, later: [3302, 3091, 6672, 3072, 6673] },
  tank: { shoe: 3111, start: 1028, later: [2502, 3143, 3065, 3075, 4401, 6665] },
  utility: { shoe: 3158, start: 1004, later: [6621, 6616, 3190, 3222, 3504] },
}
const people = [
  [
    63,
    '布兰德',
    '复仇焰魂',
    'Brand 火男',
    'mage',
    'ap poke cc',
    [1045, 1044, 1390, 1028, 1030],
    [
      ['ap', 2503, 6653, 3116],
      ['ap', 6653, 2503, 4645],
    ],
  ],
  [
    22,
    '艾希',
    '寒冰射手',
    'Ashe 寒冰',
    'marksman',
    'ad poke cc',
    [1044, 1081, 1071, 1029, 1225],
    [
      ['on_hit', 3153, 3085, 3124],
      ['crit', 3032, 3031, 3085],
      ['ap', 4005, 3118, 4628],
    ],
  ],
  [
    36,
    '蒙多医生',
    '祖安狂人',
    'DrMundo 蒙多',
    'tank',
    'tank ad heal',
    [1152, 1041, 1181, 1375],
    [
      ['tank', 3084, 3083, 2501],
      ['tank', 3084, 3065, 3083],
    ],
  ],
  [
    516,
    '奥恩',
    '山隐之焰',
    'Ornn 山羊',
    'tank',
    'tank cc dive',
    [1375, 1181, 1152, 1041],
    [
      ['tank', 3084, 3083, 6665],
      ['tank', 3084, 2502, 3065],
    ],
  ],
  [101, '泽拉斯', '远古巫灵', 'Xerath', 'mage', 'ap cc poke', [1113, 2103, 1084], [['ap', 6655, 4628, 4645]]],
  [
    99,
    '拉克丝',
    '光辉女郎',
    'Lux 光辉',
    'mage',
    'ap cc poke',
    [1113, 3055, 1048],
    [
      ['ap', 6655, 4628, 3089],
      ['utility', 6617, 3107, 3504],
    ],
  ],
  [
    16,
    '索拉卡',
    '众星之子',
    'Soraka 奶妈',
    'support',
    'ap cc heal',
    [1037, 1095, 1141],
    [['utility', 6617, 3107, 3504]],
  ],
]

function fixture() {
  const series = {}
  const items = Object.entries(itemsById).map(([key, name]) => {
    const id = Number(key)
    const shoe = [3006, 3008, 3009, 3020, 3047, 3111, 3158].includes(id)
    return {
      id,
      name,
      categories: shoe ? ['Boots'] : ['Example'],
      cost: shoe ? 1000 : 2400 + (id % 11) * 100,
      desc: '示例价格仅供测试。',
    }
  })
  const augments = spells.map(([id, rarity, name, desc], i) => ({
    id,
    rarity,
    name,
    desc,
    search: name,
    pick: (30 - i) / 100,
    heroes: people.filter((p) => p[6].includes(id)).map((p) => p[0]),
  }))
  const champions = people.map(([id, name, title, words, role, tags, priority, builds]) => {
    const order = [...new Set([...priority, ...spells.map((s) => s[0])])]
    const picks = order.map((i, k) => [i, (30 - k) / 100])
    const band = (scale) => {
      const rank = (step) =>
        order.map((key, j) => [key, (50 - j) * scale + (((j + step) * 17) % 43), 'SABCD'[Math.floor(j / 5)]])
      return {
        overall: rank(0),
        stages: [1, 2, 3, 4].map(rank),
        pairs: [
          [priority[0], priority[1], 12 * scale],
          [priority[0], priority[2], 8 * scale],
        ],
        profiles: builds.map(([kind, a, b, c], idx) => {
          const n = (400 - idx * 125) * scale
          const familyN = builds.reduce(
            (total, [k], i) => total + (k === kind ? (400 - i * 125) * scale : 0),
            0,
          )
          const r = routes[kind]
          const make = (ids, num) => ({
            ids,
            n: num,
            start: [[[r.start], num / 2]],
            boots: [
              [r.shoe, num / 2],
              [0, num / 4],
            ],
            later: r.later
              .filter((i) => !ids.includes(i))
              .map((item, i) => [item, Math.floor(num / (i + 3))]),
          })
          return { kind, n, familyN, orders: [make([a, b, c], n * 0.8), make([a, c, b], n * 0.2)] }
        }),
      }
    }
    series[id] = { all: band(8), high: band(4), trios: [[...priority.slice(0, 3), 21]], modifiers: [] }
    return {
      id,
      name,
      title,
      alias: words.split(' ')[0],
      search: [name, title, words].join(' '),
      roles: [role],
      tags: tags.split(' '),
      popular: order.slice(0, 15),
      picks,
      core: builds[0].slice(1),
    }
  })
  const stats = {
    schema: 2,
    demo: true,
    patch: '示例',
    rankDate: '演示',
    kitDate: '演示',
    kitVersion: 'demo',
    standardVersion: 'demo',
    series,
  }
  return { catalog: { items, augments, champions }, stats }
}

function placeholder(id, name, large = false) {
  const hue = (id * 29) % 360
  const box = large ? '0 0 800 230' : '0 0 72 72'
  const motif = large
    ? '<g transform="translate(525 115) rotate(30)" fill="url(#bg)" stroke="#ffc873" stroke-opacity=".58">' +
      [160, 110, 77, 43]
        .map(
          (size) =>
            '<rect width="' +
            2 * size +
            '" height="' +
            2 * size +
            '" rx="16" x="-' +
            size +
            '" y="-' +
            size +
            '" transform="rotate(' +
            size +
            ')"/>',
        )
        .join('') +
      '</g>'
    : '<path d="M36 4 65 20V52L36 68 7 52V20Z" stroke="#ffffff66" fill="#10162133"/><text text-anchor="middle" x="36" y="44" font-size="23" font-family="sans-serif" fill="#fff">' +
      name.slice(0, 2) +
      '</text>'
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' +
    box +
    '"><defs><linearGradient id="bg" x2="1" y2="1"><stop stop-color="hsl(' +
    hue +
    ',50%,42%)"/><stop offset="1" stop-color="#151d2e"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#bg)"/>' +
    motif +
    '</svg>'
  return 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64')
}

export function prepareDemo() {
  const dir = 'build/demo'
  for (const target of ['public', 'src', 'scripts']) mkdirSync(join(dir, target), { recursive: true })
  for (const file of ['index.html', 'vite.config.ts', 'tsconfig.json', 'scripts/single.mjs']) {
    copyFileSync(file, join(dir, file))
  }
  for (const file of readdirSync('src').filter((f) => /\.(vue|ts|css)$/.test(f)))
    copyFileSync(join('src', file), join(dir, 'src', file))
  const { catalog, stats } = fixture()
  const art = {}
  for (const type of ['champions', 'augments', 'items', 'splash']) {
    const rows = catalog[type === 'splash' ? 'champions' : type]
    art[type] = Object.fromEntries(rows.map((r) => [r.id, placeholder(r.id, r.name, type === 'splash')]))
  }
  writeFileSync(join(dir, 'src/catalog.json'), JSON.stringify(catalog))
  writeFileSync(join(dir, 'src/statistics.stats'), JSON.stringify(stats))
  writeFileSync(join(dir, 'public/art.js'), 'window.__art=' + JSON.stringify(art) + ';')
  console.log('Synthetic demo, isolated in', dir)
  return dir
}
