import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { effectScope } from 'vue'
import { useCountdown } from '../useCountdown'

describe('useCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('start inicializa remaining y total', () => {
    const scope = effectScope()
    let cd
    scope.run(() => {
      cd = useCountdown()
    })

    cd.start(10)

    expect(cd.remaining.value).toBe(10)
    expect(cd.total.value).toBe(10)
    expect(cd.progress.value).toBe(0)
    scope.stop()
  })

  it('cuenta atrás y dispara onDone una sola vez al llegar a 0', () => {
    const onDone = vi.fn()
    const scope = effectScope()
    let cd
    scope.run(() => {
      cd = useCountdown({ onDone })
    })

    cd.start(3)
    vi.advanceTimersByTime(3100)

    expect(cd.remaining.value).toBe(0)
    expect(onDone).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(3000)
    expect(onDone).toHaveBeenCalledTimes(1)
    scope.stop()
  })

  it('progress avanza con el tiempo', () => {
    const scope = effectScope()
    let cd
    scope.run(() => {
      cd = useCountdown()
    })

    cd.start(10)
    vi.advanceTimersByTime(5000)

    expect(cd.progress.value).toBeCloseTo(0.5)
    scope.stop()
  })

  it('addTime suma segundos a remaining y total', () => {
    const scope = effectScope()
    let cd
    scope.run(() => {
      cd = useCountdown()
    })

    cd.start(10)
    vi.advanceTimersByTime(5000)
    cd.addTime(15)

    expect(cd.remaining.value).toBe(20)
    expect(cd.total.value).toBe(25)
    scope.stop()
  })

  it('vibra al llegar a 0 si la API existe', () => {
    const vibrateMock = vi.fn()
    Object.defineProperty(navigator, 'vibrate', {
      value: vibrateMock,
      configurable: true,
      writable: true,
    })
    const scope = effectScope()
    let cd
    scope.run(() => {
      cd = useCountdown()
    })

    cd.start(1)
    vi.advanceTimersByTime(1100)

    expect(vibrateMock).toHaveBeenCalledWith(200)
    delete navigator.vibrate
    scope.stop()
  })

  it('stop detiene la cuenta y stop del scope limpia el intervalo', () => {
    const onDone = vi.fn()
    const scope = effectScope()
    let cd
    scope.run(() => {
      cd = useCountdown({ onDone })
    })

    cd.start(2)
    cd.stop()
    vi.advanceTimersByTime(5000)
    expect(onDone).not.toHaveBeenCalled()

    cd.start(2)
    scope.stop()
    vi.advanceTimersByTime(5000)
    expect(onDone).not.toHaveBeenCalled()
  })

  it('prime inicializa remaining y total sin arrancar la cuenta', () => {
    const scope = effectScope()
    let cd
    scope.run(() => {
      cd = useCountdown()
    })

    cd.prime(10)

    expect(cd.remaining.value).toBe(10)
    expect(cd.total.value).toBe(10)
    expect(cd.isRunning.value).toBe(false)

    vi.advanceTimersByTime(5000)
    expect(cd.remaining.value).toBe(10)
    scope.stop()
  })

  it('start marca isRunning y al terminar vuelve a false', () => {
    const scope = effectScope()
    let cd
    scope.run(() => {
      cd = useCountdown()
    })

    expect(cd.isRunning.value).toBe(false)
    cd.start(3)
    expect(cd.isRunning.value).toBe(true)

    vi.advanceTimersByTime(3100)
    expect(cd.isRunning.value).toBe(false)
    scope.stop()
  })

  it('pause congela la cuenta conservando el tiempo restante', () => {
    const onDone = vi.fn()
    const scope = effectScope()
    let cd
    scope.run(() => {
      cd = useCountdown({ onDone })
    })

    cd.start(10)
    vi.advanceTimersByTime(4000)
    cd.pause()

    expect(cd.isRunning.value).toBe(false)
    expect(cd.remaining.value).toBe(6)

    vi.advanceTimersByTime(10000)
    expect(cd.remaining.value).toBe(6)
    expect(onDone).not.toHaveBeenCalled()
    scope.stop()
  })

  it('resume continúa desde donde se pausó', () => {
    const onDone = vi.fn()
    const scope = effectScope()
    let cd
    scope.run(() => {
      cd = useCountdown({ onDone })
    })

    cd.start(10)
    vi.advanceTimersByTime(4000)
    cd.pause()
    vi.advanceTimersByTime(60000)

    cd.resume()
    expect(cd.isRunning.value).toBe(true)
    expect(cd.remaining.value).toBe(6)

    vi.advanceTimersByTime(6100)
    expect(cd.remaining.value).toBe(0)
    expect(onDone).toHaveBeenCalledTimes(1)
    scope.stop()
  })

  it('pause sin cuenta en marcha no hace nada', () => {
    const scope = effectScope()
    let cd
    scope.run(() => {
      cd = useCountdown()
    })

    cd.pause()
    expect(cd.isRunning.value).toBe(false)

    cd.prime(5)
    cd.resume()
    expect(cd.isRunning.value).toBe(true)
    expect(cd.remaining.value).toBe(5)
    scope.stop()
  })
})
