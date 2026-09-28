import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import SessionIntroView from '../SessionIntroView.vue'
import { trainingService } from '@/services/trainings'

const { mockRoute } = vi.hoisted(() => ({ mockRoute: { params: {} } }))

const pushMock = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: pushMock }),
  useRoute: () => mockRoute,
}))

vi.mock('@/services/trainings', () => ({
  trainingService: {
    getNext: vi.fn(),
    preview: vi.fn(),
  },
}))

const v4Session = (overrides = {}) => {
  const { training: trainingOverrides = {}, ...rest } = overrides

  return {
    type: 'next',
    training: {
      id: 42,
      name: 'Nivel 1 · Sesión 1',
      skillFocus: 'Dominadas',
      estimatedDurationMin: 1500,
      estimatedDurationMax: 2100,
      blocks: [
        {
          blockNumber: 1,
          blockType: 'preparacion',
          name: 'Preparación',
          description: 'Movilidad',
          exercises: [{ name: 'Rotación de muñecas', sets: 1, reps: 10, durationSeconds: null }],
        },
        {
          blockNumber: 2,
          blockType: 'principal',
          name: 'Principal',
          description: null,
          laps: 2,
          exercises: [
            { name: 'Flexiones inclinadas', sets: 3, reps: 10, durationSeconds: null },
            { name: 'Plancha', sets: 3, reps: null, durationSeconds: 40 },
          ],
        },
      ],
      ...trainingOverrides,
    },
    ...rest,
  }
}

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
    mockRoute.params = {}
  })

  it('carga la vista previa cuando se entra con el id de un entrenamiento', async () => {
    mockRoute.params = { sessionId: '42' }
    trainingService.preview.mockResolvedValue({ message: 'ok', session: v4Session() })
    const wrapper = mountView()
    await flushPromises()

    expect(trainingService.preview).toHaveBeenCalledWith('42')
    expect(trainingService.getNext).not.toHaveBeenCalled()
    expect(wrapper.find('[data-testid="skill-focus"]').text()).toContain('Dominadas')

    await wrapper.find('[data-testid="btn-start"]').trigger('click')
    expect(pushMock).toHaveBeenCalledWith({ name: 'user-train', params: { sessionId: 42 } })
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

  it('convierte la duración de segundos a minutos (API devuelve segundos)', async () => {
    trainingService.getNext.mockResolvedValue({
      message: 'ok',
      session: v4Session({ training: { estimatedDurationMin: 2394, estimatedDurationMax: 2770 } }),
    })
    const wrapper = mountView()
    await flushPromises()

    expect(wrapper.find('[data-testid="duration"]').text()).toContain('40-46 min')
  })

  it('muestra los ejercicios de cada bloque con su dosis', async () => {
    trainingService.getNext.mockResolvedValue({ message: 'ok', session: v4Session() })
    const wrapper = mountView()
    await flushPromises()

    const secondBlock = wrapper.findAll('[data-testid="block-list"] > li')[1]
    expect(secondBlock.text()).toContain('Flexiones inclinadas — 3×10')
    expect(secondBlock.text()).toContain('Plancha — 40 s')
    expect(secondBlock.text()).toContain('×2 vueltas')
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
