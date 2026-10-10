import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import SessionBlock from '../SessionBlock.vue'
import { exerciseService } from '@/services/exercises'

vi.mock('@/services/exercises', () => ({
  exerciseService: {
    getById: vi.fn(),
  },
}))

const wallPushUp = { id: 10, name: 'Wall Push Up', difficulty: 1, reps: '10' }
const hangingExercise = { name: 'Dead Hang (sin id)', difficulty: 2, reps: '30 s' }

const blockWith = (exercises) => ({
  title: 'Bloque principal',
  exercises,
})

const mountBlock = (block) =>
  mount(SessionBlock, {
    props: { block },
    global: {
      stubs: {
        'q-icon': { props: ['name'], template: '<span class="q-icon-stub" :data-name="name" />' },
        'q-btn': {
          template: '<button class="q-btn-stub" v-bind="$attrs"><slot /></button>',
        },
        'q-tooltip': { template: '<span />' },
        ExerciseGuideDialog: {
          props: ['modelValue', 'exercise', 'loading'],
          template:
            '<div v-if="modelValue" data-testid="guide-dialog-stub">abierto:{{ exercise?.name }} cargando:{{ loading }}</div>',
        },
      },
    },
  })

describe('SessionBlock', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('pinta el nombre de cada ejercicio', () => {
    const wrapper = mountBlock(blockWith([wallPushUp, hangingExercise]))

    expect(wrapper.text()).toContain('Wall Push Up')
    expect(wrapper.text()).toContain('Dead Hang (sin id)')
  })

  it('el nombre con id es un botón que abre la guía del ejercicio', async () => {
    exerciseService.getById.mockResolvedValue({ id: 10, name: 'Wall Push Up' })
    const wrapper = mountBlock(blockWith([wallPushUp]))

    await wrapper.find('[data-testid="exercise-guide-btn"]').trigger('click')
    await flushPromises()

    expect(exerciseService.getById).toHaveBeenCalledWith(10)
    const dialog = wrapper.find('[data-testid="guide-dialog-stub"]')
    expect(dialog.exists()).toBe(true)
    expect(dialog.text()).toContain('Wall Push Up')
  })

  it('el nombre sin id no es clicable y no llama al servicio', async () => {
    const wrapper = mountBlock(blockWith([hangingExercise]))

    expect(wrapper.find('[data-testid="exercise-guide-btn"]').exists()).toBe(false)
    await wrapper.find('.exercise-name').trigger('click')
    await flushPromises()

    expect(exerciseService.getById).not.toHaveBeenCalled()
    expect(wrapper.find('[data-testid="guide-dialog-stub"]').exists()).toBe(false)
  })

  it('en error deja el diálogo abierto sin ejercicio', async () => {
    exerciseService.getById.mockRejectedValue(new Error('fallo'))
    const wrapper = mountBlock(blockWith([wallPushUp]))

    await wrapper.find('[data-testid="exercise-guide-btn"]').trigger('click')
    await flushPromises()

    const dialog = wrapper.find('[data-testid="guide-dialog-stub"]')
    expect(dialog.exists()).toBe(true)
    expect(dialog.text()).toContain('abierto:')
    expect(dialog.text()).not.toContain('Wall Push Up')
  })
})
