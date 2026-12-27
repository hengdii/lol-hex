import { execFile } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { access, readFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { isIPv4 } from 'node:net'
import { networkInterfaces } from 'node:os'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { gzip } from 'node:zlib'
import QRCode from 'qrcode'

const port = 4173
const fullPage = new URL('../offline/hex-workshop.html', import.meta.url)
const demo = process.argv.includes('--demo') || !existsSync(fullPage)
const page = demo ? new URL('../build/demo/offline/hex-workshop.html', import.meta.url) : fullPage
const qrFile = fileURLToPath(new URL('../phone-qr.png', import.meta.url))
const compress = promisify(gzip)

function findLanAddress() {
  const devices = networkInterfaces()
  const names = Object.keys(devices).filter((name) => /^en\d+$/.test(name))
  names.sort((a, b) => Number(a.slice(2)) - Number(b.slice(2)))
  for (const name of names) {
    for (const { address, internal } of devices[name] ?? []) {
      if (internal || !isIPv4(address)) continue
      const [a, b] = address.split('.').map(Number)
      if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return address
    }
  }
}

const ip = findLanAddress()
const phone = ip ? `http://${ip}:${port}/` : ''
const hosts = ['127.0.0.1', ...(ip ? [ip] : [])]
const allowedHosts = new Set([...hosts, 'localhost'].map((host) => `${host}:${port}`))

async function respond(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.writeHead(405, { Allow: 'GET, HEAD', Connection: 'close' }).end()
  }
  if (req.headers['transfer-encoding'] || Number(req.headers['content-length'] ?? 0) !== 0) {
    return res.writeHead(400, { Connection: 'close' }).end()
  }
  if (!allowedHosts.has(req.headers.host)) return res.writeHead(403).end()
  const download = req.url === '/hex-workshop.html'
  if (req.url !== '/' && !download) return res.writeHead(404).end()

  try {
    // The build may be replaced while the preview is running. Never write the LAN URL to it.
    let bytes = await readFile(page)
    if (!download && phone) {
      const start = bytes.indexOf('<head>')
      if (start < 0) return res.writeHead(503).end()
      const at = start + '<head>'.length
      const meta = Buffer.from(`<meta name="lan-url" content="${phone}">`)
      bytes = Buffer.concat([bytes.subarray(0, at), meta, bytes.subarray(at)])
    }
    const acceptsGzip = (req.headers['accept-encoding'] ?? '').split(',').some((value) => {
      const [coding, q] = value.trim().split(/\s*;\s*q\s*=\s*/i)
      return coding.toLowerCase() === 'gzip' && (q === undefined || Number(q) > 0)
    })
    if (acceptsGzip) {
      bytes = await compress(bytes, { level: 4 })
      res.setHeader('Content-Encoding', 'gzip')
    }
    if (download) res.setHeader('Content-Disposition', 'attachment; filename="hex-workshop.html"')
    res.writeHead(200, {
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Length': bytes.length,
      Vary: 'Accept-Encoding',
    })
    res.end(req.method === 'HEAD' ? undefined : bytes)
  } catch {
    res.writeHead(503).end()
  }
}

const servers = []
try {
  await access(page)
  if (demo) console.log('当前为演示版，样本均为虚构。')
  for (const host of hosts) {
    const server = createServer(respond)
    server.on('checkContinue', respond)
    server.listen(port, host)
    await once(server, 'listening')
    servers.push(server)
  }
  if (phone) await QRCode.toFile(qrFile, phone, { width: 512, margin: 4 })
  console.log(`电脑预览  http://127.0.0.1:${port}/`)
  if (phone) {
    console.log(`手机预览  ${phone}`)
    console.log('手机连接同一局域网后扫码打开。仅在可信网络上使用。')
    console.log(`二维码    ${qrFile}`)
    if (process.argv.includes('--open-qr') && process.platform === 'darwin') {
      execFile('/usr/bin/open', [qrFile], (err) => {
        if (err) console.error('无法自动打开二维码，请在上方路径查看。')
      })
    }
  } else {
    console.log('没有检测到可用的局域网 IPv4 地址。请连接 Wi-Fi 后重新启动手机预览。')
  }
  console.log('预览时请保持此窗口打开。按 Control+C 停止。')
} catch (error) {
  for (const server of servers) server.close()
  if (error.code === 'EADDRINUSE') {
    console.error(
      '4173 端口已被占用。如果预览已启动，请使用原窗口中的地址。要重启，请先在原窗口按 Control+C。',
    )
  } else if (error.code === 'ENOENT') {
    console.error('找不到离线页面，请在 web 目录执行 npm run build 后重试。')
  } else {
    console.error('手机预览启动失败。', error.message)
  }
  process.exitCode = 1
}
