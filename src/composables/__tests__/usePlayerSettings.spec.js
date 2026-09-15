import { describe, it, expect, beforeEach } from 'vitest'
import { usePlayerSettings } from '../usePlayerSettings'
import { STORAGE_KEYS } from '@/utils/constants'

describe('usePlayerSettings', () => {
  beforeEach(() => {
    localStorage.clear()
    const { setAutoPlay } = usePlayerSettings()
    setAutoPlay(true)
  })

  it('autoPlay es true por defecto', () => {
    const { autoPlay } = usePlayerSettings()
    expect(autoPlay.value).toBe(true)
  })

  it('lee el valor persistido en localStorage', () => {
    localStorage.setItem(STORAGE_KEYS.PLAYER_AUTOPLAY, '0')
    const { loadAutoPlay, autoPlay } = usePlayerSettings()
    loadAutoPlay()
    expect(autoPlay.value).toBe(false)
  })

  it('setAutoPlay persiste y comparte el estado entre instancias', () => {
    const a = usePlayerSettings()
    const b = usePlayerSettings()

    a.setAutoPlay(false)

    expect(b.autoPlay.value).toBe(false)
    expect(localStorage.getItem(STORAGE_KEYS.PLAYER_AUTOPLAY)).toBe('0')

    b.setAutoPlay(true)
    expect(a.autoPlay.value).toBe(true)
    expect(localStorage.getItem(STORAGE_KEYS.PLAYER_AUTOPLAY)).toBe('1')
  })
})
