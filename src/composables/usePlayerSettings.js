import { ref } from 'vue'
import { STORAGE_KEYS } from '@/utils/constants'

// Estado a nivel de módulo: compartido por TrainView y los pasos del player
// Por defecto el player arranca en modo manual (el usuario pulsa play)
const autoPlay = ref(false)

const loadAutoPlay = () => {
  autoPlay.value = localStorage.getItem(STORAGE_KEYS.PLAYER_AUTOPLAY) === '1'
}

const setAutoPlay = (value) => {
  autoPlay.value = value
  localStorage.setItem(STORAGE_KEYS.PLAYER_AUTOPLAY, value ? '1' : '0')
}

loadAutoPlay()

/**
 * Ajustes del player de entrenamiento.
 * `autoPlay` controla si los ejercicios por tiempo arrancan solos (true)
 * o esperan a que el usuario pulse play (false).
 */
export function usePlayerSettings() {
  return { autoPlay, loadAutoPlay, setAutoPlay }
}
