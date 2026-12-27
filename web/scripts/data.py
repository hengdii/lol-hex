"""Build the local search catalog. Run with Python 3 and the unpacked app beside web/."""
import html
import os
from snapshot import generate
import json
import re
from collections import defaultdict
from pathlib import Path


WEB = Path(__file__).resolve().parents[1]
APP = Path(os.environ.get("HEX_SOURCE", WEB.parent / "HEX_PICK_4.2.0" / "app")).resolve()
CACHE = APP / "cache"
VERSION = (CACHE / "version.txt").read_text(encoding="utf8").strip()
SOURCE = CACHE / VERSION

# Broad threats in a typical game, not measured damage shares. Tags can overlap.
# ID, name in pinyin, additional search terms and threat tags.
TRAITS = """
1 anni 火女 小熊 小火女 安妮酱 | ap cc
2 aolafu 狂战 疯狗 | ad heal dive
3 jialiao 加里奥 石像鬼 | tank ap cc dive
4 cuisite 卡牌 卡牌大师 tf | ap poke cc
5 zhaoxin 德邦 菊花信 信爷 | ad dive cc heal
6 ejiate 螃蟹 厄加特 | tank ad cc
7 lefulan 妖姬 yaoji lb 诡术妖姬 | ap poke dive
8 fulajimier 吸血鬼 血法 血魔 | ap heal dive
9 feidetike 稻草人 末日 末日使者 | ap heal cc dive
10 kaier 天使 凯尔 | ap ad heal
11 yi 剑圣 jiansheng 易大师 js 疯狗 | ad dive heal
12 alisita 牛头 牛头酋长 老牛 | tank cc dive
13 ruizi 光头 流浪 流浪法师 | ap cc
14 saien 塞恩 老司机 赛恩 亡灵 | tank ad cc dive
15 xiweier 轮子妈 希维尔 | ad poke
16 suolaka 奶妈 星妈 索拉卡 | ap heal cc
17 timo 提百万 蘑菇 timo tm | ap poke
18 cuisitana 小炮 炮娘 崔丝塔娜 | ad dive
19 wolike 狼人 沃里克 | tank ad ap heal cc dive
20 nunuheweilangpu 雪人 努努 雪人骑士 | ap tank heal cc dive
21 eyunxiaojie 赏金 女枪 nvqiang 好运姐 mf 赏金猎人 | ad ap poke
22 aixi 寒冰 hanbing 冰女王 寒冰射手 | ad poke cc
23 taidamier 蛮王 蛮子 | ad heal dive
24 jiakesi 武器 武器大师 贾克斯 | ad ap cc dive
25 moganna 莫甘娜 堕落天使 | ap poke cc
26 jilan 时光 老头 时光老头 炸弹老头 | ap poke cc
27 xinjide 炼金 炼金术士 | tank ap cc dive
28 yifulin 寡妇 伊芙琳 | ap dive
29 tuqi 老鼠 图奇 鼠王 | ad
30 kaersasi 死歌 卡尔萨斯 | ap poke
31 kejiasi 大虫子 虫子 大虫 | tank ap cc
32 amumu 木木 阿木木 | tank ap cc dive
33 lamosi 龙龟 乌龟 | tank cc dive
34 ainiweiya 凤凰 冰鸟 冰晶凤凰 | ap poke cc
35 sake 小丑 萨科 | ap ad dive cc
36 mengduoyisheng 蒙多 mengduo | tank heal ad
37 suona 琴女 奶琴 琴瑟仙女 | ap heal cc
38 kasading 卡萨丁 卡萨 | ap dive
39 airuiliya 刀妹 艾瑞莉娅 女刀 刀锋意志 | ad dive heal cc
40 jiana 风女 迦娜 | ap cc heal
41 pulangke 船长 chuanzhang cz gp | ad poke
42 kuqi 飞机 库奇 | ad poke
43 kaerma 扇子妈 卡尔玛 | ap poke cc
44 talike 宝石 宝石骑士 奶爸 | tank cc heal
45 weijia 小法 小法师 维嘉 | ap poke cc
48 telangdeer 巨魔 巨魔之王 | ad tank heal
50 siweiyin 乌鸦 斯维因 | ap heal tank cc
51 kaitelin 女警 nvjing 皮城 皮城女警 | ad poke
53 bulici 机器人 钩子 蒸汽机器人 | tank ap cc
54 mofeite 石头 石头人 shitouren 墨菲特 | tank ap cc dive
55 katelinna 卡特 不祥 katarina | ap dive
56 moteng 梦魇 魔腾 noc | ad cc dive
57 maokai 大树 树人 茂凯 | tank ap poke heal cc dive
58 leikedun 鳄鱼 雷克顿 | ad heal cc dive
59 jiawensishi 皇子 嘉文 德玛西亚皇子 j4 | tank ad cc dive
60 yilisi 蜘蛛 蜘蛛女皇 | ap cc dive
61 aolianna 发条 发条魔灵 | ap poke cc
62 sunwukong 猴子 大圣 悟空 孙悟空 wk | ad cc dive
63 bulande 火男 huonan 火人 布兰德 | ap poke cc
64 liqing 盲僧 瞎子 李青 | ad cc dive
67 weien 薇恩 vn 维恩 韦恩 | ad
68 lanbo 兰博 机械公敌 | ap poke
69 kaxiaopeiya 蛇女 卡西奥佩亚 | ap cc heal
72 sikana 蝎子 水晶先锋 | tank ad cc dive
74 heimodingge 大头 炮台 发明家 | ap poke cc
75 neisesi 狗头 内瑟斯 | tank ad ap heal
76 naideli 豹女 奶大力 | ap poke heal
77 wudier 乌迪尔 兽灵 | tank ap ad heal cc dive
78 bobi 波比 圣锤 | tank ad cc dive
79 gulajiasi 酒桶 桶子 | ap tank cc dive
80 pansen 潘森 潘神 斯巴达 | ad cc dive
81 yizeruier ez 伊泽 探险 黄毛 | ad poke
82 modekaisa 铁男 tienan 金属大师 铁铠 | ap tank cc
83 yuelike 掘墓 约里克 牧魂人 | ad heal
84 akali 阿卡丽 阿卡里 akl | ap dive
85 kainan 凯南 电耗子 | ap cc dive
86 gailun 德玛 盖伦 大宝剑 | ad tank
89 leiouna 日女 曙光 女坦 | tank cc dive
90 maerzaha 蚂蚱 玛尔扎哈 先知 | ap cc
91 tailong 男刀 刀男 泰隆 | ad dive
92 ruiwen 瑞文 锐雯 | ad cc dive
96 kegemo 大嘴 克格莫 | ad ap poke
98 shen 腰子 慎 忍者 | tank cc dive
99 lakesi 光辉 guanghui 拉克丝 光辉女郎 | ap poke cc
101 zelasi 泽拉斯 棺材 远古巫灵 | ap poke cc
102 xiwana 龙女 希瓦娜 | ap ad dive
103 ali 狐狸 huli 阿狸 九尾 | ap cc dive
104 geleifusi 男枪 法外狂徒 | ad
105 feizi 小鱼 小鱼人 鱼人 | ap dive
106 wolibeier 狗熊 熊 雷霆咆哮 | tank ap ad cc heal dive
107 leienjiaer 狮子狗 狮子 跳跳虎 | ad dive heal
110 weilusi 韦鲁斯 维鲁斯 | ad ap poke cc
111 nuotileisi 泰坦 诺提勒斯 | tank cc dive
112 weiketuo 三只手 维克托 维克多 | ap poke cc
113 sezhuangni 猪妹 猪女 | tank cc dive
114 feiaona 剑姬 无双剑姬 | ad heal dive
115 jigesi 炸弹人 吉格斯 | ap poke
117 lulu 璐璐 露露 仙灵女巫 | ap cc
119 delaiwen 德莱文 斧子哥 | ad
120 hekalimu 人马 赫卡里姆 | ad heal cc dive
121 kazike 螳螂 卡兹克 螳螂哥 | ad dive poke
122 delaiesi 诺手 nuoshou 诺克 德莱厄斯 | ad heal cc
126 jiesi 杰斯 杰西 | ad poke
127 lisangzhuo 冰女 丽桑卓 | ap cc dive
131 daianna 皎月 月女 | ap cc dive
133 kuiyin 奎因 鸟姐 鸟人 | ad dive
134 xindela 球女 辛德拉 | ap poke cc
136 aoruiliansuoer 龙王 longwang 索尔 asol | ap poke cc
141 kaiyin 凯隐 红凯 蓝凯 影流 | ad heal dive
142 zuoyi 佐伊 泡泡 | ap poke cc
143 jiela 植物 婕拉 花女 | ap poke cc
145 kasha 卡莎 卡萨 kaisa | ad ap poke dive
147 salefenni 歌姬 萨勒芬妮 萨勒芬尼 | ap poke cc heal
150 naer 纳尔 小纳尔 | tank ad cc dive
154 zhake 扎克 橡皮人 | tank ap heal cc dive
157 yasuo 亚索 风男 快乐风男 剑豪 疾风剑豪 托儿索 压缩 | ad cc dive
161 weikezi 大眼 大眼怪 眼睛 | ap poke cc
163 taliya 岩雀 塔莉垭 | ap poke cc
164 kamier 青钢影 卡蜜尔 卡密尔 | ad cc dive
166 akeshang 阿克尚 | ad
200 beierweisi 卑尔维斯 虚空女皇 鱼妈 | ad dive
201 bulong 布隆 盾男 | tank cc
202 jin 烬 戏命师 瘸子 | ad poke cc
203 qianjue 千珏 羊 灵羊 | ad
221 zeli 泽丽 泽利 | ad
222 jinkesi 金克丝 金克斯 暴走萝莉 萝莉 | ad poke
223 tamu 塔姆 蛤蟆 hm 河流之王 | tank ap heal cc dive
233 beileiya 贝蕾亚 吸血姬 | ad heal cc dive
234 foyege 破败 破败王 佛耶戈 破败之王 | ad heal cc dive
235 saina 塞纳 赛娜 塞娜 | ad poke heal cc
236 luxian 卢锡安 卢西安 圣枪 | ad poke
238 jie 劫 影流之主 | ad poke dive
240 kelie 克烈 骑士 | ad cc dive
245 aike 艾克 时间刺客 | ap dive cc
246 qiyana 琪亚娜 奇亚娜 元素女皇 | ad cc dive
254 wei 蔚 拳女 | ad cc dive
266 yatuokesi 剑魔 jianmo 暗裔剑魔 阿托克斯 | ad heal dive cc
267 namei 娜美 鱼人 鱼女 | ap heal cc
268 azier 沙皇 黄鸡 沙漠皇帝 | ap poke cc
350 youmi 猫咪 猫 悠米 | ap poke heal
360 shamila 萨米拉 莎弥拉 沙弥拉 | ad heal dive
412 chuishi 锤石 典狱长 | tank cc
420 eluoyi 俄洛伊 触手妈 触手 | ad tank heal
421 leikesai 挖掘机 雷克塞 | ad cc dive
427 aiweng 翠神 艾翁 树人 | ap cc
429 kalisita 滑板鞋 卡莉丝塔 卡莉斯塔 | ad
432 bade 巴德 吟游诗人 | ap heal cc
497 luo 洛 鸟人 | ap dive cc heal
498 xia 霞 逆羽 | ad cc
516 aoen 奥恩 羊 山羊 | tank cc dive
517 sailasi 塞拉斯 偷男 | ap heal dive cc
518 nikou 妮蔻 妮寇 | ap poke cc dive
523 efeiliusi 厄斐琉斯 月男 | ad
526 ruier 芮尔 铁女 | tank cc dive
555 paike 派克 水鬼 | ad cc dive
711 weigusi 薇古丝 熬夜波比 | ap poke cc dive
777 yongen 永恩 风男 牙膏 | ad ap cc dive
799 anbeisa 安蓓萨 狼母 铁血狼母 | ad dive cc
800 meier 梅尔 流光镜影 | ap poke cc
804 yunana 芸阿娜 云阿娜 | ad
805 luoke 洛克 灰烬驱魔人 | ap dive
875 seti 腕豪 瑟提 劲夫 | ad tank cc dive
876 liliya 莉莉娅 莉莉亚 小鹿 | ap heal cc
887 gewen 格温 剪刀妹 剪刀 | ap heal dive
888 lienata 烈娜塔 炼金男爵 | ap cc
893 aluola 阿萝拉 兔子 兔女 | ap dive
895 nila 尼菈 尼拉 水鞭 | ad heal cc dive
897 kuisangti 奎桑提 奎桑 kst | tank ad cc dive
901 simode 斯莫德 小火龙 小龙 | ad poke
902 miliou 米利欧 火娃 | ap heal
904 yaheng 亚恒 亚亨 不落魔锋 | ad heal cc dive
910 hui 彗 慧 画家 异画师 | ap poke cc
950 nayafeili 纳亚菲利 狗子 狗群 | ad dive
"""

