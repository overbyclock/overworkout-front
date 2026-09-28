/**
 * Constantes de diseño para tarjetas poster según el tipo de contenido
 *
 * Los benchmarks (genéricos, Hero y Girl) usan gradientes e iconos propios;
 * programas y entrenamientos siguen usando la disciplina del item.
 */

export const POSTER_CARD_GRADIENTS = {
  benchmark: 'linear-gradient(135deg, #b35900 0%, #4d1f00 100%)',
  hero: 'linear-gradient(135deg, #7b1fa2 0%, #311b92 100%)',
  girl: 'linear-gradient(135deg, #c2185b 0%, #5c0e2e 100%)',
}

export const POSTER_CARD_ICONS = {
  benchmark: 'timer',
  hero: 'star',
  girl: 'favorite',
}
