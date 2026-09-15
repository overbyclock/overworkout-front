<template>
  <div class="player-step player-rest" data-testid="player-rest-step">
    <h2 class="player-step__name">Descanso</h2>
    <p class="player-step__meta">{{ reasonText }}</p>

    <div class="player-step__timer">
      <button
        type="button"
        class="player-step__timer-toggle"
        data-testid="rest-toggle"
        :aria-label="isRunning ? 'Pausar' : 'Reanudar'"
        @click="toggleTimer"
      >
        <ProgressRing :value="elapsed" :max="total" :size="180" :stroke-width="10">
          <div class="player-step__timer-content">
            <b data-testid="rest-remaining">{{ formattedRemaining }}</b>
            <span>de {{ formattedTotal }}</span>
            <q-icon
              :name="isRunning ? 'pause' : 'play_arrow'"
              size="28px"
              class="player-step__timer-icon"
            />
          </div>
        </ProgressRing>
      </button>
    </div>

    <div v-if="nextText" class="player-step__next" data-testid="rest-next">
      Después del descanso:
      <button
        v-if="nextExerciseId"
        type="button"
        class="player-step__next-link"
        data-testid="rest-next-link"
        @click="emit('show-guide')"
      >
        <b>{{ nextText }}</b>
      </button>
      <b v-else>{{ nextText }}</b>
    </div>

    <div v-if="showNextBlock" class="player-rest__next-block" data-testid="next-block">
      <p class="player-rest__next-block-title">
        Siguiente: Bloque {{ step.payload.nextBlockNumber }} — {{ step.payload.nextBlockName }}
      </p>
      <p
        v-if="step.payload.nextBlockDescription"
        class="player-rest__next-block-desc"
        data-testid="next-block-desc"
      >
        {{ step.payload.nextBlockDescription }}
      </p>
    </div>

    <div class="player-rest__chips">
      <button class="player-rest__chip" data-testid="add-15" @click="addTime(15)">+15s</button>
      <button class="player-rest__chip" data-testid="add-30" @click="addTime(30)">+30s</button>
    </div>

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
        class="btn-mobile btn-mobile--primary"
        :disabled="busy"
        data-testid="btn-complete"
        @click="emit('complete')"
      >
        Saltar descanso ⏭
      </button>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import ProgressRing from '@/components/mobile/ProgressRing.vue'
import { useCountdown } from '@/composables/useCountdown'

const props = defineProps({
  step: { type: Object, required: true },
  nextStep: { type: Object, default: null },
  busy: { type: Boolean, default: false },
})

const emit = defineEmits(['complete', 'back', 'show-guide'])

const REASON_TEXTS = {
  between_sets: 'Descanso entre series',
  between_exercises: 'Descanso entre ejercicios',
  between_laps: 'Descanso entre vueltas',
  after_block: 'Descanso entre bloques',
}

const reasonText = computed(() => REASON_TEXTS[props.step.payload.reason] ?? 'Descanso')

const showNextBlock = computed(
  () => props.step.payload.reason === 'after_block' && !!props.step.payload.nextBlockName,
)

const { remaining, total, isRunning, start, pause, resume, addTime } = useCountdown({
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
start(props.step.payload.restSeconds)

const formatTime = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
const formattedRemaining = computed(() => formatTime(remaining.value))
const formattedTotal = computed(() => formatTime(total.value))

const nextText = computed(() => {
  const p = props.nextStep?.payload
  if (!p) return props.step.payload.nextExerciseName ?? null
  if (props.nextStep.type === 'rest') return `otro descanso de ${p.restSeconds}s`
  return `${p.exerciseName} · Serie ${p.setNumber}/${p.totalSets}`
})

const nextExerciseId = computed(() => {
  if (props.nextStep?.type !== 'exercise') return null
  return props.nextStep.payload?.exerciseId ?? null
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

.player-step__next-link {
  background: none;
  border: none;
  padding: 0;
  font: inherit;
  cursor: pointer;
  text-decoration: underline dotted;
  text-underline-offset: 3px;
}

.player-rest__next-block {
  width: 100%;
  background: var(--surface-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
  text-align: left;
}

.player-rest__next-block-title {
  margin: 0;
  font-size: var(--font-sm);
  font-weight: var(--font-semibold);
  color: var(--text-primary);
}

.player-rest__next-block-desc {
  margin: var(--space-1) 0 0;
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.player-rest__chips {
  display: flex;
  gap: var(--space-3);
  width: 100%;
}

.player-rest__chip {
  flex: 1;
  background: var(--surface-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-3);
  color: var(--text-primary);
  font-size: var(--font-sm);
  font-weight: var(--font-semibold);
  cursor: pointer;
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
</style>
