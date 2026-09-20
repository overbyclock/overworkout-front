import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { benchmarkService } from '@/services'
import { extractItems, extractErrorMessage } from '@/utils/api-helpers'
import { getBenchmarkDurationBucket } from '@/constants/benchmarks'

export const useBenchmarksStore = defineStore('benchmarks', () => {
  const benchmarks = ref([])
  const loading = ref(false)
  const error = ref(null)

  const searchQuery = ref('')
  const typeFilter = ref('all')
  const formatFilter = ref('all')
  const durationFilter = ref('all')

  const allBenchmarks = computed(() => benchmarks.value)
  const totalBenchmarks = computed(() => benchmarks.value.length)
  const isEmpty = computed(() => benchmarks.value.length === 0)
  const hasError = computed(() => !!error.value)

  const benchmarksByType = computed(() => {
    const grouped = {}
    benchmarks.value.forEach((benchmark) => {
      const type = benchmark.type || 'benchmark'
      if (!grouped[type]) {
        grouped[type] = []
      }
      grouped[type].push(benchmark)
    })
    return grouped
  })

  const fetchBenchmarks = async () => {
    loading.value = true
    error.value = null

    try {
      const response = await benchmarkService.getAll()
      benchmarks.value = extractItems(response)
      return benchmarks.value
    } catch (err) {
      error.value = extractErrorMessage(err)
      throw err
    } finally {
      loading.value = false
    }
  }

  const filteredBenchmarks = computed(() => {
    let result = benchmarks.value

    const query = searchQuery.value.trim().toLowerCase()
    if (query) {
      result = result.filter((b) => b.name?.toLowerCase().includes(query))
    }

    if (typeFilter.value !== 'all') {
      result = result.filter((b) => (b.type || 'benchmark') === typeFilter.value)
    }

    if (formatFilter.value !== 'all') {
      result = result.filter((b) => b.format === formatFilter.value)
    }

    if (durationFilter.value !== 'all') {
      result = result.filter((b) => getBenchmarkDurationBucket(b) === durationFilter.value)
    }

    return result
  })

  const hasActiveFilters = computed(() => {
    return (
      searchQuery.value.trim().length > 0 ||
      typeFilter.value !== 'all' ||
      formatFilter.value !== 'all' ||
      durationFilter.value !== 'all'
    )
  })

  const clearFilters = () => {
    searchQuery.value = ''
    typeFilter.value = 'all'
    formatFilter.value = 'all'
    durationFilter.value = 'all'
  }

  const reset = () => {
    benchmarks.value = []
    loading.value = false
    error.value = null
    clearFilters()
  }

  return {
    benchmarks,
    loading,
    error,
    searchQuery,
    typeFilter,
    formatFilter,
    durationFilter,
    allBenchmarks,
    totalBenchmarks,
    isEmpty,
    hasError,
    benchmarksByType,
    filteredBenchmarks,
    hasActiveFilters,
    fetchBenchmarks,
    clearFilters,
    reset,
  }
})
