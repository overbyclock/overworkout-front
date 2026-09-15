<template>
  <div class="mobile-view mobile-view--no-nav">
    <div class="train-view">
      <header class="train-view__header">
        <button class="train-view__close" data-testid="btn-close-view" @click="goBack">
          <q-icon name="close" size="28px" />
        </button>
        <div class="train-view__title">
          <h1>{{ store.trainingName || 'Sesión de entrenamiento' }}</h1>
        </div>
        <div class="train-view__timer">{{ formattedElapsed }}</div>
      </header>

      <div v-if="store.status === 'active'" class="train-view__progress">
        <template v-if="store.hasBlocks">
          <div
            v-for="b in store.blockProgress"
            :key="b.number"
            class="train-view__progress-segment"
            :class="{ 'is-active': b.active, 'is-done': b.total > 0 && b.done === b.total }"
          >
            <div
              class="train-view__progress-fill"
              :style="{ width: `${b.total ? (b.done / b.total) * 100 : 0}%` }"
            />
          </div>
        </template>
        <div
          v-else
          class="train-view__progress-fill"
          :style="{ width: `${store.progress * 100}%` }"
        />
      </div>
      <p
        v-if="store.status === 'active' && store.hasBlocks && store.currentBlock"
        class="train-view__block-label"
        data-testid="block-label"
      >
        Bloque {{ store.currentBlock.number }} de {{ store.currentBlock.totalBlocks }}
        <template v-if="store.currentBlock.name"> — {{ store.currentBlock.name }}</template>
      </p>

      <div v-if="store.status === 'active'" class="train-view__autoplay">
        <button
          type="button"
          class="train-view__autoplay-toggle"
          :class="{ 'is-on': autoPlay }"
          data-testid="autoplay-toggle"
          :aria-pressed="autoPlay"
          @click="setAutoPlay(!autoPlay)"
        >
          <q-icon :name="autoPlay ? 'bolt' : 'touch_app'" size="16px" />
          {{ autoPlay ? 'Automático' : 'Manual' }}
        </button>
      </div>

      <main class="train-view__content">
        <div v-if="store.status === 'loading'" class="train-view__state">
          <q-spinner color="primary" size="48px" />
          <p class="mobile-body q-mt-md">Preparando sesión...</p>
        </div>

        <div v-else-if="store.status === 'error'" class="train-view__state">
          <q-icon name="error_outline" size="48px" color="negative" />
          <p class="mobile-body q-mt-md" style="text-align: center">{{ store.error }}</p>
          <button class="btn-mobile btn-mobile--primary" data-testid="btn-retry" @click="init">
            Reintentar
          </button>
          <button class="btn-mobile btn-mobile--ghost" @click="goBack">Volver</button>
        </div>

        <template v-else-if="store.status === 'active' && store.currentStep">
          <PlayerExerciseStep
            v-if="store.currentStep.type === 'exercise'"
            :key="store.currentStep.id"
            :step="store.currentStep"
            :next-step="store.nextStep"
            :busy="store.busy"
            @complete="handleComplete"
            @skip-exercise="handleSkipExercise"
            @back="handleBack"
            @show-guide="openGuide"
          />
          <PlayerRestStep
            v-else
            :key="store.currentStep.id"
            :step="store.currentStep"
            :next-step="store.nextStep"
            :busy="store.busy"
            @complete="handleComplete"
            @back="handleBack"
            @show-guide="openGuide"
          />
        </template>

        <div
          v-else-if="store.status === 'active' && !store.currentStep && store.noPendingSteps"
          class="train-view__state"
        >
          <p class="mobile-body" style="text-align: center">
            Todos los pasos están registrados. Pulsa para cerrar la sesión.
          </p>
          <button
            class="btn-mobile btn-mobile--primary"
            data-testid="btn-finish-retry"
            @click="maybeFinish"
          >
            Finalizar sesión
          </button>
        </div>

        <div v-else-if="store.status === 'finishing'" class="train-view__state">
          <q-spinner color="primary" size="48px" />
        </div>

        <PlayerSummary
          v-else-if="store.status === 'finished' && store.summary"
          v-bind="store.summary"
          :training-name="store.trainingName"
          @close="closeSummary"
        />
      </main>

      <ExerciseGuideSheet
        v-model="guideOpen"
        :exercise="selectedExercise"
        :loading="guideLoading"
      />
    </div>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useQuasar } from 'quasar'
import { useTrainingSessionStore } from '@/stores/trainingSession'
import { useUserStatsStore } from '@/stores/userStats'
import { exerciseService } from '@/services/exercises'
import { extractErrorMessage } from '@/utils/api-helpers'
import { useWakeLock } from '@/composables/useWakeLock'
import { usePlayerSettings } from '@/composables/usePlayerSettings'
import PlayerExerciseStep from '@/components/mobile/player/PlayerExerciseStep.vue'
import PlayerRestStep from '@/components/mobile/player/PlayerRestStep.vue'
import PlayerSummary from '@/components/mobile/player/PlayerSummary.vue'
import ExerciseGuideSheet from '@/components/common/ExerciseGuideSheet.vue'
import ConfirmStartDialog from '@/components/mobile/ConfirmStartDialog.vue'

const route = useRoute()
const router = useRouter()
const $q = useQuasar()
const store = useTrainingSessionStore()
const userStatsStore = useUserStatsStore()
const wakeLock = useWakeLock()
const { autoPlay, setAutoPlay } = usePlayerSettings()

const sessionId = computed(() => Number(route.params.sessionId))

const guideOpen = ref(false)
const guideLoading = ref(false)
const selectedExercise = ref(null)

