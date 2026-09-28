<template>
  <div class="player-step" data-testid="player-exercise-step">
    <button
      v-if="step.payload.exerciseId"
      type="button"
      class="player-step__name player-step__name--link"
      data-testid="exercise-name"
      @click="emit('show-guide')"
    >
      {{ step.payload.exerciseName }}
      <q-icon name="info_outline" size="20px" class="player-step__name-icon" />
    </button>
    <h2 v-else class="player-step__name">{{ step.payload.exerciseName }}</h2>
    <p class="player-step__meta">{{ metaText }}</p>

    <p
      v-if="step.payload.blockName"
      class="player-step__block"
      :class="{ 'player-step__block--movilidad': step.payload.blockType === 'preparacion' }"
      data-testid="block-chip"
    >
      {{ step.payload.blockType === 'preparacion' ? 'Movilidad · ' : ''
      }}{{ step.payload.blockName }}
    </p>

    <!-- Ejercicio por repeticiones -->
    <div v-if="isRepBased" class="player-step__dose">
      <div class="player-step__dose-value" data-testid="dose-reps">{{ step.payload.reps }}</div>
      <div class="player-step__dose-label">repeticiones</div>
    </div>

    <!-- Ejercicio por tiempo -->
    <div v-else class="player-step__timer">
      <button
        type="button"
        class="player-step__timer-toggle"
        data-testid="timer-toggle"
        :aria-label="isRunning ? 'Pausar' : 'Empezar'"
        @click="toggleTimer"
      >
        <ProgressRing
          :value="elapsed"
          :max="step.payload.durationSeconds"
          :size="160"
          :stroke-width="10"
        >
          <div class="player-step__timer-content">
            <b data-testid="timer-remaining">{{ formattedRemaining }}</b>
            <span>de {{ formattedTotal }}</span>
            <q-icon
              :name="isRunning ? 'pause' : 'play_arrow'"
              size="28px"
              class="player-step__timer-icon"
            />
          </div>
        </ProgressRing>
      </button>
      <p
        v-if="!isRunning && elapsed === 0"
        class="player-step__timer-hint"
        data-testid="timer-hint"
      >
        Toca ▶ cuando estés listo
      </p>
    </div>

    <div v-if="nextStepText" class="player-step__next" data-testid="next-up">
      Siguiente: <b>{{ nextStepText }}</b>
    </div>

    <p v-if="step.payload.exerciseId" class="player-step__guide-hint" data-testid="guide-hint">
      Toca el nombre del ejercicio para ver la técnica
    </p>

    <div class="player-step__actions">
      <button
        class="btn-mobile btn-mobile--ghost"
        :disabled="busy"
        data-testid="btn-back"
        @click="emit('back')"
      >
        ← Atrás
      </button>
      <button
        v-if="isRepBased"
        class="btn-mobile btn-mobile--ghost"
        :disabled="busy"
        data-testid="btn-skip"
        @click="emit('skip-exercise')"
      >
        Saltar
      </button>
      <button
        class="btn-mobile btn-mobile--primary"
        :disabled="busy"
        data-testid="btn-complete"
        @click="emit('complete')"
      >
        {{ isRepBased ? 'Siguiente ✓' : 'Terminar antes ✓' }}
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import ProgressRing from '@/components/mobile/ProgressRing.vue'
import { useCountdown } from '@/composables/useCountdown'
import { usePlayerSettings } from '@/composables/usePlayerSettings'

const props = defineProps({
  step: { type: Object, required: true },
  nextStep: { type: Object, default: null },
  busy: { type: Boolean, default: false },
})

const emit = defineEmits(['complete', 'skip-exercise', 'back', 'show-guide'])

const isRepBased = computed(() => props.step.payload.durationSeconds == null)

const { autoPlay } = usePlayerSettings()

const metaText = computed(() => {
  const p = props.step.payload
  const parts = [`Serie ${p.setNumber} de ${p.totalSets}`]
  if (p.totalLaps > 1) parts.push(`Vuelta ${p.lapNumber}/${p.totalLaps}`)
  return parts.join(' · ')
})

const { remaining, total, isRunning, start, prime, pause, resume } = useCountdown({
  onDone: () => emit('complete'),
})
const elapsed = computed(() => total.value - remaining.value)

const toggleTimer = () => {
  if (isRunning.value) {
    pause()
  } else {
    resume()
  }
}

// Arranca en setup (no en onMounted) para que el primer render ya muestre el tiempo completo
if (!isRepBased.value) {
  if (autoPlay.value) {
    start(props.step.payload.durationSeconds)
  } else {
    prime(props.step.payload.durationSeconds)
  }
}

const formatTime = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
const formattedRemaining = computed(() => formatTime(remaining.value))
const formattedTotal = computed(() => formatTime(props.step.payload.durationSeconds ?? 0))

const nextStepText = computed(() => {
  if (!props.nextStep) return null
  if (props.nextStep.type === 'rest') return `descanso ${props.nextStep.payload.restSeconds}s`
  return props.nextStep.payload.exerciseName
})
</script>

<style scoped>
.player-step {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  text-align: center;
}

.player-step__name {
  font-size: var(--font-3xl);
  font-weight: var(--font-bold);
  color: var(--text-primary);
  margin: 0;
}

.player-step__meta {
  font-size: var(--font-sm);
  color: var(--text-muted);
  margin: 0;
}

.player-step__block {
  display: inline-flex;
  align-items: center;
  background: var(--surface-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-1) var(--space-3);
  font-size: var(--font-xs);
  font-weight: var(--font-bold);
  color: var(--text-secondary);
  margin: 0;
}

.player-step__block--movilidad {
  color: var(--color-primary);
  border-color: var(--color-primary);
}

.player-step__guide-hint {
  font-size: var(--font-xs);
  color: var(--text-muted);
  margin: 0;
}

.player-step__dose-value {
  font-size: 64px;
  font-weight: var(--font-bold);
  color: var(--text-primary);
  line-height: 1;
}

.player-step__dose-label {
  font-size: var(--font-sm);
  color: var(--text-muted);
}

.player-step__timer-content {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.player-step__timer-content b {
  font-size: var(--font-3xl);
  color: var(--text-primary);
  font-variant-numeric: tabular-nums;
}

.player-step__timer-content span {
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.player-step__timer-toggle {
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  border-radius: 50%;
}

.player-step__timer-icon {
  color: var(--color-primary);
  margin-top: var(--space-1);
}

.player-step__timer-hint {
  font-size: var(--font-xs);
  color: var(--text-muted);
  margin: 0;
}

.player-step__next {
  background: var(--surface-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
  font-size: var(--font-sm);
  color: var(--text-secondary);
}

.player-step__next b {
  color: var(--text-primary);
}

.player-step__actions {
  display: flex;
  gap: var(--space-3);
  width: 100%;
  margin-top: var(--space-4);
}

.player-step__actions > * {
  flex: 1;
}

.player-step__name--link {
  background: none;
  border: none;
  padding: 0;
  font-family: inherit;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
}

.player-step__name-icon {
  color: var(--color-primary);
}
</style>
