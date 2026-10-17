/**
 * Utilidades puras para interpretar repsPattern de benchmarks (WODs) y
 * construir la matriz de rondas × ejercicios mostrada en el player.
 */

/**
 * Interpreta un repsPattern en una lista de repeticiones por ronda.
 *
 * - null → array de totalRounds con la reps plana (el caller pasa la reps)
 * - '21-15-9' → [21, 15, 9]
 * - '1→10' → [1, 2, …, 10]
 * - lista palindrómica '2-4-6-8-10-8-6-4-2' → tal cual
 *
 * Si el pattern tiene menos elementos que totalRounds se repite el último valor;
 * si tiene más se recorta. Si totalRounds es null/0 se usa la longitud del
 * pattern (los rangos → 10).
 *
 * @param {string|null} pattern
 * @param {number|null|undefined} totalRounds
 * @param {number} [flatReps] reps plana usada cuando pattern es null
 * @returns {number[]}
 */
export function parseRepsPattern(pattern, totalRounds, flatReps = 0) {
  let values = null

  if (pattern != null && String(pattern).trim() !== '') {
    const text = String(pattern).trim()
    if (text.includes('→')) {
      const [from, to] = text.split('→').map((part) => parseInt(part.trim(), 10))
      if (!Number.isNaN(from) && !Number.isNaN(to)) {
        const step = from <= to ? 1 : -1
        values = []
        for (let n = from; step > 0 ? n <= to : n >= to; n += step) values.push(n)
      }
    } else {
      const parsed = text.split('-').map((part) => parseInt(part.trim(), 10))
      if (parsed.length > 0 && parsed.every((n) => !Number.isNaN(n))) values = parsed
    }
  }

  const rounds = totalRounds && totalRounds > 0 ? totalRounds : (values?.length ?? 1)

  if (!values) return Array.from({ length: rounds }, () => flatReps)

  return Array.from({ length: rounds }, (_, i) => values[Math.min(i, values.length - 1)])
}

/**
 * Construye la matriz de rondas del WOD.
 *
 * Devuelve un array de rondas con la dosis legible de cada ejercicio,
 * priorizando reps > distanceMeters > durationSeconds > calories e
 * integrando el repsPattern por ejercicio. El número de rondas es
 * payload.rounds || max(longitud de patterns) || 1.
 *
 * @param {object} payload payload del paso benchmark
 * @returns {Array<{roundNumber: number, exercises: Array<{exerciseId: *, exerciseName: string, dose: string, doseType: string, reps: number, weight: (string|null)}>>}
 */
export function buildRoundMatrix(payload) {
  const exercises = payload.exercises ?? []
  const explicitRounds = payload.rounds ?? 0

  const patterns = exercises.map((ex) =>
    parseRepsPattern(ex.repsPattern, explicitRounds, ex.reps ?? 0),
  )
  const maxPatternLength = patterns.reduce((max, list) => Math.max(max, list.length), 0)
  const roundCount = explicitRounds > 0 ? explicitRounds : Math.max(maxPatternLength, 1)

  return Array.from({ length: roundCount }, (_, roundIndex) => ({
    roundNumber: roundIndex + 1,
    exercises: exercises.map((ex, exIndex) => {
      const reps = patterns[exIndex][Math.min(roundIndex, patterns[exIndex].length - 1)]
      const repBased =
        ex.reps != null || (ex.repsPattern != null && String(ex.repsPattern).trim() !== '')
      return {
        benchmarkExerciseId: ex.benchmarkExerciseId ?? ex.exerciseId,
        exerciseId: ex.exerciseId,
        exerciseName: ex.exerciseName ?? 'Ejercicio',
        dose: repBased ? String(reps) : doseText(ex),
        doseType: repBased ? 'reps' : doseTypeFor(ex),
        reps,
        weight: ex.rxWeightMale ?? ex.rxWeightFemale ?? null,
      }
    }),
  }))
}

function doseText(ex) {
  if (ex.distanceMeters != null) return `${ex.distanceMeters} m`
  if (ex.durationSeconds != null) return `${ex.durationSeconds} s`
  if (ex.calories != null) return `${ex.calories} cal`
  return ''
}

function doseTypeFor(ex) {
  if (ex.distanceMeters != null) return 'distance'
  if (ex.durationSeconds != null) return 'time'
  if (ex.calories != null) return 'calories'
  return 'reps'
}
