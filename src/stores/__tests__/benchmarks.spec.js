import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useBenchmarksStore } from '../benchmarks'

const SAMPLE_BENCHMARKS = [
  { id: 'b1', name: 'Fran', type: 'girl', format: 'for_time', rounds: 1, timeCapSeconds: 600 },
  { id: 'b2', name: 'Murph', type: 'hero', format: 'for_time', rounds: 1, timeCapSeconds: 4800 },
  { id: 'b3', name: 'Cindy', type: 'girl', format: 'amrap', timeCapSeconds: 1200 },
  { id: 'b4', name: 'Fight Gone Bad', type: 'benchmark', format: 'interval_stations', rounds: 3 },
  { id: 'b5', name: 'Kalsu', type: 'hero', format: 'for_time', timeCapSeconds: 900 },
  { id: 'b6', name: 'Sin Tipo', format: 'tabata', timeCapSeconds: 2400 },
]

describe('Benchmarks Store', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  const setupStore = () => {
    const store = useBenchmarksStore()
    store.benchmarks = SAMPLE_BENCHMARKS
    return store
  }

  it('inicializa los filtros con valores por defecto', () => {
    const store = useBenchmarksStore()

    expect(store.searchQuery).toBe('')
    expect(store.typeFilter).toBe('all')
    expect(store.formatFilter).toBe('all')
    expect(store.durationFilter).toBe('all')
    expect(store.hasActiveFilters).toBe(false)
  })

  it('filteredBenchmarks devuelve todos los benchmarks sin filtros activos', () => {
    const store = setupStore()

    expect(store.filteredBenchmarks).toHaveLength(6)
  })

  it('filtra por nombre sin distinguir mayúsculas', () => {
    const store = setupStore()
    store.searchQuery = 'FRAN'

    expect(store.filteredBenchmarks.map((b) => b.name)).toEqual(['Fran'])
  })

  it('filtra por tipo', () => {
    const store = setupStore()
    store.typeFilter = 'hero'

    expect(store.filteredBenchmarks.map((b) => b.name)).toEqual(['Murph', 'Kalsu'])
  })

  it('trata los benchmarks sin tipo como "benchmark" en el filtro de tipo', () => {
    const store = setupStore()
    store.typeFilter = 'benchmark'

    expect(store.filteredBenchmarks.map((b) => b.name)).toEqual(['Fight Gone Bad', 'Sin Tipo'])
  })

  it('filtra por formato', () => {
    const store = setupStore()
    store.formatFilter = 'for_time'

    expect(store.filteredBenchmarks.map((b) => b.name)).toEqual(['Fran', 'Murph', 'Kalsu'])
  })

  it('filtra por bucket de duración corta (< 15 min)', () => {
    const store = setupStore()
    store.durationFilter = 'short'

    expect(store.filteredBenchmarks.map((b) => b.name)).toEqual(['Fran'])
  })

  it('filtra por bucket de duración media (15-40 min, límites incluidos)', () => {
    const store = setupStore()
    store.durationFilter = 'medium'

    expect(store.filteredBenchmarks.map((b) => b.name)).toEqual(['Cindy', 'Kalsu', 'Sin Tipo'])
  })

  it('filtra por bucket de duración larga (> 40 min)', () => {
    const store = setupStore()
    store.durationFilter = 'long'

    expect(store.filteredBenchmarks.map((b) => b.name)).toEqual(['Murph'])
  })

  it('excluye benchmarks sin timeCapSeconds cuando el filtro de duración está activo', () => {
    const store = setupStore()
    store.durationFilter = 'short'

    expect(store.filteredBenchmarks.map((b) => b.name)).not.toContain('Fight Gone Bad')
  })

  it('muestra benchmarks sin timeCapSeconds cuando no hay filtro de duración', () => {
    const store = setupStore()

    expect(store.filteredBenchmarks.map((b) => b.name)).toContain('Fight Gone Bad')
  })

  it('combina filtros con lógica AND', () => {
    const store = setupStore()
    store.typeFilter = 'girl'
    store.formatFilter = 'amrap'

    expect(store.filteredBenchmarks.map((b) => b.name)).toEqual(['Cindy'])
  })

  it('hasActiveFilters es true cuando hay búsqueda o algún filtro activo', () => {
    const store = setupStore()
    expect(store.hasActiveFilters).toBe(false)

    store.searchQuery = 'fran'
    expect(store.hasActiveFilters).toBe(true)
  })

  it('clearFilters restablece búsqueda y filtros', () => {
    const store = setupStore()
    store.searchQuery = 'fran'
    store.typeFilter = 'girl'
    store.formatFilter = 'for_time'
    store.durationFilter = 'short'

    store.clearFilters()

    expect(store.searchQuery).toBe('')
    expect(store.typeFilter).toBe('all')
    expect(store.formatFilter).toBe('all')
    expect(store.durationFilter).toBe('all')
    expect(store.hasActiveFilters).toBe(false)
  })
})
