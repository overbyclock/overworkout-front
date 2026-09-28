import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useTrainingSessionStore } from '../trainingSession'
import { trainingService } from '@/services/trainings'
import { trainingSessionService } from '@/services/trainingSession'

vi.mock('@/services/trainings', () => ({
  trainingService: {
    start: vi.fn(),
    complete: vi.fn(),
  },
}))

vi.mock('@/services/trainingSession', () => ({
  trainingSessionService: {
    stepAction: vi.fn(),
    back: vi.fn(),
    abandon: vi.fn(),
  },
}))

const makeExerciseStep = (overrides = {}) => ({
  id: 1,
  position: 0,
  type: 'exercise',
  status: 'pending',
  completedAt: null,
  payload: {
    exerciseId: 10,
    exerciseName: 'Wall Push Up',
    setNumber: 1,
    totalSets: 2,
    reps: 10,
    durationSeconds: null,
    lapNumber: 1,
    totalLaps: 1,
    blockNumber: 1,
    totalBlocks: 1,
  },
  ...overrides,
})

const makeRestStep = (overrides = {}) => ({
  id: 2,
  position: 1,
  type: 'rest',
  status: 'pending',
  completedAt: null,
  payload: { restSeconds: 60, reason: 'between_sets', nextExerciseName: 'Wall Push Up' },
  ...overrides,
})

const threeSteps = () => [
  makeExerciseStep(),
  makeRestStep(),
  makeExerciseStep({
    id: 3,
    position: 2,
    payload: {
      exerciseId: 10,
      exerciseName: 'Wall Push Up',
      setNumber: 2,
      totalSets: 2,
      reps: 10,
      durationSeconds: null,
      lapNumber: 1,
      totalLaps: 1,
      blockNumber: 1,
      totalBlocks: 1,
    },
  }),
]

const v4Steps = () => [
  makeExerciseStep({
    id: 1,
    position: 0,
    payload: {
      exerciseId: 10,
      exerciseName: 'Movilidad de hombro',
      setNumber: 1,
      totalSets: 1,
      reps: 10,
      durationSeconds: null,
      lapNumber: 1,
      totalLaps: 1,
      blockNumber: 1,
      totalBlocks: 2,
      blockType: 'preparacion',
      blockName: 'Preparación y movilidad',
    },
  }),
  makeRestStep({ id: 2, position: 1 }),
  makeExerciseStep({
    id: 3,
    position: 2,
    payload: {
      exerciseId: 11,
      exerciseName: 'Flexiones',
      setNumber: 1,
      totalSets: 3,
      reps: 8,
      durationSeconds: null,
      lapNumber: 1,
      totalLaps: 1,
      blockNumber: 2,
      totalBlocks: 2,
      blockType: 'principal',
      blockName: 'Fuerza — Empuje',
    },
  }),
  makeRestStep({
    id: 4,
    position: 3,
    payload: { restSeconds: 60, reason: 'after_block', nextExerciseName: null },
  }),
]

const startResponse = () => ({
  message: 'Sesión iniciada correctamente',
  log: { id: 99, training: { id: 42, name: 'Sesión A' }, xpEarned: 0 },
  logId: 99,
  currentPosition: 0,
  steps: threeSteps(),
})

