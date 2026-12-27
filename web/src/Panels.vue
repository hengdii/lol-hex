<script setup lang="ts">
import { computed } from 'vue'
import SourcePanel from './SourcePanel.vue'
import { bands, families, meta, number, labels } from './evidence'
import {
  owned,
  purchaseDraft,
  shopItems,
  purchaseAllowed,
  togglePurchase,
  applyPurchases,
  band,
  stageStats,
  rankDetail,
  stageCounts,
  related,
  relatedOnly,
  evidenceText,
} from './state'
import {
  X,
  Search,
  Plus,
  Minus,
  Check,
  ArrowRight,
  Coins,
  Copy,
  Download,
  CheckCircle,
  RotateCcw,
} from 'lucide-vue-next'
import {
  art,
  heroes,
  augs,
  gear,
  roles,
  rarity,
  features,
  hero,
  chosen,
  manual,
  draft,
  enemyDraft,
  item,
  plan,
  plans,
  selectedPlan,
  selectedItem,
  slot,
  sheet,
  sheetEl,
  filter,
  query,
  rar,
  displayedHeroes,
  displayedAugs,
  rankHero,
  detail,
  guide,
  newSlot,
  qr,
  url,
  copyURL,
  close,
  selectHero,
  confirmEnemies,
  selectCard,
  applyGuide,
  trap,
  reset,
} from './state'
const title = computed(() => {
  switch (sheet.value) {
    case 'owned':
      return '锁定已购装备'
    case 'source':
      return '样本与推演'
    case 'preference':
      return '选择出装流派'
    case 'hero':
      return '切换英雄'
    case 'rankHero':
      return '按英雄查看'
    case 'enemy':
      return '选择敌方英雄'
    case 'augment':
      return '第' + (slot.value + 1) + '轮海克斯'
    case 'adjust':
      return '调整敌方特征'
    case 'item':
      return '装备详情'
    case 'compare':
      return '对比出装方案'
    case 'info':
      return '关于海克斯工坊'
    case 'share':
      return '分享工坊'
    case 'guide':
      return guide.value.title
    case 'card':
      return '海克斯详情'
    case 'reset':
      return '重置模拟器'
  }
})
const heroDialog = computed(
  () => sheet.value === 'hero' || sheet.value === 'rankHero' || sheet.value === 'enemy',
)
const changedHero = computed(() => rankHero.value && rankHero.value !== hero.value.id)
</script>

