// İdman: is this an İdman build (our own exercise media only, never Gym visual's)? The flag lives in
// frontend/.env.production (VITE_IDMAN_MEDIA=1); the environment can also set it for a one-off build.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
export function isIdmanBuild(env = process.env) {
  if (env.VITE_IDMAN_MEDIA !== undefined) return env.VITE_IDMAN_MEDIA === '1'
  try { return /^\s*VITE_IDMAN_MEDIA\s*=\s*1\s*$/m.test(fs.readFileSync(path.join(ROOT, 'frontend/.env.production'), 'utf8')) } catch { return false }
}
