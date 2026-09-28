import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import ExerciseGuideMobile from '../ExerciseGuideMobile.vue'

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

const mountGuide = (props) =>
  mount(ExerciseGuideMobile, {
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

describe('ExerciseGuideMobile', () => {
  beforeEach(() => {
    vi.stubGlobal('open', vi.fn())
  })

  it('muestra el estado de carga', () => {
    const wrapper = mountGuide({ exercise: null, loading: true })

    expect(wrapper.find('[data-testid="guide-loading"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="guide-mobile"]').exists()).toBe(false)
  })

  it('muestra el estado vacío sin ejercicio', () => {
    const wrapper = mountGuide({ exercise: null, loading: false })

    expect(wrapper.find('[data-testid="guide-empty"]').exists()).toBe(true)
  })

  it('muestra píldoras de nivel y músculos sobre el título', () => {
    const wrapper = mountGuide({ exercise: fullExercise(), loading: false })

    expect(wrapper.get('[data-testid="pill-level"]').text()).toBe('Principiante')
    expect(wrapper.get('[data-testid="pill-muscle-primary"]').text()).toContain('Pecho')
    expect(wrapper.get('[data-testid="pill-muscle-secondary"]').text()).toContain('Tríceps')
    expect(wrapper.get('[data-testid="guide-title"]').text()).toContain('Wall Push Up')
  })

  it('omite la píldora de músculo secundario si no existe', () => {
    const exercise = fullExercise()
    delete exercise.secondaryMuscleGroup
    const wrapper = mountGuide({ exercise, loading: false })

    expect(wrapper.find('[data-testid="pill-muscle-secondary"]').exists()).toBe(false)
  })

  it('abre por defecto en la pestaña Técnica con sus secciones', () => {
    const wrapper = mountGuide({ exercise: fullExercise(), loading: false })

    expect(wrapper.get('[data-testid="tab-tecnica"]').classes()).toContain('is-active')
    expect(wrapper.text()).toContain('Colócate de pie frente a la pared.')
    expect(wrapper.text()).toContain('Flexiona los codos acercando el pecho a la pared.')
    expect(wrapper.text()).toContain('Cuerpo recto en todo momento.')
    expect(wrapper.text()).not.toContain('Dejar caer las caderas')
  })

  it('la pestaña Errores muestra errores comunes y seguridad', async () => {
    const wrapper = mountGuide({ exercise: fullExercise(), loading: false })

    await wrapper.get('[data-testid="tab-errores"]').trigger('click')

    expect(wrapper.get('[data-testid="tab-errores"]').classes()).toContain('is-active')
    expect(wrapper.get('[data-testid="tab-errores"]').classes()).toContain('is-active-red')
    expect(wrapper.text()).toContain('Dejar caer las caderas')
    expect(wrapper.text()).toContain('Abrir demasiado los codos')
    expect(wrapper.text()).toContain('Calienta las muñecas antes de empezar.')
    expect(wrapper.text()).not.toContain('Colócate de pie frente a la pared.')
  })

  it('oculta la pestaña Errores si no hay errores ni consejos de seguridad', () => {
    const exercise = fullExercise()
    delete exercise.commonFaults
    delete exercise.safetyTips
    const wrapper = mountGuide({ exercise, loading: false })

    expect(wrapper.find('[data-testid="tab-errores"]').exists()).toBe(false)
  })

  it('la pestaña Vídeos ofrece buscar en YouTube y Google', async () => {
    const wrapper = mountGuide({ exercise: fullExercise(), loading: false })

    await wrapper.get('[data-testid="tab-videos"]').trigger('click')
    await wrapper.get('[data-testid="link-youtube"]').trigger('click')

    expect(window.open).toHaveBeenCalledWith(expect.stringContaining('youtube.com'), '_blank')
  })
})
