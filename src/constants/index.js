/**
 * Constantes de dominio centralizadas
 *
 * Este módulo exporta todas las constantes de negocio para evitar
 * hardcodeo de valores en las vistas y componentes.
 */

// Muscle Groups
export {
  MUSCLE_GROUPS,
  MUSCLE_GROUP_LABELS,
  MUSCLE_GROUP_OPTIONS,
  getMuscleGroupLabel,
} from './muscleGroups'

// Levels
export {
  LEVELS,
  LEVEL_LABELS,
  LEVEL_COLORS,
  LEVEL_ORDER,
  LEVEL_OPTIONS,
  getLevelLabel,
  getLevelColor,
  compareLevels,
} from './levels'

// Disciplines
export {
  DISCIPLINES,
  DISCIPLINE_LABELS,
  DISCIPLINE_ICONS,
  DISCIPLINE_GRADIENTS,
  DISCIPLINE_OPTIONS,
  getDisciplineLabel,
  getDisciplineIcon,
  getDisciplineGradient,
} from './disciplines'

// Benchmarks
export {
  BENCHMARK_TYPES,
  BENCHMARK_TYPE_LABELS,
  BENCHMARK_TYPE_BADGE_LABELS,
  BENCHMARK_FORMAT_LABELS,
  BENCHMARK_DURATION_BUCKETS,
  BENCHMARK_DURATION_BUCKET_LABELS,
  getBenchmarkTypeLabel,
  getBenchmarkFormatLabel,
  getBenchmarkDurationBucket,
} from './benchmarks'

// Poster cards
export { POSTER_CARD_GRADIENTS, POSTER_CARD_ICONS } from './posterCards'
