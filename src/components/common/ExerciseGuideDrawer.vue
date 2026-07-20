<template>
  <q-drawer
    :model-value="modelValue"
    side="right"
    bordered
    :width="480"
    :breakpoint="700"
    class="guide-drawer"
    dark
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="drawer-wrap">
      <q-btn
        flat
        round
        icon="close"
        color="grey-5"
        class="drawer-close"
        data-testid="drawer-close"
        @click="close"
      />
      <div class="drawer-scroll">
        <ExerciseGuideContent :exercise="exercise" :loading="loading" />
      </div>
    </div>
  </q-drawer>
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

const close = () => {
  emit('update:modelValue', false)
}
</script>

<style scoped>
.guide-drawer {
  background: linear-gradient(180deg, #0f1419 0%, #1a1f2e 100%);
}

.drawer-wrap {
  position: relative;
  height: 100%;
}

.drawer-close {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 1;
}

.drawer-scroll {
  height: 100%;
  max-height: 100vh;
  overflow-y: auto;
  padding: 24px;
  padding-top: 60px;
}

/* Scrollbar styling */
.drawer-scroll::-webkit-scrollbar {
  width: 6px;
}
.drawer-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.drawer-scroll::-webkit-scrollbar-thumb {
  background: rgba(255, 255, 255, 0.1);
  border-radius: 3px;
}
.drawer-scroll::-webkit-scrollbar-thumb:hover {
  background: rgba(255, 255, 255, 0.2);
}
</style>
