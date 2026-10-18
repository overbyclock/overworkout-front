/**
 * Devuelve la ruta de la imagen de portada de un programa según su slug.
 * Devuelve null si el slug no tiene imagen asignada (fallback al diseño actual).
 *
 * @param {string} slug - Slug del programa
 * @returns {string|null} Ruta pública de la imagen o null
 */
const PROGRAM_IMAGES = {
  'calistenia-master-v4': 'calisthenia-master.png',
  'crossfit-master': 'crossfit-master.png',
  'hyrox-mastery': 'hyrox-mastery.png',
  'deka-mastery': 'deka-mastery.png',
  'double-under-mastery': 'double-under-mastery.png',
  'kipping-t2b-mastery': 'kipping-t2b-mastery.png',
  'snatch-mastery': 'snatch-mastery.png',
  'crossfit-open-prep': 'crossfit-open-prep.png',
  'deka-atlas': 'deka-atlas.png',
  'deka-fit-ultra': 'deka-fit-ultra.png',
  'false-grip-mastery': 'false-grip.png',
  'back-lever-mastery': 'back-lever.png',
  'flag-mastery': 'human-flag.png',
  'muscle-up-mastery': 'muscle-up.png',
  'front-lever-mastery': 'front-lever.png',
  'one-arm-pull-up-mastery': 'one-arm-pull-up.png',
  'planche-mastery': 'planche.png',
  'l-sit-press-mastery': 'l-sit-press.png',
  'handstand-push-up-mastery': 'handstand-push-up.png',
  'pierna-mastery': 'pierna.png',
  'handstand-balance-mastery': 'handstand-balance.png',
}

export const getProgramImage = (slug) => {
  const file = PROGRAM_IMAGES[slug]
  if (!file) return null
  // import.meta.env.BASE_URL respeta el `base` de Vite (p. ej. '/overworkout-front/')
  return `${import.meta.env.BASE_URL}programs/${file}`
}
