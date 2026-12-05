// İdman: "openGym" adı kullanıcıya görünen bir yerde kaldı mı?
//   node --experimental-strip-types tools/idman-brand/scan.mjs [geliştirme sunucusu adresi]
// 1. 26 dil paketinin her metni, uygulamanın ad kuralından (lib/brand.ts brandText) geçirilir; kalan "openGym" yazılır.
// 2. Telefon projelerinin görünen metinleri (iOS .strings/.plist, Android strings.xml) taranır.
// 3. Adres verilirse (VITE_DEMO=1 ile çalışan geliştirme sunucusu, ör. http://127.0.0.1:5181) bütün sayfalar
//    Türkçe ve İngilizce açılıp ekrandaki metin ve etiketler taranır.
// Bir şey bulursa çıkış kodu 1.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
const FE = path.join(ROOT, 'frontend')
const { brandText } = await import(path.join(FE, 'src/lib/brand.ts'))
const found = []
const RE = /open\s?gym/i
// bağlantılar ve iç tanımlayıcılar (URL şemaları gibi boşluksuz küçük harfli adlar) kullanıcıya görünmez
const isLink = s => /github\.com|\/\/|^@|DuarteSantos/.test(s) || /^[a-z0-9._-]*opengym[a-z0-9._-]*$/.test(s.trim())

// 1. dil paketleri
const dir = path.join(FE, 'src/locales')
for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
  const mod = await import(path.join(dir, f)); const pack = mod.default || Object.values(mod)[0]
  if (!pack || typeof pack !== 'object') continue
  for (const [k, v] of Object.entries(pack)) for (const s of [k, typeof v === 'string' ? v : '']) {
    const m = brandText(s).match(/[^\s]*open\s?gym[^\s]*/i)
    if (m && !isLink(m[0])) found.push(`dil paketi ${f}: ${m[0]}`)
  }
}

// 2. telefon projeleri
const walk = (d, ok, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name)
  if (e.isDirectory()) { if (!['build', 'Pods', 'node_modules', '.gradle', 'public'].includes(e.name) && !e.name.startsWith('.')) walk(p, ok, out) } else if (ok(e.name)) out.push(p) } return out }
for (const p of walk(path.join(FE, 'ios'), n => /\.(strings|xcstrings|plist)$/.test(n))) {
  const s = fs.readFileSync(p, 'utf8')
  const vals = p.endsWith('.plist') ? [...s.matchAll(/<string>([^<]*)<\/string>/g)].map(m => m[1]) : s.split('\n').filter(l => !/^\s*(\/\/|\/\*|\*)/.test(l))
  for (const v of vals) if (RE.test(v) && !isLink(v) && !/ch\.opengym|opengym:\/\//.test(v)) found.push(`iOS ${path.relative(ROOT, p)}: ${v.trim().slice(0, 100)}`)
}
for (const p of walk(path.join(FE, 'android'), n => n === 'strings.xml')) {
  for (const m of fs.readFileSync(p, 'utf8').matchAll(/<string[^>]*>([^<]*)<\/string>/g)) if (RE.test(m[1]) && !isLink(m[1])) found.push(`Android ${path.relative(ROOT, p)}: ${m[1].slice(0, 100)}`)
}

// 3. ekranlar
const BASE = process.argv[2]
if (BASE) {
  const { chromium } = await import(path.join(process.env.LIB || path.join(process.env.HOME, 'lemo-opuscar'), 'node_modules/playwright-core/index.mjs'))
  const routes = ['/', '/plan', '/workout', '/stats', '/history', '/library', '/muscles', '/tools', '/journal', '/measurements', '/progress-photos', '/structural-balance', '/checkin', '/settings',
    ...'modules workout alerts reminders plan units equipment look watches watch integrations wear data about network account advanced live voice trainer gym themes'.split(' ').map(p => '/settings/' + p)]
  const b = await chromium.launch({ channel: 'chrome', headless: true })
  for (const lang of ['tr', 'en']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, locale: lang === 'tr' ? 'tr-TR' : 'en-US' })
    await ctx.route(/exercise-media|catalogue\/media/, r => r.abort())
    const p = await ctx.newPage()
    await p.goto(BASE + '/', { waitUntil: 'networkidle' })
    await ctx.addInitScript(l => { const k = 'gym_state_v1', raw = localStorage.getItem(k); if (raw) { const T = JSON.parse(raw); T.lang = l; localStorage.setItem(k, JSON.stringify(T)) } }, lang)
    for (const r of routes) {
      await p.goto(BASE + '/#' + r, { waitUntil: 'networkidle' }).catch(() => {}); await p.reload({ waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(400)
      const hits = await p.evaluate(() => { const re = /open\s?gym/i, out = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
        while (w.nextNode()) if (re.test(w.currentNode.textContent)) out.push(w.currentNode.textContent.trim().slice(0, 100))
        for (const el of document.querySelectorAll('[title],[aria-label],[alt],[placeholder]')) for (const a of ['title', 'aria-label', 'alt', 'placeholder']) { const v = el.getAttribute(a); if (v && re.test(v)) out.push('@' + a + ': ' + v.slice(0, 100)) }
        if (re.test(document.title)) out.push('<title> ' + document.title); return out })
      for (const h of hits) found.push(`ekran ${lang} ${r}: ${h}`)
    }
    await ctx.close()
  }
  await b.close()
}

const uniq = [...new Set(found)]
console.log(uniq.length ? uniq.join('\n') : `openGym adı görünür hiçbir yerde yok${BASE ? ' (dil paketleri, telefon projeleri, ekranlar)' : ' (dil paketleri, telefon projeleri)'}`)
process.exit(uniq.length ? 1 : 0)
