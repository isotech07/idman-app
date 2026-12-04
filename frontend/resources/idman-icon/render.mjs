// İkonun iki ana görüntüsünü 1024 px PNG olarak çeker: full.png (zeminli) ve fg.png (saydam zeminli dambıl).
// Kullanım: node frontend/resources/idman-icon/render.mjs   (three.js ve playwright, ~/lemo-opuscar kütüphanesinden)
import path from 'path'; import { fileURLToPath } from 'url';
const LIB = process.env.LIB || path.join(process.env.HOME, 'lemo-opuscar');
const { serve, pageURL } = await import(path.join(LIB, 'core/render/serve.mjs'));
const { chromium } = await import(path.join(LIB, 'node_modules/playwright-core/index.mjs'));
const here = path.dirname(fileURLToPath(import.meta.url));
const { server, port } = await serve(LIB);
const url = pageURL(LIB, port, here);
const b = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
for (const mode of ['full', 'fg']) {
  await p.goto(url + '?mode=' + mode); await p.waitForFunction(() => window.READY === true, null, { timeout: 60000 });
  await p.locator('canvas').screenshot({ path: path.join(here, mode + '.png'), omitBackground: true });
  console.log('yazıldı', mode + '.png');
}
await b.close(); server.close();
