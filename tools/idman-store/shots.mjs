// İdman mağaza görüntüleri: çalışan geliştirme sunucusundan (demo, VITE_DEMO=1) Türkçe ekranlar.
//   node tools/idman-store/shots.mjs <çıktı klasörü> [adres]
// Sonra tools/idman-store/frame.py başlıkları ekler. Gym visual'a hiçbir istek gitmez.
import { chromium } from '/Users/ismailozkan/lemo-opuscar/node_modules/playwright-core/index.mjs'

const OUT = process.argv[2], BASE = process.argv[3] || 'http://127.0.0.1:5181'
const UA = { ios: 'Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148', android: 'Mozilla/5.0 (Linux; Android 16; Pixel 10) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Mobile Safari/537.36' }
const SIZES = { ios: { width: 430, height: 932, scale: 3 }, android: { width: 360, height: 640, scale: 3 } }
const RENAME = { 'Push Day': 'İtme Günü', 'Pull Day': 'Çekme Günü', 'Leg Day': 'Bacak Günü' }

const b = await chromium.launch({ channel: 'chrome', headless: true })
for (const [kind, v] of Object.entries(SIZES)) {
  const ctx = await b.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: v.scale, locale: 'tr-TR', userAgent: UA[kind] })
  await ctx.route(/exercise-media|catalogue\/media/, r => r.abort())
  const p = await ctx.newPage()
  await p.goto(BASE + '/', { waitUntil: 'networkidle' }); await p.waitForTimeout(1200)
  // Türkçe, süssüz, rutin adları Türkçe: uygulama başlamadan önce, her yüklemede
  await ctx.addInitScript(rename => {
    const k = 'gym_state_v1', raw = localStorage.getItem(k)
    if (!raw) return
    let txt = raw
    for (const [a, b] of Object.entries(rename)) txt = txt.split(a).join(b)
    const T = JSON.parse(txt)
    T.lang = 'tr'; T.seasonal = { halloween: 'off', christmas: 'off' }
    localStorage.setItem(k, JSON.stringify(T))
  }, RENAME)
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(1200)
  const shot = async (name, path, act) => {
    await p.goto(BASE + '/#' + path, { waitUntil: 'networkidle' }); await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(1500)
    if (act) await act()
    await p.screenshot({ path: `${OUT}/${kind}-${name}.png` })
  }
  await shot('1-ana', '/')
  await shot('2-hareket', '/library', async () => {
    await p.locator('input[type=search], input[placeholder]').first().fill('squat'); await p.waitForTimeout(900)
    await p.locator('img[src*="0043"]').first().click({ force: true }); await p.waitForTimeout(2600)
  })
  await shot('4-plan', '/plan')
  await shot('5-istatistik', '/stats')
  await shot('6-pro', '/stats', async () => {
    await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(500)
    await p.locator('[data-pro-lock]').first().click({ force: true }); await p.waitForTimeout(1000)
  })
  // en sonda: antrenman başlar (tartı sorusunu atla), açık antrenman ekranı
  await shot('3-antrenman', '/workout', async () => {
    await p.locator('button', { hasText: /başlat/i }).first().click({ force: true }); await p.waitForTimeout(1500)
    const skip = p.locator('button', { hasText: /Tartılmadan başla/i })
    if (await skip.count()) { await skip.first().click({ force: true }); await p.waitForTimeout(2500) }
  })
  await ctx.close()
}
await b.close()
console.log('bitti')
