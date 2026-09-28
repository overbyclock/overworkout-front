import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ExerciseGuideSheet from '../ExerciseGuideSheet.vue'

const mountSheet = (props) =>
  mount(ExerciseGuideSheet, {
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
        ExerciseGuideMobile: {
          props: ['exercise', 'loading'],
          template: '<div data-testid="guide-content-stub">{{ exercise?.name }}</div>',
        },
      },
    },
  })

describe('ExerciseGuideSheet', () => {
  it('no renderiza contenido cuando modelValue es false', () => {
    const wrapper = mountSheet({ modelValue: false, exercise: null, loading: false })

    expect(wrapper.find('.q-dialog-stub').exists()).toBe(false)
  })

  it('renderiza la guía cuando está abierto', () => {
    const wrapper = mountSheet({
      modelValue: true,
      exercise: { id: 10, name: 'Wall Push Up' },
      loading: false,
    })

    expect(wrapper.find('[data-testid="guide-content-stub"]').text()).toContain('Wall Push Up')
  })

  it('emite update:modelValue al pulsar cerrar', async () => {
    const wrapper = mountSheet({ modelValue: true, exercise: null, loading: false })

    await wrapper.find('[data-testid="sheet-close"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })

  it('muestra el handle de arrastre', () => {
    const wrapper = mountSheet({ modelValue: true, exercise: null, loading: false })

    expect(wrapper.find('[data-testid="sheet-handle"]').exists()).toBe(true)
  })

  it('cierra al deslizar el handle hacia abajo', async () => {
    const wrapper = mountSheet({ modelValue: true, exercise: null, loading: false })
    const handle = wrapper.find('[data-testid="sheet-handle"]')

    await handle.trigger('touchstart', { touches: [{ clientY: 10 }] })
    await handle.trigger('touchend', { changedTouches: [{ clientY: 120 }] })

    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })

  it('no cierra con un deslizamiento corto', async () => {
    const wrapper = mountSheet({ modelValue: true, exercise: null, loading: false })
    const handle = wrapper.find('[data-testid="sheet-handle"]')

    await handle.trigger('touchstart', { touches: [{ clientY: 10 }] })
    await handle.trigger('touchend', { changedTouches: [{ clientY: 40 }] })

    expect(wrapper.emitted('update:modelValue') ?? []).toHaveLength(0)
  })
})
