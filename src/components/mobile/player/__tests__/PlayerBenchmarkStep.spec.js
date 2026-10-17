import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import PlayerBenchmarkStep from '../PlayerBenchmarkStep.vue'

const mockNotify = vi.fn()
let dialogOk = true
vi.mock('quasar', () => ({
  useQuasar: () => ({
    notify: mockNotify,
    dialog: () => ({
      onOk: (cb) => {
        if (dialogOk) cb()
        return { onCancel: () => {}, onDismiss: () => {} }
      },
      onCancel: () => ({ onDismiss: () => {} }),
      onDismiss: () => {},
    }),
  }),
}))

const startAttempt = vi.fn()
const logExercise = vi.fn()
const finishAttempt = vi.fn()
const getAttempts = vi.fn()
const deleteAttempt = vi.fn()

vi.mock('@/services/benchmarkAttempts', () => ({
  benchmarkAttemptsService: {
    startAttempt: (...args) => startAttempt(...args),
    logExercise: (...args) => logExercise(...args),
    finishAttempt: (...args) => finishAttempt(...args),
    getAttempts: (...args) => getAttempts(...args),
    deleteAttempt: (...args) => deleteAttempt(...args),
  },
}))

const franStep = () => ({
  id: 10,
  position: 3,
  type: 'benchmark',
  status: 'pending',
  payload: {
    benchmarkId: 12,
    name: 'Fran',
    format: 'for_time',
    timerConfig: null,
    timeCapSeconds: 600,
    rounds: 3,
    restBetweenRoundsSeconds: 0,
    rxWeightMale: '43 kg',
    rxWeightFemale: '30 kg',
    scalingOptions: 'Baja la carga si no mantienes el ritmo',
    partitioningAllowed: false,
    blockNumber: 1,
    totalBlocks: 1,
    blockType: 'wod',
    blockName: 'WOD',
    blockDescription: null,
    exercises: [
      {
        benchmarkExerciseId: 1001,
        exerciseId: 101,
        exerciseName: 'Thruster',
        reps: null,
        repsPattern: '21-15-9',
        distanceMeters: null,
        durationSeconds: null,
        calories: null,
        rxWeightMale: '43 kg',
        rxWeightFemale: '30 kg',
        restSeconds: null,
      },
      {
        benchmarkExerciseId: 1002,
        exerciseId: 102,
        exerciseName: 'Pull-up',
        reps: null,
        repsPattern: '21-15-9',
        distanceMeters: null,
        durationSeconds: null,
        calories: null,
        rxWeightMale: null,
        rxWeightFemale: null,
        restSeconds: null,
      },
    ],
  },
})

const mountStep = (step = franStep()) =>
  mount(PlayerBenchmarkStep, {
    props: { step },
    global: {
      plugins: [createTestingPinia({ createSpy: vi.fn })],
      stubs: {
        'q-icon': { props: ['name'], template: '<span class="q-icon-stub" :data-name="name" />' },
        'q-dialog': {
          props: ['modelValue'],
          emits: ['update:modelValue'],
          template: '<div v-if="modelValue" class="q-dialog-stub"><slot /></div>',
        },
        'q-card': { template: '<div class="q-card-stub"><slot /></div>' },
        'q-card-section': { template: '<div><slot /></div>' },
        'q-card-actions': { template: '<div><slot /></div>' },
        'q-input': {
          props: ['modelValue', 'label', 'type'],
          emits: ['update:modelValue'],
          template:
            '<input class="q-input-stub" :type="type" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
        },
        'q-expansion-item': { template: '<div><slot /></div>' },
        ProgressRing: { template: '<div class="progress-ring-stub"><slot /></div>' },
      },
    },
  })

