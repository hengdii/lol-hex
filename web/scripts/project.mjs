import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { prepareDemo } from './demo.mjs'

const [, , task, ...args] = process.argv
const run = (file, params = [], cwd = '.') =>
  execFileSync(process.execPath, [resolve(file), ...params], { cwd, stdio: 'inherit' })
const full = ['src/catalog.json', 'src/statistics.stats'].map((file) => existsSync(file))
const explicit = args.includes('--demo')
if (!explicit && full.some(Boolean) && !full.every(Boolean))
  throw Error('Incomplete local data. Run npm run data or npm run demo.')
const demo = explicit || !full.some(Boolean)
const cwd = demo ? prepareDemo() : '.'
if (task === 'test' || task === 'typecheck' || task === 'build') {
  run('node_modules/vue-tsc/bin/vue-tsc.js', ['--noEmit'], cwd)
}
if (task === 'test') {
  run('scripts/test-engine.mjs', [...(demo ? ['--demo'] : []), ...args.filter((arg) => arg === '--stress')])
} else if (task === 'build' || task === 'dev') {
  if (!demo) run('scripts/pack-assets.mjs')
  run('node_modules/vite/bin/vite.js', task === 'build' ? ['build'] : [], cwd)
  if (task === 'build') run('scripts/single.mjs', [], cwd)
} else if (task !== 'typecheck') throw Error('Unknown task ' + task)
