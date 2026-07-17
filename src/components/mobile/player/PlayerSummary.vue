<template>
  <div class="player-summary" data-testid="player-summary">
    <div class="player-summary__trophy">🏆</div>
    <h2 class="player-summary__title">¡Sesión completada!</h2>
    <p class="player-summary__subtitle">{{ trainingName }}</p>

    <div class="player-summary__rows">
      <div class="player-summary__row">
        <span>Duración</span>
        <b data-testid="summary-duration">{{ formattedDuration }}</b>
      </div>
      <div class="player-summary__row">
        <span>Pasos completados</span>
        <b data-testid="summary-completed">{{ stepsCompleted }}</b>
      </div>
      <div class="player-summary__row">
        <span>Pasos omitidos</span>
        <b data-testid="summary-skipped">{{ stepsSkipped }}</b>
      </div>
      <div class="player-summary__row">
        <span>XP ganado</span>
        <b data-testid="summary-xp">+{{ xpEarned }}</b>
      </div>
    </div>

    <button
      class="btn-mobile btn-mobile--large btn-mobile--primary"
      data-testid="btn-close"
      @click="emit('close')"
    >
      Volver al inicio
    </button>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  durationSeconds: { type: Number, default: 0 },
  stepsCompleted: { type: Number, default: 0 },
  stepsSkipped: { type: Number, default: 0 },
  xpEarned: { type: Number, default: 0 },
  trainingName: { type: String, default: '' },
})

const emit = defineEmits(['close'])

const formattedDuration = computed(() => {
  const total = props.durationSeconds ?? 0
  const minutes = Math.floor(total / 60)
  const seconds = total % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
})
</script>

<style scoped>
.player-summary {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  text-align: center;
}

.player-summary__trophy {
  font-size: 56px;
}

.player-summary__title {
  font-size: var(--font-2xl);
  font-weight: var(--font-bold);
  color: var(--text-primary);
  margin: 0;
}

.player-summary__subtitle {
  font-size: var(--font-sm);
  color: var(--text-muted);
  margin: 0;
}

.player-summary__rows {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: var(--space-4) 0;
}

.player-summary__row {
  display: flex;
  justify-content: space-between;
  background: var(--surface-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
  font-size: var(--font-sm);
  color: var(--text-secondary);
}

.player-summary__row b {
  color: var(--color-primary);
}

.player-summary .btn-mobile {
  width: 100%;
}
</style>
