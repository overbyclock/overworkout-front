import { ref, computed, onScopeDispose } from 'vue'

/**
 * Cuenta atrás en segundos, resistente a deriva (calcula con timestamps).
 * Al llegar a 0 vibra (si el dispositivo lo soporta) y llama onDone una sola vez.
 *
 * @param {{ onDone?: () => void }} options
 */
export function useCountdown({ onDone } = {}) {
  const remaining = ref(0)
  const total = ref(0)
  const isRunning = ref(false)
  let endAt = 0
  let pausedRemainingMs = 0
  let interval = null
  let doneFired = false

  const progress = computed(() => (total.value === 0 ? 0 : 1 - remaining.value / total.value))

  const stop = () => {
    if (interval !== null) {
      clearInterval(interval)
      interval = null
    }
    isRunning.value = false
  }

  const tick = () => {
    const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000))
    remaining.value = left

    if (left <= 0) {
      stop()
      if (!doneFired) {
        doneFired = true
        navigator.vibrate?.(200)
        onDone?.()
      }
    }
  }

  const run = () => {
    stop()
    isRunning.value = true
    interval = setInterval(tick, 250)
  }

  const start = (seconds) => {
    total.value = seconds
    remaining.value = seconds
    endAt = Date.now() + seconds * 1000
    doneFired = false
    run()
  }

  const prime = (seconds) => {
    stop()
    total.value = seconds
    remaining.value = seconds
    pausedRemainingMs = seconds * 1000
    doneFired = false
  }

  const pause = () => {
    if (interval === null) return
    pausedRemainingMs = Math.max(0, endAt - Date.now())
    remaining.value = Math.ceil(pausedRemainingMs / 1000)
    stop()
  }

  const resume = () => {
    if (isRunning.value || doneFired || remaining.value <= 0) return
    endAt = Date.now() + pausedRemainingMs
    run()
    tick()
  }

  const addTime = (seconds) => {
    if (interval === null) return
    endAt += seconds * 1000
    total.value += seconds
    tick()
  }

  onScopeDispose(stop)

  return { remaining, total, progress, isRunning, start, prime, pause, resume, stop, addTime }
}
