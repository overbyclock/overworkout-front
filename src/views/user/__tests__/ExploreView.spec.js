import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import { setActivePinia } from 'pinia'
import ExploreView from '../ExploreView.vue'
import { useProgramsStore } from '@/stores/programs'
import { useBenchmarksStore } from '@/stores/benchmarks'
import { useFavoritesStore } from '@/stores/favorites'
import { useAuthStore } from '@/stores/auth'
import { EXPLORE_ROUTES } from '@/constants/explore'

const mockPush = vi.fn()
const mockNotify = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush }),
}))

vi.mock('quasar', () => ({
  useQuasar: () => ({ notify: mockNotify }),
}))

describe('ExploreView', () => {
  const mountView = (options = {}) => {
    const pinia = createTestingPinia({
      initialState: options.initialState,
    })
    setActivePinia(pinia)

    const programsStore = useProgramsStore()
    const benchmarksStore = useBenchmarksStore()
    const favoritesStore = useFavoritesStore()
    const authStore = useAuthStore()

    if (options.programs) {
      programsStore.$patch(options.programs)
    }
    if (options.benchmarks) {
      benchmarksStore.$patch(options.benchmarks)
    }
    if (options.favorites) {
      favoritesStore.$patch(options.favorites)
    }
    if (options.auth) {
      authStore.$patch(options.auth)
    }

    const wrapper = mount(ExploreView, {
      global: {
        plugins: [pinia],
        stubs: {
          'q-tabs': {
            props: ['modelValue'],
            emits: ['update:modelValue'],
            template: '<div class="q-tabs-stub"><slot /></div>',
            methods: {
              setValue(value) {
                this.$emit('update:modelValue', value)
              },
            },
          },
          'q-tab': {
            props: ['name', 'label'],
            template:
              '<div class="q-tab-stub" :data-name="name" :data-label="label" @click="$parent.setValue(name)"><slot /></div>',
          },
          'q-spinner': {
            template: '<div class="q-spinner-stub" />',
          },
          'q-icon': {
            props: ['name'],
            template: '<span class="q-icon-stub" :data-name="name" />',
          },
          HorizontalCarousel: {
            props: ['title', 'items', 'itemKey'],
            template: `
              <div class="horizontal-carousel-stub" :data-title="title">
                <div
                  v-for="item in items"
                  :key="item[itemKey || 'id']"
                  class="carousel-item-stub"
                  :data-item-id="item[itemKey || 'id']"
                >
                  <slot name="item" :item="item" />
                </div>
              </div>
            `,
          },
          PosterCard: {
            props: [
              'item',
              'type',
              'level',
              'levels',
              'duration',
              'extra',
              'isFavorite',
              'showFavorite',
            ],
            emits: ['click', 'toggle-favorite'],
            template: `
              <article
                class="poster-card-stub"
                :data-title="item.name"
                :data-type="type"
                :data-level="level"
                :data-levels="levels"
                :data-duration="duration"
                :data-extra="extra"
                :data-is-favorite="isFavorite"
              >
                <h3 class="poster-card-stub__title">{{ item.name }}</h3>
                <button class="poster-card-stub__action" @click="$emit('click')">Abrir</button>
                <button class="poster-card-stub__favorite" @click="$emit('toggle-favorite')">Fav</button>
              </article>
            `,
          },
          'q-input': {
            props: ['modelValue', 'placeholder'],
            emits: ['update:modelValue'],
            template:
              '<input class="q-input-stub" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
          },
          'q-select': {
            props: ['modelValue', 'options', 'label'],
            emits: ['update:modelValue'],
            computed: {
              normalizedOptions() {
                return (this.options || []).map((opt) =>
                  typeof opt === 'object' ? opt : { label: opt, value: opt },
                )
              },
            },
            template: `
              <div class="q-select-stub" :data-label="label" :data-value="modelValue">
                <button
                  v-for="opt in normalizedOptions"
                  :key="opt.value"
                  type="button"
                  class="q-select-stub__option"
                  :data-value="opt.value"
                  @click="$emit('update:modelValue', opt.value)"
                >{{ opt.label }}</button>
              </div>
            `,
          },
          BenchmarkDetailModal: {
            props: ['modelValue', 'benchmark'],
            emits: ['update:modelValue', 'start'],
            template: `
              <div v-if="modelValue" class="benchmark-modal-stub" :data-benchmark="benchmark?.name">
                <button class="benchmark-modal-stub__start" @click="$emit('start', benchmark)">Comenzar</button>
              </div>
            `,
          },
        },
      },
    })

    if (options.loading !== undefined) {
      wrapper.vm.loading = options.loading
    }

    return { wrapper, programsStore, benchmarksStore, favoritesStore, authStore }
  }

  const mountViewAsync = async (options = {}) => {
    const result = mountView(options)
    await result.wrapper.vm.$nextTick()
    return result
  }

  const clickTab = async (wrapper, tabName) => {
    await wrapper.find(`.q-tab-stub[data-name="${tabName}"]`).trigger('click')
    await wrapper.vm.$nextTick()
  }

  beforeEach(() => {
    mockPush.mockClear()
    mockNotify.mockClear()
  })

  it('renderiza el encabezado con título y subtítulo', () => {
    const { wrapper } = mountView()

    expect(wrapper.text()).toContain('Explorar')
    expect(wrapper.text()).toContain('Programas y entrenamientos')
  })

  it('muestra el banner de onboarding si falta el objetivo de entrenamiento', () => {
    const { wrapper } = mountView({
      auth: { user: { trainingGoal: null, estimatedLevel: 'beginner' } },
    })

    expect(wrapper.find('[data-testid="onboarding-banner"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('¿No sabes por dónde empezar?')
    expect(wrapper.text()).toContain('Haz un cuestionario rápido')
  })

  it('muestra el banner de onboarding si falta el nivel estimado', () => {
    const { wrapper } = mountView({
      auth: { user: { trainingGoal: 'strength', estimatedLevel: null } },
    })

    expect(wrapper.find('[data-testid="onboarding-banner"]').exists()).toBe(true)
  })

  it('no muestra el banner de onboarding cuando el perfil está completo', () => {
    const { wrapper } = mountView({
      auth: { user: { trainingGoal: 'strength', estimatedLevel: 'beginner' } },
    })

    expect(wrapper.find('[data-testid="onboarding-banner"]').exists()).toBe(false)
  })

  it('navega a user-welcome al pulsar el CTA del banner', async () => {
    const { wrapper } = mountView({
      auth: { user: { trainingGoal: null, estimatedLevel: null } },
    })

    await wrapper.find('[data-testid="onboarding-banner"] button').trigger('click')

    expect(mockPush).toHaveBeenCalledWith({ name: EXPLORE_ROUTES.WELCOME })
  })

  it('renderiza las pestañas Programas y Benchmarks', () => {
    const { wrapper } = mountView()

    const tabs = wrapper.findAll('.q-tab-stub')
    const labels = tabs.map((tab) => tab.attributes('data-label'))

    expect(labels).toContain('Programas')
    expect(labels).toContain('Benchmarks')
  })

  it('muestra la sección de Programas por defecto sin título redundante', () => {
    const { wrapper } = mountView({
      programs: {
        programs: [
          {
            id: 'p1',
            name: 'Calistenia Master',
            discipline: 'calisthenics',
            difficulty: 'intermediate',
            levelCount: 3,
            totalPhases: 2,
            totalSessions: 5,
          },
        ],
      },
    })

    expect(wrapper.find('.explore-section__title').exists()).toBe(false)
    expect(wrapper.find('[data-title="Calistenia"]').exists()).toBe(true)
  })

  it('agrupa los programas por disciplina en carruseles', () => {
    const { wrapper } = mountView({
      programs: {
        programs: [
          {
            id: 'p1',
            name: 'Calistenia Master',
            discipline: 'calisthenics',
            difficulty: 'intermediate',
            levelCount: 3,
            totalPhases: 2,
            totalSessions: 5,
          },
          {
            id: 'p2',
            name: 'CrossFit Pro',
            discipline: 'crossfit',
            difficulty: 'expert',
          },
        ],
      },
    })

    expect(wrapper.find('[data-title="Calistenia"]').exists()).toBe(true)
    expect(wrapper.find('[data-title="CrossFit"]').exists()).toBe(true)
  })

  it('navega a user-program-detail al pulsar un programa', async () => {
    const { wrapper } = mountView({
      programs: {
        programs: [
          {
            id: 'p1',
            name: 'Calistenia Master',
            discipline: 'calisthenics',
            difficulty: 'intermediate',
            levelCount: 3,
            totalPhases: 2,
            totalSessions: 5,
          },
        ],
      },
    })

    await wrapper
      .find('.poster-card-stub[data-title="Calistenia Master"] .poster-card-stub__action')
      .trigger('click')

    expect(mockPush).toHaveBeenCalledWith({
      name: 'user-program-detail',
      params: { programId: 'p1' },
    })
  })

  it('llama a toggleProgramFavorite al pulsar el favorito de un programa', async () => {
    const { wrapper, favoritesStore } = mountView({
      programs: {
        programs: [
          {
            id: 'p1',
            name: 'Calistenia Master',
            discipline: 'calisthenics',
            difficulty: 'intermediate',
            levelCount: 3,
            totalPhases: 2,
            totalSessions: 5,
          },
        ],
      },
    })

    await wrapper
      .find('.poster-card-stub[data-title="Calistenia Master"] .poster-card-stub__favorite')
      .trigger('click')

    expect(favoritesStore.toggleProgramFavorite).toHaveBeenCalledWith(
      expect.objectContaining({ id: 'p1' }),
    )
  })

  it('muestra la sección de Benchmarks al pulsar su pestaña sin título redundante', async () => {
    const { wrapper } = mountView({
      benchmarks: {
        benchmarks: [
          {
            id: 'b1',
            name: 'Fran',
            type: 'girl',
            format: 'for_time',
            rounds: 1,
          },
        ],
      },
    })

    await clickTab(wrapper, 'benchmarks')

    expect(wrapper.find('.explore-section__title').exists()).toBe(false)
    expect(wrapper.find('[data-title="Girl WODs"]').exists()).toBe(true)
  })

  it('agrupa los benchmarks por tipo en carruseles', async () => {
    const { wrapper } = mountView({
      benchmarks: {
        benchmarks: [
          {
            id: 'b1',
            name: 'Fran',
            type: 'girl',
            format: 'for_time',
            rounds: 1,
          },
          {
            id: 'b2',
            name: 'Murph',
            type: 'hero',
            format: 'for_time',
          },
        ],
      },
    })

    await clickTab(wrapper, 'benchmarks')

    expect(wrapper.find('[data-title="Hero WODs"]').exists()).toBe(true)
    expect(wrapper.find('[data-title="Girl WODs"]').exists()).toBe(true)
  })

  it('pasa el subtipo real a la tarjeta de benchmark', async () => {
    const { wrapper } = mountView({
      benchmarks: {
        benchmarks: [{ id: 'b2', name: 'Murph', type: 'hero', format: 'for_time' }],
      },
    })

    await clickTab(wrapper, 'benchmarks')

    expect(wrapper.find('.poster-card-stub[data-title="Murph"]').attributes('data-type')).toBe(
      'hero',
    )
  })

  it('muestra la barra de filtros solo en la pestaña Benchmarks', async () => {
    const { wrapper } = mountView()

    expect(wrapper.find('[data-testid="benchmark-filters"]').exists()).toBe(false)

    await clickTab(wrapper, 'benchmarks')

    expect(wrapper.find('[data-testid="benchmark-filters"]').exists()).toBe(true)
  })

  it('muestra la cuadrícula de resultados cuando hay filtros activos y oculta los carruseles', async () => {
    const { wrapper, benchmarksStore } = mountView({
      benchmarks: {
        benchmarks: [
          { id: 'b1', name: 'Fran', type: 'girl', format: 'for_time' },
          { id: 'b2', name: 'Murph', type: 'hero', format: 'for_time' },
        ],
      },
    })

    await clickTab(wrapper, 'benchmarks')
    expect(wrapper.find('[data-testid="benchmark-results"]').exists()).toBe(false)

    benchmarksStore.searchQuery = 'fran'
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-testid="benchmark-results"]').exists()).toBe(true)
    expect(wrapper.find('[data-title="Girl WODs"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('1 resultados')
  })

  it('muestra el estado sin resultados cuando el filtro no coincide', async () => {
    const { wrapper, benchmarksStore } = mountView({
      benchmarks: {
        benchmarks: [{ id: 'b1', name: 'Fran', type: 'girl', format: 'for_time' }],
      },
    })

    await clickTab(wrapper, 'benchmarks')
    benchmarksStore.searchQuery = 'zzzz'
    await wrapper.vm.$nextTick()

    expect(wrapper.find('[data-testid="benchmark-empty-results"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('Sin resultados para estos filtros')
  })

  it('limpia los filtros al pulsar Limpiar filtros', async () => {
    const { wrapper, benchmarksStore } = mountView({
      benchmarks: {
        benchmarks: [{ id: 'b1', name: 'Fran', type: 'girl', format: 'for_time' }],
      },
    })

    await clickTab(wrapper, 'benchmarks')
    benchmarksStore.searchQuery = 'fran'
    await wrapper.vm.$nextTick()

    await wrapper.find('[data-testid="benchmark-clear-filters"]').trigger('click')

    expect(benchmarksStore.clearFilters).toHaveBeenCalled()
  })

  describe('filtros con selects', () => {
    const mountBenchmarksTab = async () => {
      const result = mountView({
        benchmarks: {
          benchmarks: [
            { id: 'b1', name: 'Fran', type: 'girl', format: 'for_time', timeCapSeconds: 600 },
            { id: 'b2', name: 'Murph', type: 'hero', format: 'for_time', timeCapSeconds: 3600 },
          ],
        },
      })
      await clickTab(result.wrapper, 'benchmarks')
      return result
    }

    it('muestra los tres selects de filtro', async () => {
      const { wrapper } = await mountBenchmarksTab()

      expect(wrapper.find('[data-testid="benchmark-type-filter"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="benchmark-format-filter"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="benchmark-duration-filter"]').exists()).toBe(true)
    })

    it('actualiza el filtro de tipo al seleccionar una opción', async () => {
      const { wrapper, benchmarksStore } = await mountBenchmarksTab()

      await wrapper
        .find('[data-testid="benchmark-type-filter"] [data-value="hero"]')
        .trigger('click')

      expect(benchmarksStore.typeFilter).toBe('hero')
    })

    it('actualiza el filtro de formato al seleccionar una opción', async () => {
      const { wrapper, benchmarksStore } = await mountBenchmarksTab()

      await wrapper
        .find('[data-testid="benchmark-format-filter"] [data-value="amrap"]')
        .trigger('click')

      expect(benchmarksStore.formatFilter).toBe('amrap')
    })

    it('actualiza el filtro de duración al seleccionar una opción', async () => {
      const { wrapper, benchmarksStore } = await mountBenchmarksTab()

      await wrapper
        .find('[data-testid="benchmark-duration-filter"] [data-value="short"]')
        .trigger('click')

      expect(benchmarksStore.durationFilter).toBe('short')
    })

    it('marca el select como activo cuando el filtro no está en Todos', async () => {
      const { wrapper, benchmarksStore } = await mountBenchmarksTab()

      benchmarksStore.typeFilter = 'hero'
      await wrapper.vm.$nextTick()

      expect(wrapper.find('[data-testid="benchmark-type-filter"]').classes()).toContain(
        'explore-filters__select--active',
      )
    })

    it('no marca el select como activo cuando está en Todos', async () => {
      const { wrapper } = await mountBenchmarksTab()

      expect(wrapper.find('[data-testid="benchmark-type-filter"]').classes()).not.toContain(
        'explore-filters__select--active',
      )
    })
  })

  it('abre la modal de detalle al pulsar un benchmark', async () => {
    const { wrapper } = mountView({
      benchmarks: {
        benchmarks: [{ id: 'b1', name: 'Fran', type: 'girl', format: 'for_time' }],
      },
    })

    await clickTab(wrapper, 'benchmarks')
    expect(wrapper.find('.benchmark-modal-stub').exists()).toBe(false)

    await wrapper
      .find('.poster-card-stub[data-title="Fran"] .poster-card-stub__action')
      .trigger('click')

    expect(wrapper.find('.benchmark-modal-stub').exists()).toBe(true)
    expect(wrapper.find('.benchmark-modal-stub').attributes('data-benchmark')).toBe('Fran')
  })

  it('muestra una notificación de fase 2 al pulsar Comenzar en la modal', async () => {
    const { wrapper } = mountView({
      benchmarks: {
        benchmarks: [{ id: 'b1', name: 'Fran', type: 'girl', format: 'for_time' }],
      },
    })

    await clickTab(wrapper, 'benchmarks')
    await wrapper
      .find('.poster-card-stub[data-title="Fran"] .poster-card-stub__action')
      .trigger('click')
    await wrapper.find('.benchmark-modal-stub__start').trigger('click')

    expect(mockNotify).toHaveBeenCalled()
  })

  it('muestra el estado de carga mientras se cargan los datos', async () => {
    const { wrapper } = await mountViewAsync({ loading: true })

    expect(wrapper.find('[data-testid="explore-loading"]').exists()).toBe(true)
  })

  it('muestra el estado de error cuando falla la carga de programas', () => {
    const { wrapper } = mountView({
      programs: { error: 'Error al cargar programas' },
    })

    expect(wrapper.text()).toContain('Error al cargar programas')
    expect(wrapper.find('[data-testid="error-retry-button"]').exists()).toBe(true)
  })

  it('muestra el estado de error cuando falla la carga de benchmarks', () => {
    const { wrapper } = mountView({
      benchmarks: { error: 'Error al cargar benchmarks' },
    })

    expect(wrapper.text()).toContain('Error al cargar benchmarks')
    expect(wrapper.find('[data-testid="error-retry-button"]').exists()).toBe(true)
  })

  it('recarga los datos al pulsar el botón de reintentar', async () => {
    const { wrapper, programsStore, benchmarksStore, favoritesStore } = mountView({
      programs: { error: 'Error al cargar programas' },
    })

    await wrapper.find('[data-testid="error-retry-button"]').trigger('click')

    expect(programsStore.fetchPrograms).toHaveBeenCalledTimes(2)
    expect(benchmarksStore.fetchBenchmarks).toHaveBeenCalledTimes(2)
    expect(favoritesStore.loadFavorites).toHaveBeenCalledTimes(2)
  })

  it('carga programas, benchmarks y favoritos al montar', () => {
    const { programsStore, benchmarksStore, favoritesStore } = mountView()

    expect(programsStore.fetchPrograms).toHaveBeenCalledTimes(1)
    expect(benchmarksStore.fetchBenchmarks).toHaveBeenCalledTimes(1)
    expect(favoritesStore.loadFavorites).toHaveBeenCalledTimes(1)
  })
})
