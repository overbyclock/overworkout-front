<template>
  <q-dialog
    :model-value="modelValue"
    position="bottom"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <q-card class="guide-sheet">
      <div
        class="guide-sheet__handle-zone"
        data-testid="sheet-handle"
        @touchstart="onHandleTouchStart"
        @touchend="onHandleTouchEnd"
      >
        <div class="guide-sheet__handle" />
      </div>
      <q-btn
        flat
        round
        icon="close"
        color="grey-5"
        class="guide-sheet__close"
        data-testid="sheet-close"
        aria-label="Cerrar guía"
        @click="emit('update:modelValue', false)"
      />
      <div class="guide-sheet__scroll">
        <ExerciseGuideMobile :exercise="exercise" :loading="loading" />
      </div>
    </q-card>
  </q-dialog>
</template>

<script setup>
import ExerciseGuideMobile from '@/components/mobile/ExerciseGuideMobile.vue'

defineProps({
  modelValue: {
    type: Boolean,
    required: true,
  },
  exercise: {
    type: Object,
    default: null,
  },
  loading: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits(['update:modelValue'])

// Cierre por gesto: deslizar el handle hacia abajo más allá del umbral cierra el panel
const SWIPE_CLOSE_PX = 60
let touchStartY = null

const onHandleTouchStart = (event) => {
  touchStartY = event.touches[0].clientY
}

const onHandleTouchEnd = (event) => {
  if (touchStartY == null) return
  const delta = event.changedTouches[0].clientY - touchStartY
  touchStartY = null
  if (delta > SWIPE_CLOSE_PX) emit('update:modelValue', false)
}
</script>

<style scoped>
.guide-sheet {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 640px;
  /* Altura fija: cambiar de pestaña no mueve la modal; el contenido hace scroll dentro */
  height: 85vh;
  background: var(--surface-primary);
  border-radius: 20px 20px 0 0;
}

.guide-sheet__handle-zone {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
  touch-action: none;
  cursor: grab;
}

.guide-sheet__handle {
  width: 40px;
  height: 4px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.25);
}

.guide-sheet__close {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 1;
}

.guide-sheet__scroll {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
  padding-top: 56px;
  padding-bottom: calc(24px + var(--safe-bottom, 0px));
}
</style>
