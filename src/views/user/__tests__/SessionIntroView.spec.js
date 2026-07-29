import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import SessionIntroView from '../SessionIntroView.vue'
import { trainingService } from '@/services/trainings'

const pushMock = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
}))

vi.mock('@/services/trainings', () => ({
  trainingService: {
    getNext: vi.fn(),
  },
}))

const v4Session = (overrides = {}) => ({
  type: 'next',
  training: {
    id: 42,
    name: 'Nivel 1 · Sesión 1',
    skillFocus: 'Dominadas',
    estimatedDurationMin: 25,
    estimatedDurationMax: 35,
    blocks: [
      { blockNumber: 1, blockType: 'preparacion', name: 'Preparación', description: 'Movilidad' },
      { blockNumber: 2, blockType: 'principal', name: 'Principal', description: null },
    ],
  },
  ...overrides,
})

const mountView = () =>
  mount(SessionIntroView, {
    global: {
      stubs: {
        'q-spinner': { template: '<span class="q-spinner-stub" />' },
      },
    },
  })

describe('SessionIntroView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('muestra skillFocus, duración y bloques con una sesión v4', async () => {
    trainingService.getNext.mockResolvedValue({ message: 'ok', session: v4Session() })
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-testid="skill-focus"]').text()).toContain('Dominadas')
    expect(wrapper.find('[data-testid="duration"]').text()).toContain('25-35 min')
    expect(wrapper.find('[data-testid="block-list"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Bloque 1 — Preparación')
    expect(wrapper.find('[data-testid="btn-start"]').text()).toBe('Empezar')
  })

  it('navega al player con el id del training al pulsar el botón', async () => {
    trainingService.getNext.mockResolvedValue({ message: 'ok', session: v4Session() })
    const wrapper = mountView()
    await flushPromises()

    await wrapper.find('[data-testid="btn-start"]').trigger('click')

    expect(pushMock).toHaveBeenCalledWith({
      name: 'user-train',
      params: { sessionId: 42 },
    })
  })

  it('muestra "No hay sesiones pendientes" cuando session es null', async () => {
    trainingService.getNext.mockResolvedValue({ message: 'ok', session: null })
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.text()).toContain('No hay sesiones pendientes.')
    expect(wrapper.find('[data-testid="btn-start"]').exists()).toBe(false)

    await wrapper.find('.btn-mobile--ghost').trigger('click')
    expect(pushMock).toHaveBeenCalledWith({ name: 'user-home' })
  })

  it('muestra el botón "Continuar" cuando el tipo de sesión es continue', async () => {
    trainingService.getNext.mockResolvedValue({
      message: 'ok',
      session: v4Session({ type: 'continue' }),
    })
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-testid="btn-start"]').text()).toBe('Continuar')
  })

  it('muestra el mensaje de error y no el estado vacío si getNext falla', async () => {
    trainingService.getNext.mockRejectedValue(new Error('Network error'))
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.text()).toContain('Network error')
    expect(wrapper.text()).not.toContain('No hay sesiones pendientes.')
    expect(wrapper.find('[data-testid="btn-retry"]').exists()).toBe(true)
  })

  it('Reintentar vuelve a llamar a getNext y muestra la sesión si resuelve', async () => {
    trainingService.getNext
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValue({ message: 'ok', session: v4Session() })
    const wrapper = mountView()
    await flushPromises()
    expect(trainingService.getNext).toHaveBeenCalledTimes(1)

    await wrapper.find('[data-testid="btn-retry"]').trigger('click')
    await flushPromises()

    expect(trainingService.getNext).toHaveBeenCalledTimes(2)
    expect(wrapper.find('[data-testid="skill-focus"]').text()).toContain('Dominadas')
    expect(wrapper.find('[data-testid="btn-retry"]').exists()).toBe(false)
  })
})