describe('TrainingSession Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('inicializa con el estado por defecto', () => {
    const store = useTrainingSessionStore()

    expect(store.logId).toBeNull()
    expect(store.steps).toEqual([])
    expect(store.currentPosition).toBe(0)
    expect(store.status).toBe('idle')
    expect(store.busy).toBe(false)
    expect(store.currentStep).toBeNull()
  })

  it('start guarda logId, pasos y posición y pasa a active', async () => {
    trainingService.start.mockResolvedValue(startResponse())
    const store = useTrainingSessionStore()

    await store.start(42)

    expect(trainingService.start).toHaveBeenCalledWith(42)
    expect(store.logId).toBe(99)
    expect(store.trainingName).toBe('Sesión A')
    expect(store.steps).toHaveLength(3)
    expect(store.currentPosition).toBe(0)
    expect(store.status).toBe('active')
    expect(store.startedAt).not.toBeNull()
  })

  it('start usa el startedAt del log cuando viene en la respuesta', async () => {
    const response = startResponse()
    response.log.startedAt = '2026-06-23T10:00:00+00:00'
    trainingService.start.mockResolvedValue(response)
    const store = useTrainingSessionStore()

    await store.start(42)

    expect(store.startedAt).toBe(new Date('2026-06-23T10:00:00+00:00').getTime())
  })

  it('start cae a Date.now si el log no trae startedAt', async () => {
    trainingService.start.mockResolvedValue(startResponse())
    const store = useTrainingSessionStore()
    const before = Date.now()

    await store.start(42)

    expect(store.startedAt).toBeGreaterThanOrEqual(before)
  })

  it('start ante error pasa a status error y relanza', async () => {
    trainingService.start.mockRejectedValue(new Error('Network error'))
    const store = useTrainingSessionStore()

    await expect(store.start(42)).rejects.toThrow('Network error')
    expect(store.status).toBe('error')
    expect(store.error).toBeTruthy()
  })

  it('completeCurrentStep llama a stepAction y reemplaza el estado con la respuesta', async () => {
    trainingService.start.mockResolvedValue(startResponse())
    trainingSessionService.stepAction.mockResolvedValue({
      message: 'Paso actualizado correctamente',
      currentPosition: 1,
      steps: [
        makeExerciseStep({ status: 'completed', completedAt: '2026-07-17T10:00:00+00:00' }),
        makeRestStep(),
        makeExerciseStep({ id: 3, position: 2 }),
      ],
    })
    const store = useTrainingSessionStore()
    await store.start(42)

    await store.completeCurrentStep()

    expect(trainingSessionService.stepAction).toHaveBeenCalledWith(99, 1, {
      action: 'complete',
      scope: 'step',
    })
    expect(store.currentPosition).toBe(1)
    expect(store.steps[0].status).toBe('completed')
    expect(store.busy).toBe(false)
  })

  it('skipCurrentStep envía el scope exercise', async () => {
    trainingService.start.mockResolvedValue(startResponse())
    trainingSessionService.stepAction.mockResolvedValue({
      message: 'Paso actualizado correctamente',
      currentPosition: 3,
      steps: threeSteps().map((s) => ({ ...s, status: 'skipped' })),
    })
    const store = useTrainingSessionStore()
    await store.start(42)

    await store.skipCurrentStep('exercise')

    expect(trainingSessionService.stepAction).toHaveBeenCalledWith(99, 1, {
      action: 'skip',
      scope: 'exercise',
    })
    expect(store.currentPosition).toBe(3)
  })

  it('goBack llama a back y reemplaza el estado', async () => {
    trainingService.start.mockResolvedValue(startResponse())
    trainingSessionService.back.mockResolvedValue({
      message: 'Paso anterior reabierto',
      currentPosition: 0,
      steps: threeSteps(),
    })
    const store = useTrainingSessionStore()
    await store.start(42)
    store.currentPosition = 1

    await store.goBack()

    expect(trainingSessionService.back).toHaveBeenCalledWith(99)
    expect(store.currentPosition).toBe(0)
  })

  it('goBack no hace nada sin sesión activa', async () => {
    const store = useTrainingSessionStore()

    await store.goBack()

    expect(trainingSessionService.back).not.toHaveBeenCalled()
  })

  it('finish envía durationSeconds y guarda el resumen', async () => {
    trainingService.start.mockResolvedValue(startResponse())
    trainingService.complete.mockResolvedValue({
      message: 'Sesión completada correctamente',
      log: { id: 99, xpEarned: 50 },
      stepsCompleted: 2,
      stepsSkipped: 1,
    })
    const store = useTrainingSessionStore()
    await store.start(42)

    await store.finish()

    expect(trainingService.complete).toHaveBeenCalledWith(42, {
      durationSeconds: expect.any(Number),
    })
    expect(store.status).toBe('finished')
    expect(store.summary).toEqual({
      durationSeconds: expect.any(Number),
      stepsCompleted: 2,
      stepsSkipped: 1,
      xpEarned: 50,
    })
  })

  it('abandon marca la sesión como abandonada y resetea el estado', async () => {
    trainingService.start.mockResolvedValue(startResponse())
    trainingSessionService.abandon.mockResolvedValue({
      message: 'Sesión abandonada correctamente',
      logId: 99,
      status: 'abandoned',
    })
    const store = useTrainingSessionStore()
    await store.start(42)

    await store.abandon()

    expect(trainingSessionService.abandon).toHaveBeenCalledWith(99)
    expect(store.logId).toBeNull()
    expect(store.steps).toEqual([])
    expect(store.status).toBe('idle')
    expect(store.startedAt).toBeNull()
  })

  it('abandon sin sesión activa no llama al servicio', async () => {
    const store = useTrainingSessionStore()

    await store.abandon()

    expect(trainingSessionService.abandon).not.toHaveBeenCalled()
  })

  it('abandon ante error relanza y mantiene el estado', async () => {
    trainingService.start.mockResolvedValue(startResponse())
    trainingSessionService.abandon.mockRejectedValue(new Error('Network error'))
    const store = useTrainingSessionStore()
    await store.start(42)

    await expect(store.abandon()).rejects.toThrow('Network error')
    expect(store.logId).toBe(99)
    expect(store.status).toBe('active')
  })

  it('getters: currentStep, nextStep, progress y noPendingSteps', async () => {
    trainingService.start.mockResolvedValue(startResponse())
    const store = useTrainingSessionStore()
    await store.start(42)

    expect(store.currentStep.id).toBe(1)
    expect(store.nextStep.id).toBe(2)
    expect(store.progress).toBe(0)
    expect(store.noPendingSteps).toBe(false)

    store.currentPosition = 2
    expect(store.currentStep.id).toBe(3)
    expect(store.nextStep).toBeNull()
    expect(store.progress).toBeCloseTo(2 / 3)

    store.steps = threeSteps().map((s) => ({ ...s, status: 'completed' }))
    expect(store.noPendingSteps).toBe(true)
  })

  it('reset devuelve el store al estado inicial', async () => {
    trainingService.start.mockResolvedValue(startResponse())
    const store = useTrainingSessionStore()
    await store.start(42)

    store.reset()

    expect(store.logId).toBeNull()
    expect(store.steps).toEqual([])
    expect(store.status).toBe('idle')
  })

  it('deriva los bloques desde los pasos de ejercicio', () => {
    const store = useTrainingSessionStore()
    store.steps = v4Steps()
    store.currentPosition = 2

    expect(store.blocks).toHaveLength(2)
    expect(store.blocks[0]).toMatchObject({
      number: 1,
      type: 'preparacion',
      name: 'Preparación y movilidad',
    })
    expect(store.hasBlocks).toBe(true)
    expect(store.currentBlock.number).toBe(2)
  })

  it('degrada a sin bloques cuando los pasos no llevan blockType (v3)', () => {
    const store = useTrainingSessionStore()
    store.steps = [makeExerciseStep(), makeRestStep()]

    expect(store.blocks).toEqual([])
    expect(store.hasBlocks).toBe(false)
    expect(store.currentBlock).toBeNull()
    expect(store.blockProgress).toEqual([])
  })

  it('currentBlock sobre un rest intra-bloque mantiene el bloque actual', () => {
    const store = useTrainingSessionStore()
    store.steps = v4Steps()
    store.currentPosition = 1 // rest between_sets entre el exercise del bloque 1 y el del 2

    expect(store.currentBlock.number).toBe(1)
  })

  it('currentBlock sobre un rest after_block muestra el bloque destino', () => {
    const store = useTrainingSessionStore()
    const steps = v4Steps()
    // after_block entre bloques: el rest pasa a estar entre el bloque 1 y el 2
    steps[1] = makeRestStep({
      id: 2,
      position: 1,
      payload: { restSeconds: 60, reason: 'after_block', nextExerciseName: 'Flexiones' },
    })
    store.steps = steps
    store.currentPosition = 1

    expect(store.currentBlock.number).toBe(2)

    // after_block al final de la sesión: sin siguiente exercise, cae al bloque anterior
    store.steps = v4Steps()
    store.currentPosition = 3

    expect(store.currentBlock.number).toBe(2)
  })

  it('blockProgress expone done, total y active por bloque', () => {
    const store = useTrainingSessionStore()
    const steps = v4Steps()
    steps[0] = { ...steps[0], status: 'completed', completedAt: '2026-07-29T10:00:00+00:00' }
    store.steps = steps
    store.currentPosition = 2

    expect(store.blockProgress).toHaveLength(2)
    expect(store.blockProgress[0]).toMatchObject({ number: 1, total: 1, done: 1, active: false })
    expect(store.blockProgress[1]).toMatchObject({ number: 2, total: 1, done: 0, active: true })
  })
})
