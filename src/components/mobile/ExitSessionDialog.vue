<template>
  <q-dialog ref="dialogRef" persistent @hide="onDialogHide">
    <q-card class="exit-session-dialog">
      <q-card-section class="exit-session-dialog__header">
        <h3 class="exit-session-dialog__title">¿Qué quieres hacer con la sesión?</h3>
        <p class="exit-session-dialog__subtitle">Llevas {{ elapsedText }} entrenando</p>
      </q-card-section>

      <q-card-actions vertical class="exit-session-dialog__actions">
        <q-btn
          unelevated
          color="primary"
          label="Finalizar entrenamiento"
          data-testid="exit-finish"
          @click="onDialogOK('finish')"
        />
        <q-btn
          flat
          color="grey-5"
          label="Salir y continuar luego"
          data-testid="exit-leave"
          @click="onDialogOK('leave')"
        />
        <q-btn
          flat
          color="negative"
          label="Abandonar para repetir otro día"
          data-testid="exit-abandon"
          @click="onDialogOK('abandon')"
        />
        <q-btn
          flat
          color="grey-7"
          label="Seguir entrenando"
          data-testid="exit-cancel"
          @click="onDialogCancel"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { computed } from 'vue'
import { useDialogPluginComponent } from 'quasar'

const props = defineProps({
  elapsedSeconds: {
    type: Number,
    default: 0,
  },
})

// Eventos requeridos por el plugin de diálogos de Quasar ($q.dialog con componente)
defineEmits(['ok', 'hide'])

const { dialogRef, onDialogHide, onDialogOK, onDialogCancel } = useDialogPluginComponent()

const elapsedText = computed(() => {
  const total = Math.max(0, Math.floor(props.elapsedSeconds))
  const minutes = Math.floor(total / 60)
  if (minutes < 1) return `${total}s`
  return `${minutes}min ${String(total % 60).padStart(2, '0')}s`
})
</script>

<style scoped>
.exit-session-dialog {
  min-width: 320px;
  max-width: 420px;
  background-color: var(--surface-secondary);
  border-radius: var(--radius-xl);
}

.exit-session-dialog__title {
  font-size: var(--font-xl);
  font-weight: var(--font-bold);
  color: var(--text-primary);
  margin: 0;
}

.exit-session-dialog__subtitle {
  font-size: var(--font-sm);
  color: var(--text-muted);
  margin: var(--space-1) 0 0;
}

.exit-session-dialog__actions {
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4) var(--space-4);
}
</style>
