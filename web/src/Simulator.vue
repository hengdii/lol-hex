<script setup lang="ts">
import { computed } from 'vue'
import {
  LockKeyhole,
  Columns2,
  ChevronDown,
  ChartNoAxesColumn,
  Network,
  ArrowLeftRight,
  ChevronRight,
  Coins,
  Flame,
  Gem,
  Lightbulb,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Swords,
  UsersRound,
  X,
  Snowflake,
  Crosshair,
  Shield,
  Zap,
  Target,
  Sparkles,
} from 'lucide-vue-next'
import {
  owned,
  budget,
  art,
  heroes,
  augs,
  gear,
  roles,
  hero,
  demo,
  chosen,
  enemies,
  features,
  manual,
  threats,
  plan,
  plans,
  selectedPlan,
  selectedItem,
  item,
  price,
  show,
  band,
  family,
  comboLabel,
} from './state'
import { bands, families, number } from './evidence'
const evidenceLabel = (i: number) => {
  if (i < owned.value.length) return '已购'
  const p = plan.value
  const ref = p.reference.order.ids.indexOf(p.items[i])
  if (ref !== -1 && p.exact) return '核心 ' + (ref + 1)
  return '推演'
}
const activeTags = computed(() => Object.entries(threats.value).filter(([, n]) => n > 0))
function selectGear(i: number) {
  selectedItem.value = i
  if (window.matchMedia('(max-width: 800px)').matches) show('item')
}
function planIcon(name: string, i: number) {
  if (/冰|减速/.test(name)) return Snowflake
  if (/灼烧|烈焰/.test(name)) return Flame
  if (/肉|生存|自保|反手|抗|盾/.test(name)) return Shield
  if (/爆发|收割|穿/.test(name)) return Crosshair
  return [Zap, Target, Sparkles][i]
}
</script>
<template>
  <section class="hero">
    <img
      :src="art.splash[hero.id]"
      alt=""
      :style="{ objectPosition: hero.id === 63 ? 'center 23%' : 'center 29%' }"
    />
    <div class="hero-copy">
      <div class="eyebrow">
        {{ hero.title }}
        <i />
        <span v-if="demo" class="sample">示例</span>
      </div>
      <h1>
        {{ hero.name }}
        <span>{{ roles[hero.roles[0]] }}</span>
      </h1>
      <button class="primary switch" @click="show('hero')">
        <ArrowLeftRight />
        切换英雄
      </button>
    </div>
    <div class="band-switch" role="group" aria-label="统计分段">
      <button v-for="(label, id) in bands" :key="id" :aria-pressed="band === id" @click="band = id">
        {{ label }}
      </button>
    </div>
    <button class="reset" @click="show('reset')">
      <RotateCcw />
      重置
    </button>
  </section>
  <div class="dashboard">
    <div class="inputs">
      <section class="box augments">
        <div class="heading">
          <h2>
            <Gem />
            海克斯符文
          </h2>
          <span class="count">{{ chosen.filter(Boolean).length }} / 4</span>
          <button class="sub" @click="chosen = [0, 0, 0, 0]" :disabled="!chosen.some(Boolean)">清空</button>
        </div>
        <div class="slots">
          <div v-for="(id, i) in chosen" :key="i" :class="['slot', id ? 'r' + augs[id].rarity : 'empty']">
            <button
              class="slot-pick"
              @click="show('augment', i)"
              :aria-label="'第' + (i + 1) + '轮 · ' + (id ? augs[id].name : '选择符文')"
            >
              <small>第{{ ['一', '二', '三', '四'][i] }}轮</small>
              <img v-if="id" :src="art.augments[id]" alt="" />
              <div class="add" v-else><Plus /></div>
              <b>{{ id ? augs[id].name : '添加符文' }}</b>
            </button>
            <button v-if="id" class="remove" :aria-label="'移除' + augs[id].name" @click="chosen[i] = 0">
              <X />
            </button>
          </div>
        </div>
        <button class="combo-line" @click="show('source', 1)">
          <Network />
          符文样本
          <span>{{ comboLabel }}</span>
          <ChevronRight />
        </button>
      </section>
      <section class="box opponents">
        <div class="heading">
          <h2>
            <UsersRound />
            敌方阵容
          </h2>
          <span class="sample" v-if="manual">手动</span>
          <button class="sub accent" @click="show('adjust')">
            <SlidersHorizontal />
            调整特征
          </button>
        </div>
        <div class="lineup">
          <button
            v-for="(id, i) in enemies"
            :key="i"
            @click="show('enemy', i)"
            :aria-label="'敌方英雄' + (i + 1) + ' ' + (id ? heroes[id].name : '添加')"
          >
            <img v-if="id" :src="art.champions[id]" alt="" />
            <span v-else class="add"><Plus /></span>
            <b>{{ id ? heroes[id].name : '添加' }}</b>
          </button>
        </div>
        <button class="threats" @click="show('adjust')">
          <span v-for="[tag, n] in activeTags" :key="tag" :class="tag">
            {{ features[tag] }}
            <b>{{ n }}</b>
          </span>
          <small v-if="!activeTags.length">也可以直接填写坦克、法伤、长手等人数</small>
        </button>
      </section>
    </div>
    <section class="box plans" aria-label="出装方案">
      <div class="heading">
        <h2>
          <Swords />
          出装方案
        </h2>
        <button class="select-style" @click="show('preference')">
          {{ family === 'auto' ? '自动流派' : families[family] + '流' }}
          <ChevronDown />
        </button>
        <div class="plan-actions">
          <button class="sub accent" @click="show('compare')">
            <Columns2 />
            对比
          </button>
          <div class="price">
            <Coins />
            {{ price.toLocaleString('en-US') }}
          </div>
        </div>
      </div>
      <div class="modes" aria-label="选择出装方案">
        <button
          v-for="(p, i) in plans"
          :key="i"
          @click="selectedPlan = i"
          :aria-pressed="selectedPlan === i"
          :class="{ active: selectedPlan === i }"
        >
          <component :is="planIcon(p.name, i)" />
          {{ p.name }}
        </button>
      </div>
      <div class="purchase" aria-label="装备购买顺序">
        <div v-for="(id, i) in plan.items" :key="i">
          <button
            @click="selectGear(i)"
            :class="{ picked: selectedItem === i }"
            :aria-pressed="selectedItem === i"
            :aria-label="'第' + (i + 1) + '件 ' + gear[id].name"
          >
            <img :src="art.items[id]" alt="" />
            <span>{{ gear[id].name }}</span>
            <small
              :class="i < owned.length ? 'locked' : evidenceLabel(i) === '推演' ? 'derived' : 'observed'"
            >
              {{ evidenceLabel(i) }}
            </small>
          </button>
          <ChevronRight v-if="i < 5" />
        </div>
      </div>
      <div class="source-actions">
        <button class="history-line" aria-label="查看装备统计依据" @click="show('source', 0)">
          <ChartNoAxesColumn />
          <strong>{{ families[plan.reference.profile.kind] }}流</strong>
          <span>{{ plan.exact ? '三件顺序' : '原路线参考' }} · {{ number(plan.reference.order.n) }} 次</span>
          <b>
            <span>统计依据</span>
            <ChevronRight />
          </b>
        </button>
        <button class="owned-btn" :class="{ active: owned.length }" @click="show('owned')">
          <LockKeyhole />
          {{ owned.length ? '已购 ' + owned.length + ' 件' : '锁定已购' }}
        </button>
      </div>
      <button
        class="upcoming"
        v-if="owned.length"
        @click="
          () => {
            selectedItem = owned.length
            show('item')
          }
        "
      >
        <span>下一件</span>
        <img :src="art.items[plan.items[owned.length]]" alt="" />
        <strong>{{ gear[plan.items[owned.length]].name }}</strong>
        <small>
          还需
          <Coins />
          {{ number(budget) }}
        </small>
        <ChevronRight />
      </button>
      <div class="reason">
        <button class="explain-link" @click="show('source', 2)">
          <h3>
            <Lightbulb />
            搭配思路
          </h3>
          <span>
            规则推演
            <ChevronRight />
          </span>
        </button>
        <p aria-live="polite">{{ plan.summary }}</p>
      </div>
      <button class="specific" @click="show('item')">
        <img :src="art.items[item.id]" alt="" />
        <div>
          <div class="mix">
            <strong>{{ item.name }}</strong>
            <span class="price">
              <Coins />
              {{ item.cost }}
            </span>
            <span class="more">
              详情
              <ChevronRight />
            </span>
          </div>
          <p>{{ plan.reasons[selectedItem] }}</p>
        </div>
      </button>
    </section>
  </div>
</template>
