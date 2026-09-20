import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import BenchmarkDetailModal from '../BenchmarkDetailModal.vue'

const FRAN = {
  id: 'b1',
  name: 'Fran',
  type: 'girl',
  format: 'for_time',
  rounds: 1,
  timeCapSeconds: 600,
  description: '21-15-9 reps de thrusters y pull-ups',
  scalingOptions: 'Reduce el peso del thruster',
  exercises: [
    { position: 1, exercise: { name: 'Thruster' }, reps: 21, rxWeightMale: 43, rxWeightFemale: 29 },
    { position: 2, exercise: { name: 'Pull-up' }, reps: 21 },
  ],
}

const mountModal = (props = {}) =>
  mount(BenchmarkDetailModal, {
    props: { modelValue: true, benchmark: FRAN, ...props },
    global: {
      stubs: {
        'q-dialog': {
          props: ['modelValue'],
          template: '<div class="q-dialog-stub"><slot /></div>',
        },
        'q-card': { template: '<div class="q-card-stub"><slot /></div>' },
        'q-card-section': { template: '<div class="q-card-section-stub"><slot /></div>' },
        'q-card-actions': { template: '<div class="q-card-actions-stub"><slot /></div>' },
        'q-btn': {
          props: ['label'],
          emits: ['click'],
          template: '<button class="q-btn-stub" @click="$emit(\'click\')">{{ label }}</button>',
        },
      },
    },
  })

describe('BenchmarkDetailModal', () => {
  it('muestra nombre, chip de tipo y metadatos', () => {
    const wrapper = mountModal()

    expect(wrapper.text()).toContain('Fran')
    expect(wrapper.text()).toContain('Girl')
    expect(wrapper.text()).toContain('For time')
    expect(wrapper.text()).toContain('1 rounds')
    expect(wrapper.text()).toContain('10 min')
  })

  it('muestra la descripción y la estructura de ejercicios', () => {
    const wrapper = mountModal()

    expect(wrapper.text()).toContain('21-15-9 reps de thrusters y pull-ups')
    expect(wrapper.text()).toContain('Estructura')
    expect(wrapper.text()).toContain('Thruster')
    expect(wrapper.text()).toContain('21 reps')
    expect(wrapper.text()).toContain('@ 43 / 29')
    expect(wrapper.text()).toContain('Escalado')
  })

  it('usa el chip "Benchmark" cuando el benchmark no tiene tipo', () => {
    const wrapper = mountModal({ benchmark: { id: 'b9', name: 'Libre', format: 'amrap' } })

    expect(wrapper.text()).toContain('Benchmark')
  })

  it('omite las secciones vacías sin romper el layout', () => {
    const wrapper = mountModal({
      benchmark: { id: 'b2', name: 'Murph', type: 'hero', format: 'for_time' },
    })

    expect(wrapper.text()).toContain('Murph')
    expect(wrapper.text()).not.toContain('Estructura')
    expect(wrapper.text()).not.toContain('Escalado')
  })

  it('ordena los ejercicios por position aunque lleguen desordenados', () => {
    const wrapper = mountModal({
      benchmark: {
        id: 'b3',
        name: 'Desordenado',
        type: 'benchmark',
        format: 'for_time',
        exercises: [
          { position: 2, exercise: { name: 'Segundo' }, reps: 10 },
          { position: 1, exercise: { name: 'Primero' }, reps: 5 },
          { position: 3, exercise: { name: 'Tercero' }, reps: 15 },
        ],
      },
    })

    const names = wrapper.findAll('.benchmark-detail__exercise-name').map((el) => el.text())
    expect(names).toEqual(['Primero', 'Segundo', 'Tercero'])
  })

  it('emite start con el benchmark y cierra la modal al pulsar Comenzar', async () => {
    const wrapper = mountModal()

    await wrapper.find('[data-testid="benchmark-start"]').trigger('click')

    expect(wrapper.emitted('start')).toEqual([[FRAN]])
    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })

  it('emite update:modelValue false al pulsar Cerrar', async () => {
    const wrapper = mountModal()

    await wrapper.find('[data-testid="benchmark-close"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
    expect(wrapper.emitted('start')).toBeFalsy()
  })
})
