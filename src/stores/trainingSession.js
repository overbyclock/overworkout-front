import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { trainingService } from '@/services/trainings'
import { trainingSessionService } from '@/services/trainingSession'
import { extractErrorMessage } from '@/utils/api-helpers'

export const useTrainingSessionStore = defineStore('trainingSession', () => {
  // State
  const logId = ref(null)
  const trainingId = ref(null)
  const trainingName = ref('')
  const steps = ref([])
  const currentPosition = ref(0)
  const status = ref('idle') // idle | loading | active | finishing | finished | error
  const busy = ref(false)
  const error = ref(null)
  const startedAt = ref(null)
  const summary = ref(null)

  // Getters
  const currentStep = computed(
    () => steps.value.find((s) => s.position === currentPosition.value) ?? null,
  )
  const nextStep = computed(
    () => steps.value.find((s) => s.position === currentPosition.value + 1) ?? null,
  )
  const progress = computed(() =>
    steps.value.length === 0 ? 0 : currentPosition.value / steps.value.length,
  )
  const noPendingSteps = computed(
    () => steps.value.length > 0 && steps.value.every((s) => s.status !== 'pending'),
  )
  const hasError = computed(() => !!error.value)

  // Bloques v4 derivados de los pasos de ejercicio y de benchmark (los rests no
  // llevan blockNumber; en v3 los ejercicios llevan blockNumber pero blockType a
  // null → sin bloques)
  const isBlockStep = (step) =>
    (step.type === 'exercise' || step.type === 'benchmark') && !!step.payload?.blockNumber

  const blocks = computed(() => {
    const byBlock = new Map()
    for (const s of steps.value) {
      const n = s.payload?.blockNumber
      if (!n || !s.payload.blockType) continue
      if (!byBlock.has(n)) {
        byBlock.set(n, {
          number: n,
          type: s.payload.blockType ?? null,
          name: s.payload.blockName ?? null,
          totalBlocks: s.payload.totalBlocks ?? null,
          positions: [],
        })
      }
      if (isBlockStep(s)) byBlock.get(n).positions.push(s.position)
    }
    return [...byBlock.values()].sort((a, b) => a.number - b.number)
  })

  const hasBlocks = computed(() => blocks.value.some((b) => b.type))

  const currentBlock = computed(() => {
    const direct = blocks.value.find((b) => b.positions.includes(currentPosition.value))
    if (direct) return direct

    // Sobre un paso sin bloque propio (rest): los descansos after_block muestran el
    // bloque destino (siguiente exercise, coherente con la tarjeta de transición);
    // los descansos intra-bloque mantienen el bloque del exercise anterior
    const step = steps.value.find((s) => s.position === currentPosition.value)
    const preferNext = step?.payload?.reason === 'after_block'

    const nextExercise = steps.value.find(
      (s) => s.position > currentPosition.value && isBlockStep(s),
    )
    const prevExercise = [...steps.value]
      .reverse()
      .find((s) => s.position < currentPosition.value && isBlockStep(s))

    const anchor = preferNext ? (nextExercise ?? prevExercise) : (prevExercise ?? nextExercise)
    if (!anchor) return null

    return blocks.value.find((b) => b.positions.includes(anchor.position)) ?? null
  })

  const blockProgress = computed(() =>
    blocks.value.map((b) => {
      const blockSteps = steps.value.filter((s) => b.positions.includes(s.position))
      const done = blockSteps.filter((s) => s.status !== 'pending').length
      return {
        ...b,
        total: blockSteps.length,
        done,
        active: b.positions.includes(currentPosition.value),
      }
    }),
  )

  // Actions
  const start = async (id) => {
    status.value = 'loading'
    error.value = null

    try {
      const data = await trainingService.start(id)
      logId.value = data.logId
      trainingId.value = id
      trainingName.value = data.log?.training?.name ?? ''
      steps.value = data.steps ?? []
      currentPosition.value = data.currentPosition ?? 0
      // El inicio real de la sesión lo fija el log del backend: sobrevive a recargas
      const logStartedAt = data.log?.startedAt ? new Date(data.log.startedAt).getTime() : null
      startedAt.value =
        logStartedAt != null && !Number.isNaN(logStartedAt) ? logStartedAt : Date.now()
      status.value = 'active'
    } catch (err) {
      error.value = extractErrorMessage(err)
      status.value = 'error'
      throw err
    }
  }

  const applyStepAction = async (action, scope = 'step') => {
    const step = currentStep.value
    if (!step || busy.value) return

    busy.value = true
    error.value = null

    try {
      const data = await trainingSessionService.stepAction(logId.value, step.id, { action, scope })
      steps.value = data.steps ?? []
      currentPosition.value = data.currentPosition ?? currentPosition.value
    } catch (err) {
      error.value = extractErrorMessage(err)
      throw err
    } finally {
      busy.value = false
    }
  }

  const completeCurrentStep = () => applyStepAction('complete', 'step')

  const skipCurrentStep = (scope = 'step') => applyStepAction('skip', scope)

  const goBack = async () => {
    if (!logId.value || busy.value) return

    busy.value = true
    error.value = null

    try {
      const data = await trainingSessionService.back(logId.value)
      steps.value = data.steps ?? []
      currentPosition.value = data.currentPosition ?? currentPosition.value
    } catch (err) {
      error.value = extractErrorMessage(err)
      throw err
    } finally {
      busy.value = false
    }
  }

  const finish = async () => {
    if (!trainingId.value || status.value === 'finishing' || status.value === 'finished') return

    status.value = 'finishing'
    error.value = null
    const durationSeconds = startedAt.value
      ? Math.round((Date.now() - startedAt.value) / 1000)
      : null

    try {
      const data = await trainingService.complete(trainingId.value, { durationSeconds })
      summary.value = {
        durationSeconds,
        stepsCompleted: data.stepsCompleted ?? 0,
        stepsSkipped: data.stepsSkipped ?? 0,
        xpEarned: data.log?.xpEarned ?? 0,
      }
      status.value = 'finished'
    } catch (err) {
      error.value = extractErrorMessage(err)
      status.value = 'active'
      throw err
    }
  }

  const abandon = async () => {
    if (!logId.value || busy.value) return

    busy.value = true
    error.value = null

    try {
      await trainingSessionService.abandon(logId.value)
      reset()
    } catch (err) {
      error.value = extractErrorMessage(err)
      throw err
    } finally {
      busy.value = false
    }
  }

  const reset = () => {
    logId.value = null
    trainingId.value = null
    trainingName.value = ''
    steps.value = []
    currentPosition.value = 0
    status.value = 'idle'
    busy.value = false
    error.value = null
    startedAt.value = null
    summary.value = null
  }

  return {
    // State
    logId,
    trainingId,
    trainingName,
    steps,
    currentPosition,
    status,
    busy,
    error,
    startedAt,
    summary,

    // Getters
    currentStep,
    nextStep,
    progress,
    noPendingSteps,
    hasError,
    blocks,
    hasBlocks,
    currentBlock,
    blockProgress,

    // Actions
    start,
    completeCurrentStep,
    skipCurrentStep,
    goBack,
    finish,
    abandon,
    reset,
  }
})