# GB2312 first-level Chinese characters are ordered by pronunciation.
INITIALS = "abcdefghjklmnopqrstwxyz"
BREAKS = [1601, 1637, 1833, 2078, 2274, 2302, 2433, 2594, 2787, 3106, 3212,
          3472, 3635, 3722, 3730, 3858, 4027, 4086, 4390, 4558, 4684, 4925,
          5249, 5590]
EXTRA_INITIALS = {
    ch: letters[0] for letters in (
        "b蓓镖", "d黛沌踱", "e鳄", "f芙斐", "g钴", "h彗後", "j婕珏皎羁迦鲛叽崛遽",
        "k铠蔻", "l籁璐翎螂菈", "m冥咪蟆", "n黏", "p螃", "q琪", "r芮镕",
        "s娑殇狩鲨", "t螳霆", "w雯薇", "y垭娅芸魇咿", "z蚱镯",
    ) for ch in letters[1:]
}


def initials(text):
    result = []
    for char in text:
        if char in EXTRA_INITIALS:
            result.append(EXTRA_INITIALS[char])
            continue
        code = char.encode("gb2312", "ignore")
        if len(code) == 2:
            idx = (code[0] - 160) * 100 + code[1] - 160
            for i, letter in enumerate(INITIALS):
                if BREAKS[i] <= idx < BREAKS[i + 1]:
                    result.append(letter)
                    break
    return "".join(result) if len(result) == len(re.findall(r"[一-龥]", text)) else ""


