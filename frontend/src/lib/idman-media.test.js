// İdman: the catalogue keeps only our own pictures; nothing points at a Gym visual file.
import { describe, it, expect } from 'vitest'
import { applyIdmanMedia, IDMAN_MEDIA_IDS } from './idman-media.js'
import { EXDB } from './exercises-data.js'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

describe('applyIdmanMedia', () => {
  it('gives our files to the exercises we drew and strips every other picture', () => {
    const list = [
      { id: 'a1', img: '0001.webp', gif: '0001.mp4', fv: 'f1', mv: 'm1' },
      { id: 'b2', img: '0002.webp', gif: '0002.mp4' },
      { id: 'c3' },
    ]
    expect(applyIdmanMedia(list, new Set(['a1']))).toBe(1)
    expect(list[0]).toEqual({ id: 'a1', img: 'a1.webp', gif: 'a1.mp4' })
    expect(list[1]).toEqual({ id: 'b2' })
    expect(list[2]).toEqual({ id: 'c3' })
  })
  it('on the real catalogue leaves no Gym visual file name behind', () => {
    const list = EXDB.map(e => ({ ...e }))
    applyIdmanMedia(list)
    for (const ex of list) {
      if (IDMAN_MEDIA_IDS.has(ex.id)) expect(ex.gif).toBe(ex.id + '.mp4')
      else expect(ex.img ?? ex.gif ?? ex.fv ?? ex.mv).toBeUndefined()
    }
  })
  it('ships a still and a clip for every listed exercise, and lists only catalogue exercises', () => {
    const pub = fileURLToPath(new URL('../../public/idman-media/', import.meta.url)), known = new Set(EXDB.map(e => e.id))
    expect(IDMAN_MEDIA_IDS.size).toBeGreaterThan(0)
    for (const id of IDMAN_MEDIA_IDS) {
      expect(known.has(id), id).toBe(true)
      expect(existsSync(pub + 'still/' + id + '.webp'), id).toBe(true)
      expect(existsSync(pub + 'clip/' + id + '.mp4'), id).toBe(true)
    }
  })
})