<template>
  <Transition name="modal">
    <div v-if="sheet" class="shade" @click.self="close">
      <section
        ref="sheetEl"
        class="dialog"
        :class="{ wide: heroDialog || sheet === 'augment' || sheet === 'owned' }"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialogTitle"
        tabindex="-1"
        @keydown.esc="close"
        @keydown.tab="trap"
      >
        <div class="dialog-head">
          <h2 id="dialogTitle">{{ title }}</h2>
          <button aria-label="关闭" class="icon" @click="close"><X /></button>
        </div>
        <SourcePanel v-if="sheet === 'source' || sheet === 'preference'" />
        <template v-else-if="sheet === 'owned'">
          <div class="config">
            <p class="owned-intro">
              按购买顺序选择最多四件成装或鞋子。三套方案都会保留它们，再安排后续装备。
            </p>
            <div class="owned-slots">
              <button
                v-for="n in 4"
                :key="n"
                :disabled="!purchaseDraft[n - 1]"
                @click="togglePurchase(purchaseDraft[n - 1])"
                :aria-label="purchaseDraft[n - 1] ? '移除' + gear[purchaseDraft[n - 1]].name : '空位' + n"
              >
                <template v-if="purchaseDraft[n - 1]">
                  <img :src="art.items[purchaseDraft[n - 1]]" alt="" />
                  {{ gear[purchaseDraft[n - 1]].name }}
                  <X />
                </template>
                <template v-else>
                  <Plus />
                  第 {{ n }} 件
                </template>
              </button>
            </div>
            <label class="search">
              <Search />
              <input
                type="search"
                autocomplete="off"
                placeholder="搜索装备或简称，如冰杖、金身"
                v-model="query"
              />
            </label>
            <p class="sample-note">当前三套方案的装备排在前面。灰色表示互斥、已满或不适配。</p>
          </div>
          <div class="scroll locker">
            <div class="shop-list">
              <button
                v-for="id in shopItems"
                :key="id"
                :aria-pressed="purchaseDraft.includes(id)"
                :disabled="!purchaseDraft.includes(id) && !purchaseAllowed(id)"
                @click="togglePurchase(id)"
              >
                <img :src="art.items[id]" alt="" />
                <span>{{ gear[id].name }}</span>
                <Check v-if="purchaseDraft.includes(id)" />
              </button>
            </div>
            <div class="nothing" v-if="!shopItems.length">
              没有匹配的成装。
              <button class="sub accent" @click="query = ''">查看全部</button>
            </div>
          </div>
          <div class="bottom">
            <button
              class="muted"
              @click="
                () => {
                  purchaseDraft = []
                  query = ''
                }
              "
            >
              清空已购
            </button>
            <button class="primary" @click="applyPurchases">
              {{ purchaseDraft.length ? '保留 ' + purchaseDraft.length + ' 件' : '不锁定装备' }}
              <Check />
            </button>
          </div>
        </template>
        <template v-else-if="heroDialog">
          <div class="config">
            <div class="lineup" v-if="sheet === 'enemy'">
              <div v-for="(id, i) in enemyDraft" :key="i">
                <button :class="{ current: slot === i }" @click="slot = i">
                  <img v-if="id" :src="art.champions[id]" alt="" />
                  <span v-else class="add"><Plus /></span>
                  <b>{{ id ? heroes[id].name : '添加' }}</b>
                </button>
                <button
                  v-if="id"
                  class="remove"
                  :aria-label="'移除' + heroes[id].name"
                  @click="
                    () => {
                      enemyDraft[i] = 0
                      slot = i
                    }
                  "
                >
                  <X />
                </button>
              </div>
            </div>
            <label class="search">
              <Search />
              <input
                placeholder="英雄名称、别名或拼音"
                v-model="query"
                type="search"
                autocomplete="off"
                autocapitalize="off"
                autocorrect="off"
              />
            </label>
            <div class="chips">
              <button
                v-for="(name, key) in roles"
                :key="key"
                :class="{ active: filter === key }"
                @click="filter = key"
              >
                {{ name }}
              </button>
            </div>
          </div>
          <div class="scroll">
            <button v-if="sheet === 'rankHero'" class="all-heroes" @click="selectHero(0)">
              全部英雄
              <Check v-if="!rankHero" />
            </button>
            <div class="characters">
              <button
                v-for="c in displayedHeroes"
                :key="c.id"
                :class="{
                  current:
                    sheet === 'enemy'
                      ? enemyDraft.includes(c.id)
                      : c.id === (sheet === 'rankHero' ? rankHero : hero.id),
                }"
                @click="selectHero(c.id)"
              >
                <img :src="art.champions[c.id]" alt="" loading="lazy" />
                {{ c.name }}
              </button>
            </div>
            <div v-if="!displayedHeroes.length" class="nothing">没有匹配的英雄</div>
          </div>
          <div class="bottom" v-if="sheet === 'enemy'">
            <button
              class="muted"
              @click="
                () => {
                  enemyDraft = [0, 0, 0, 0, 0]
                  slot = 0
                }
              "
            >
              清空阵容
            </button>
            <button class="primary" @click="confirmEnemies">
              完成选择
              <Check />
            </button>
          </div>
          <div class="hint" v-if="sheet === 'hero'">换英雄会清空符文和已购装备，保留敌方阵容。</div>
        </template>
        <template v-else-if="sheet === 'augment'">
          <div class="config">
            <label class="search">
              <Search />
              <input
                type="search"
                v-model="query"
                autocomplete="off"
                placeholder="搜索符文名称、简称或效果"
              />
            </label>
            <div class="chips">
              <button
                v-for="(r, i) in ['全部', ...rarity]"
                :key="r"
                :class="{ active: i - 1 === rar }"
                @click="rar = i - 1"
              >
                {{ r }}
              </button>
            </div>
            <div class="stage-meta">
              <span>{{ bands[band] }} · 按本轮样本数排序</span>
              <button
                v-if="related.size"
                class="accent"
                :aria-pressed="relatedOnly"
                @click="relatedOnly = !relatedOnly"
              >
                {{ relatedOnly ? '查看全部' : '只看能配成组合的 ' + related.size + ' 张' }}
              </button>
            </div>
          </div>
          <div class="scroll aug-list">
            <button
              v-for="a in displayedAugs"
              :key="a.id"
              class="pick-row"
              :class="{ selected: chosen[slot] === a.id }"
              :disabled="chosen.includes(a.id) && chosen[slot] !== a.id"
              @click="selectCard(a.id)"
            >
              <img :class="'r' + a.rarity" :src="art.augments[a.id]" alt="" loading="lazy" />
              <div>
                <strong>{{ a.name }}</strong>
                <small v-if="chosen.includes(a.id)">第{{ chosen.indexOf(a.id) + 1 }}轮已选</small>
                <small class="observed" v-else-if="related.has(a.id)">
                  可组成{{ related.get(a.id) === 2 ? '双' : '三' }}符文
                </small>
                <p>{{ a.desc }}</p>
                <div class="stage-count">
                  <template v-if="stageCounts.has(a.id)">
                    第{{ slot + 1 }}轮 · {{ number(stageCounts.get(a.id) || 0) }} 次 · 来源评级
                    {{ stageStats.get(a.id)?.tier }}
                  </template>
                  <template v-else>未收录本轮记录</template>
                </div>
              </div>
              <Check v-if="chosen.includes(a.id)" />
              <Plus v-else />
            </button>
            <div v-if="!displayedAugs.length" class="nothing">没有匹配的符文</div>
          </div>
        </template>
        <template v-else-if="sheet === 'adjust'">
          <div class="scroll">
            <p>直接填写人数，同一英雄可以有多种特征。手动设置会覆盖头像推算的人数，重新选敌人后恢复自动。</p>
            <div v-for="(label, key) in features" :key="key" class="step">
              <b>{{ label }}{{ key === 'ap' ? '（AP）' : key === 'ad' ? '（AD）' : '' }}</b>
              <button
                class="icon"
                :disabled="draft[key] === 0"
                :aria-label="'减少' + label"
                @click="draft[key]--"
              >
                <Minus />
              </button>
              <strong>{{ draft[key] }}</strong>
              <button
                class="icon"
                :disabled="draft[key] === 5"
                :aria-label="'增加' + label"
                @click="draft[key]++"
              >
                <Plus />
              </button>
            </div>
          </div>
          <div class="bottom">
            <button
              class="muted"
              @click="
                () => {
                  manual = null
                  close()
                }
              "
            >
              <RotateCcw />
              恢复自动
            </button>
            <button
              class="primary"
              @click="
                () => {
                  manual = { ...draft }
                  close()
                }
              "
            >
              应用特征
              <Check />
            </button>
          </div>
        </template>
        <template v-else-if="sheet === 'compare'">
          <div class="scroll comparisons">
            <p>金框标出这套方案独有的装备。点选方案查看逐件理由。</p>
            <button
              v-for="(p, i) in plans"
              :key="i"
              class="compare"
              :class="{ comparing: i === selectedPlan }"
              @click="
                () => {
                  selectedPlan = i
                  close()
                }
              "
            >
              <div class="mix">
                <strong>{{ p.name }}</strong>
                <span class="price">
                  <Coins />
                  {{ p.items.reduce((sum, id) => sum + gear[id].cost, 0).toLocaleString('en-US') }}
                </span>
                <CheckCircle v-if="i === selectedPlan" />
                <ArrowRight v-else />
              </div>
              <p>{{ p.subtitle }}</p>
              <div class="compare-line">
                {{ families[p.reference.profile.kind] }} · {{ p.exact ? '三件顺序' : '参考顺序' }}
                {{ number(p.reference.order.n) }} 次
              </div>
              <div class="small-gear">
                <div
                  v-for="id in p.items"
                  :key="id"
                  :class="{ exclusive: plans.filter((t) => t.items.includes(id)).length === 1 }"
                >
                  <img :src="art.items[id]" alt="" />
                  {{ gear[id].name }}
                </div>
              </div>
            </button>
          </div>
        </template>
        <template v-else-if="sheet === 'item'">
          <div class="scroll">
            <div class="media">
              <img :src="art.items[item.id]" alt="" />
              <div>
                <h2>{{ item.name }}</h2>
                <span class="price">
                  <Coins />
                  {{ item.cost }}
                </span>
              </div>
            </div>
            <div class="item-origin" :class="{ unseen: !plan.evidence[selectedItem].n }">
              <strong>
                {{
                  selectedItem < owned.length && !plan.evidence[selectedItem].n
                    ? '已购输入'
                    : labels[plan.evidence[selectedItem].origin]
                }}
                · {{ bands[band] }}
              </strong>
              <p>{{ evidenceText }}</p>
            </div>
            <h3>
              第 {{ selectedItem + 1 }} 件 · {{ selectedItem < owned.length ? '已购锁定' : '规则推演' }}
            </h3>
            <p v-if="plan.evidence[selectedItem].rule" class="item-rule">
              {{ plan.evidence[selectedItem].rule }}。
            </p>
            <p>{{ plan.reasons[selectedItem] }}</p>
            <h3 v-if="item.desc">装备属性</h3>
            <p>{{ item.desc }}</p>
            <div class="small-gear">
              <button
                v-for="(id, i) in plan.items"
                :key="id"
                @click="selectedItem = i"
                :class="{ current: selectedItem === i }"
                :aria-label="gear[id].name"
              >
                <img :src="art.items[id]" alt="" />
              </button>
            </div>
          </div>
        </template>
        <template v-else-if="sheet === 'card'">
          <div class="scroll">
            <div class="media">
              <img :class="'r' + augs[detail].rarity" :src="art.augments[detail]" alt="" />
              <div>
                <h2>{{ augs[detail].name }}</h2>
                <em>{{ rarity[augs[detail].rarity] }}海克斯</em>
              </div>
            </div>
            <p>{{ augs[detail].desc }}</p>
            <h3>{{ rankHero ? heroes[rankHero].name : hero.name }} · {{ bands[band] }}分轮样本</h3>
            <div class="rank-detail">
              <div v-for="(r, i) in rankDetail" :key="i">
                <span>第{{ i + 1 }}轮</span>
                <b>{{ r?.[2] || '—' }}</b>
                <span>{{ r ? number(r[1]) + ' 次' : '未收录' }}</span>
              </div>
            </div>
            <p class="sample-note">
              {{ meta.demo ? '演示数据' : 'ARAMKit' }} 的评级与出现次数。各轮独立统计，未限定之前选过的符文。
            </p>
            <h3>常用英雄</h3>
            <div class="user-list">
              <div v-for="id in augs[detail].heroes" :key="id">
                <img :src="art.champions[id]" alt="" />
                {{ heroes[id].name }}
              </div>
            </div>
            <h3>加入{{ rankHero ? heroes[rankHero].name : hero.name }}的模拟方案</h3>
            <p v-if="changedHero">将切换英雄并保留其余轮次的符文，清空原英雄的已购装备。</p>
            <p v-if="chosen.includes(detail)">当前方案已选择该符文。</p>
            <div class="choose-round" v-else>
              <button
                v-for="(id, i) in chosen"
                :key="i"
                @click="newSlot = i"
                :class="{ active: newSlot === i }"
              >
                第{{ i + 1 }}轮
                <small>{{ id ? augs[id].name : '空位' }}</small>
              </button>
            </div>
          </div>
          <div class="bottom">
            <button
              class="primary fill"
              :disabled="newSlot < 0 || chosen.includes(detail)"
              @click="selectCard(detail)"
            >
              {{
                chosen.includes(detail)
                  ? '已在当前方案中'
                  : newSlot < 0
                    ? '请选择替换轮次'
                    : chosen[newSlot]
                      ? '替换符文并模拟'
                      : '加入模拟器'
              }}
              <ArrowRight />
            </button>
          </div>
        </template>
        <template v-else-if="sheet === 'guide'">
          <div class="scroll">
            <div class="media">
              <img :src="art.champions[guide.hero]" alt="" />
              <div>
                <h2>{{ heroes[guide.hero].name }}</h2>
                <em>{{ guide.tags.join(' · ') }}</em>
              </div>
            </div>
            <p>{{ guide.description }}</p>
            <p v-if="owned.length" class="item-rule">带入玩法会清空已购装备并重新搭配。</p>
            <h3>符文搭配</h3>
            <div class="guide-cards">
              <div v-for="id in guide.augments" :key="id">
                <img :class="'r' + augs[id].rarity" :src="art.augments[id]" alt="" />
                {{ augs[id].name }}
              </div>
            </div>
            <h3>示例出装</h3>
            <div class="small-gear">
              <div v-for="id in guide.items" :key="id">
                <img :src="art.items[id]" alt="" />
                {{ gear[id].name }}
              </div>
            </div>
            <h3>实战要点</h3>
            <ul>
              <li v-for="tip in guide.tips" :key="tip">{{ tip }}</li>
            </ul>
          </div>
          <div class="bottom">
            <button class="primary fill" @click="applyGuide">
              带入英雄和符文，按阵容模拟
              <ArrowRight />
            </button>
          </div>
        </template>
        <template v-else-if="sheet === 'reset'">
          <div class="scroll">
            <p>清空四轮符文、已购装备和敌方阵容，保留当前英雄。也可以重新载入布兰德示例。</p>
            <div class="choices">
              <button class="muted" @click="reset(true)">载入示例</button>
              <button class="primary" @click="reset(false)">清空重选</button>
            </div>
          </div>
        </template>
        <template v-else-if="sheet === 'share'">
          <div class="scroll share-panel">
            <template v-if="url">
              <h3>同一 Wi-Fi 下扫码打开</h3>
              <img v-if="qr" :src="qr" alt="手机访问二维码" class="qr" />
              <div class="link">
                <input :value="url" readonly @click="($event.target as HTMLInputElement).select()" />
                <button class="icon" aria-label="复制链接" @click="copyURL"><Copy /></button>
              </div>
              <p>请让 Mac 保持唤醒，预览服务保持运行。分享的是工坊首页，不包含你的选择。</p>
              <a href="/hex-workshop.html" download="hex-workshop.html" class="primary fill">
                <Download />
                下载离线版
              </a>
            </template>
            <template v-else>
              <h3>发送离线网页</h3>
              <p>直接发送原始的 hex-workshop.html 文件，用浏览器打开即可。文件不包含你当前的模拟方案。</p>
            </template>
            <p class="fine">
              异地朋友可以接收 HTML
              文件。部分手机的文件预览和聊天应用无法运行交互，建议在电脑浏览器打开，或在同一网络扫码。
            </p>
          </div>
        </template>
        <template v-else>
          <div class="scroll about-text">
            <h3>海克斯大乱斗 · 工坊 v1.2</h3>
            <p v-if="meta.demo">演示版的所有样本数均为虚构数据，请勿用它们评估真实表现。</p>
            <p v-else>
              本地快照来自 HEX PICK 4.2.0。ARAMKit
              {{ meta.kitDate }} 提供分段出装、单轮和双符文统计。三符文与常规排行来自标准包
              {{ meta.standardVersion }}，全英雄选取率标注腾讯国服，日期 {{ meta.rankDate }}。英雄原画来自
              Riot Data Dragon。版本更新需重新打包。
            </p>
            <h3>如何理解推荐</h3>
            <p>
              蓝绿色为样本记录，金色为规则推演。模拟器参考各分段的三件顺序、鞋子和后续单件，结合符文效果与阵容标签安排六件装备。鞋子的购买时间、后续单件的顺序和调整理由均由规则给出。
            </p>
            <p>
              双、三符文记录独立于装备表，未记录先后。四轮只能核对其中的子组合。缺少记录不代表不可用。已购装备由你手动锁定，会优先参考相同开头的记录。蓝色为手动输入。页面没有按符文与敌方阵容联合计算的装备胜率。图鉴为手写示例。
            </p>
            <h3>本地计算与隐私</h3>
            <p>
              不连接游戏，不读屏、不登录、不上传选择。加载后可断网操作，刷新会清空本次修改。局域网服务只发送页面，不记录访问日志。
            </p>
            <p class="fine">
              海克斯工坊 is not endorsed by Riot Games and does not reflect the views or opinions of Riot
              Games or anyone officially involved in producing or managing Riot Games properties. Riot Games
              and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
            </p>
          </div>
        </template>
      </section>
    </div>
  </Transition>
</template>
