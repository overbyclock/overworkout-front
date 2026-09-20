/**
 * Constantes de dominio para benchmarks (Hero WODs, Girl WODs y benchmarks generales)
 */

export const BENCHMARK_TYPES = {
  HERO: 'hero',
  GIRL: 'girl',
  BENCHMARK: 'benchmark',
}

export const BENCHMARK_TYPE_LABELS = {
  hero: 'Hero WODs',
  girl: 'Girl WODs',
  benchmark: 'Benchmarks',
}

export const BENCHMARK_TYPE_BADGE_LABELS = {
  hero: 'Hero',
  girl: 'Girl',
  benchmark: 'Benchmark',
}

export const BENCHMARK_FORMAT_LABELS = {
  for_time: 'For time',
  amrap: 'AMRAP',
  emom: 'EMOM',
  tabata: 'Tabata',
  chipper: 'Chipper',
  ladder: 'Ladder',
  interval_stations: 'Interval',
}

export const BENCHMARK_DURATION_BUCKETS = {
  SHORT: 'short',
  MEDIUM: 'medium',
  LONG: 'long',
}

export const BENCHMARK_DURATION_BUCKET_LABELS = {
  short: '< 15 min',
  medium: '15-40 min',
  long: '> 40 min',
}

const SHORT_MAX_SECONDS = 15 * 60
const MEDIUM_MAX_SECONDS = 40 * 60

export const getBenchmarkTypeLabel = (type) => {
  return BENCHMARK_TYPE_LABELS[type] || BENCHMARK_TYPE_LABELS.benchmark
}

export const getBenchmarkFormatLabel = (format) => {
  return BENCHMARK_FORMAT_LABELS[format] || format || ''
}

export const getBenchmarkDurationBucket = (benchmark) => {
  const seconds = benchmark?.timeCapSeconds
  if (!seconds || seconds <= 0) return null
  if (seconds < SHORT_MAX_SECONDS) return BENCHMARK_DURATION_BUCKETS.SHORT
  if (seconds <= MEDIUM_MAX_SECONDS) return BENCHMARK_DURATION_BUCKETS.MEDIUM
  return BENCHMARK_DURATION_BUCKETS.LONG
}
