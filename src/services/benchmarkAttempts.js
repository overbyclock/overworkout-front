import { API_ENDPOINTS } from '@/utils/constants'
import apiClient from './api'

/**
 * Servicio de intentos de benchmarks (WODs de CrossFit) del player.
 * Gestiona el ciclo completo: iniciar intento, registrar ejercicios por ronda
 * y cerrar el intento con el resultado.
 */
export const benchmarkAttemptsService = {
  async startAttempt(benchmarkId, scalingUsed) {
    const response = await apiClient.post(
      API_ENDPOINTS.BENCHMARKS.START_ATTEMPT.replace('{id}', benchmarkId),
      { scalingUsed },
    )
    return response.data
  },

  async logExercise(attemptId, dto) {
    const response = await apiClient.post(
      API_ENDPOINTS.BENCHMARKS.LOG_EXERCISE.replace('{id}', attemptId),
      dto,
    )
    return response.data
  },

  async finishAttempt(attemptId, dto) {
    const response = await apiClient.post(
      API_ENDPOINTS.BENCHMARKS.FINISH_ATTEMPT.replace('{id}', attemptId),
      dto,
    )
    return response.data
  },

  async getAttempts(benchmarkId, status) {
    const response = await apiClient.get('/benchmarks/attempts', {
      params: { benchmark_id: benchmarkId, status },
    })
    return response.data
  },

  async deleteAttempt(attemptId) {
    await apiClient.delete(`/benchmarks/attempts/${attemptId}`)
  },
}
