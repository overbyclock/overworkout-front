import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PosterCard from '../PosterCard.vue'

describe('PosterCard', () => {
  const baseProgram = {
    id: 1,
    name: 'Calistenia Básica',
    discipline: 'calisthenia',
  }

  const mountPosterCard = (props = {}) =>
    mount(PosterCard, {
      props,
      global: {
        stubs: {
          'q-icon': {
            props: ['name', 'size'],
            template: '<span class="q-icon-stub" :data-name="name" :data-size="size" />',
          },
        },
      },
    })

  it('renders program badge correctly', () => {
    const wrapper = mountPosterCard({
      item: baseProgram,
      type: 'program',
      level: 'Principiante',
      levels: '4 niveles',
      duration: '8 fases',
      extra: '12 sesiones',
    })

    expect(wrapper.text()).toContain('Programa')
    expect(wrapper.text()).toContain('Calistenia Básica')
    expect(wrapper.text()).toContain('Principiante')
    expect(wrapper.text()).toContain('4 niveles')
    expect(wrapper.text()).toContain('8 fases')
    expect(wrapper.text()).toContain('12 sesiones')
  })

  it('renders training badge correctly', () => {
    const wrapper = mountPosterCard({
      item: { id: 2, name: 'HIIT 20 min', discipline: 'hiit' },
      type: 'training',
      level: 'Intermedio',
      duration: '20-30 min',
      extra: '4 rounds',
    })

    expect(wrapper.text()).toContain('Entreno')
    expect(wrapper.text()).toContain('HIIT 20 min')
  })

  it('emits click event', async () => {
    const wrapper = mountPosterCard({
      item: baseProgram,
      type: 'program',
    })

    await wrapper.find('[data-testid="poster-card-action"]').trigger('click')
    expect(wrapper.emitted('click')).toBeTruthy()
  })

  it('emits toggle-favorite event', async () => {
    const wrapper = mountPosterCard({
      item: baseProgram,
      type: 'program',
      showFavorite: true,
      isFavorite: false,
    })

    await wrapper.find('[data-testid="favorite-button"]').trigger('click')
    expect(wrapper.emitted('toggle-favorite')).toBeTruthy()
  })

  it('does not render favorite button when showFavorite is false', () => {
    const wrapper = mountPosterCard({
      item: baseProgram,
      type: 'program',
      showFavorite: false,
    })

    expect(wrapper.find('[data-testid="favorite-button"]').exists()).toBe(false)
  })

  it('renders filled favorite icon when isFavorite is true', () => {
    const wrapper = mountPosterCard({
      item: baseProgram,
      type: 'program',
      showFavorite: true,
      isFavorite: true,
    })

    expect(wrapper.find('.q-icon-stub').attributes('data-name')).toBe('favorite')
  })

  it('renders outlined favorite icon when isFavorite is false', () => {
    const wrapper = mountPosterCard({
      item: baseProgram,
      type: 'program',
      showFavorite: true,
      isFavorite: false,
    })

    expect(wrapper.find('.q-icon-stub').attributes('data-name')).toBe('favorite_border')
  })

  it('renders progress bar and clamps values to 0-100', () => {
    const wrapper = mountPosterCard({
      item: baseProgram,
      type: 'program',
      progress: 150,
    })

    const progress = wrapper.find('[role="progressbar"]')
    expect(progress.exists()).toBe(true)
    expect(progress.attributes('aria-valuemin')).toBe('0')
    expect(progress.attributes('aria-valuemax')).toBe('100')
    expect(progress.attributes('aria-valuenow')).toBe('100')
    expect(wrapper.text()).toContain('100%')
  })

  it('clamps negative progress to 0', () => {
    const wrapper = mountPosterCard({
      item: baseProgram,
      type: 'program',
      progress: -20,
    })

    expect(wrapper.find('[role="progressbar"]').attributes('aria-valuenow')).toBe('0')
  })

  it('joins metaLine with separator and filters empty values', () => {
    const wrapper = mountPosterCard({
      item: baseProgram,
      type: 'program',
      level: 'Principiante',
      levels: '4 niveles',
      duration: '8 fases',
      extra: '',
    })

    const meta = wrapper.find('.poster-card__meta')
    expect(meta.text()).toBe('Principiante · 4 niveles · 8 fases')
  })

  it('uses gradient background by default', () => {
    const wrapper = mountPosterCard({
      item: baseProgram,
      type: 'program',
    })

    const card = wrapper.find('[data-testid="poster-card"]')
    expect(card.attributes('style')).toContain('linear-gradient')
  })

  it('combines image and gradient in background when imageUrl is provided', () => {
    const wrapper = mountPosterCard({
      item: { ...baseProgram, imageUrl: 'https://example.com/image.jpg' },
      type: 'program',
    })

    const card = wrapper.find('[data-testid="poster-card"]')
    expect(card.attributes('style')).toContain('https://example.com/image.jpg')
    expect(card.attributes('style')).toContain('linear-gradient')
  })

  it('uses fallback aria-label when item name is missing', () => {
    const wrapper = mountPosterCard({
      item: { id: 3, discipline: 'hiit' },
      type: 'training',
    })

    expect(wrapper.find('[data-testid="poster-card-action"]').attributes('aria-label')).toBe(
      'Abrir elemento',
    )
  })

  it('renders hero badge correctly', () => {
    const wrapper = mountPosterCard({
      item: { id: 4, name: 'Murph' },
      type: 'hero',
    })

    expect(wrapper.text()).toContain('Hero')
    expect(wrapper.find('.poster-card__badge--hero').exists()).toBe(true)
  })

  it('renders girl badge correctly', () => {
    const wrapper = mountPosterCard({
      item: { id: 5, name: 'Fran' },
      type: 'girl',
    })

    expect(wrapper.text()).toContain('Girl')
    expect(wrapper.find('.poster-card__badge--girl').exists()).toBe(true)
  })

  describe('identidad visual por tipo', () => {
    it('usa el gradiente de disciplina para programas', () => {
      const wrapper = mountPosterCard({
        item: baseProgram,
        type: 'program',
      })

      const card = wrapper.find('[data-testid="poster-card"]')
      expect(card.attributes('style')).toContain('#ff8f38')
    })

    it('usa el gradiente de disciplina para entrenamientos', () => {
      const wrapper = mountPosterCard({
        item: { id: 6, name: 'HIIT 20 min', discipline: 'hiit' },
        type: 'training',
      })

      const card = wrapper.find('[data-testid="poster-card"]')
      expect(card.attributes('style')).toContain('#38b2ac')
    })

    it('usa gradiente propio para benchmarks genéricos aunque tengan disciplina', () => {
      const wrapper = mountPosterCard({
        item: { id: 7, name: 'Fran', discipline: 'crossfit' },
        type: 'benchmark',
      })

      const card = wrapper.find('[data-testid="poster-card"]')
      expect(card.attributes('style')).toContain('#b35900')
      expect(card.attributes('style')).not.toContain('#38b2ac')
    })

    it('usa gradiente propio para hero', () => {
      const wrapper = mountPosterCard({
        item: { id: 8, name: 'Murph' },
        type: 'hero',
      })

      const card = wrapper.find('[data-testid="poster-card"]')
      expect(card.attributes('style')).toContain('#7b1fa2')
    })

    it('usa gradiente propio para girl', () => {
      const wrapper = mountPosterCard({
        item: { id: 9, name: 'Helen' },
        type: 'girl',
      })

      const card = wrapper.find('[data-testid="poster-card"]')
      expect(card.attributes('style')).toContain('#c2185b')
    })

    it('usa el icono de disciplina para programas', () => {
      const wrapper = mountPosterCard({
        item: { id: 13, name: 'Calistenia Básica', discipline: 'calisthenics' },
        type: 'program',
      })

      const icon = wrapper.find('.poster-card__icon')
      expect(icon.attributes('data-name')).toBe('self_improvement')
    })

    it('usa icono propio para benchmarks genéricos', () => {
      const wrapper = mountPosterCard({
        item: { id: 10, name: 'Fran', discipline: 'crossfit' },
        type: 'benchmark',
      })

      const icon = wrapper.find('.poster-card__icon')
      expect(icon.attributes('data-name')).toBe('timer')
    })

    it('usa icono propio para hero', () => {
      const wrapper = mountPosterCard({
        item: { id: 11, name: 'Murph' },
        type: 'hero',
      })

      const icon = wrapper.find('.poster-card__icon')
      expect(icon.attributes('data-name')).toBe('star')
    })

    it('usa icono propio para girl', () => {
      const wrapper = mountPosterCard({
        item: { id: 12, name: 'Helen' },
        type: 'girl',
      })

      const icon = wrapper.find('.poster-card__icon')
      expect(icon.attributes('data-name')).toBe('favorite')
    })
  })
})
