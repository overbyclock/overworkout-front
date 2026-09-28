<template>
  <div v-if="loading" class="guide-mobile__state" data-testid="guide-loading">
    <q-spinner color="primary" size="48px" />
    <p class="guide-mobile__state-text">Cargando guía...</p>
  </div>

  <div v-else-if="exercise" class="guide-mobile" data-testid="guide-mobile">
    <!-- Hero: píldoras + título -->
    <header class="guide-mobile__hero">
      <div class="guide-mobile__pills">
        <span
          class="guide-mobile__pill guide-mobile__pill--level"
          :class="`is-${exercise.level}`"
          data-testid="pill-level"
        >
          {{ getLevelLabel(exercise.level) }}
        </span>
        <span
          class="guide-mobile__pill guide-mobile__pill--muscle"
          data-testid="pill-muscle-primary"
        >
          {{ getMuscleGroupLabel(exercise.primaryMuscleGroup) }}
        </span>
        <span
          v-if="exercise.secondaryMuscleGroup"
          class="guide-mobile__pill guide-mobile__pill--muscle-alt"
          data-testid="pill-muscle-secondary"
        >
          {{ getMuscleGroupLabel(exercise.secondaryMuscleGroup) }}
        </span>
      </div>
      <h2 class="guide-mobile__title" data-testid="guide-title">
        {{ normalizeName(exercise.name) }}
        <q-icon
          v-for="n in exercise.difficultyRating"
          :key="n"
          name="local_fire_department"
          :color="getLevelColor(exercise.level, true)"
          size="16px"
        />
      </h2>
    </header>

    <!-- Pestañas -->
    <nav class="guide-mobile__tabs">
      <button
        type="button"
        class="guide-mobile__tab"
        :class="{ 'is-active': activeTab === 'tecnica' }"
        data-testid="tab-tecnica"
        @click="activeTab = 'tecnica'"
      >
        Técnica
      </button>
      <button
        v-if="hasErrorsTab"
        type="button"
        class="guide-mobile__tab"
        :class="{ 'is-active is-active-red': activeTab === 'errores' }"
        data-testid="tab-errores"
        @click="activeTab = 'errores'"
      >
        Errores
      </button>
      <button
        type="button"
        class="guide-mobile__tab"
        :class="{ 'is-active': activeTab === 'videos' }"
        data-testid="tab-videos"
        @click="activeTab = 'videos'"
      >
        Vídeos
      </button>
    </nav>

    <!-- Técnica -->
    <div v-if="activeTab === 'tecnica'" class="guide-mobile__body">
      <section v-if="exercise.description" class="guide-mobile__section">
        <h3 class="guide-mobile__label">
          <span class="guide-mobile__dot" style="background: var(--color-info)" />Descripción
        </h3>
        <p class="guide-mobile__text">{{ exercise.description }}</p>
      </section>
      <section v-if="exercise.setupInstructions" class="guide-mobile__section">
        <h3 class="guide-mobile__label">
          <span class="guide-mobile__dot" style="background: var(--color-warning)" />Preparación
        </h3>
        <p class="guide-mobile__text">{{ exercise.setupInstructions }}</p>
      </section>
      <section v-if="exercise.executionInstructions" class="guide-mobile__section">
        <h3 class="guide-mobile__label">
          <span class="guide-mobile__dot" style="background: var(--color-success)" />Ejecución
        </h3>
        <p class="guide-mobile__text">{{ exercise.executionInstructions }}</p>
      </section>
      <section v-if="exercise.movementStandards" class="guide-mobile__section">
        <h3 class="guide-mobile__label">
          <span class="guide-mobile__dot" style="background: var(--color-accent)" />Estándares
        </h3>
        <p class="guide-mobile__text">{{ exercise.movementStandards }}</p>
      </section>
    </div>

    <!-- Errores -->
    <div v-else-if="activeTab === 'errores'" class="guide-mobile__body">
      <template v-if="exercise.commonFaults?.length">
        <h3 class="guide-mobile__label">
          <span class="guide-mobile__dot" style="background: var(--color-error)" />Errores comunes
        </h3>
        <p v-for="(fault, i) in exercise.commonFaults" :key="i" class="guide-mobile__fault">
          <span>✕</span><span>{{ fault }}</span>
        </p>
      </template>
      <template v-if="exercise.safetyTips">
        <h3 class="guide-mobile__label guide-mobile__label--spaced">
          <span class="guide-mobile__dot" style="background: var(--color-accent)" />Seguridad
        </h3>
        <p class="guide-mobile__safety">{{ exercise.safetyTips }}</p>
      </template>
    </div>

    <!-- Vídeos -->
    <div v-else class="guide-mobile__body">
      <p class="guide-mobile__text guide-mobile__text--muted">
        Busca vídeos de técnica de «{{ normalizeName(exercise.name) }}»:
      </p>
      <div class="guide-mobile__videos">
        <q-btn
          outline
          color="negative"
          icon="play_circle"
          label="YouTube"
          no-caps
          class="guide-mobile__video-btn"
          data-testid="link-youtube"
          @click="searchOn('youtube')"
        />
        <q-btn
          outline
          color="primary"
          icon="search"
          label="Google"
          no-caps
          class="guide-mobile__video-btn"
          data-testid="link-google"
          @click="searchOn('google')"
        />
      </div>
    </div>
  </div>

  <div v-else class="guide-mobile__state" data-testid="guide-empty">
    <q-icon name="fitness_center" size="48px" color="grey-7" />
    <p class="guide-mobile__state-text">No se pudo cargar la guía</p>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useHelpers } from '@/composables/useHelpers'
