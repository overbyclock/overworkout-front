import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ConfirmStartDialog from '../ConfirmStartDialog.vue'

const mountDialog = (props = {}) =>
  mount(ConfirmStartDialog, {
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

describe('ConfirmStartDialog', () => {
  it('muestra el título y el texto motivador genérico sin nombre de sesión', () => {
    const wrapper = mountDialog()

    expect(wrapper.text()).toContain('¿Listo para entrenar?')
    expect(wrapper.text()).toContain('Estás a punto de comenzar tu sesión')
    expect(wrapper.text()).toContain('¡A por ello!')
  })

  it('incluye el nombre de la sesión en el mensaje cuando se proporciona', () => {
    const wrapper = mountDialog({ sessionName: 'Sesión A' })

    expect(wrapper.text()).toContain('«Sesión A»')
    expect(wrapper.text()).not.toContain('comenzar tu sesión')
  })

  it('emite ok al pulsar ¡Empezar!', async () => {
    const wrapper = mountDialog()
    const startButton = wrapper.findAll('button').find((b) => b.text() === '¡Empezar!')

    await startButton.trigger('click')

    expect(wrapper.emitted('ok')).toBeTruthy()
  })

  it('no emite ok al pulsar Ahora no', async () => {
    const wrapper = mountDialog()
    const cancelButton = wrapper.findAll('button').find((b) => b.text() === 'Ahora no')

    await cancelButton.trigger('click')

    expect(wrapper.emitted('ok')).toBeFalsy()
  })
})
