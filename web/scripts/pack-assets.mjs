import fs from 'node:fs'
import sharp from 'sharp'
import { resolve } from 'node:path'
const imageDir = resolve(process.env.HEX_SOURCE || '../HEX_PICK_4.2.0/app', 'assets/img')
const data = JSON.parse(fs.readFileSync('src/catalog.json', 'utf8'))
const pic = (buffer) => 'data:image/webp;base64,' + buffer.toString('base64')
fs.mkdirSync('public', { recursive: true })
fs.mkdirSync('build/small', { recursive: true })
const art = { champions: {}, augments: {}, items: {}, splash: {} }
for (const type of ['champions', 'augments', 'items']) {
  for (const { id } of data[type]) art[type][id] = pic(fs.readFileSync(`${imageDir}/${type}/${id}.webp`))
}
const missing = []
for (const { alias, id } of data.champions) {
  const src = `build/splash/${alias}.jpg`,
    small = `build/small/${alias}.webp`
  if (!fs.existsSync(small) && fs.existsSync(src)) {
    await sharp(src).resize({ width: 880, withoutEnlargement: true }).webp({ quality: 69 }).toFile(small)
  }
  if (fs.existsSync(small)) art.splash[id] = pic(fs.readFileSync(small))
  else {
    missing.push(alias)
    art.splash[id] = art.champions[id]
  }
}
console.log('Covers', Object.keys(art.splash).length, 'missing', missing)
fs.writeFileSync('public/art.js', 'window.__art=' + JSON.stringify(art) + ';')
