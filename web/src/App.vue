<script setup lang="ts">
import { Swords, Trophy, BookOpen, CircleHelp, Share2, ShieldCheck } from 'lucide-vue-next'
import { page, go, show, toast } from './state'
import { meta } from './evidence'
import Simulator from './Simulator.vue'
import Library from './Library.vue'
import Panels from './Panels.vue'

const tabs = [
  { key: 'sim', label: '出装模拟器', icon: Swords },
  { key: 'rank', label: '海克斯排行', icon: Trophy },
  { key: 'guides', label: '玩法图鉴', icon: BookOpen },
] as const
</script>

<template>
  <header class="site">
    <div class="wrap bar">
      <button class="logo" @click="go('sim')">
        <svg viewBox="0 0 42 46" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="shine" x1="0" y1="0" x2=".85" y2="1">
              <stop stop-color="#ffe8ac" />
              <stop offset="1" stop-color="#d5994b" />
            </linearGradient>
          </defs>
          <path
            fill="url(#shine)"
            fill-rule="evenodd"
            d="M21 0 39.7 10.8 32.8 14.7 21 7.7 9.2 14.7 2.3 10.8ZM1.5 14 8 17.7V30l10.9 6.4V44L1.5 33.9ZM40.5 14 34 17.7V30l-10.9 6.4V44l17.4-10.1ZM21 12l9 9.4-9 11.4-9-11.4Z"
          />
          <path d="m21 12 9 9.4-9 2Z" fill="#fff1c6" />
          <path fill="#a5743d" d="m21 32.8 9-11.4-9 2Z" />
        </svg>
        海克斯工坊
      </button>
      <nav aria-label="主导航">
        <button
          v-for="tab in tabs"
          :key="tab.key"
          :class="{ on: page === tab.key }"
          :aria-current="page === tab.key ? 'page' : undefined"
          @click="go(tab.key)"
        >
          <component :is="tab.icon" />
          {{ tab.label }}
        </button>
      </nav>
      <div class="actions">
        <button class="version" @click="show('info')">
          <i />
          {{ meta.demo ? '示范' : meta.patch }}
        </button>
        <button class="icon about" aria-label="关于和数据说明" @click="show('info')"><CircleHelp /></button>
        <button class="share" @click="show('share')">
          <Share2 />
          分享
        </button>
      </div>
    </div>
  </header>
  <main class="wrap">
    <p class="demo-notice" v-if="meta.demo">公开演示版 · 全部样本数字为虚构的测试数据，仅用于体验界面。</p>
    <Simulator v-if="page === 'sim'" />
    <Library v-else />
    <button class="foot" @click="show('info')">
      <ShieldCheck />
      v1.2
      <span />
      本地计算
      <span />
      不读取客户端
      <span />
      数据说明
    </button>
  </main>
  <Panels />
  <Transition>
    <div class="toast" role="status" v-if="toast">{{ toast }}</div>
  </Transition>
</template>
