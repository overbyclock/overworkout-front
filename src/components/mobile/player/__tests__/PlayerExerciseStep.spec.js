import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import PlayerExerciseStep from '../PlayerExerciseStep.vue'
import { usePlayerSettings } from '@/composables/usePlayerSettings'

vi.mock('@/services/exercises', () => ({
  exerciseService: {
    getById: vi.fn().mockResolvedValue({
      id: 10,
      name: 'Wall Push Up',
      movementStandards: 'Cuerpo en línea recta de cabeza a talones',
      commonFaults: ['Dejar caer las caderas', 'No bajar el pecho'],
    }),
  },
}))

const repStep = () => ({
  id: 1,
  position: 0,
  type: 'exercise',
  status: 'pending',
  payload: {
    exerciseId: 10,
    exerciseName: 'Wall Push Up',
    setNumber: 2,
    totalSets: 3,
    reps: 10,
    durationSeconds: null,
    lapNumber: 1,
    totalLaps: 1,
    blockNumber: 1,
    totalBlocks: 1,
    blockType: 'principal',
    blockName: 'Fuerza — Empuje',
    notes: 'Rango 8-10 reps',
    media: 'https://img.test/x.jpg',
  },
})

const timedStep = () => ({
  id: 4,
  position: 3,
  type: 'exercise',
  status: 'pending',
  payload: {
    exerciseId: 11,
    exerciseName: 'High Plank',
    setNumber: 1,
    totalSets: 3,
    reps: null,
    durationSeconds: 30,
    lapNumber: 1,
    totalLaps: 1,
    blockNumber: 1,
    totalBlocks: 1,
    blockType: 'principal',
    blockName: 'Fuerza — Empuje',
    notes: 'Rango 8-10 reps',
    media: 'https://img.test/x.jpg',
  },
})

const mobilityStep = () => ({
  id: 7,
  position: 0,
  type: 'exercise',
  status: 'pending',
  payload: {
    exerciseId: 12,
    exerciseName: 'Rotaciones de hombro',
    setNumber: 1,
    totalSets: 1,
    reps: 10,
    durationSeconds: null,
    lapNumber: 1,
    totalLaps: 1,
    blockNumber: 1,
    totalBlocks: 1,
    blockType: 'preparacion',
    blockName: 'Preparación y movilidad',
  },
})

const restNext = () => ({
  id: 2,
  position: 1,
  type: 'rest',
  status: 'pending',
  payload: { restSeconds: 90, reason: 'between_sets', nextExerciseName: 'Knee Push Up' },
})

const mountStep = (props) =>
  mount(PlayerExerciseStep, {
    props,
    global: {
      stubs: {
        'q-icon': { props: ['name'], template: '<span class="q-icon-stub" :data-name="name" />' },
      },
    },
  })

describe('PlayerExerciseStep (reps)', () => {
  it('muestra nombre, serie y dosis en repeticiones', () => {
    const wrapper = mountStep({ step: repStep(), nextStep: restNext(), busy: false })

    expect(wrapper.text()).toContain('Wall Push Up')
    expect(wrapper.text()).toContain('Serie 2 de 3')
    expect(wrapper.find('[data-testid="dose-reps"]').text()).toBe('10')
    expect(wrapper.text()).toContain('repeticiones')
  })

  it('muestra el panel de siguiente paso', () => {
    const wrapper = mountStep({ step: repStep(), nextStep: restNext(), busy: false })

    expect(wrapper.find('[data-testid="next-up"]').text()).toContain('descanso 90s')
  })

  it('emite complete, skip-exercise, back y show-guide', async () => {
    const wrapper = mountStep({ step: repStep(), nextStep: null, busy: false })

    await wrapper.find('[data-testid="btn-complete"]').trigger('click')
    await wrapper.find('[data-testid="btn-skip"]').trigger('click')
    await wrapper.find('[data-testid="btn-back"]').trigger('click')
    await wrapper.find('[data-testid="exercise-name"]').trigger('click')

    expect(wrapper.emitted('complete')).toHaveLength(1)
    expect(wrapper.emitted('skip-exercise')).toHaveLength(1)
    expect(wrapper.emitted('back')).toHaveLength(1)
    expect(wrapper.emitted('show-guide')).toHaveLength(1)
  })

  it('deshabilita los botones cuando busy', () => {
    const wrapper = mountStep({ step: repStep(), nextStep: null, busy: true })

    expect(wrapper.find('[data-testid="btn-complete"]').attributes('disabled')).toBeDefined()
    expect(wrapper.find('[data-testid="btn-skip"]').attributes('disabled')).toBeDefined()
    expect(wrapper.find('[data-testid="btn-back"]').attributes('disabled')).toBeDefined()
  })

  it('el nombre del ejercicio es un botón con icono de info', () => {
    const wrapper = mountStep({ step: repStep(), nextStep: null, busy: false })

    const nameBtn = wrapper.find('[data-testid="exercise-name"]')
    expect(nameBtn.exists()).toBe(true)
    expect(nameBtn.element.tagName).toBe('BUTTON')
    expect(wrapper.find('[data-testid="btn-guide"]').exists()).toBe(false)
  })

  it('sin exerciseId el nombre no es clicable', () => {
    const step = repStep()
    delete step.payload.exerciseId
    const wrapper = mountStep({ step, nextStep: null, busy: false })

    expect(wrapper.find('[data-testid="exercise-name"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Wall Push Up')
  })
})

describe('PlayerExerciseStep (tiempo)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    usePlayerSettings().setAutoPlay(true)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('muestra el anillo con la cuenta atrás y arranca solo', async () => {
    const wrapper = mountStep({ step: timedStep(), nextStep: null, busy: false })

    expect(wrapper.text()).toContain('High Plank')
    expect(wrapper.find('[data-testid="timer-remaining"]').exists()).toBe(true)

    await vi.advanceTimersByTimeAsync(5000)
    expect(wrapper.find('[data-testid="timer-remaining"]').text()).toBe('0:25')
  })

  it('auto-emite complete al llegar a 0 sin click del usuario', () => {
    const wrapper = mountStep({ step: timedStep(), nextStep: null, busy: false })

    vi.advanceTimersByTime(30500)

    expect(wrapper.emitted('complete')).toHaveLength(1)
  })

  it('Terminar antes emite complete manualmente', async () => {
    const wrapper = mountStep({ step: timedStep(), nextStep: null, busy: false })

    await wrapper.find('[data-testid="btn-complete"]').trigger('click')

    expect(wrapper.text()).toContain('Terminar antes')
    expect(wrapper.emitted('complete')).toHaveLength(1)
  })

  it('pausa la cuenta al pulsar el timer y la reanuda al pulsar de nuevo', async () => {
    const wrapper = mountStep({ step: timedStep(), nextStep: null, busy: false })

    await vi.advanceTimersByTimeAsync(5000)
    expect(wrapper.find('[data-testid="timer-remaining"]').text()).toBe('0:25')

    await wrapper.find('[data-testid="timer-toggle"]').trigger('click')
    await vi.advanceTimersByTimeAsync(10000)
    expect(wrapper.find('[data-testid="timer-remaining"]').text()).toBe('0:25')

    await wrapper.find('[data-testid="timer-toggle"]').trigger('click')
    await vi.advanceTimersByTimeAsync(5000)
    expect(wrapper.find('[data-testid="timer-remaining"]').text()).toBe('0:20')
  })
})

