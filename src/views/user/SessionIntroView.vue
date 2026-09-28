<template>
  <div class="mobile-view">
    <div class="session-intro">
      <div v-if="loading" class="session-intro__state">
        <q-spinner color="primary" size="48px" />
      </div>

      <div v-else-if="loadError" class="session-intro__state">
        <p class="mobile-body">{{ loadError }}</p>
        <button class="btn-mobile btn-mobile--primary" data-testid="btn-retry" @click="load">
          Reintentar
        </button>
        <button class="btn-mobile btn-mobile--ghost" @click="goHome">Volver</button>
      </div>

      <template v-else-if="session">
        <h1 class="session-intro__title">{{ session.training.name }}</h1>
        <p
          v-if="session.training.skillFocus"
          class="session-intro__skill"
          data-testid="skill-focus"
        >
          Skill: {{ session.training.skillFocus }}
        </p>
        <p v-if="durationText" class="session-intro__duration" data-testid="duration">
          {{ durationText }}
        </p>

        <ul
          v-if="session.training.blocks?.length"
          class="session-intro__blocks"
          data-testid="block-list"
        >
          <li v-for="b in session.training.blocks" :key="b.blockNumber">
            <b
              >Bloque {{ b.blockNumber }}<template v-if="b.name"> — {{ b.name }}</template>
              <span v-if="b.laps" class="session-intro__laps">×{{ b.laps }} vueltas</span></b
            >
            <p v-if="b.description">{{ b.description }}</p>
            <ul v-if="b.exercises?.length" class="session-intro__exercises">
              <li v-for="(exercise, i) in b.exercises" :key="i">
                {{ exercise.name
                }}<template v-if="doseText(exercise)"> — {{ doseText(exercise) }}</template>
              </li>
            </ul>
          </li>
        </ul>

        <button class="btn-mobile btn-mobile--primary" data-testid="btn-start" @click="goToPlayer">
          {{ session.type === 'continue' ? 'Continuar' : 'Empezar' }}
        </button>
      </template>

      <div v-else class="session-intro__state">
        <p class="mobile-body">No hay sesiones pendientes.</p>
        <button class="btn-mobile btn-mobile--ghost" @click="goHome">Volver</button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { trainingService } from '@/services/trainings'
import { extractErrorMessage } from '@/utils/api-helpers'

const router = useRouter()
const route = useRoute()

const session = ref(null)
const loading = ref(true)
const loadError = ref(null)

const trainingId = computed(() => route.params.sessionId ?? null)

const durationText = computed(() => {
  const t = session.value?.training
  if (!t?.estimatedDurationMin || !t?.estimatedDurationMax) return null
  // La API devuelve la duración en segundos
  return `Duración estimada: ${Math.round(t.estimatedDurationMin / 60)}-${Math.round(t.estimatedDurationMax / 60)} min`
})

// Dosis de un ejercicio: "3×10" (series × reps) o "40 s" (tiempo)
const doseText = (exercise) => {
  if (exercise.reps != null) return `${exercise.sets}×${exercise.reps}`
  if (exercise.durationSeconds != null) return `${exercise.durationSeconds} s`
  return null
}

const goToPlayer = () =>
  router.push({ name: 'user-train', params: { sessionId: session.value.training.id } })

const goHome = () => router.push({ name: 'user-home' })

const load = async () => {
  loading.value = true
  loadError.value = null
  try {
    // Con id en la ruta (sesión elegida desde el nivel) se pide la vista previa;
    // sin id (continuar desde el inicio) se pide la siguiente sesión pendiente
    const data = trainingId.value
      ? await trainingService.preview(trainingId.value)
      : await trainingService.getNext()
    session.value = data.session ?? null
  } catch (err) {
    session.value = null
    loadError.value = extractErrorMessage(err)
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>

<style scoped>
.session-intro {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  padding: var(--space-5);
}

.session-intro__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  min-height: 50vh;
  text-align: center;
}

.session-intro__title {
  margin: 0;
  font-size: var(--font-xl);
  font-weight: var(--font-bold);
  color: var(--text-primary);
}

.session-intro__skill {
  margin: 0;
  font-size: var(--font-base);
  font-weight: var(--font-semibold);
  color: var(--color-primary);
}

.session-intro__duration {
  margin: 0;
  font-size: var(--font-sm);
  color: var(--text-secondary);
}

.session-intro__blocks {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.session-intro__blocks li {
  background-color: var(--surface-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
}

.session-intro__blocks b {
  font-size: var(--font-base);
  font-weight: var(--font-semibold);
  color: var(--text-primary);
}

.session-intro__laps {
  display: inline-block;
  margin-left: var(--space-2);
  padding: 0 var(--space-2);
  border-radius: var(--radius-full);
  background-color: rgba(255, 143, 56, 0.12);
  color: var(--color-primary);
  font-size: var(--font-xs);
  font-weight: var(--font-medium);
  vertical-align: middle;
}

.session-intro__exercises {
  margin: var(--space-2) 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.session-intro__exercises li {
  background: none;
  border: none;
  border-radius: 0;
  padding: 0;
  font-size: var(--font-sm);
  color: var(--text-secondary);
}

.session-intro__blocks p {
  margin: var(--space-1) 0 0;
  font-size: var(--font-sm);
  color: var(--text-secondary);
}
</style>
