import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import ExerciseGuideContent from '../ExerciseGuideContent.vue'

const fullExercise = () => ({
  id: 10,
  name: 'Wall Push Up',
  level: 'beginner',
  difficultyRating: 2,
  primaryMuscleGroup: 'chest',
  secondaryMuscleGroup: 'triceps',
  description: 'Flexión apoyando las manos en una pared.',
  setupInstructions: 'Colócate de pie frente a la pared.',
  executionInstructions: 'Flexiona los codos acercando el pecho a la pared.',
  movementStandards: 'Cuerpo recto en todo momento.',
  commonFaults: ['Dejar caer las caderas', 'Abrir demasiado los codos'],
  safetyTips: 'Calienta las muñecas antes de empezar.',
})

const mountContent = (props) =>
  mount(ExerciseGuideContent, {
    props,
    global: {
      stubs: {
        'q-icon': { props: ['name'], template: '<span class="q-icon-stub" :data-name="name" />' },
        'q-spinner': { template: '<span class="q-spinner-stub" />' },
        'q-btn': {
          props: ['label'],
          template: '<button class="q-btn-stub" v-bind="$attrs">{{ label }}</button>',
        },
      },
    },
  })

describe('ExerciseGuideContent', () => {
  beforeEach(() => {
    vi.stubGlobal('open', vi.fn())
  })

  it('muestra el estado de carga', () => {
    const wrapper = mountContent({ exercise: null, loading: true })

    expect(wrapper.find('[data-testid="guide-loading"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Cargando guía')
  })

  it('muestra el estado vacío cuando no hay ejercicio', () => {
    const wrapper = mountContent({ exercise: null, loading: false })

    expect(wrapper.find('[data-testid="guide-empty"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('No se pudo cargar la guía')
  })

  it('renderiza header y todas las secciones con un ejercicio completo', () => {
    const wrapper = mountContent({ exercise: fullExercise(), loading: false })

    expect(wrapper.find('[data-testid="guide-content"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Wall Push Up')
    expect(wrapper.text()).toContain('Principiante')
    expect(wrapper.text()).toContain('Descripción')
    expect(wrapper.text()).toContain('Flexión apoyando las manos en una pared.')
    expect(wrapper.text()).toContain('Preparación')
    expect(wrapper.text()).toContain('Ejecución')
    expect(wrapper.text()).toContain('Estándares del movimiento')
    expect(wrapper.text()).toContain('Errores comunes')
    expect(wrapper.text()).toContain('Dejar caer las caderas')
    expect(wrapper.text()).toContain('Consejos de seguridad')
    expect(wrapper.text()).toContain('Recursos externos')
  })

  it('omite las secciones cuyo campo es null', () => {
    const exercise = {
      ...fullExercise(),
      setupInstructions: null,
      executionInstructions: null,
      movementStandards: null,
      commonFaults: null,
      safetyTips: null,
    }
    const wrapper = mountContent({ exercise, loading: false })

    expect(wrapper.text()).toContain('Descripción')
    expect(wrapper.text()).not.toContain('Preparación')
    expect(wrapper.text()).not.toContain('Ejecución')
    expect(wrapper.text()).not.toContain('Estándares del movimiento')
    expect(wrapper.text()).not.toContain('Errores comunes')
    expect(wrapper.text()).not.toContain('Consejos de seguridad')
    // Los recursos externos siempre se muestran
    expect(wrapper.text()).toContain('Recursos externos')
  })

  it('los botones abren búsquedas de YouTube y Google con el nombre del ejercicio', async () => {
    const wrapper = mountContent({ exercise: fullExercise(), loading: false })

    await wrapper.find('[data-testid="link-youtube"]').trigger('click')
    expect(window.open).toHaveBeenCalledWith(
      `https://www.youtube.com/results?search_query=${encodeURIComponent('Wall Push Up exercise tutorial')}`,
      '_blank',
    )

    await wrapper.find('[data-testid="link-google"]').trigger('click')
    expect(window.open).toHaveBeenCalledWith(
      `https://www.google.com/search?q=${encodeURIComponent('Wall Push Up exercise tutorial')}&tbm=vid`,
      '_blank',
    )
  })
})
