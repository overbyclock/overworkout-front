/**
 * Devuelve la ruta de la imagen de portada de un programa según su slug.
 * Devuelve null si el slug no tiene imagen asignada (fallback al diseño actual).
 *
 * @param {string} slug - Slug del programa
 * @returns {string|null} Ruta pública de la imagen o null
 */
const PROGRAM_IMAGES = {
  'calistenia-master-v4': '/programs/calisthenia-master.png',
  'false-grip-mastery': '/programs/false-grip.png',
  'back-lever-mastery': '/programs/back-lever.png',
  'flag-mastery': '/programs/human-flag.png',
  'muscle-up-mastery': '/programs/muscle-up.png',
  'front-lever-mastery': '/programs/front-lever.png',
}

export const getProgramImage = (slug) => PROGRAM_IMAGES[slug] || null
