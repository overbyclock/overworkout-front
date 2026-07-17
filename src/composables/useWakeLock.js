import { onScopeDispose } from 'vue'

/**
 * Mantiene la pantalla despierta durante la sesión de entrenamiento.
 * Silencioso si la API no existe (desktop) o si la petición falla.
 * La readquisición en visibilitychange se controla con startWatching/stopWatching.
 */
export function useWakeLock() {
  let sentinel = null
  let wanted = false

  const request = async () => {
    wanted = true
    if (!('wakeLock' in navigator)) return

    try {
      sentinel = await navigator.wakeLock.request('screen')
    } catch {
      // Puede fallar (pestaña oculta, batería baja); no es crítico.
    }
  }

  const release = async () => {
    wanted = false
    try {
      await sentinel?.release()
    } catch {
      // Liberar dos veces lanza; lo ignoramos.
    }
    sentinel = null
  }

  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible' && wanted) {
      request()
    }
  }

  const startWatching = () => document.addEventListener('visibilitychange', onVisibilityChange)

  const stopWatching = () => document.removeEventListener('visibilitychange', onVisibilityChange)

  onScopeDispose(() => {
    stopWatching()
    release()
  })

  return { request, release, startWatching, stopWatching }
}
