<template>
  <q-dialog
    :model-value="modelValue"
    data-testid="benchmark-detail-modal"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <q-card class="benchmark-detail">
      <q-card-section class="benchmark-detail__header">
        <div class="benchmark-detail__heading">
          <h3 class="benchmark-detail__title">{{ benchmark?.name }}</h3>
          <span class="benchmark-detail__chip" :class="`benchmark-detail__chip--${typeKey}`">
            {{ typeBadgeLabel }}
          </span>
        </div>
        <q-btn
          flat
          round
          icon="close"
          aria-label="Cerrar"
          data-testid="benchmark-modal-close-icon"
          @click="close"
        />
      </q-card-section>

      <q-card-section class="benchmark-detail__meta">
        <span v-if="formatLabel" class="benchmark-detail__meta-item">{{ formatLabel }}</span>
        <span v-if="benchmark?.rounds" class="benchmark-detail__meta-item">
          {{ benchmark.rounds }} rounds
        </span>
        <span v-if="timeCapLabel" class="benchmark-detail__meta-item">{{ timeCapLabel }}</span>
      </q-card-section>

      <q-card-section v-if="benchmark?.description" class="benchmark-detail__section">
        <pre class="benchmark-detail__description">{{ benchmark.description }}</pre>
      </q-card-section>

      <q-card-section v-if="exercises.length" class="benchmark-detail__section">
        <h4 class="benchmark-detail__section-title">Estructura</h4>
        <div v-for="ex in exercises" :key="ex.position" class="benchmark-detail__exercise">
          <span class="benchmark-detail__exercise-pos">{{ ex.position }}.</span>
          <span class="benchmark-detail__exercise-name">{{ ex.exercise?.name }}</span>
          <span class="benchmark-detail__exercise-detail">{{ exerciseDetail(ex) }}</span>
        </div>
      </q-card-section>

      <q-card-section v-if="benchmark?.scalingOptions" class="benchmark-detail__section">
        <h4 class="benchmark-detail__section-title">Escalado</h4>
        <pre class="benchmark-detail__scaling">{{ benchmark.scalingOptions }}</pre>
      </q-card-section>

      <q-card-actions vertical class="benchmark-detail__actions">
        <q-btn
          unelevated
          color="primary"
          label="Comenzar"
          data-testid="benchmark-start"
          @click="start"
        />
        <q-btn flat color="grey-5" label="Cerrar" data-testid="benchmark-close" @click="close" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { computed } from 'vue'
import { BENCHMARK_TYPE_BADGE_LABELS, getBenchmarkFormatLabel } from '@/constants/benchmarks'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false,
  },
  benchmark: {
    type: Object,
    default: null,
  },
})

const emit = defineEmits(['update:modelValue', 'start'])

const typeKey = computed(() => props.benchmark?.type || 'benchmark')
const typeBadgeLabel = computed(() => BENCHMARK_TYPE_BADGE_LABELS[typeKey.value])

const formatLabel = computed(() => getBenchmarkFormatLabel(props.benchmark?.format))

const timeCapLabel = computed(() => {
  const seconds = props.benchmark?.timeCapSeconds
  if (!seconds) return ''
  const minutes = Math.floor(seconds / 60)
  return minutes > 0 ? `${minutes} min` : `${seconds} s`
})

const exercises = computed(() =>
  [...(props.benchmark?.exercises ?? [])].sort((a, b) => (a.position ?? 0) - (b.position ?? 0)),
)

const exerciseDetail = (ex) => {
  const parts = []
  if (ex.reps) parts.push(`${ex.reps} reps`)
  if (ex.distanceMeters) parts.push(`${ex.distanceMeters} m`)
  if (ex.durationSeconds) parts.push(`${ex.durationSeconds} s`)
  if (ex.calories) parts.push(`${ex.calories} cal`)
  if (ex.rxWeightMale || ex.rxWeightFemale) {
    parts.push(`@ ${ex.rxWeightMale || '—'} / ${ex.rxWeightFemale || '—'}`)
  }
  return parts.join(' · ')
}

const close = () => emit('update:modelValue', false)

const start = () => {
  emit('start', props.benchmark)
  close()
}
</script>

<style scoped>
.benchmark-detail {
  min-width: 320px;
  max-width: 480px;
  background-color: var(--surface-secondary);
  border-radius: var(--radius-xl);
}

.benchmark-detail__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: var(--space-2);
}

.benchmark-detail__heading {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.benchmark-detail__title {
  font-size: var(--font-xl);
  font-weight: var(--font-bold);
  color: var(--text-primary);
  margin: 0;
}

.benchmark-detail__chip {
  align-self: flex-start;
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-full);
  font-size: var(--font-xs);
  font-weight: var(--font-semibold);
  text-transform: uppercase;
  letter-spacing: 0.03em;
}

.benchmark-detail__chip--hero {
  background-color: #9c27b0;
  color: #fff;
}

.benchmark-detail__chip--girl {
  background-color: #e91e63;
  color: #fff;
}

.benchmark-detail__chip--benchmark {
  background-color: var(--color-primary);
  color: var(--surface-primary, #000);
}

.benchmark-detail__meta {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  color: var(--text-muted);
  font-size: var(--font-sm);
}

.benchmark-detail__section-title {
  font-size: var(--font-md);
  font-weight: var(--font-semibold);
  color: var(--text-primary);
  margin: 0 0 var(--space-2);
}

.benchmark-detail__description,
.benchmark-detail__scaling {
  font-family: inherit;
  white-space: pre-wrap;
  margin: 0;
  color: var(--text-primary);
  font-size: var(--font-sm);
}

.benchmark-detail__exercise {
  display: flex;
  gap: var(--space-2);
  padding: var(--space-1) 0;
  font-size: var(--font-sm);
  color: var(--text-primary);
}

.benchmark-detail__exercise-pos {
  color: var(--text-muted);
  min-width: 1.5rem;
}

.benchmark-detail__exercise-name {
  font-weight: var(--font-semibold);
}

.benchmark-detail__exercise-detail {
  color: var(--text-muted);
}

.benchmark-detail__actions {
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4) var(--space-4);
}
</style>
