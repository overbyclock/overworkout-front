import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ExerciseGuideDialog from '../ExerciseGuideDialog.vue'

const mountDialog = (props) =>
  mount(ExerciseGuideDialog, {
    props,
    global: {
      stubs: {
        'q-dialog': {
          props: ['modelValue'],
          template: '<div v-if="modelValue" class="q-dialog-stub"><slot /></div>',
        },
        'q-card': { template: '<div class="q-card-stub"><slot /></div>' },
        'q-btn': {
          template: '<button class="q-btn-stub" v-bind="$attrs"><slot /></button>',
        },
        'q-icon': { props: ['name'], template: '<span class="q-icon-stub" :data-name="name" />' },
        ExerciseGuideContent: {
          props: ['exercise', 'loading'],
          template:
            '<div data-testid="guide-content-stub">nombre:{{ exercise?.name }} loading:{{ loading }}</div>',
        },
      },
    },
  })

describe('ExerciseGuideDialog', () => {
  it('no renderiza contenido cuando modelValue es false', () => {
    const wrapper = mountDialog({ modelValue: false, exercise: null, loading: false })

    expect(wrapper.find('.q-dialog-stub').exists()).toBe(false)
  })

  it('renderiza ExerciseGuideContent con el ejercicio cuando está abierto', () => {
    const wrapper = mountDialog({
      modelValue: true,
      exercise: { id: 10, name: 'Wall Push Up' },
      loading: false,
    })

    const content = wrapper.find('[data-testid="guide-content-stub"]')
    expect(content.exists()).toBe(true)
    expect(content.text()).toContain('Wall Push Up')
  })

  it('propaga el estado loading al contenido', () => {
    const wrapper = mountDialog({ modelValue: true, exercise: null, loading: true })

    expect(wrapper.find('[data-testid="guide-content-stub"]').text()).toContain('loading:true')
  })

  it('muestra el nombre del ejercicio en la cabecera', () => {
    const wrapper = mountDialog({
      modelValue: true,
      exercise: { id: 10, name: 'wall push up' },
      loading: false,
    })

    expect(wrapper.find('.guide-dialog__title').text()).toContain('Wall Push Up')
  })

  it('emite update:modelValue al pulsar cerrar', async () => {
    const wrapper = mountDialog({ modelValue: true, exercise: null, loading: false })

    await wrapper.find('[data-testid="dialog-close"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })
})
