// İdman: a release build stages no Gym visual media at all (scripts/catalogue/stage-media.mjs).
import { describe, it, expect } from 'vitest'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { isIdmanBuild } from '../../../scripts/catalogue/idman-build.mjs'

const script = fileURLToPath(new URL('../../../scripts/catalogue/stage-media.mjs', import.meta.url))

describe('İdman build: no Gym visual media', () => {
  it('reads the flag from the environment first, then .env.production', () => {
    expect(isIdmanBuild({ VITE_IDMAN_MEDIA: '1' })).toBe(true)
    expect(isIdmanBuild({ VITE_IDMAN_MEDIA: '0' })).toBe(false)
    expect(isIdmanBuild({})).toBe(true)   // frontend/.env.production carries VITE_IDMAN_MEDIA=1
  })
  it('copies nothing and removes a copy an earlier build left behind', () => {
    const out = mkdtempSync(join(tmpdir(), 'idman-stage-'))
    mkdirSync(join(out, 'exercise-media/still'), { recursive: true }); writeFileSync(join(out, 'exercise-media/still/0001.webp'), 'x')
    const run = spawnSync(process.execPath, [script, out], { env: { ...process.env, VITE_IDMAN_MEDIA: '1' }, encoding: 'utf8' })
    expect(run.status).toBe(0)
    expect(existsSync(join(out, 'exercise-media'))).toBe(false)
  })
})
