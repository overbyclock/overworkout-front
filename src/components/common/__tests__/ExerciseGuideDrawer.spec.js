import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ExerciseGuideDrawer from '../ExerciseGuideDrawer.vue'

const mountDrawer = (props) =>
  mount(ExerciseGuideDrawer, {
    props,
    global: {
      stubs: {
        'q-drawer': {
          props: ['modelValue'],
          template: '<aside class="q-drawer-stub"><slot /></aside>',
        },
        'q-btn': {
          template: '<button class="q-btn-stub" v-bind="$attrs"><slot /></button>',
        },
        'q-icon': { props: ['name'], template: '<span class="q-icon-stub" :data-name="name" />' },
        ExerciseGuideContent: {
          props: ['exercise', 'loading'],
          template: '<div data-testid="guide-content-stub">{{ exercise?.name }}</div>',
        },
      },
    },
  })

describe('ExerciseGuideDrawer', () => {
  it('renderiza el contenido de la guía con el ejercicio recibido', () => {
    const wrapper = mountDrawer({
      modelValue: true,
      exercise: { id: 10, name: 'Wall Push Up' },
      loading: false,
    })

    expect(wrapper.find('[data-testid="guide-content-stub"]').text()).toContain('Wall Push Up')
  })

  it('emite update:modelValue al cerrar', async () => {
    const wrapper = mountDrawer({ modelValue: true, exercise: null, loading: false })

    await wrapper.find('[data-testid="drawer-close"]').trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([[false]])
  })
})
