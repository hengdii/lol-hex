<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowRight,
  Check,
  ChevronRight,
  CircleHelp,
  ChartNoAxesColumn,
  Sparkles,
  Plus,
} from 'lucide-vue-next'
import {
  owned,
  art,
  gear,
  hero,
  augs,
  chosen,
  matches,
  samples,
  band,
  family,
  styles,
  stats,
  sheet,
  slot,
  plan,
  planWithout,
  setFamily,
  fillEmpty,
} from './state'
import {
  bands,
  families,
  number,
  records,
  modifierText,
  meta,
  same,
  type Family,
  type Match,
} from './evidence'
const tab = ref(slot.value)
const data = computed(() => plan.value.reference)
const account = computed(() => records(hero.value.id))
const allCombos = ref(false)
const visible = computed(() => {
  if (allCombos.value || !chosen.value.some(Boolean)) return samples.value
  return samples.value.filter(
    (m) => m.missing.length === 0 || (chosen.value.includes(0) && m.missing.length === 1),
  )
})
const label = (m: Match) => (m.band === 'standard' ? '三符文 · 标准包' : '双符文 · ' + bands[m.band])
const heroFamily = (k: Family) => stats.value.profiles.find((p) => p.kind === k)!
const exclude = ref(0)
const compare = computed(() => planWithout(exclude.value))
const changed = computed(() => plan.value.items.filter((id) => !compare.value.items.includes(id)))
const removed = computed(() => compare.value.items.filter((id) => !plan.value.items.includes(id)))
const reordered = computed(() => !changed.value.length && !same(plan.value.items, compare.value.items))
const comparisonName = computed(() =>
  exclude.value
    ? '第 ' + exclude.value + ' 轮「' + augs[chosen.value[exclude.value - 1]].name + '」'
    : '敌方阵容',
)
const options = computed(() =>
  stats.value.profiles.filter((p) => p.kind === data.value.profile.kind && p !== data.value.profile),
)
const observed = computed(() => plan.value.items.map((id, i) => ({ id, ...plan.value.evidence[i] })))
const evidenceName = (id: number) => gear[id]?.name || '无鞋记录'
const showMatches = computed(() =>
  chosen.value.every(Boolean)
    ? '未提供四符文整组统计，以下只核对其中的双、三符文。'
    : '组合不含先后次序，也未关联装备与敌方阵容。',
)
</script>
<template>
  <div class="scroll family-view" v-if="sheet === 'preference'">
    <p>
      {{ hero.name }} ·
      {{ bands[band] }}。每个流派预览一条较常见的三件顺序。选定后，三套方案都在该流派内搭配。
    </p>
    <button class="family-row" :class="{ pinned: family === 'auto' }" @click="setFamily('auto')">
      <div>
        <strong>
          <Sparkles />
          自动匹配流派
        </strong>
        <small>综合英雄样本、已选符文和敌方特征</small>
      </div>
      <Check v-if="family === 'auto'" />
      <ChevronRight v-else />
    </button>
    <button
      class="family-row"
      v-for="[key, n] in styles"
      :key="key"
      :class="{ pinned: family === key }"
      @click="setFamily(key)"
    >
      <div>
        <strong>{{ families[key] }}流</strong>
        <small>流派样本 {{ number(n) }} 次</small>
      </div>
      <div class="family-items">
        <img
          v-for="id in heroFamily(key).orders[0].ids"
          :key="id"
          :src="art.items[id]"
          :alt="gear[id].name"
        />
      </div>
      <Check v-if="family === key" />
      <ChevronRight v-else />
    </button>
    <p class="fine">
      {{
        meta.demo ? '流派样本为演示数据。' : '流派为 ARAMKit 的出装分类。'
      }}样本数不代表当前符文和阵容下的场次。
    </p>
  </div>
  <template v-else>
    <div class="evidence-nav">
      <button
        v-for="(label, i) in ['装备样本', '符文样本', '规则推演']"
        :key="i"
        :aria-pressed="tab === i"
        @click="tab = i"
      >
        {{ label }}
      </button>
    </div>
    <div class="scroll reference-panel" :key="tab">
      <p v-if="meta.demo" class="demo-note">演示版使用虚构数据</p>
      <div class="source-kicker">
        <img :src="art.champions[hero.id]" alt="" />
        {{ hero.name }}
        <i />
        {{ bands[band] }}
        <i />
        {{ tab === 1 ? '符文记录' : plan.name }}
      </div>
      <template v-if="tab === 0">
        <div class="fact">
          <strong>
            <ChartNoAxesColumn />
            {{ families[data.profile.kind] }}流 · {{ plan.exact ? '核心顺序已收录' : '调整前的参考顺序' }}
          </strong>
          <div class="core-group">
            <div v-for="(id, i) in data.order.ids" :key="id">
              <img :src="art.items[id]" alt="" />
              {{ gear[id].name }}
              <ArrowRight v-if="i < 2" />
            </div>
          </div>
          <div class="sample-total">
            <div>
              相同三件套
              <b>{{ number(data.profile.n) }} 次</b>
            </div>
            <div>
              其中该顺序
              <b>{{ number(data.order.n) }} 次</b>
            </div>
          </div>
        </div>
        <p class="explanation">
          只统计三件核心装，鞋子不占顺序。样本未按你的符文和对手筛选，不能代表整套六件装的场次。
        </p>
        <div v-if="!plan.exact" class="annotation">{{ plan.exceptions[0] }}</div>
        <h3>同三件套的购买顺序</h3>
        <div
          v-for="order in data.profile.orders"
          :key="order.ids.join(',')"
          class="purchase-row"
          :class="{ emphasis: order === data.order }"
        >
          <div class="family-items">
            <img v-for="id in order.ids" :key="id" :src="art.items[id]" :alt="gear[id].name" />
          </div>
          <span v-if="order === data.order">本套参考</span>
          <b>{{ number(order.n) }} 次</b>
        </div>
        <template v-if="data.order.start.length">
          <h3>对应出门装</h3>
          <div v-for="([ids, n], i) in data.order.start.slice(0, 3)" :key="i" class="purchase-row start-row">
            <div>
              <img v-for="(id, j) in ids" :key="j" :src="art.items[id]" alt="" />
              <small>{{ ids.map((id) => gear[id].name).join('、') }}</small>
            </div>
            <b>{{ number(n) }} 次</b>
          </div>
        </template>
        <template v-for="(rows, field) in { boots: data.order.boots, later: data.order.later }" :key="field">
          <h3>{{ field === 'boots' ? '对应鞋子记录' : '对应后续单件' }}</h3>
          <div v-for="[id, n] in rows.slice(0, 5)" :key="id" class="purchase-row">
            <img v-if="id" :src="art.items[id]" alt="" />
            <CircleHelp v-else />
            <strong>{{ evidenceName(id) }}</strong>
            <span v-if="plan.items.includes(id)">方案内</span>
            <b>{{ number(n) }} 次</b>
          </div>
          <p v-if="!rows.length" class="explanation">没有收录记录。</p>
        </template>
        <details class="other-cores" v-if="options.length">
          <summary>同流派的其他三件套（{{ options.length }}）</summary>
          <p class="explanation">按三件套样本数排序。每组预览最常见的顺序，右侧是该顺序的记录数。</p>
          <div v-for="p in options" :key="p.orders[0].ids.join('-')" class="purchase-row start-row">
            <div>
              <img v-for="id in p.orders[0].ids" :key="id" :src="art.items[id]" alt="" />
              <small>{{ p.orders[0].ids.map((id) => gear[id].name).join(' → ') }}</small>
            </div>
            <b>{{ number(p.orders[0].n) }} 次</b>
          </div>
        </details>
        <p class="fine">
          {{ meta.demo ? '演示数据' : 'ARAMKit · ' + meta.kitDate }} ·
          过滤后的流派统计。出门装展示前三组，鞋子和后续单件各展示前五项。同一局可有多件后续装备，次数不能相加。未收录不代表从未出现。
        </p>
      </template>
      <template v-else-if="tab === 1">
        <p class="explanation">{{ showMatches }}</p>
        <template v-if="plan.links.length">
          <h3>单轮样本</h3>
          <div v-for="link in plan.links" :key="link.card.id" class="purchase-row">
            <img :class="'r' + link.card.rarity" :src="art.augments[link.card.id]" alt="" />
            <strong>第 {{ link.card.round }} 轮 · {{ link.card.name }}</strong>
            <b>{{ link.stageN ? number(link.stageN) + ' 次' : '未收录' }}</b>
          </div>
        </template>
        <h3 class="combo-title">
          组合记录
          <button v-if="chosen.some(Boolean)" class="sub accent" @click="allCombos = !allCombos">
            {{ allCombos ? '只看相关' : '查看全部' }}
          </button>
        </h3>
        <p v-if="chosen.some(Boolean) && !matches.length" class="explanation">
          {{
            chosen.filter(Boolean).length === 1
              ? '还没选到两张，可查看下方搭配。'
              : '已选符文之间暂无匹配记录，仍可按机制推演。'
          }}
        </p>
        <div v-for="m in visible" :key="m.ids.join('-')" class="combination">
          <div class="pair-label">
            {{ label(m) }}
            <b>{{ number(m.n) }} 次</b>
          </div>
          <div class="pair-cards">
            <span v-for="id in m.ids" :key="id" :class="{ got: chosen.includes(id) }">
              <img :src="art.augments[id]" alt="" />
              {{ augs[id].name }}
              <Check v-if="chosen.includes(id)" />
            </span>
          </div>
          <button
            v-if="m.missing.length === 1 && chosen.includes(0)"
            class="add-related"
            @click="fillEmpty(m.missing[0])"
          >
            <Plus />
            第 {{ chosen.indexOf(0) + 1 }} 轮填入{{ augs[m.missing[0]].name }}
          </button>
        </div>
        <p v-if="meta.demo" class="fine">演示版使用虚构的组合与样本数。</p>
        <p v-else class="fine">
          单轮与双符文来自 ARAMKit {{ meta.kitDate }} 的{{ bands[band] }}样本。三符文来自标准包
          {{ meta.standardVersion }}，没有分段信息。两类样本不能相加。此处仅表示曾一起出现，不用于预测胜率。
        </p>
      </template>
      <template v-else>
        <div class="annotation">
          {{
            owned.length ? '保留你锁定的前 ' + owned.length + ' 件。' : ''
          }}参考路线的选择和剩余格子的安排均由本机规则推演。没有同时限定符文、出装和敌方阵容的对局统计。
        </div>
        <h3>对照推演</h3>
        <div class="impact-toggle">
          <button :aria-pressed="exclude === 0" @click="exclude = 0">阵容</button>
          <button
            v-for="l in plan.links"
            :key="l.card.id"
            :aria-pressed="exclude === l.card.round"
            @click="exclude = l.card.round"
          >
            第{{ l.card.round }}轮
          </button>
        </div>
        <div class="impact-caption">{{ comparisonName }}改变了什么</div>
        <div class="delta" v-if="changed.length">
          <div>
            <span>{{ exclude ? '去掉这张符文' : '不计对手' }}</span>
            <div v-for="id in removed" :key="id">
              <img :src="art.items[id]" alt="" />
              {{ gear[id].name }}
            </div>
          </div>
          <ArrowRight />
          <div>
            <span>当前方案</span>
            <div v-for="id in changed" :key="id">
              <img :src="art.items[id]" alt="" />
              {{ gear[id].name }}
            </div>
          </div>
        </div>
        <div v-else-if="reordered" class="impact-order">
          <p class="explanation">装备相同，购买顺序有调整。</p>
          <div v-for="(row, i) in [compare.items, plan.items]" :key="i">
            <small>{{ i ? '当前' : '去掉后' }}</small>
            <img v-for="id in row" :key="id" :src="art.items[id]" :alt="gear[id].name" />
          </div>
        </div>
        <p v-else class="explanation impact-none">移除{{ comparisonName }}后，六件装备和购买顺序均未改变。</p>
        <p class="explanation">
          {{ owned.length ? '保留已购装备。' : '' }}只移除{{
            exclude ? '这张符文，其他轮次和对手保持不变' : '敌方阵容，保留已选符文'
          }}。对照的是同一分段和方案位置，自动流派可能随之改变。
        </p>
        <h3>四轮符文的取舍</h3>
        <p v-if="!plan.links.length" class="explanation">当前没有选择符文，先按常见出装和对手特征推演。</p>
        <div v-for="link in plan.links" :key="link.card.id" class="logic-row">
          <img :src="art.augments[link.card.id]" :class="'r' + link.card.rarity" alt="" />
          <div>
            <strong>第 {{ link.card.round }} 轮 · {{ link.card.name }}</strong>
            <p>{{ link.text }}。</p>
            <small v-if="link.matched && link.targets.length" class="observed">
              包含在已匹配组合中，仅小幅提高关联装备的优先级
            </small>
            <div v-for="id in link.targets" :key="id" class="fit" :class="{ got: plan.items.includes(id) }">
              {{ plan.items.includes(id) ? '已采用' : '未采用' }} · {{ gear[id].name }}
            </div>
          </div>
        </div>
        <p
          v-if="plan.links.some((l) => l.targets.some((id) => !plan.items.includes(id)))"
          class="explanation"
        >
          未采用的关联装是备选。格子不足、装备冲突或与当前英雄不适配时，会优先保留核心装备、任务和更紧急的应对。
        </p>
        <div class="annotation" v-for="message in plan.exceptions" :key="message">{{ message }}</div>
        <h3>逐件选择</h3>
        <div v-for="(info, i) in observed" :key="info.id" class="logic-row">
          <img :src="art.items[info.id]" alt="" />
          <div>
            <strong>{{ i + 1 }} · {{ gear[info.id].name }}</strong>
            <p>{{ info.rule ? info.rule + '。' : plan.reasons[i] }}</p>
          </div>
        </div>
        <template v-if="account.modifiers.length">
          <h3>模式平衡数据</h3>
          <div class="modifiers">
            <span v-for="m in account.modifiers" :key="m.key">{{ modifierText(m) }}</span>
          </div>
          <p class="explanation">ARAMKit 记录的模式修正，仅作背景参考。这里没有计算伤害或胜率。</p>
        </template>
        <p class="fine">
          符文样本只给相关机制提供少量参考权重。阵容人数来自手动输入或英雄标签，敌方实际装备与抗性未知。
        </p>
      </template>
    </div>
  </template>
</template>
