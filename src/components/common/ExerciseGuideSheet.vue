<template>
  <q-dialog
    :model-value="modelValue"
    position="bottom"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <q-card class="guide-sheet">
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
        <ExerciseGuideContent :exercise="exercise" :loading="loading" />
      </div>
    </q-card>
  </q-dialog>
</template>

<script setup>
import ExerciseGuideContent from '@/components/common/ExerciseGuideContent.vue'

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
</script>

<style scoped>
.guide-sheet {
  position: relative;
  width: 100%;
  max-width: 640px;
  max-height: 85vh;
  background: linear-gradient(180deg, #0f1419 0%, #1a1f2e 100%);
  border-radius: 20px 20px 0 0;
}

.guide-sheet__close {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 1;
}

.guide-sheet__scroll {
  max-height: 85vh;
  overflow-y: auto;
  padding: 24px;
  padding-top: 56px;
  padding-bottom: calc(24px + var(--safe-bottom, 0px));
}
</style>
