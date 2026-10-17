import { describe, it, expect } from 'vitest'
import { parseRepsPattern, buildRoundMatrix } from '../repsPattern'

describe('parseRepsPattern', () => {
  it('con pattern null devuelve totalRounds con la reps plana', () => {
    expect(parseRepsPattern(null, 3, 10)).toEqual([10, 10, 10])
  })

  it('con pattern vacío devuelve la reps plana', () => {
    expect(parseRepsPattern('  ', 2, 5)).toEqual([5, 5])
  })

  it('interpreta una lista "21-15-9"', () => {
    expect(parseRepsPattern('21-15-9', null)).toEqual([21, 15, 9])
  })

  it('interpreta un rango "1→10"', () => {
    expect(parseRepsPattern('1→10', null)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })

  it('interpreta un rango descendente "10→8"', () => {
    expect(parseRepsPattern('10→8', null)).toEqual([10, 9, 8])
  })

  it('respeta una lista palindrómica "2-4-6-8-10-8-6-4-2"', () => {
    expect(parseRepsPattern('2-4-6-8-10-8-6-4-2', null)).toEqual([2, 4, 6, 8, 10, 8, 6, 4, 2])
  })

  it('si hay menos rondas que elementos, recorta', () => {
    expect(parseRepsPattern('21-15-9', 2)).toEqual([21, 15])
  })

  it('si hay más rondas que elementos, repite el último valor', () => {
    expect(parseRepsPattern('21-15-9', 5)).toEqual([21, 15, 9, 9, 9])
  })

  it('sin totalRounds usa la longitud del pattern', () => {
    expect(parseRepsPattern('5-3-1', null)).toEqual([5, 3, 1])
  })

  it('sin totalRounds ni pattern devuelve una ronda con la reps plana', () => {
    expect(parseRepsPattern(null, null, 12)).toEqual([12])
  })

  it('con totalRounds inválido (0) usa la longitud del pattern', () => {
    expect(parseRepsPattern('1→3', 0)).toEqual([1, 2, 3])
  })
})

describe('buildRoundMatrix', () => {
  const baseExercise = (overrides = {}) => ({
    exerciseId: 1,
    exerciseName: 'Thruster',
    reps: 10,
    repsPattern: null,
    distanceMeters: null,
    durationSeconds: null,
    calories: null,
    rxWeightMale: '43 kg',
    rxWeightFemale: '30 kg',
    restSeconds: null,
    ...overrides,
  })

  it('construye la matriz con reps planas', () => {
    const matrix = buildRoundMatrix({
      rounds: 3,
      exercises: [baseExercise()],
    })

    expect(matrix).toHaveLength(3)
    expect(matrix[0].roundNumber).toBe(1)
    expect(matrix[2].exercises[0].dose).toBe('10')
    expect(matrix[0].exercises[0].doseType).toBe('reps')
    expect(matrix[0].exercises[0].weight).toBe('43 kg')
  })

  it('integra repsPattern por ejercicio (21-15-9)', () => {
    const matrix = buildRoundMatrix({
      exercises: [baseExercise({ repsPattern: '21-15-9' })],
    })

    expect(matrix).toHaveLength(3)
    expect(matrix.map((r) => r.exercises[0].dose)).toEqual(['21', '15', '9'])
  })

  it('mezcla repsPattern y reps plana en el mismo WOD', () => {
    const matrix = buildRoundMatrix({
      rounds: 3,
      exercises: [
        baseExercise({ repsPattern: '21-15-9' }),
        baseExercise({ exerciseId: 2, reps: 5 }),
      ],
    })

    expect(matrix[1].exercises.map((e) => e.dose)).toEqual(['15', '5'])
    expect(matrix[2].exercises.map((e) => e.dose)).toEqual(['9', '5'])
  })

  it('prioriza distancia, tiempo y calorías según corresponda', () => {
    const matrix = buildRoundMatrix({
      rounds: 1,
      exercises: [
        baseExercise({ exerciseId: 2, reps: null, distanceMeters: 400 }),
        baseExercise({ exerciseId: 3, reps: null, durationSeconds: 30 }),
        baseExercise({ exerciseId: 4, reps: null, calories: 20 }),
      ],
    })

    const doses = matrix[0].exercises.map((e) => [e.dose, e.doseType])
    expect(doses).toEqual([
      ['400 m', 'distance'],
      ['30 s', 'time'],
      ['20 cal', 'calories'],
    ])
  })

  it('usa el máximo de longitud de patterns cuando rounds no viene', () => {
    const matrix = buildRoundMatrix({
      exercises: [
        baseExercise({ repsPattern: '1-2-3-4-5-6-7-8-9-10' }),
        baseExercise({ exerciseId: 2, reps: 3 }),
      ],
    })

    expect(matrix).toHaveLength(10)
    expect(matrix[9].exercises[0].dose).toBe('10')
    expect(matrix[9].exercises[1].dose).toBe('3')
  })

  it('expone benchmarkExerciseId con fallback a exerciseId', () => {
    const matrix = buildRoundMatrix({
      rounds: 1,
      exercises: [
        baseExercise({ exerciseId: 5, benchmarkExerciseId: 500 }),
        baseExercise({ exerciseId: 6 }),
      ],
    })

    expect(matrix[0].exercises[0].benchmarkExerciseId).toBe(500)
    expect(matrix[0].exercises[1].benchmarkExerciseId).toBe(6)
  })

  it('sin rounds ni patterns devuelve una sola ronda', () => {
    const matrix = buildRoundMatrix({ exercises: [baseExercise()] })
    expect(matrix).toHaveLength(1)
  })
})
