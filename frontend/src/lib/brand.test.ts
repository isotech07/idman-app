import { describe, it, expect } from 'vitest'
import { brandText as rebrand, APP_NAME } from './brand.ts'

describe('rebrand', () => {
  it('replaces the bare app name', () => {
    expect(rebrand('Your year in openGym')).toBe(`Your year in ${APP_NAME}`)
    expect(rebrand('openGym is ready.')).toBe(`${APP_NAME} is ready.`)
  })
  it('leaves links and identifiers alone, and names the site and the backup folder as İdman does', () => {
    expect(rebrand('https://github.com/DuarteSantos8/openGym')).toBe('https://github.com/DuarteSantos8/openGym')
    expect(rebrand('see openGym.ch')).toBe('see idman.ismailozkan.dev')
    expect(rebrand('Saves a copy to Documents/openGym after a workout')).toBe('Saves a copy to Documents/İdman after a workout')
    expect(rebrand('Mentsd a „Dokumente/openGym” mappába')).toBe('Mentsd a „Dokumente/İdman” mappába')
    expect(rebrand('Nyisd meg az openGymet')).toBe('Nyisd meg az İdmanet')
    expect(rebrand('opengym.ch-s')).toBe('idman.ismailozkan.dev-s')
    expect(rebrand('openGymPlus')).toBe('openGymPlus')
    expect(rebrand('@openGym')).toBe('@openGym')
  })
  it('makes Turkish suffixes agree with İdman', () => {
    expect(rebrand("openGym'i aç")).toBe("İdman'ı aç")
    expect(rebrand('openGym’de 2026 yılın hazır')).toBe('İdman’da 2026 yılın hazır')
    expect(rebrand("openGym'in ayarları")).toBe("İdman'ın ayarları")
    expect(rebrand("openGym'e hoş geldin")).toBe("İdman'a hoş geldin")
    expect(rebrand('openGym’deki veriler')).toBe('İdman’daki veriler')
    expect(rebrand("openGym'den çık")).toBe("İdman'dan çık")
    expect(rebrand("openGym'inle")).toBe("İdman'ınla")
    expect(rebrand("openGym's own icons")).toBe("İdman's own icons")
  })
  it('passes other values through', () => {
    expect(rebrand('Leg Day')).toBe('Leg Day')
  })
})