describe('PlayerBenchmarkStep', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    dialogOk = true
    getAttempts.mockResolvedValue([])
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('muestra el WOD board con el repsPattern en la fase setup', async () => {
    const wrapper = mountStep()
    await flushPromises()

    expect(wrapper.find('[data-testid="wod-name"]').text()).toBe('Fran')
    expect(wrapper.find('[data-testid="wod-format-chip"]').text()).toBe('For Time')
    expect(wrapper.text()).toContain('Thruster')
    expect(wrapper.text()).toContain('21')
    expect(wrapper.text()).toContain('15')
    expect(wrapper.text()).toContain('9')
  })

  it('flujo completo: setup → run (registrar ronda) → finish → guardar → completeCurrentStep', async () => {
    const { useTrainingSessionStore } = await import('@/stores/trainingSession')
    startAttempt.mockResolvedValue({ message: 'ok', attempt: { id: 55, status: 'in_progress' } })
    logExercise.mockResolvedValue({})
    finishAttempt.mockResolvedValue({
      message: 'ok',
      attempt: { id: 55, status: 'completed', scoreDisplay: '4:30' },
    })

    const wrapper = mountStep()
    await flushPromises()

    // Setup: elegir modalidad e iniciar
    await wrapper.find('[data-testid="scaling-rx"]').trigger('click')
    await wrapper.find('[data-testid="btn-start-wod"]').trigger('click')
    await flushPromises()

    expect(startAttempt).toHaveBeenCalledWith(12, 'rx')
    expect(wrapper.find('[data-testid="timer-display"]').exists()).toBe(true)

    // Run: registrar la ronda 1
    await wrapper.find('[data-testid="btn-log-round"]').trigger('click')
    expect(wrapper.find('[data-testid="dialog-log-round"]').exists()).toBe(true)
    await wrapper.find('[data-testid="btn-confirm-round"]').trigger('click')
    await flushPromises()

    expect(logExercise).toHaveBeenCalledTimes(2)
    expect(logExercise).toHaveBeenCalledWith(55, {
      benchmarkExerciseId: 1001,
      roundNumber: 1,
      repsCompleted: 21,
    })
    expect(logExercise).toHaveBeenCalledWith(55, {
      benchmarkExerciseId: 1002,
      roundNumber: 1,
      repsCompleted: 21,
    })

    // Run → finish → guardar
    await wrapper.find('[data-testid="btn-finish-wod"]').trigger('click')
    await flushPromises()
    expect(wrapper.find('[data-testid="input-total-time"]').exists()).toBe(true)

    await wrapper.find('[data-testid="btn-save-result"]').trigger('click')
    await flushPromises()

    expect(finishAttempt).toHaveBeenCalledWith(
      55,
      expect.objectContaining({ status: 'completed', totalTimeSeconds: expect.any(Number) }),
    )
    expect(wrapper.find('[data-testid="summary-score"]').text()).toBe('4:30')

    // Resumen → continuar completa el paso del player
    await wrapper.find('[data-testid="btn-continue"]').trigger('click')
    await flushPromises()
    const store = useTrainingSessionStore()
    expect(store.completeCurrentStep).toHaveBeenCalledTimes(1)
  })

  it('con un intento in_progress previo ofrece retomar o descartar', async () => {
    getAttempts.mockResolvedValue([
      { id: 77, status: 'in_progress', startedAt: new Date(Date.now() - 60000).toISOString() },
    ])
    const wrapper = mountStep()
    await flushPromises()

    expect(wrapper.find('[data-testid="resume-banner"]').exists()).toBe(true)

    // Retomar: pasa a run con ese intento sin llamar a start
    await wrapper.find('[data-testid="btn-resume"]').trigger('click')
    expect(startAttempt).not.toHaveBeenCalled()
    expect(wrapper.find('[data-testid="timer-display"]').exists()).toBe(true)
  })

  it('descartar el intento previo permite iniciar de cero', async () => {
    getAttempts.mockResolvedValue([
      { id: 77, status: 'in_progress', startedAt: new Date().toISOString() },
    ])
    deleteAttempt.mockResolvedValue({})
    const wrapper = mountStep()
    await flushPromises()

    await wrapper.find('[data-testid="btn-discard"]').trigger('click')
    await flushPromises()

    expect(deleteAttempt).toHaveBeenCalledWith(77)
    expect(wrapper.find('[data-testid="resume-banner"]').exists()).toBe(false)
  })

  it('permite cerrar el intento como DNF', async () => {
    startAttempt.mockResolvedValue({ attempt: { id: 55, status: 'in_progress' } })
    finishAttempt.mockResolvedValue({ attempt: { id: 55, status: 'dnf' } })
    const wrapper = mountStep()
    await flushPromises()

    await wrapper.find('[data-testid="scaling-beginner"]').trigger('click')
    await wrapper.find('[data-testid="btn-start-wod"]').trigger('click')
    await flushPromises()

    await wrapper.find('[data-testid="btn-finish-wod"]').trigger('click')
    await flushPromises()
    await wrapper.find('[data-testid="toggle-dnf"]').trigger('click')
    await wrapper.find('[data-testid="btn-save-result"]').trigger('click')
    await flushPromises()

    expect(finishAttempt).toHaveBeenCalledWith(55, expect.objectContaining({ status: 'dnf' }))
    expect(wrapper.text()).toContain('DNF')
  })

  it('si el ejercicio no trae benchmarkExerciseId usa exerciseId como fallback', async () => {
    startAttempt.mockResolvedValue({ attempt: { id: 55, status: 'in_progress' } })
    logExercise.mockResolvedValue({})
    finishAttempt.mockResolvedValue({ attempt: { id: 55, status: 'completed' } })

    const step = franStep()
    delete step.payload.exercises[0].benchmarkExerciseId
    const wrapper = mountStep(step)
    await flushPromises()

    await wrapper.find('[data-testid="scaling-rx"]').trigger('click')
    await wrapper.find('[data-testid="btn-start-wod"]').trigger('click')
    await flushPromises()

    await wrapper.find('[data-testid="btn-log-round"]').trigger('click')
    await wrapper.find('[data-testid="btn-confirm-round"]').trigger('click')
    await flushPromises()

    expect(logExercise).toHaveBeenCalledWith(55, {
      benchmarkExerciseId: 101,
      roundNumber: 1,
      repsCompleted: 21,
    })
  })

  it('notifica si el inicio del intento falla', async () => {
    startAttempt.mockRejectedValue(new Error('boom'))
    const wrapper = mountStep()
    await flushPromises()

    await wrapper.find('[data-testid="scaling-rx"]').trigger('click')
    await wrapper.find('[data-testid="btn-start-wod"]').trigger('click')
    await flushPromises()

    expect(mockNotify).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'negative', message: 'No se pudo iniciar el WOD' }),
    )
    expect(wrapper.find('[data-testid="wod-name"]').exists()).toBe(true)
  })

  it('al desmontarse en fase run cierra el intento como DNF en segundo plano', async () => {
    startAttempt.mockResolvedValue({ attempt: { id: 55, status: 'in_progress' } })
    finishAttempt.mockResolvedValue({ attempt: { id: 55, status: 'dnf' } })
    const wrapper = mountStep()
    await flushPromises()

    await wrapper.find('[data-testid="scaling-rx"]').trigger('click')
    await wrapper.find('[data-testid="btn-start-wod"]').trigger('click')
    await flushPromises()

    wrapper.unmount()
    await flushPromises()

    expect(finishAttempt).toHaveBeenCalledWith(55, { status: 'dnf' })
  })
})
