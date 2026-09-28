import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ExitSessionDialog from '../ExitSessionDialog.vue'

const mountDialog = (props = {}) =>
  mount(ExitSessionDialog, {
    props,
    global: {
      stubs: {
        'q-dialog': {
          template: '<div class="q-dialog-stub"><slot /></div>',
          methods: {
            hide() {
              this.$emit('hide')
            },
          },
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

describe('ExitSessionDialog', () => {
  it('muestra el título y el tiempo transcurrido', () => {
    const wrapper = mountDialog({ elapsedSeconds: 754 })

    expect(wrapper.text()).toContain('¿Qué quieres hacer con la sesión?')
    expect(wrapper.text()).toContain('12min 34s')
  })

  it('ofrece finalizar, continuar luego, abandonar y seguir entrenando', () => {
    const wrapper = mountDialog()

    expect(wrapper.find('[data-testid="exit-finish"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="exit-leave"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="exit-abandon"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="exit-cancel"]').exists()).toBe(true)
  })

  it.each([
    ['exit-finish', 'finish'],
    ['exit-leave', 'leave'],
    ['exit-abandon', 'abandon'],
  ])('emite ok con "%s" al pulsar la opción correspondiente', async (testid, payload) => {
    const wrapper = mountDialog()

    await wrapper.find(`[data-testid="${testid}"]`).trigger('click')

    expect(wrapper.emitted('ok')).toEqual([[payload]])
  })

  it('no emite ok al pulsar Seguir entrenando', async () => {
    const wrapper = mountDialog()

    await wrapper.find('[data-testid="exit-cancel"]').trigger('click')

    expect(wrapper.emitted('ok')).toBeFalsy()
  })
})
