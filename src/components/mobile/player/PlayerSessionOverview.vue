<template>
  <div v-if="blocks.length" class="session-overview" data-testid="session-overview">
    <h2 class="session-overview__title">Ejercicios de la sesión</h2>

    <section v-for="block in blocks" :key="block.number" class="session-overview__block">
      <h3 v-if="block.name" class="session-overview__block-name">{{ block.name }}</h3>
      <ul class="session-overview__list">
        <li
          v-for="exercise in block.exercises"
          :key="exercise.key"
          class="session-overview__item"
          :class="`is-${exercise.status}`"
          data-testid="overview-item"
        >
          <q-icon
            :name="iconFor(exercise.status)"
            :color="
              exercise.status === 'done'
                ? 'positive'
                : exercise.status === 'current'
                  ? 'primary'
                  : 'grey-6'
            "
            size="20px"
          />
          <span class="session-overview__name">{{ exercise.name }}</span>
          <span class="session-overview__dose">{{ exercise.dose }}</span>
        </li>
      </ul>
    </section>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  steps: {
    type: Array,
    required: true,
  },
  currentPosition: {
    type: Number,
    default: 0,
  },
})

// Clave del ejercicio en curso: la del paso actual, o la del ejercicio al que
// apunta un descanso (los descansos referencian el siguiente ejercicio por nombre)
const currentKey = computed(() => {
  const step = props.steps.find((s) => s.position === props.currentPosition)
  if (!step) return null
  if (step.type === 'exercise')
    return step.payload?.exerciseId ?? step.payload?.exerciseName ?? null
  const nextName = step.payload?.nextExerciseName
  if (!nextName) return null
  const match = props.steps.find(
    (s) => s.type === 'exercise' && s.payload?.exerciseName === nextName,
  )
  return match ? (match.payload?.exerciseId ?? nextName) : nextName
})

const blocks = computed(() => {
  const byBlock = new Map()

  for (const step of props.steps) {
    if (step.type !== 'exercise') continue

    const payload = step.payload ?? {}
    const blockNumber = payload.blockNumber ?? 0
    if (!byBlock.has(blockNumber)) {
      byBlock.set(blockNumber, {
        number: blockNumber,
        name: payload.blockName ?? null,
        exercises: new Map(),
      })
    }

    const block = byBlock.get(blockNumber)
    const key = payload.exerciseId ?? payload.exerciseName
    if (!block.exercises.has(key)) {
      block.exercises.set(key, {
        key,
        name: payload.exerciseName ?? 'Ejercicio',
        dose: doseText(payload),
        pending: 0,
        positions: [],
      })
    }

    const exercise = block.exercises.get(key)
    exercise.positions.push(step.position)
    if (step.status === 'pending') exercise.pending += 1
  }

  return [...byBlock.values()]
    .sort((a, b) => a.number - b.number)
    .map((block) => ({
      number: block.number,
      name: block.name,
      exercises: [...block.exercises.values()].map((exercise) => ({
        ...exercise,
        status: statusFor(exercise),
      })),
    }))
})

const statusFor = (exercise) => {
  if (exercise.pending === 0) return 'done'
  if (exercise.key === currentKey.value) return 'current'
  return 'pending'
}

const iconFor = (status) =>
  ({
    done: 'check_circle',
    current: 'play_circle',
    pending: 'radio_button_unchecked',
  })[status]

// Dosis: "3×10" (series × reps) o "40 s"; con varias vueltas "3×10 · ×2 vueltas"
const doseText = (payload) => {
  const sets = payload.totalSets ?? 1
  const laps = payload.totalLaps ?? 1
  const suffix = laps > 1 ? ` · ×${laps} vueltas` : ''

  if (payload.reps != null) return `${sets}×${payload.reps}${suffix}`
  if (payload.durationSeconds != null) return `${payload.durationSeconds} s${suffix}`
  return ''
}
</script>

<style scoped>
.session-overview {
  padding: var(--space-4) var(--space-5) var(--space-6);
}

.session-overview__title {
  margin: 0 0 var(--space-3);
  font-size: var(--font-sm);
  font-weight: var(--font-semibold);
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.session-overview__block + .session-overview__block {
  margin-top: var(--space-4);
}

.session-overview__block-name {
  margin: 0 0 var(--space-2);
  font-size: var(--font-base);
  font-weight: var(--font-semibold);
  color: var(--text-primary);
}

.session-overview__list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.session-overview__item {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-md);
  border: 1px solid transparent;
}

.session-overview__item.is-current {
  border-color: var(--color-primary);
  background-color: rgba(255, 143, 56, 0.08);
}

.session-overview__name {
  flex: 1;
  font-size: var(--font-sm);
  color: var(--text-primary);
}

.session-overview__item.is-pending .session-overview__name {
  color: var(--text-secondary);
}

.session-overview__dose {
  font-size: var(--font-sm);
  color: var(--text-secondary);
  white-space: nowrap;
}
</style>
