import { describe, it, expect, vi, afterEach } from 'vitest'
import { effectScope } from 'vue'
import { useWakeLock } from '../useWakeLock'

describe('useWakeLock', () => {
  afterEach(() => {
    delete navigator.wakeLock
  })

  it('no falla si la API no existe', async () => {
    const scope = effectScope()
    let wl
    scope.run(() => {
      wl = useWakeLock()
    })

    await wl.request()
    await wl.release()
    scope.stop()
  })

  it('adquiere y libera el wake lock cuando la API existe', async () => {
    const releaseMock = vi.fn().mockResolvedValue(undefined)
    const requestMock = vi.fn().mockResolvedValue({ release: releaseMock })
    Object.defineProperty(navigator, 'wakeLock', {
      value: { request: requestMock },
      configurable: true,
      writable: true,
    })
    const scope = effectScope()
    let wl
    scope.run(() => {
      wl = useWakeLock()
    })

    await wl.request()
    expect(requestMock).toHaveBeenCalledWith('screen')

    await wl.release()
    expect(releaseMock).toHaveBeenCalledTimes(1)
    scope.stop()
  })

  it('readquiere el wake lock al volver a visible si estaba solicitado', async () => {
    const requestMock = vi.fn().mockResolvedValue({ release: vi.fn().mockResolvedValue(undefined) })
    Object.defineProperty(navigator, 'wakeLock', {
      value: { request: requestMock },
      configurable: true,
      writable: true,
    })
    const scope = effectScope()
    let wl
    scope.run(() => {
      wl = useWakeLock()
    })

    await wl.request()
    wl.startWatching()
    expect(requestMock).toHaveBeenCalledTimes(1)

    document.dispatchEvent(new Event('visibilitychange'))
    await vi.waitFor(() => expect(requestMock).toHaveBeenCalledTimes(2))

    wl.stopWatching()
    scope.stop()
  })
})
