import { ref } from 'vue'
import { STORAGE_KEYS } from '@/utils/constants'

// Estado a nivel de módulo: compartido por TrainView y los pasos del player
const autoPlay = ref(true)

const loadAutoPlay = () => {
  autoPlay.value = localStorage.getItem(STORAGE_KEYS.PLAYER_AUTOPLAY) !== '0'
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
