<template>
  <q-dialog :model-value="modelValue" @update:model-value="emit('update:modelValue', $event)">
    <q-card class="guide-dialog">
      <div class="guide-dialog__header">
        <div class="guide-dialog__title">
          <q-icon name="menu_book" size="20px" color="primary" />
          <span>{{ exercise?.name ? normalizeName(exercise.name) : 'Guía del ejercicio' }}</span>
        </div>
        <q-btn
          flat
          round
          dense
          icon="close"
          color="grey-5"
          data-testid="dialog-close"
          aria-label="Cerrar guía"
          @click="emit('update:modelValue', false)"
        />
      </div>
      <div class="guide-dialog__scroll">
        <ExerciseGuideContent :exercise="exercise" :loading="loading" />
      </div>
    </q-card>
  </q-dialog>
</template>

<script setup>
import ExerciseGuideContent from '@/components/common/ExerciseGuideContent.vue'
import { useHelpers } from '@/composables/useHelpers'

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

const { normalizeName } = useHelpers()
</script>

<style scoped>
.guide-dialog {
  width: 100%;
  max-width: 640px;
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  background: #212529;
  border-radius: 16px;
}

.guide-dialog__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.guide-dialog__title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  font-size: 16px;
  font-weight: 700;
  color: #fff;
  line-height: 1.3;
}

.guide-dialog__scroll {
  flex: 1;
  overflow-y: auto;
  padding: 24px 20px;
}
</style>
