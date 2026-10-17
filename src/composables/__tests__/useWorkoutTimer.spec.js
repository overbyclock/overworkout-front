import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { effectScope } from 'vue'
import { useWorkoutTimer } from '../useWorkoutTimer'

const createTimer = (options) => {
  const scope = effectScope()
  let timer
  scope.run(() => {
    timer = useWorkoutTimer(options)
  })
  return { scope, timer }
}

describe('useWorkoutTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('countup: el elapsed crece y remaining baja con el cap', () => {
    const onDone = vi.fn()
    const { scope, timer } = createTimer({ mode: 'countup', timeCapSeconds: 10, onDone })

    timer.start()
    vi.advanceTimersByTime(3000)

    expect(timer.elapsedSeconds.value).toBe(3)
    expect(timer.remainingSeconds.value).toBe(7)
    expect(timer.phase.value).toBe('work')
    expect(onDone).not.toHaveBeenCalled()
    scope.stop()
  })

  it('countup: al agotar el cap dispara onDone y fase done', () => {
    const onDone = vi.fn()
    const { scope, timer } = createTimer({ mode: 'countup', timeCapSeconds: 5, onDone })

    timer.start()
    vi.advanceTimersByTime(5200)

    expect(timer.phase.value).toBe('done')
    expect(onDone).toHaveBeenCalledTimes(1)
    scope.stop()
  })

  it('countup: sin cap no dispara onDone', () => {
    const onDone = vi.fn()
    const { scope, timer } = createTimer({ mode: 'countup', onDone })

    timer.start()
    vi.advanceTimersByTime(60000)

    expect(onDone).not.toHaveBeenCalled()
    expect(timer.phase.value).toBe('work')
    scope.stop()
  })

  it('countdown: empieza en timeCap y al llegar a 0 dispara onDone', () => {
    const onDone = vi.fn()
    const { scope, timer } = createTimer({ mode: 'countdown', timeCapSeconds: 8, onDone })

    timer.start()
    expect(timer.remainingSeconds.value).toBe(8)

    vi.advanceTimersByTime(5000)
    expect(timer.remainingSeconds.value).toBe(3)

    vi.advanceTimersByTime(3500)
    expect(timer.phase.value).toBe('done')
    expect(onDone).toHaveBeenCalledTimes(1)
    scope.stop()
  })

  it('emom: dispara onRoundChange al saltar de intervalo', () => {
    const onRoundChange = vi.fn()
    const { scope, timer } = createTimer({
      mode: 'intervals',
      timeCapSeconds: 180,
      timerConfig: { type: 'emom', intervalSeconds: 60 },
      onRoundChange,
    })

    timer.start()
    expect(timer.currentRound.value).toBe(1)

    vi.advanceTimersByTime(61000)
    expect(timer.currentRound.value).toBe(2)
    expect(onRoundChange).toHaveBeenCalledWith(2)

    vi.advanceTimersByTime(60000)
    expect(timer.currentRound.value).toBe(3)
    scope.stop()
  })

  it('tabata: alterna work/rest y termina', () => {
    const onPhaseChange = vi.fn()
    const onDone = vi.fn()
    const { scope, timer } = createTimer({
      mode: 'intervals',
      timerConfig: { type: 'tabata', workSeconds: 20, restSeconds: 10, rounds: 3 },
      onPhaseChange,
      onDone,
    })

    timer.start()
    expect(timer.phase.value).toBe('work')

    vi.advanceTimersByTime(21000)
    expect(timer.phase.value).toBe('rest')
    expect(timer.currentRound.value).toBe(1)

    vi.advanceTimersByTime(10000)
    expect(timer.phase.value).toBe('work')
    expect(timer.currentRound.value).toBe(2)

    // 3×(20+10) = 90 s en total; ya consumidos 31
    vi.advanceTimersByTime(59000)
    expect(timer.phase.value).toBe('done')
    expect(onDone).toHaveBeenCalledTimes(1)
    scope.stop()
  })

  it('interval por estaciones: descansa entre estaciones y entre rondas', () => {
    const { scope, timer } = createTimer({
      mode: 'intervals',
      rounds: 2,
      stations: 2,
      timerConfig: {
        type: 'interval',
        workSeconds: 60,
        restBetweenStationsSeconds: 15,
        restBetweenRoundsSeconds: 30,
      },
    })

    timer.start()
    vi.advanceTimersByTime(61000)
    expect(timer.phase.value).toBe('rest') // estación 2 empieza tras 60 s... descanso 15 s

    vi.advanceTimersByTime(16000)
    expect(timer.phase.value).toBe('work')
    expect(timer.currentRound.value).toBe(1)

    // Terminar estación 2 (60 s) → descanso entre rondas
    vi.advanceTimersByTime(61000)
    expect(timer.phase.value).toBe('rest')
    expect(timer.currentRound.value).toBe(2)

    vi.advanceTimersByTime(31000)
    expect(timer.phase.value).toBe('work')
    expect(timer.currentRound.value).toBe(2)
    scope.stop()
  })

  it('stations + stationDurationSeconds: work continuo sin descansos', () => {
    const onDone = vi.fn()
    const { scope, timer } = createTimer({
      mode: 'intervals',
      timerConfig: { stations: 3, stationDurationSeconds: 30 },
      onDone,
    })

    timer.start()
    vi.advanceTimersByTime(31000)
    expect(timer.currentRound.value).toBe(2)
    expect(timer.phase.value).toBe('work')

    vi.advanceTimersByTime(61000)
    expect(timer.phase.value).toBe('done')
    expect(onDone).toHaveBeenCalledTimes(1)
    scope.stop()
  })

  it('pausa/resume no deriva el tiempo', () => {
    const { scope, timer } = createTimer({ mode: 'countup', timeCapSeconds: 100 })

    timer.start()
    vi.advanceTimersByTime(10000)
    timer.pause()

    const pausedRemaining = timer.remainingSeconds.value
    vi.advanceTimersByTime(30000)
    expect(timer.remainingSeconds.value).toBe(pausedRemaining)

    timer.resume()
    vi.advanceTimersByTime(10000)
    expect(timer.remainingSeconds.value).toBe(pausedRemaining - 10)
    scope.stop()
  })

  it('timerConfig desconocido degrada a countup con cap', () => {
    const onDone = vi.fn()
    const { scope, timer } = createTimer({
      mode: 'intervals',
      timeCapSeconds: 10,
      timerConfig: { type: 'misterio', foo: 1 },
      onDone,
    })

    timer.start()
    vi.advanceTimersByTime(11000)

    expect(timer.phase.value).toBe('done')
    expect(onDone).toHaveBeenCalledTimes(1)
    scope.stop()
  })
})