def search_terms(*pieces):
    words = []
    for piece in pieces:
        if piece:
            normalized = piece.lower().strip()
            words.extend([normalized, re.sub(r"[^a-z0-9一-龥]", "", normalized),
                          initials(normalized)])
    return " ".join(dict.fromkeys(filter(None, words)))


def clean(text):
    text = html.unescape(text or "")
    text = re.sub(r"GeneratedTip_\w+|@[^@]*@|\{[^}]*\}", "", text)
    text = re.sub(r"<(?:br\s*/?|li|/stats|/passive|/active)>", " ", text, flags=re.I)
    text = re.sub(r"<[^>]+>", "", text)
    return re.sub(r"\s+([。！、，])", r"\1", " ".join(text.split()))


# Condense client-only counters and placeholders into descriptions usable off-game.
CARD_TEXT = {
    1018: "定身或缚地敌方英雄后获得护盾，护盾值随等级和最大生命值提升。",
    1048: "使技能可以暴击，并获得额外暴击几率，受法术强度加成。",
    1154: "任务要求参与击杀 18 次，完成后获得金铲铲。",
    1324: "根据额外护甲和魔法抗性，提高治疗和护盾强度。",
    1331: "获得 15% 治疗和护盾强度。使用至高天诺言传送到友军身边，落地后提供 3 秒护盾。",
    1415: "获得 25% 暴击几率。技能造成伤害时发射飞弹，飞弹数量随暴击几率提升。",
    2009: "获得额外暴击几率和攻击速度，两项均受法术强度加成。",
    2016: "攻击特效造成基于最大法力值的额外魔法伤害，可暴击。",
    2055: "用选定技能反复命中敌方英雄完成任务。任务等级越高，额外飞弹越多。",
    2076: "用选定技能伤害敌方英雄时获得护甲和魔法抗性。",
    2096: "选定技能持续期间提升攻击距离和攻击速度，近战与远程英雄的增益不同。",
    2100: "用选定技能多次命中敌方英雄，完成任务可永久提高该技能的技能急速。",
    2103: "任务要求用技能远距离命中敌方英雄。完成后，远距离命中会召唤流星造成范围魔法伤害。",
    2116: "用选定技能多次命中敌方英雄，完成任务后永久提升该技能的伤害。",
    2132: "获得额外全能吸血，受法术强度加成。",
    2136: "用选定技能命中敌方英雄时建立友谊纽带，按友谊等级暂时提升该技能伤害。",
    3049: "施放技能后，下一次普通攻击对附近敌人造成额外物理伤害，受额外护甲加成。",
    3053: "施放选定技能后获得 300–750 额外生命值，并在技能持续期间减速附近敌人。参与击杀会永久提升此效果。",
    3094: "获得法术强度，受额外生命值加成。",
}

