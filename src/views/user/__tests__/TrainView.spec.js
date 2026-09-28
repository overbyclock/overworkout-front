import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { setActivePinia, createPinia } from 'pinia'
import TrainView from '../TrainView.vue'
import { trainingService } from '@/services/trainings'
import { trainingSessionService } from '@/services/trainingSession'
import { exerciseService } from '@/services/exercises'
import { usePlayerSettings } from '@/composables/usePlayerSettings'
import { STORAGE_KEYS } from '@/utils/constants'

const pushMock = vi.fn()
const backMock = vi.fn()

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { sessionId: '42' } }),
  useRouter: () => ({ push: pushMock, back: backMock }),
}))

let dialogBehavior = 'ok'
let dialogPayload
const dialogMock = vi.fn(() => {
  const api = {
    onOk(cb) {
      if (dialogBehavior === 'ok') cb(dialogPayload)
      return api
    },
    onCancel(cb) {
      if (dialogBehavior === 'cancel') cb()
      return api
    },
    onDismiss() {
      return api
    },
  }
  return api
})

vi.mock('quasar', () => ({
  useQuasar: () => ({ notify: vi.fn(), dialog: dialogMock }),
}))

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

vi.mock('@/services/exercises', () => ({
  exerciseService: { getById: vi.fn() },
}))

