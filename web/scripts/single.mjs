import fs from 'node:fs'
const page = fs.readFileSync('dist/index.html', 'utf8')
const scripts = []
const dom = page
  .replace(
    /<link rel="stylesheet"[^>]*href="\.\/([^"]+)"[^>]*>/g,
    (_, name) => '<style>' + fs.readFileSync('dist/' + name, 'utf8') + '</style>',
  )
  .replace(/<script[^>]*src="\.\/([^"]+)"[^>]*><\/script>/g, (_, name) => {
    scripts.push(name)
    return ''
  })
if (scripts.length !== 2 || !scripts.includes('art.js') || dom.includes('crossorigin'))
  throw Error('Unexpected entry scripts: ' + scripts)
const js = scripts
  .sort((a, b) => Number(b === 'art.js') - Number(a === 'art.js'))
  .map(
    (name) =>
      '<script>' + fs.readFileSync('dist/' + name, 'utf8').replace(/<\/script/gi, '<\\/script') + '</script>',
  )
  .join('\n')
const inline = dom.replace('</body>', () => js + '\n</body>').replaceAll("'self' ", '')
fs.mkdirSync('offline', { recursive: true })
if (
  !inline.includes("connect-src 'none'") ||
  /<script[^>]*\bsrc\s*=|<link[^>]*href="https?:|<iframe\b/i.test(inline)
) {
  throw Error('Local bundle has an external script, iframe or unexpected network policy')
}
// Keep readers of the running phone preview on a complete build during updates.
const pending = 'offline/hex-workshop.' + process.pid + '.tmp'
fs.writeFileSync(pending, inline)
fs.renameSync(pending, 'offline/hex-workshop.html')
console.log('Offline HTML', (Buffer.byteLength(inline) / 1048576).toFixed(2) + ' MiB')
