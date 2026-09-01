import { describe, it, expect, vi, beforeEach } from 'vitest'
import { useLevelDetails } from '../useLevelDetails'
import { levelService } from '@/services'

vi.mock('@/services', () => ({
  levelService: {
    getById: vi.fn(),
  },
}))

describe('useLevelDetails', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('carga el detalle completo de un nivel y lo cachea', async () => {
    const fullLevel = {
      id: 10,
      levelNumber: 1,
      name: 'Nivel 1',
      trainings: [
        {
          id: 100,
          name: 'Sesión A',
          dayKey: 'session_a',
          weekNumber: 0,
          trainingRounds: [
            {
              setsForRound: 3,
              trainingExerciseConfigurations: [{ exercise: { id: 1, name: 'Push Up' }, reps: 10 }],
            },
          ],
        },
      ],
    }
    levelService.getById.mockResolvedValue(fullLevel)

    const { levelDetails, loadingLevels, loadLevelDetail } = useLevelDetails()
    const programLevel = { id: 10, levelNumber: 1, name: 'Nivel 1' }

    await loadLevelDetail(programLevel)

    expect(levelService.getById).toHaveBeenCalledWith(10)
    expect(levelDetails.value[1]).toBeDefined()
    expect(levelDetails.value[1].weeks[0].session_a).toBeDefined()
    expect(loadingLevels.value[10]).toBe(false)
  })

  it('no recarga un nivel ya cacheado', async () => {
    const fullLevel = { id: 10, levelNumber: 1, name: 'Nivel 1', trainings: [] }
    levelService.getById.mockResolvedValue(fullLevel)

    const { loadLevelDetail } = useLevelDetails()
    const programLevel = { id: 10, levelNumber: 1 }

    await loadLevelDetail(programLevel)
    await loadLevelDetail(programLevel)

    expect(levelService.getById).toHaveBeenCalledTimes(1)
  })

  it('mantiene el nivel de fallback si falla la carga', async () => {
    levelService.getById.mockRejectedValue(new Error('Network error'))

    const { levelDetails, errorLevels, loadLevelDetail } = useLevelDetails()
    const programLevel = { id: 10, levelNumber: 1 }

    await loadLevelDetail(programLevel)

    expect(levelDetails.value[1]).toBeUndefined()
    expect(errorLevels.value[10]).toBe(true)
  })
})
