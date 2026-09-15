<template>
  <q-dialog ref="dialogRef" persistent @hide="onDialogHide">
    <q-card class="confirm-start-dialog">
      <q-card-section class="confirm-start-dialog__header">
        <h3 class="confirm-start-dialog__title">¿Listo para entrenar?</h3>
      </q-card-section>

      <q-card-section class="confirm-start-dialog__body">
        <p class="confirm-start-dialog__message">{{ message }}</p>
      </q-card-section>

      <q-card-actions align="right" class="confirm-start-dialog__actions">
        <q-btn flat label="Ahora no" color="grey-5" @click="onDialogCancel" />
        <q-btn unelevated label="¡Empezar!" color="primary" @click="onDialogOK()" />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { computed } from 'vue'
import { useDialogPluginComponent } from 'quasar'

const props = defineProps({
  sessionName: {
    type: String,
    default: '',
  },
})

// Eventos requeridos por el plugin de diálogos de Quasar ($q.dialog con componente)
defineEmits(['ok', 'hide'])

const { dialogRef, onDialogHide, onDialogOK, onDialogCancel } = useDialogPluginComponent()

const message = computed(() =>
  props.sessionName
    ? `Estás a punto de comenzar «${props.sessionName}». Ten tu espacio despejado, agua a mano y el material preparado. ¡A por ello!`
    : 'Estás a punto de comenzar tu sesión. Ten tu espacio despejado, agua a mano y el material preparado. ¡A por ello!',
)
</script>

<style scoped>
.confirm-start-dialog {
  min-width: 320px;
  max-width: 420px;
  background-color: var(--surface-secondary);
  border-radius: var(--radius-xl);
}

.confirm-start-dialog__title {
  font-size: var(--font-xl);
  font-weight: var(--font-bold);
  color: var(--text-primary);
  margin: 0;
}

.confirm-start-dialog__message {
  font-size: var(--font-base);
  line-height: var(--leading-normal);
  color: var(--text-secondary);
  margin: 0;
}

.confirm-start-dialog__actions {
  padding: var(--space-3) var(--space-4) var(--space-4);
}
</style>