describe('PlayerExerciseStep (tiempo, modo manual)', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    usePlayerSettings().setAutoPlay(false)
  })

  afterEach(() => {
    usePlayerSettings().setAutoPlay(true)
    vi.useRealTimers()
  })

  it('no arranca la cuenta: espera a que el usuario pulse play', async () => {
    const wrapper = mountStep({ step: timedStep(), nextStep: null, busy: false })

    expect(wrapper.find('[data-testid="timer-remaining"]').text()).toBe('0:30')

    await vi.advanceTimersByTimeAsync(10000)
    expect(wrapper.find('[data-testid="timer-remaining"]').text()).toBe('0:30')
    expect(wrapper.emitted('complete') ?? []).toHaveLength(0)
  })

  it('arranca al pulsar play sobre el timer', async () => {
    const wrapper = mountStep({ step: timedStep(), nextStep: null, busy: false })

    await wrapper.find('[data-testid="timer-toggle"]').trigger('click')
    await vi.advanceTimersByTimeAsync(5000)

    expect(wrapper.find('[data-testid="timer-remaining"]').text()).toBe('0:25')
  })

  it('completa automáticamente al llegar a 0 tras el play manual', async () => {
    const wrapper = mountStep({ step: timedStep(), nextStep: null, busy: false })

    await wrapper.find('[data-testid="timer-toggle"]').trigger('click')
    await vi.advanceTimersByTimeAsync(30500)

    expect(wrapper.emitted('complete')).toHaveLength(1)
  })
})

describe('PlayerExerciseStep (v4: bloque, notas, media y guía)', () => {
  it('muestra el chip con el nombre del bloque', () => {
    const wrapper = mountStep({ step: repStep() })
    expect(wrapper.get('[data-testid="block-chip"]').text()).toContain('Fuerza — Empuje')
  })

  it('marca el bloque de movilidad con la clase modificadora', () => {
    const wrapper = mountStep({ step: mobilityStep() })
    expect(wrapper.get('[data-testid="block-chip"]').classes()).toContain(
      'player-step__block--movilidad',
    )
  })

  it('muestra las notas del ejercicio', () => {
    const wrapper = mountStep({ step: repStep() })
    expect(wrapper.get('[data-testid="exercise-notes"]').text()).toContain('Rango 8-10 reps')
  })

  it('muestra el resumen de la ficha (estándar + primer error común)', async () => {
    const wrapper = mountStep({ step: repStep() })
    await flushPromises()
    const items = wrapper.get('[data-testid="guide-highlights"]').findAll('li')
    expect(items[0].text()).toContain('línea recta')
    expect(items[1].text()).toContain('Dejar caer las caderas')
  })

  it('muestra la media del ejercicio si existe', () => {
    const wrapper = mountStep({ step: repStep() })
    expect(wrapper.get('[data-testid="exercise-media"]').attributes('src')).toBe(
      'https://img.test/x.jpg',
    )
  })

  it('no rompe con payload v3 (sin blockType ni notes)', () => {
    const v3 = repStep()
    delete v3.payload.blockType
    delete v3.payload.blockName
    delete v3.payload.notes
    delete v3.payload.media
    const wrapper = mountStep({ step: v3 })
    expect(wrapper.find('[data-testid="block-chip"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="exercise-notes"]').exists()).toBe(false)
  })
})
