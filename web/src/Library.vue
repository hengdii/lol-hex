<script setup lang="ts">
import { Trophy, BookOpen, Search, ChevronDown, ChevronRight, ArrowUpRight } from 'lucide-vue-next'
import { bands, meta, number } from './evidence'
import { hero, band, rankStage, kitRanking, rankByCount, guides } from './state'
import {
  art,
  heroes,
  augs,
  gear,
  roles,
  rarity,
  guide,
  guideQuery,
  guideRole,
  displayedGuides,
  ranked,
  rankHero,
  rankRarity,
  rankQuery,
  page,
  show,
  percent,
} from './state'
</script>
<template>
  <section class="library">
    <div class="title">
      <template v-if="page === 'rank'">
        <h1>
          <Trophy />
          海克斯排行
        </h1>
        <p v-if="!kitRanking">
          {{
            meta.demo
              ? '演示选取率'
              : rankHero
                ? '标准包 · ' + meta.standardVersion
                : '国服样本 · ' + meta.rankDate
          }}　按选取率排序，仅反映热度。
        </p>
        <p v-else>
          {{
            meta.demo ? '演示评级' : 'ARAMKit · ' + meta.kitDate
          }}　评级沿用来源，样本数表示出现次数。各轮独立统计。
        </p>
      </template>
      <template v-else>
        <h1>
          <BookOpen />
          玩法图鉴
        </h1>
        <p>{{ guides.length }} 套手写玩法，选一套带入模拟器，按阵容调整出装。</p>
      </template>
    </div>
    <template v-if="page === 'rank'">
      <div class="tools">
        <button class="select" @click="show('rankHero')">
          <img v-if="rankHero" :src="art.champions[rankHero]" alt="" />
          {{ rankHero ? heroes[rankHero].name : '全部英雄' }}
          <ChevronDown />
        </button>
        <label class="search">
          <Search />
          <input type="search" placeholder="搜索符文或效果" v-model="rankQuery" />
        </label>
        <div class="chips">
          <button
            v-for="(r, i) in ['全部', ...rarity]"
            :key="r"
            :class="{ active: i - 1 === rankRarity }"
            @click="rankRarity = i - 1"
          >
            {{ r }}
          </button>
        </div>
      </div>
      <div v-if="rankHero" class="rank-tools">
        <div class="rank-stages" aria-label="数据范围">
          <button
            v-for="(title, i) in ['选取率', '综合', '第1轮', '第2轮', '第3轮', '第4轮']"
            :key="title"
            :aria-pressed="rankStage === i - 1"
            @click="rankStage = i - 1"
          >
            {{ title }}
          </button>
        </div>
        <div v-if="kitRanking" class="rank-filters">
          <div class="rank-stages">
            <button v-for="(label, key) in bands" :key="key" :aria-pressed="band === key" @click="band = key">
              {{ label }}
            </button>
          </div>
          <div class="rank-stages">
            <button :aria-pressed="!rankByCount" @click="rankByCount = false">来源排名</button>
            <button :aria-pressed="rankByCount" @click="rankByCount = true">样本最多</button>
          </div>
        </div>
        <p v-else class="ranking-note">选择综合或具体轮次，可查看分段评级与样本数。</p>
      </div>
      <button
        v-else
        class="my-rank"
        @click="
          () => {
            rankHero = hero.id
            rankStage = 0
          }
        "
      >
        <img :src="art.champions[hero.id]" alt="" />
        查看{{ hero.name }}的分轮评级与样本
        <ChevronRight />
      </button>
      <div class="box table">
        <div class="row caption">
          <span>序号</span>
          <span>海克斯符文</span>
          <span class="user-head">常用英雄</span>
          <span>{{ kitRanking ? '样本数' : '选取率' }}</span>
        </div>
        <button class="row" v-for="a in ranked" :key="a.id" @click="show('card', a.id)">
          <b :class="{ top: a.pos <= 3 }">{{ a.pos }}</b>
          <span class="cell">
            <img :class="'r' + a.rarity" :src="art.augments[a.id]" loading="lazy" alt="" />
            <span>
              <strong>
                <em v-if="a.tier" class="tier" :class="a.tier">{{ a.tier }}</em>
                {{ a.name }}
              </strong>
              <small>{{ a.desc }}</small>
            </span>
          </span>
          <span class="users">
            <img
              v-for="h in a.heroes.slice(0, 5)"
              :key="h"
              :src="art.champions[h]"
              :alt="heroes[h].name"
              :title="heroes[h].name"
              loading="lazy"
            />
          </span>
          <span v-if="kitRanking" class="rate observed">{{ number(a.n) }}</span>
          <span v-else class="rate">
            {{ percent(a.pick) }}
            <i><em :style="{ width: Math.min(100, a.pick * 100) + '%' }" /></i>
          </span>
          <ChevronRight />
        </button>
        <div class="nothing" v-if="!ranked.length">
          没有匹配的符文
          <button
            class="sub accent"
            @click="
              () => {
                rankQuery = ''
                rankRarity = -1
                rankHero = 0
              }
            "
          >
            清除筛选
          </button>
        </div>
      </div>
    </template>
    <template v-else>
      <div class="tools">
        <label class="search">
          <Search />
          <input type="search" placeholder="搜索英雄、玩法、装备或符文" v-model="guideQuery" />
        </label>
        <div class="chips">
          <button
            v-for="(name, key) in roles"
            :key="key"
            :class="{ active: guideRole === key }"
            @click="guideRole = key"
          >
            {{ name }}
          </button>
        </div>
      </div>
      <div class="gallery">
        <button
          v-for="g in displayedGuides"
          :key="g.hero"
          class="box"
          @click="
            () => {
              guide = g
              show('guide')
            }
          "
        >
          <div class="cover">
            <img :src="art.splash[g.hero]" loading="lazy" alt="" />
            <div>
              <small>{{ heroes[g.hero].name }}</small>
              <h2>{{ g.title }}</h2>
            </div>
            <ArrowUpRight />
          </div>
          <div class="samples">
            <img v-for="a in g.augments" :key="a" :src="art.augments[a]" :title="augs[a].name" alt="" />
            <i />
            <img
              v-for="id in g.items.slice(0, 3)"
              :key="id"
              :src="art.items[id]"
              :title="gear[id].name"
              alt=""
            />
          </div>
          <div class="guide-snippet">{{ g.description }}</div>
        </button>
      </div>
      <div class="nothing" v-if="!displayedGuides.length">
        这里暂时没有匹配的玩法
        <button
          class="sub accent"
          @click="
            () => {
              guideQuery = ''
              guideRole = 'all'
            }
          "
        >
          查看全部
        </button>
      </div>
    </template>
  </section>
</template>
