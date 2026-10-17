import { ref, computed, onScopeDispose } from 'vue'

/**
 * Timer de entrenamiento para WODs de benchmarks, resistente a deriva
 * (calcula con timestamps). Soporta cronómetro ascendente, cuenta atrás
 * (AMRAP) e intervalos (EMOM, Tabata, intervalos por estaciones).
 *
 * Al cambiar de fase o de ronda vibra (si el dispositivo lo soporta).
 * Un timerConfig desconocido degrada a countup con timeCap, nunca lanza error.
 *
 * @param {object} options
 * @param {'countup'|'countdown'|'intervals'} [options.mode]
 * @param {number|null} [options.timeCapSeconds]
 * @param {object|null} [options.timerConfig]
 * @param {number} [options.rounds] rondas del WOD (para intervalos)
 * @param {number} [options.stations] nº de estaciones (para intervalos)
 * @param {(round: number) => void} [options.onRoundChange]
 * @param {(phase: string) => void} [options.onPhaseChange]
 * @param {() => void} [options.onDone]
 */
export function useWorkoutTimer({
  mode = 'countup',
  timeCapSeconds = null,
  timerConfig = null,
  rounds = 1,
  stations = 1,
  onRoundChange,
  onPhaseChange,
  onDone,
} = {}) {
  const elapsedSeconds = ref(0)
  const remainingSeconds = ref(0)
  const currentRound = ref(1)
  const phase = ref('work') // 'work' | 'rest' | 'done'
  const isRunning = ref(false)

  let interval = null
  // Línea de tiempo absoluta: { endAt, phase, round, totalSegments } por segmento
  let timeline = []
  let segmentIndex = 0
  let pausedLeftMs = 0
  let doneFired = false
  let totalSeconds = 0

  const progress = computed(() => {
    if (phase.value === 'done') return 1
    if (totalSeconds > 0 && remainingSeconds.value > 0) {
      return Math.min(1, Math.max(0, 1 - remainingSeconds.value / totalSeconds))
    }
    if (timeCapSeconds) return Math.min(1, elapsedSeconds.value / timeCapSeconds)
    return 0
  })

  const notifyRound = (value) => {
    currentRound.value = value
    navigator.vibrate?.(100)
    onRoundChange?.(value)
  }

  const fireDone = () => {
    stop()
    phase.value = 'done'
    if (!doneFired) {
      doneFired = true
      navigator.vibrate?.(200)
      onDone?.()
    }
  }

  const tick = () => {
    const now = Date.now()
    let seg = timeline[segmentIndex]

    // Avanzar segmentos agotados (los de 0 s se saltan)
    while (seg && now >= seg.endAt) {
      segmentIndex += 1
      seg = timeline[segmentIndex]
      if (!seg) {
        fireDone()
        return
      }
      if (seg.round !== currentRound.value) notifyRound(seg.round)
      else navigator.vibrate?.(100)
      phase.value = seg.phase
      onPhaseChange?.(seg.phase)
    }

    const leftMs = Math.max(0, seg.endAt - now)
    elapsedSeconds.value = Math.min(totalSeconds, Math.floor((now - timeline[0].startAt) / 1000))
    remainingSeconds.value = Math.ceil(leftMs / 1000)

    if (timeCapSeconds && elapsedSeconds.value >= timeCapSeconds && mode !== 'countdown') {
      fireDone()
    }
  }

  const run = () => {
    stop()
    isRunning.value = true
    interval = setInterval(tick, 250)
  }

  const stop = () => {
    if (interval !== null) {
      clearInterval(interval)
      interval = null
    }
    isRunning.value = false
  }

  // Construye la línea de tiempo de segmentos según el modo
  const buildTimeline = () => {
    const segments = []
    const push = (phaseName, seconds, round) => {
      if (seconds <= 0) return
      segments.push({ phase: phaseName, seconds, round })
    }

    if (mode === 'countdown') {
      push('work', timeCapSeconds ?? 0, 1)
    } else if (mode === 'intervals' && timerConfig) {
      if (timerConfig.type === 'emom' && timerConfig.intervalSeconds > 0) {
        const count = timeCapSeconds
          ? Math.max(1, Math.floor(timeCapSeconds / timerConfig.intervalSeconds))
          : rounds
        for (let r = 1; r <= count; r++) push('work', timerConfig.intervalSeconds, r)
      } else if (
        timerConfig.type === 'tabata' &&
        timerConfig.workSeconds > 0 &&
        timerConfig.rounds > 0
      ) {
        for (let r = 1; r <= timerConfig.rounds; r++) {
          push('work', timerConfig.workSeconds, r)
          push('rest', timerConfig.restSeconds ?? 0, r)
        }
      } else if (timerConfig.type === 'interval' && timerConfig.workSeconds > 0) {
        const stationCount = Math.max(1, stations)
        const roundCount = Math.max(1, rounds)
        for (let r = 1; r <= roundCount; r++) {
          for (let s = 1; s <= stationCount; s++) {
            push('work', timerConfig.workSeconds, r)
            if (s < stationCount) push('rest', timerConfig.restBetweenStationsSeconds ?? 0, r)
          }
          if (r < roundCount) push('rest', timerConfig.restBetweenRoundsSeconds ?? 0, r + 1)
        }
      } else if (timerConfig.stations > 0 && timerConfig.stationDurationSeconds > 0) {
        const stationCount = Math.max(1, timerConfig.stations)
        for (let s = 1; s <= stationCount; s++) push('work', timerConfig.stationDurationSeconds, s)
      } else {
        // timerConfig desconocido: degrada a countup con timeCap (o abierto)
        push('work', timeCapSeconds ?? 365 * 24 * 3600, 1)
      }
    } else {
      // countup/countdown sin cap: segmento abierto de un año (equivalente a
      // "sin fin" para una sesión; el elapsed sigue derivándose del timestamp)
      push('work', timeCapSeconds ?? 365 * 24 * 3600, 1)
    }

    // Materializar con timestamps absolutos
    let at = Date.now()
    timeline = segments.map((seg) => {
      const item = { ...seg, startAt: at, endAt: at + seg.seconds * 1000 }
      at = item.endAt
      return item
    })
    totalSeconds = timeline.reduce((acc, seg) => acc + seg.seconds, 0)
  }

  const start = () => {
    buildTimeline()
    segmentIndex = 0
    doneFired = false
    if (timeline.length === 0) {
      fireDone()
      return
    }
    phase.value = timeline[0].phase
    currentRound.value = timeline[0].round
    remainingSeconds.value = timeline[0].seconds
    elapsedSeconds.value = 0
    run()
    tick()
  }

  const pause = () => {
    if (interval === null || doneFired) return
    pausedLeftMs = Math.max(0, timeline[segmentIndex].endAt - Date.now())
    stop()
  }

  const resume = () => {
    if (isRunning.value || doneFired || timeline.length === 0) return
    // Reanclar el segmento actual conservando lo que quedaba (sin deriva)
    const seg = timeline[segmentIndex]
    timeline = [
      ...timeline.slice(0, segmentIndex),
      {
        ...seg,
        startAt: Date.now() - (seg.seconds * 1000 - pausedLeftMs),
        endAt: Date.now() + pausedLeftMs,
      },
      ...timeline.slice(segmentIndex + 1),
    ]
    // Recalcular los absolutos de los segmentos posteriores
    let at = timeline[segmentIndex].endAt
    for (let i = segmentIndex + 1; i < timeline.length; i++) {
      timeline[i] = { ...timeline[i], startAt: at, endAt: at + timeline[i].seconds * 1000 }
      at = timeline[i].endAt
    }
    run()
    tick()
  }

  onScopeDispose(stop)

  return {
    elapsedSeconds,
    remainingSeconds,
    currentRound,
    phase,
    progress,
    isRunning,
    start,
    pause,
    resume,
    stop,
  }
}
