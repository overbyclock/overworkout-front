import { API_ENDPOINTS } from '@/utils/constants'
import apiClient from './api'

export const trainingSessionService = {
  async stepAction(logId, stepId, { action, scope = 'step' }) {
    const response = await apiClient.patch(
      API_ENDPOINTS.SESSION.STEP.replace('{logId}', logId).replace('{stepId}', stepId),
      { action, scope },
    )
    return response.data
  },

  async back(logId) {
    const response = await apiClient.post(API_ENDPOINTS.SESSION.BACK.replace('{logId}', logId))
    return response.data
  },

  async abandon(logId) {
    const response = await apiClient.post(API_ENDPOINTS.SESSION.ABANDON.replace('{logId}', logId))
    return response.data
  },
}