# Alternative names used in the Chinese game community.
CARD_ALIASES = {
    1001: "泰坦 泰坦坚决", 1007: "大力出奇迹", 1015: "死亡之圈",
    1029: "虚幻", 1048: "法爆 技能暴击", 1058: "冲拳 秘术",
    1071: "金瞄准镜", 1079: "双基石 致命节奏 征服者",
    1115: "彩瞄准镜", 1152: "心之钢 心之刚", 1154: "金铲铲 铲子",
    1170: "银瞄准镜", 1205: "物转法 ad转ap", 1206: "法转物 ap转ad",
    12317: "潘多拉的盒子 潘多拉", 1238: "质变彩色", 1318: "金身 沙漏",
    1336: "升级无尽", 1353: "坦克", 2157: "升级死舞",
    3078: "鼓声暴起 低音轰鸣", 3086: "小蜜蜂", 3123: "手镯",
}


def card_description(card):
    if card["id"] in CARD_TEXT:
        return CARD_TEXT[card["id"]]
    text = clean(card.get("description") or card.get("tooltip"))
    return text.replace("【指定技能】技能", "选定技能").replace("技能 为", "技能为").replace("敌人们.", "敌人。")


def item_description(item):
    text = clean(item.get("description"))
    text = re.sub(r"\((?:\d+ )?\(0秒\)\)|\(0秒(?:，最大0层充能)?\)|\(0\)", "", text)
    text = text.replace("0+0x已击杀英雄数", "随已击杀英雄数增加")
    text = text.replace("持续0秒的", "短暂的").replace("，持续0秒", "")
    text = text.replace("降低%韧性", "降低韧性").replace("相当于%目标", "基于目标")
    text = text.replace("获得0%治疗", "提高治疗").replace("自身0 ", "自身 ")
    text = text.replace(" 0%暴击几率 熟能", " 熟能")
    text = re.sub(r"(?<![0-9.])0%?(?![0-9.%])", "", text)
    text = text.replace(" 。", "。").replace("。。", "。")
    return " ".join(text.split())


