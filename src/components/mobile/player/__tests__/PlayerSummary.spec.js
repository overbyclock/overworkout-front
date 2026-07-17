import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PlayerSummary from '../PlayerSummary.vue'

const mountSummary = (props = {}) =>
  mount(PlayerSummary, {
    props: {
      durationSeconds: 1450,
      stepsCompleted: 38,
      stepsSkipped: 3,
      xpEarned: 50,
      trainingName: 'Circuit Base - Fase 1',
      ...props,
    },
  })

describe('PlayerSummary', () => {
  it('muestra el título y el nombre del entrenamiento', () => {
    const wrapper = mountSummary()

    expect(wrapper.text()).toContain('¡Sesión completada!')
    expect(wrapper.text()).toContain('Circuit Base - Fase 1')
  })

  it('muestra duración formateada, totales y XP', () => {
    const wrapper = mountSummary()

    expect(wrapper.find('[data-testid="summary-duration"]').text()).toBe('24:10')
    expect(wrapper.find('[data-testid="summary-completed"]').text()).toBe('38')
    expect(wrapper.find('[data-testid="summary-skipped"]').text()).toBe('3')
    expect(wrapper.find('[data-testid="summary-xp"]').text()).toBe('+50')
  })

  it('emite close al pulsar Volver al inicio', async () => {
    const wrapper = mountSummary()

    await wrapper.find('[data-testid="btn-close"]').trigger('click')

    expect(wrapper.emitted('close')).toHaveLength(1)
  })
})
