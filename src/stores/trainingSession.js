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
      startedAt.value = Date.now()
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

    // Actions
    start,
    completeCurrentStep,
    skipCurrentStep,
    goBack,
    finish,
    reset,
  }
})
