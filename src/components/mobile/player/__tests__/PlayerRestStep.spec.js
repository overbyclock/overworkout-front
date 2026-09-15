import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import PlayerRestStep from '../PlayerRestStep.vue'

const restStep = (reason = 'between_sets') => ({
  id: 2,
  position: 1,
  type: 'rest',
  status: 'pending',
  payload: { restSeconds: 90, reason, nextExerciseName: 'Knee Push Up' },
})

const afterBlockStep = () => ({
  id: 5,
  position: 4,
  type: 'rest',
  status: 'pending',
  payload: {
    restSeconds: 60,
    reason: 'after_block',
    nextExerciseName: 'Flexiones',
    nextBlockNumber: 2,
    nextBlockType: 'principal',
    nextBlockName: 'Fuerza — Empuje',
    nextBlockDescription: 'Trabajo de empuje del nivel',
  },
})

const exerciseNext = () => ({
  id: 3,
  position: 2,
  type: 'exercise',
  status: 'pending',
  payload: {
    exerciseId: 10,
    exerciseName: 'Knee Push Up',
    setNumber: 2,
    totalSets: 3,
    reps: 10,
    durationSeconds: null,
    lapNumber: 1,
    totalLaps: 1,
    blockNumber: 1,
    totalBlocks: 1,
  },
})

const mountRest = (props) =>
  mount(PlayerRestStep, {
    props,
    global: {
      stubs: {
        'q-icon': { props: ['name'], template: '<span class="q-icon-stub" :data-name="name" />' },
      },
    },
  })

describe('PlayerRestStep', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('muestra el título, el motivo y la cuenta atrás', () => {
    const wrapper = mountRest({ step: restStep(), nextStep: exerciseNext(), busy: false })

    expect(wrapper.text()).toContain('Descanso')
    expect(wrapper.text()).toContain('entre series')
    expect(wrapper.find('[data-testid="rest-remaining"]').text()).toBe('1:30')
  })

  it.each([
    ['between_sets', 'entre series'],
    ['between_exercises', 'entre ejercicios'],
    ['between_laps', 'entre vueltas'],
    ['after_block', 'entre bloques'],
  ])('mapea el motivo %s a "%s"', (reason, texto) => {
    const wrapper = mountRest({ step: restStep(reason), nextStep: null, busy: false })

    expect(wrapper.text()).toContain(texto)
  })

  it('muestra qué viene después del descanso', () => {
    const wrapper = mountRest({ step: restStep(), nextStep: exerciseNext(), busy: false })

    expect(wrapper.find('[data-testid="rest-next"]').text()).toContain('Knee Push Up')
  })

  it('los chips +15s y +30s amplían la cuenta atrás', async () => {
    const wrapper = mountRest({ step: restStep(), nextStep: null, busy: false })

    await vi.advanceTimersByTimeAsync(10000)
    await wrapper.find('[data-testid="add-15"]').trigger('click')

    expect(wrapper.find('[data-testid="rest-remaining"]').text()).toBe('1:35')
  })

  it('auto-emite complete al llegar a 0', () => {
    const wrapper = mountRest({ step: restStep(), nextStep: null, busy: false })

    vi.advanceTimersByTime(90500)

    expect(wrapper.emitted('complete')).toHaveLength(1)
  })

  it('Saltar descanso y Atrás emiten sus eventos', async () => {
    const wrapper = mountRest({ step: restStep(), nextStep: null, busy: false })

    await wrapper.find('[data-testid="btn-complete"]').trigger('click')
    await wrapper.find('[data-testid="btn-back"]').trigger('click')

    expect(wrapper.emitted('complete')).toHaveLength(1)
    expect(wrapper.emitted('back')).toHaveLength(1)
  })

  it('el nombre del siguiente ejercicio es clicable y emite show-guide', async () => {
    const wrapper = mountRest({ step: restStep(), nextStep: exerciseNext(), busy: false })

    const link = wrapper.find('[data-testid="rest-next-link"]')
    expect(link.exists()).toBe(true)
    expect(link.text()).toContain('Knee Push Up')

    await link.trigger('click')
    expect(wrapper.emitted('show-guide')).toHaveLength(1)
  })

  it('con solo nextExerciseName (fallback) el texto no es clicable', () => {
    const wrapper = mountRest({ step: restStep(), nextStep: null, busy: false })

    expect(wrapper.find('[data-testid="rest-next"]').text()).toContain('Knee Push Up')
    expect(wrapper.find('[data-testid="rest-next-link"]').exists()).toBe(false)
  })

  it('si lo siguiente es otro descanso no hay enlace a guía', () => {
    const anotherRest = {
      id: 5,
      position: 2,
      type: 'rest',
      status: 'pending',
      payload: { restSeconds: 60, reason: 'between_laps', nextExerciseName: 'Squats' },
    }
    const wrapper = mountRest({ step: restStep(), nextStep: anotherRest, busy: false })

    expect(wrapper.find('[data-testid="rest-next"]').text()).toContain('otro descanso')
    expect(wrapper.find('[data-testid="rest-next-link"]').exists()).toBe(false)
  })

  it('muestra la tarjeta del siguiente bloque en descansos after_block', () => {
    const wrapper = mountRest({ step: afterBlockStep(), nextStep: null, busy: false })

    const card = wrapper.get('[data-testid="next-block"]')
    expect(card.text()).toContain('Siguiente: Bloque 2 — Fuerza — Empuje')
    expect(card.text()).toContain('Trabajo de empuje del nivel')
  })

  it('omite la descripción si viene a null', () => {
    const step = afterBlockStep()
    step.payload.nextBlockDescription = null
    const wrapper = mountRest({ step, nextStep: null, busy: false })

    const card = wrapper.get('[data-testid="next-block"]')
    expect(card.text()).toContain('Siguiente: Bloque 2')
    expect(card.find('[data-testid="next-block-desc"]').exists()).toBe(false)
  })

  it('no muestra tarjeta en descansos after_block sin metadatos (v3)', () => {
    const step = restStep('after_block')
    const wrapper = mountRest({ step, nextStep: null, busy: false })

    expect(wrapper.text()).toContain('entre bloques')
    expect(wrapper.find('[data-testid="next-block"]').exists()).toBe(false)
  })

  it('pausa la cuenta al pulsar el timer y la reanuda al pulsar de nuevo', async () => {
    const wrapper = mountRest({ step: restStep(), nextStep: null, busy: false })

    await vi.advanceTimersByTimeAsync(10000)
    expect(wrapper.find('[data-testid="rest-remaining"]').text()).toBe('1:20')

    await wrapper.find('[data-testid="rest-toggle"]').trigger('click')
    await vi.advanceTimersByTimeAsync(20000)
    expect(wrapper.find('[data-testid="rest-remaining"]').text()).toBe('1:20')

    await wrapper.find('[data-testid="rest-toggle"]').trigger('click')
    await vi.advanceTimersByTimeAsync(10000)
    expect(wrapper.find('[data-testid="rest-remaining"]').text()).toBe('1:10')
  })
})