const exerciseStep = (overrides = {}) => ({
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

const restStep = (overrides = {}) => ({
  id: 2,
  position: 1,
  type: 'rest',
  status: 'pending',
  completedAt: null,
  payload: { restSeconds: 60, reason: 'between_sets', nextExerciseName: 'Wall Push Up' },
  ...overrides,
})

const startResponse = (steps) => ({
  message: 'Sesión iniciada correctamente',
  log: { id: 99, training: { id: 42, name: 'Sesión A' }, xpEarned: 0 },
  logId: 99,
  currentPosition: 0,
  steps,
})

const mountView = () =>
  mount(TrainView, {
    global: {
      stubs: {
        'q-icon': { props: ['name'], template: '<span class="q-icon-stub" :data-name="name" />' },
        'q-spinner': { template: '<span class="q-spinner-stub" />' },
        ExerciseGuideSheet: {
          props: ['modelValue', 'exercise', 'loading'],
          template: '<div v-if="modelValue" data-testid="guide-sheet">{{ exercise?.name }}</div>',
        },
      },
    },
  })

describe('TrainView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    dialogBehavior = 'ok'
    dialogPayload = undefined
    window.history.replaceState({}, '')
    usePlayerSettings().setAutoPlay(true)
  })

  it('muestra el toggle de modo automático durante la sesión activa', async () => {
    trainingService.start.mockResolvedValue(startResponse([exerciseStep(), restStep()]))
    const wrapper = mountView()
    await flushPromises()

    const toggle = wrapper.find('[data-testid="autoplay-toggle"]')
    expect(toggle.exists()).toBe(true)
    expect(toggle.attributes('aria-pressed')).toBe('true')
    expect(toggle.text()).toContain('Automático')
  })

  it('el toggle cambia a modo manual y persiste el ajuste', async () => {
    trainingService.start.mockResolvedValue(startResponse([exerciseStep(), restStep()]))
    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('[data-testid="autoplay-toggle"]').trigger('click')

    const toggle = wrapper.find('[data-testid="autoplay-toggle"]')
    expect(usePlayerSettings().autoPlay.value).toBe(false)
    expect(localStorage.getItem(STORAGE_KEYS.PLAYER_AUTOPLAY)).toBe('0')
    expect(toggle.attributes('aria-pressed')).toBe('false')
    expect(toggle.text()).toContain('Manual')
  })

  it('el toggle refleja el ajuste manual persistido', async () => {
    usePlayerSettings().setAutoPlay(false)
    trainingService.start.mockResolvedValue(startResponse([exerciseStep(), restStep()]))
    const wrapper = mountView()
    await flushPromises()

    const toggle = wrapper.find('[data-testid="autoplay-toggle"]')
    expect(toggle.attributes('aria-pressed')).toBe('false')
    expect(toggle.text()).toContain('Manual')
  })

  it('muestra el diálogo de confirmación antes de arrancar la sesión', async () => {
    dialogBehavior = 'pending'
    mountView()
    await flushPromises()

    expect(dialogMock).toHaveBeenCalledTimes(1)
    expect(dialogMock).toHaveBeenCalledWith(
      expect.objectContaining({ component: expect.anything() }),
    )
    expect(trainingService.start).not.toHaveBeenCalled()
  })

  it('al aceptar el diálogo arranca la sesión una sola vez', async () => {
    trainingService.start.mockResolvedValue(startResponse([exerciseStep(), restStep()]))
    mountView()
    await flushPromises()

    expect(dialogMock).toHaveBeenCalledTimes(1)
    expect(trainingService.start).toHaveBeenCalledTimes(1)
    expect(trainingService.start).toHaveBeenCalledWith(42)
  })

  it('al cancelar el diálogo no arranca la sesión y vuelve atrás', async () => {
    window.history.replaceState({ back: '/user/explore' }, '')
    dialogBehavior = 'cancel'
    mountView()
    await flushPromises()

    expect(trainingService.start).not.toHaveBeenCalled()
    expect(backMock).toHaveBeenCalledTimes(1)
    expect(pushMock).not.toHaveBeenCalled()
  })

  it('al cancelar el diálogo sin historial navega al home', async () => {
    dialogBehavior = 'cancel'
    mountView()
    await flushPromises()

    expect(trainingService.start).not.toHaveBeenCalled()
    expect(backMock).not.toHaveBeenCalled()
    expect(pushMock).toHaveBeenCalledWith({ name: 'user-home' })
  })

  it('arranca la sesión y muestra el paso de ejercicio actual', async () => {
    trainingService.start.mockResolvedValue(startResponse([exerciseStep(), restStep()]))
    const wrapper = mountView()
    await flushPromises()

    expect(trainingService.start).toHaveBeenCalledWith(42)
    expect(wrapper.find('[data-testid="player-exercise-step"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Wall Push Up')
  })

  it('muestra barra segmentada y etiqueta de bloque en sesiones v4', async () => {
    const steps = [
      exerciseStep({
        payload: {
          ...exerciseStep().payload,
          blockNumber: 1,
          totalBlocks: 2,
          blockType: 'preparacion',
          blockName: 'Preparación',
        },
      }),
      exerciseStep({
        id: 3,
        position: 1,
        payload: {
          ...exerciseStep().payload,
          blockNumber: 2,
          totalBlocks: 2,
          blockType: 'principal',
          blockName: 'Principal',
        },
      }),
    ]
    trainingService.start.mockResolvedValue(startResponse(steps))
    const wrapper = mountView()
    await flushPromises()

    const label = wrapper.find('[data-testid="block-label"]')
    expect(label.exists()).toBe(true)
    expect(label.text()).toContain('Bloque 1 de 2')
    expect(label.text()).toContain('Preparación')
    expect(wrapper.findAll('.train-view__progress-segment')).toHaveLength(2)
  })

  it('no muestra etiqueta de bloque en sesiones v3 sin blockType', async () => {
    trainingService.start.mockResolvedValue(startResponse([exerciseStep(), restStep()]))
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-testid="block-label"]').exists()).toBe(false)
    expect(wrapper.findAll('.train-view__progress-segment')).toHaveLength(0)
  })

  it('muestra el paso de descanso cuando el paso actual es rest', async () => {
    trainingService.start.mockResolvedValue(startResponse([restStep({ position: 0 })]))
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-testid="player-rest-step"]').exists()).toBe(true)
  })

  it('al completar el último paso finaliza y muestra el resumen', async () => {
    trainingService.start.mockResolvedValue(startResponse([exerciseStep()]))
    trainingSessionService.stepAction.mockResolvedValue({
      message: 'Paso actualizado correctamente',
      currentPosition: 1,
      steps: [exerciseStep({ status: 'completed' })],
    })
    trainingService.complete.mockResolvedValue({
      message: 'Sesión completada correctamente',
      log: { id: 99, xpEarned: 50 },
      stepsCompleted: 1,
      stepsSkipped: 0,
    })
    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('[data-testid="btn-complete"]').trigger('click')
    await flushPromises()

    expect(trainingService.complete).toHaveBeenCalledWith(42, {
      durationSeconds: expect.any(Number),
    })
    expect(wrapper.find('[data-testid="player-summary"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="summary-xp"]').text()).toBe('+50')
  })

  it('muestra el estado de error si start falla', async () => {
    trainingService.start.mockRejectedValue(new Error('Network error'))
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-testid="btn-retry"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="player-exercise-step"]').exists()).toBe(false)
  })

  it('auto-finaliza al entrar si todos los pasos ya están completados', async () => {
    const steps = [exerciseStep({ status: 'completed' }), restStep({ status: 'completed' })]
    trainingService.start.mockResolvedValue({ ...startResponse(steps), currentPosition: 1 })
    trainingService.complete.mockResolvedValue({
      message: 'Sesión completada correctamente',
      log: { id: 99, xpEarned: 50 },
      stepsCompleted: 2,
      stepsSkipped: 0,
    })
    const wrapper = mountView()
    await flushPromises()

    expect(trainingService.complete).toHaveBeenCalledWith(42, {
      durationSeconds: expect.any(Number),
    })
    expect(wrapper.find('[data-testid="player-summary"]').exists()).toBe(true)
  })

  it('muestra reintento cuando finish falla y finaliza al reintentar', async () => {
    trainingService.start.mockResolvedValue(startResponse([exerciseStep()]))
    trainingSessionService.stepAction.mockResolvedValue({
      message: 'Paso actualizado correctamente',
      currentPosition: 1,
      steps: [exerciseStep({ status: 'completed' })],
    })
    trainingService.complete.mockRejectedValueOnce(new Error('Network error'))
    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('[data-testid="btn-complete"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-testid="btn-finish-retry"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="player-summary"]').exists()).toBe(false)

    trainingService.complete.mockResolvedValue({
      log: { xpEarned: 50 },
      stepsCompleted: 1,
      stepsSkipped: 0,
    })
    await wrapper.find('[data-testid="btn-finish-retry"]').trigger('click')
    await flushPromises()

    expect(wrapper.find('[data-testid="player-summary"]').exists()).toBe(true)
  })

  it('abre la guía del ejercicio actual al pulsar su nombre', async () => {
    trainingService.start.mockResolvedValue(startResponse([exerciseStep(), restStep()]))
    exerciseService.getById.mockResolvedValue({ id: 10, name: 'Wall Push Up' })
    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('[data-testid="exercise-name"]').trigger('click')
    await flushPromises()

    expect(exerciseService.getById).toHaveBeenCalledWith(10)
    expect(wrapper.find('[data-testid="guide-sheet"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="guide-sheet"]').text()).toContain('Wall Push Up')
  })

  it('desde un descanso abre la guía del siguiente ejercicio', async () => {
    const steps = [restStep({ position: 0 }), exerciseStep({ id: 3, position: 1 })]
    trainingService.start.mockResolvedValue(startResponse(steps))
    exerciseService.getById.mockResolvedValue({ id: 10, name: 'Wall Push Up' })
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-testid="player-rest-step"]').exists()).toBe(true)
    await wrapper.find('[data-testid="rest-next-link"]').trigger('click')
    await flushPromises()

    expect(exerciseService.getById).toHaveBeenCalledWith(10)
    expect(wrapper.find('[data-testid="guide-sheet"]').exists()).toBe(true)
  })

  it('no llama al servicio si el paso no tiene exerciseId', async () => {
    const step = exerciseStep()
    delete step.payload.exerciseId
    trainingService.start.mockResolvedValue(startResponse([step, restStep()]))
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-testid="exercise-name"]').exists()).toBe(false)
    expect(exerciseService.getById).not.toHaveBeenCalled()
  })

  it('el cronómetro muestra el tiempo real desde el startedAt del log', async () => {
    const response = startResponse([exerciseStep()])
    response.log.startedAt = new Date(Date.now() - 90000).toISOString()
    trainingService.start.mockResolvedValue(response)
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('.train-view__timer').text()).toBe('01:30')
  })

  it('la ✕ abre el diálogo de salida sin tocar la sesión por sí solo', async () => {
    trainingService.start.mockResolvedValue(startResponse([exerciseStep()]))
    const wrapper = mountView()
    await flushPromises()
    dialogMock.mockClear()
    dialogBehavior = 'pending'

    await wrapper.find('[data-testid="btn-close-view"]').trigger('click')
    await flushPromises()

    expect(dialogMock).toHaveBeenCalledTimes(1)
    expect(dialogMock).toHaveBeenCalledWith(
      expect.objectContaining({ component: expect.anything() }),
    )
    expect(trainingService.complete).not.toHaveBeenCalled()
    expect(trainingSessionService.abandon).not.toHaveBeenCalled()
    expect(pushMock).not.toHaveBeenCalled()
    expect(backMock).not.toHaveBeenCalled()
  })

  it('elegir Finalizar en el diálogo de salida cierra la sesión y muestra el resumen', async () => {
    dialogPayload = 'finish'
    trainingService.start.mockResolvedValue(startResponse([exerciseStep(), restStep()]))
    trainingService.complete.mockResolvedValue({
      message: 'Sesión completada correctamente',
      log: { id: 99, xpEarned: 50 },
      stepsCompleted: 1,
      stepsSkipped: 1,
    })
    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('[data-testid="btn-close-view"]').trigger('click')
    await flushPromises()

    expect(trainingService.complete).toHaveBeenCalledWith(42, {
      durationSeconds: expect.any(Number),
    })
    expect(wrapper.find('[data-testid="player-summary"]').exists()).toBe(true)
  })

  it('elegir Abandonar descarta la sesión y vuelve al home', async () => {
    dialogPayload = 'abandon'
    trainingService.start.mockResolvedValue(startResponse([exerciseStep()]))
    trainingSessionService.abandon.mockResolvedValue({
      message: 'Sesión abandonada correctamente',
      logId: 99,
      status: 'abandoned',
    })
    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('[data-testid="btn-close-view"]').trigger('click')
    await flushPromises()

    expect(trainingSessionService.abandon).toHaveBeenCalledWith(99)
    expect(trainingService.complete).not.toHaveBeenCalled()
    expect(pushMock).toHaveBeenCalledWith({ name: 'user-home' })
  })

  it('elegir Salir y continuar luego sale sin tocar la sesión', async () => {
    dialogPayload = 'leave'
    trainingService.start.mockResolvedValue(startResponse([exerciseStep()]))
    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('[data-testid="btn-close-view"]').trigger('click')
    await flushPromises()

    expect(trainingService.complete).not.toHaveBeenCalled()
    expect(trainingSessionService.abandon).not.toHaveBeenCalled()
    expect(pushMock).toHaveBeenCalledWith({ name: 'user-home' })
  })

  it('cancelar el diálogo de salida mantiene la sesión activa en el player', async () => {
    trainingService.start.mockResolvedValue(startResponse([exerciseStep()]))
    const wrapper = mountView()
    await flushPromises()
    dialogBehavior = 'cancel'

    await wrapper.find('[data-testid="btn-close-view"]').trigger('click')
    await flushPromises()

    expect(trainingService.complete).not.toHaveBeenCalled()
    expect(trainingSessionService.abandon).not.toHaveBeenCalled()
    expect(pushMock).not.toHaveBeenCalled()
    expect(backMock).not.toHaveBeenCalled()
    expect(wrapper.find('[data-testid="player-exercise-step"]').exists()).toBe(true)
  })
})
