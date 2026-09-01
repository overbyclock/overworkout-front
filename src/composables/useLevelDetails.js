import { ref } from 'vue'
import { levelService } from '@/services'
import { adaptApiLevelToLegacy } from '@/utils/api-adapters'

/**
 * Carga perezosa de detalles completos de niveles (incluyendo trainingRounds).
 *
 * El endpoint GET /training-programs/{id} solo devuelve metadatos de trainings
 * (sin rondas/ejercicios) por rendimiento. Este composable permite cargar
 * bajo demanda el detalle completo desde GET /training-levels/{id} cuando
 * el usuario expande un nivel en la vista de programa.
 */
export function useLevelDetails() {
  const levelDetails = ref({})
  const loadingLevels = ref({})
  const errorLevels = ref({})

  const loadLevelDetail = async (level) => {
    if (!level?.id) return

    const levelNumber = level.levelNumber
    const levelId = level.id

    // Ya cacheado o en curso
    if (levelDetails.value[levelNumber] || loadingLevels.value[levelId]) {
      return
    }

    loadingLevels.value[levelId] = true
    errorLevels.value[levelId] = false

    try {
      const fullLevel = await levelService.getById(levelId)
      levelDetails.value[levelNumber] = adaptApiLevelToLegacy(fullLevel)
    } catch (err) {
      console.error(`Error cargando detalle del nivel ${levelNumber}:`, err)
      errorLevels.value[levelId] = true
    } finally {
      loadingLevels.value[levelId] = false
    }
  }

  return {
    levelDetails,
    loadingLevels,
    errorLevels,
    loadLevelDetail,
  }
}