import { getMuscleGroupLabel, getLevelLabel, getLevelColor } from '@/constants'

const props = defineProps({
  exercise: {
    type: Object,
    default: null,
  },
  loading: {
    type: Boolean,
    default: false,
  },
})

const { normalizeName } = useHelpers()

const activeTab = ref('tecnica')

const hasErrorsTab = computed(
  () => Boolean(props.exercise?.commonFaults?.length) || Boolean(props.exercise?.safetyTips),
)

const searchOn = (platform) => {
  if (!props.exercise?.name) return
  const query = encodeURIComponent(`${props.exercise.name} exercise tutorial`)
  const url =
    platform === 'youtube'
      ? `https://www.youtube.com/results?search_query=${query}`
      : `https://www.google.com/search?q=${query}&tbm=vid`
  window.open(url, '_blank')
}
</script>

<style scoped>
.guide-mobile__state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 240px;
  gap: var(--space-4);
}

.guide-mobile__state-text {
  font-size: var(--font-sm);
  color: var(--text-muted);
  margin: 0;
}

/* Hero */
.guide-mobile__hero {
  padding-bottom: var(--space-3);
}

.guide-mobile__pills {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-bottom: var(--space-2);
}

.guide-mobile__pill {
  font-size: var(--font-xs);
  font-weight: var(--font-semibold);
  padding: 3px 12px;
  border-radius: var(--radius-full, 999px);
}

.guide-mobile__pill--level.is-beginner {
  background: rgba(33, 186, 69, 0.18);
  color: var(--color-success);
}

.guide-mobile__pill--level.is-intermediate {
  background: rgba(245, 158, 11, 0.18);
  color: var(--color-warning);
}

.guide-mobile__pill--level.is-expert {
  background: rgba(239, 68, 68, 0.18);
  color: var(--color-error);
}

.guide-mobile__pill--level.is-nolevel {
  background: rgba(110, 118, 129, 0.18);
  color: var(--text-muted);
}

.guide-mobile__pill--muscle {
  background: rgba(255, 143, 56, 0.15);
  color: var(--color-primary);
}

.guide-mobile__pill--muscle-alt {
  background: rgba(56, 178, 172, 0.15);
  color: var(--color-accent);
}

.guide-mobile__title {
  display: flex;
  align-items: center;
  gap: 2px;
  font-size: var(--font-2xl);
  font-weight: var(--font-bold);
  color: var(--text-primary);
  margin: 0;
  line-height: var(--leading-tight);
}

/* Pestañas */
.guide-mobile__tabs {
  display: flex;
  gap: var(--space-2);
  position: sticky;
  top: 0;
  background: var(--surface-primary);
  padding: var(--space-2) 0;
  z-index: 1;
}

.guide-mobile__tab {
  flex: 1;
  padding: var(--space-2) 0;
  border: 1px solid transparent;
  border-radius: var(--radius-full, 999px);
  background: var(--surface-secondary);
  color: var(--text-muted);
  font-size: var(--font-sm);
  font-weight: var(--font-semibold);
  cursor: pointer;
  transition: all 0.2s var(--ease-out);
}

.guide-mobile__tab.is-active {
  background: var(--color-primary);
  color: var(--color-dark);
}

.guide-mobile__tab.is-active-red {
  background: rgba(239, 68, 68, 0.18);
  color: var(--color-error);
  border-color: rgba(239, 68, 68, 0.4);
}

/* Contenido */
.guide-mobile__body {
  padding-bottom: var(--space-2);
}

.guide-mobile__section {
  margin-top: var(--space-3);
}

.guide-mobile__label {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-xs);
  font-weight: var(--font-bold);
  text-transform: uppercase;
  letter-spacing: 0.4px;
  color: var(--text-secondary);
  margin: 0 0 var(--space-1);
}

.guide-mobile__label--spaced {
  margin-top: var(--space-4);
}

.guide-mobile__dot {
  width: 7px;
  height: 7px;
  border-radius: 2px;
  flex: none;
}

.guide-mobile__text {
  font-size: var(--font-base);
  line-height: var(--leading-relaxed);
  color: var(--text-primary);
  margin: 0;
  white-space: pre-line;
}

.guide-mobile__text--muted {
  color: var(--text-muted);
  font-size: var(--font-sm);
}

.guide-mobile__fault {
  display: flex;
  gap: var(--space-2);
  align-items: flex-start;
  font-size: var(--font-base);
  line-height: var(--leading-normal);
  color: #f1a3a3;
  margin: var(--space-2) 0 0;
}

.guide-mobile__fault span:first-child {
  color: var(--color-error);
  font-weight: var(--font-bold);
}

.guide-mobile__safety {
  font-size: var(--font-base);
  line-height: var(--leading-normal);
  color: var(--color-accent-light);
  margin: 0;
  white-space: pre-line;
}

.guide-mobile__videos {
  display: flex;
  gap: var(--space-3);
  margin-top: var(--space-3);
}

.guide-mobile__video-btn {
  flex: 1;
}
</style>