// Evita volver a pedir confirmación al reintentar tras un error de arranque
const startConfirmed = ref(false)

const confirmStart = () =>
  new Promise((resolve) => {
    $q.dialog({
      component: ConfirmStartDialog,
      componentProps: { sessionName: window.history.state?.sessionName || '' },
    })
      .onOk(() => resolve(true))
      .onCancel(() => resolve(false))
      .onDismiss(() => resolve(false))
  })

const goBackOrHome = () => {
  if (window.history.state?.back) {
    router.back()
  } else {
    router.push({ name: 'user-home' })
  }
}

// Cronómetro decorativo de la corrida actual del player
const elapsed = ref(0)
let elapsedTimer = null

const formattedElapsed = computed(
  () =>
    `${String(Math.floor(elapsed.value / 60)).padStart(2, '0')}:${String(elapsed.value % 60).padStart(2, '0')}`,
)

const notifyError = (message) => {
  $q.notify({ type: 'negative', message, position: 'top' })
}

const maybeFinish = async () => {
  if (!store.noPendingSteps) return

  try {
    await store.finish()
  } catch {
    notifyError(store.error || 'No se pudo completar la sesión')
  }
}

const init = async () => {
  if (!Number.isInteger(sessionId.value) || sessionId.value <= 0) {
    notifyError('Sesión no válida')
    goBack()
    return
  }

  if (!startConfirmed.value) {
    const confirmed = await confirmStart()
    if (!confirmed) {
      goBackOrHome()
      return
    }
    startConfirmed.value = true
  }

  try {
    await store.start(sessionId.value)
    // Una sesión retomada con todos los pasos ya registrados se cierra sola al entrar
    await maybeFinish()
    await wakeLock.request()
    wakeLock.startWatching()
    if (!elapsedTimer) {
      elapsedTimer = setInterval(() => elapsed.value++, 1000)
    }
  } catch {
    notifyError(store.error || 'No se pudo iniciar la sesión')
  }
}

const handleComplete = async () => {
  try {
    await store.completeCurrentStep()
    await maybeFinish()
  } catch {
    notifyError(store.error || 'No se pudo actualizar el paso')
  }
}

const handleSkipExercise = async () => {
  try {
    await store.skipCurrentStep('exercise')
    await maybeFinish()
  } catch {
    notifyError(store.error || 'No se pudo saltar el ejercicio')
  }
}

const handleBack = async () => {
  try {
    await store.goBack()
  } catch {
    notifyError(store.error || 'No se pudo retroceder')
  }
}

const openGuide = async () => {
  const step = store.currentStep
  const exerciseId =
    step?.type === 'rest' ? store.nextStep?.payload?.exerciseId : step?.payload?.exerciseId
  if (!exerciseId) return

  guideLoading.value = true
  guideOpen.value = true

  try {
    selectedExercise.value = await exerciseService.getById(exerciseId)
  } catch (err) {
    guideOpen.value = false
    notifyError(extractErrorMessage(err))
  } finally {
    guideLoading.value = false
  }
}

const closeSummary = async () => {
  try {
    await userStatsStore.fetchDashboardStats()
  } catch {
    // Las stats se refrescarán en la próxima carga; no es crítico.
  }
  router.push({ name: 'user-home' })
}

const goBack = () => router.back()

onMounted(init)

onUnmounted(() => {
  if (elapsedTimer) {
    clearInterval(elapsedTimer)
    elapsedTimer = null
  }
  wakeLock.stopWatching()
  wakeLock.release()
  store.reset()
})
</script>

<style scoped>
.train-view {
  min-height: 100vh;
  min-height: 100dvh;
  background-color: var(--surface-primary);
  display: flex;
  flex-direction: column;
}

.train-view__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4) var(--space-5);
  padding-top: calc(var(--space-4) + var(--safe-top));
  border-bottom: 1px solid var(--border-subtle);
}

.train-view__close {
  background: transparent;
  border: none;
  color: var(--text-secondary);
  padding: var(--space-2);
  cursor: pointer;
}

.train-view__title h1 {
  font-size: var(--font-base);
  font-weight: var(--font-semibold);
  color: var(--text-primary);
  margin: 0;
}

.train-view__timer {
  font-size: var(--font-lg);
  font-weight: var(--font-bold);
  color: var(--color-primary);
  font-variant-numeric: tabular-nums;
}

.train-view__progress {
  height: 4px;
  background: var(--surface-secondary);
  display: flex;
  gap: 4px;
}

.train-view__progress-segment {
  flex: 1;
  height: 100%;
  background: var(--surface-secondary);
}

.train-view__progress-fill {
  height: 100%;
  background: var(--color-primary);
  transition: width 0.3s var(--ease-out);
}

.train-view__block-label {
  margin: 0;
  padding: var(--space-2) var(--space-5) 0;
  font-size: var(--font-sm);
  color: var(--text-secondary);
  text-align: center;
}

.train-view__autoplay {
  display: flex;
  justify-content: center;
  padding: var(--space-2) var(--space-5) 0;
}

.train-view__autoplay-toggle {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  background: var(--surface-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-full, 999px);
  padding: var(--space-1) var(--space-3);
  font-size: var(--font-xs);
  font-weight: var(--font-semibold);
  color: var(--text-muted);
  cursor: pointer;
}

.train-view__autoplay-toggle.is-on {
  color: var(--color-primary);
  border-color: var(--color-primary);
}

.train-view__content {
  flex: 1;
  padding: var(--space-5);
  display: flex;
  flex-direction: column;
}

.train-view__state {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
}
</style>