def read(path):
    return json.loads((SOURCE / path).read_text(encoding="utf8"))


def build():
    metadata = {}
    for line in TRAITS.strip().splitlines():
        keywords, tags = line.split("|")
        key, *names = keywords.split()
        metadata[int(key)] = names, tags.split()

    champions, augments, items = [], [], []
    cards = read("augments.json")["data"]
    card_ids = {a["id"] for a in cards}
    users = defaultdict(list)

    for item in read("items.json")["data"]:
        name = clean(item["name"]).split("500银蛇币")[0].strip()
        name = {7050: "普朗克专属栏位", 226660: "献祭组件"}.get(item["id"], name)
        items.append(dict(id=item["id"], name=name or item.get("name_en") or "特殊物品",
                          desc=item_description(item), cost=item.get("priceTotal") or 0,
                          categories=item.get("categories") or []))
    item_ids = {item["id"] for item in items}

    for hero in read("champions.json")["data"]:
        key = hero["id"]
        names, tags = metadata[key]
        details = read(f"champions/{key}.json")
        choices = []
        for card in details["augments"]:
            pick = card["stats"].get("pickRate")
            if card["id"] in card_ids and pick is not None:
                choices.append((-pick, card["id"]))
                users[card["id"]].append((-pick, key))
        gear = []
        for route in details["builds"]:
            gear.extend(i for r in route["coreItems"] for i in r["itemIds"])
            gear.extend(r["id"] for r in route["situationalItems"])
        champions.append(dict(
            id=key, name=hero["name"], title=hero["title"], alias=hero["alias"],
            roles=hero["roles"], tags=tags,
            search=search_terms(hero["name"], hero["title"], hero["alias"], *hero["aliases"], *names),
            core=list(dict.fromkeys(i for i in gear if i in item_ids)),
            popular=[i for _, i in sorted(choices)[:15]],
            picks=[[i, -p] for p, i in sorted(choices)],
        ))

    for card in cards:
        key = card["id"]
        pick = card["stats"].get("pickRate")
        augments.append(dict(
            id=key, name=card["name"], rarity=card["rarity"],
            desc=card_description(card),
            search=search_terms(card["name"], card.get("name_en"), card.get("name_zh_tw"),
                                *card.get("aliases", []), *CARD_ALIASES.get(key, "").split()),
            pick=pick if pick is not None else -1,
            heroes=[i for _, i in sorted(users[key])[:8]],
        ))
    return dict(champions=champions, augments=augments, items=items)


if __name__ == "__main__":
    catalog = build()
    stats = generate(CACHE, SOURCE, catalog)
    for category, rows in catalog.items():
        for row in rows:
            image = APP / "assets" / "img" / category / f"{row['id']}.webp"
            if not image.is_file():
                raise FileNotFoundError(image)
        print(category, len(rows))
    target = WEB / "src" / "catalog.json"
    (WEB / "src" / "statistics.stats").write_text(json.dumps(stats, ensure_ascii=False, separators=(",", ":"), allow_nan=False)+"\n", encoding="utf8")
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_text(json.dumps(catalog, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n",
                      encoding="utf8")
