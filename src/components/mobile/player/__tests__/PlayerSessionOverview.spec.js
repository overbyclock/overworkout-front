import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PlayerSessionOverview from '../PlayerSessionOverview.vue'

const exerciseStep = (overrides = {}) => ({
  position: 0,
  type: 'exercise',
  status: 'pending',
  payload: {
    exerciseId: 1,
    exerciseName: 'Flexiones',
    reps: 10,
    totalSets: 3,
    totalLaps: 1,
    blockNumber: 1,
    blockName: 'Fuerza',
    blockType: 'principal',
  },
  ...overrides,
})

const restStep = (position) => ({
  position,
  type: 'rest',
  status: 'pending',
  payload: { restSeconds: 60, reason: 'between_sets' },
})

const mountOverview = (props) =>
  mount(PlayerSessionOverview, {
    props,
    global: {
      stubs: {
        'q-icon': { template: '<span class="q-icon-stub" />' },
      },
    },
  })

describe('PlayerSessionOverview', () => {
  it('agrupa los ejercicios por bloque y muestra la dosis', () => {
    const wrapper = mountOverview({
      steps: [
        exerciseStep({ position: 0 }),
        exerciseStep({
          position: 1,
          payload: {
            exerciseId: 2,
            exerciseName: 'Plancha',
            reps: null,
            durationSeconds: 40,
            totalSets: 3,
            totalLaps: 1,
            blockNumber: 1,
            blockName: 'Fuerza',
            blockType: 'principal',
          },
        }),
        exerciseStep({
          position: 2,
          payload: {
            exerciseId: 3,
            exerciseName: 'Puente de glúteo',
            reps: 12,
            totalSets: 2,
            totalLaps: 1,
            blockNumber: 2,
            blockName: 'Cadena posterior',
            blockType: 'cadena_posterior',
          },
        }),
      ],
      currentPosition: 0,
    })

    expect(wrapper.text()).toContain('Fuerza')
    expect(wrapper.text()).toContain('Cadena posterior')
    expect(wrapper.text()).toContain('Flexiones')
    expect(wrapper.text()).toContain('3×10')
    expect(wrapper.text()).toContain('40 s')
  })

  it('marca como hechos los ejercicios completados o saltados', () => {
    const wrapper = mountOverview({
      steps: [
        exerciseStep({ position: 0, status: 'completed' }),
        exerciseStep({
          position: 1,
          payload: { ...exerciseStep().payload, exerciseId: 2, exerciseName: 'Plancha' },
          status: 'skipped',
        }),
        exerciseStep({
          position: 2,
          payload: { ...exerciseStep().payload, exerciseId: 3, exerciseName: 'Zancadas' },
        }),
      ],
      currentPosition: 0,
    })

    const items = wrapper.findAll('[data-testid="overview-item"]')
    expect(items).toHaveLength(3)
    expect(items[0].classes()).toContain('is-done')
    expect(items[1].classes()).toContain('is-done')
    expect(items[2].classes()).toContain('is-pending')
  })

  it('resalta el ejercicio en curso', () => {
    const wrapper = mountOverview({
      steps: [
        exerciseStep({ position: 0, status: 'completed' }),
        exerciseStep({
          position: 1,
          payload: { ...exerciseStep().payload, exerciseId: 2, exerciseName: 'Plancha' },
        }),
      ],
      currentPosition: 1,
    })

    const items = wrapper.findAll('[data-testid="overview-item"]')
    expect(items[0].classes()).toContain('is-done')
    expect(items[1].classes()).toContain('is-current')
  })

  it('incluye las vueltas en la dosis cuando hay más de una', () => {
    const wrapper = mountOverview({
      steps: [exerciseStep({ payload: { ...exerciseStep().payload, totalLaps: 2 } })],
      currentPosition: 0,
    })

    expect(wrapper.text()).toContain('3×10 · ×2 vueltas')
  })

  it('no muestra los descansos', () => {
    const wrapper = mountOverview({
      steps: [exerciseStep({ position: 0 }), restStep(1)],
      currentPosition: 0,
    })

    expect(wrapper.findAll('[data-testid="overview-item"]')).toHaveLength(1)
    expect(wrapper.text()).not.toContain('Descanso')
  })
})
