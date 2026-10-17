<template>
  <div class="benchmark-step" data-testid="player-benchmark-step">
    <!-- SETUP -->
    <template v-if="phase === 'setup'">
      <h2 class="player-step__name" data-testid="wod-name">{{ payload.name }}</h2>
      <div class="benchmark-step__chips">
        <span class="benchmark-step__chip" data-testid="wod-format-chip">{{ formatLabel }}</span>
        <span v-if="payload.timeCapSeconds" class="benchmark-step__chip">
          Cap {{ formatTime(payload.timeCapSeconds) }}
        </span>
        <span v-if="payload.rxWeightMale" class="benchmark-step__chip"
          >RX ♂ {{ payload.rxWeightMale }}</span
        >
        <span v-if="payload.rxWeightFemale" class="benchmark-step__chip">
          RX ♀ {{ payload.rxWeightFemale }}
        </span>
      </div>

      <p v-if="payload.blockName" class="player-step__block" data-testid="block-chip">
        {{ payload.blockName }}
      </p>

      <!-- WOD board -->
      <div class="benchmark-step__board" data-testid="wod-board">
        <div class="benchmark-step__board-row benchmark-step__board-head">
          <span>Ronda</span>
          <span v-for="ex in payload.exercises" :key="`h-${ex.exerciseId}`">{{
            ex.exerciseName
          }}</span>
        </div>
        <div v-for="round in matrix" :key="round.roundNumber" class="benchmark-step__board-row">
          <span>{{ round.roundNumber }}</span>
          <span v-for="ex in round.exercises" :key="`${round.roundNumber}-${ex.exerciseId}`">
            {{ ex.dose }}<small v-if="ex.weight"> · {{ ex.weight }}</small>
          </span>
        </div>
      </div>

      <q-expansion-item
        v-if="payload.scalingOptions"
        dense
        label="Opciones de escalado"
        class="benchmark-step__scaling-help"
      >
        <p class="benchmark-step__scaling-text">{{ payload.scalingOptions }}</p>
      </q-expansion-item>

      <!-- Intento previo sin cerrar -->
      <div v-if="pendingAttempt" class="benchmark-step__resume" data-testid="resume-banner">
        <p>Tienes un intento sin cerrar ({{ formatTime(resumeElapsedSeconds) }}).</p>
        <div class="benchmark-step__resume-actions">
          <button
            class="btn-mobile btn-mobile--primary"
            data-testid="btn-resume"
            @click="resumeAttempt"
          >
            Retomar
          </button>
          <button
            class="btn-mobile btn-mobile--ghost"
            data-testid="btn-discard"
            @click="discardAttempt"
          >
            Descartar
          </button>
        </div>
      </div>

      <!-- Selector de modalidad -->
      <p class="benchmark-step__label">Modalidad</p>
      <div class="benchmark-step__chips" data-testid="scaling-selector">
        <button
          v-for="option in SCALING_OPTIONS"
          :key="option.value"
          type="button"
          class="benchmark-step__chip benchmark-step__chip--radio"
          :class="{ 'is-active': scaling === option.value }"
          :data-testid="`scaling-${option.value}`"
          @click="scaling = option.value"
        >
          {{ option.label }}
        </button>
      </div>

      <div class="player-step__actions">
        <button
          class="btn-mobile btn-mobile--primary"
          :disabled="!scaling || starting"
          data-testid="btn-start-wod"
          @click="startWod"
        >
          {{ starting ? 'Iniciando…' : 'Iniciar WOD' }}
        </button>
      </div>
    </template>

    <!-- RUN -->
    <template v-else-if="phase === 'run'">
      <h2 class="player-step__name">{{ payload.name }}</h2>
      <p class="player-step__meta">
        {{ formatLabel }} · Ronda {{ displayedRound }} de {{ matrix.length }}
      </p>

      <div class="player-step__timer">
        <button
          type="button"
          class="player-step__timer-toggle"
          data-testid="timer-toggle"
          :aria-label="isRunning ? 'Pausar' : 'Reanudar'"
          @click="toggleTimer"
        >
          <ProgressRing :value="timerProgress" :max="1" :size="180" :stroke-width="10">
            <div class="player-step__timer-content">
              <b data-testid="timer-display">{{ timerDisplay }}</b>
              <span>{{ timerSubtext }}</span>
              <q-icon
                :name="isRunning ? 'pause' : 'play_arrow'"
                size="28px"
                class="player-step__timer-icon"
              />
            </div>
          </ProgressRing>
        </button>
        <p v-if="timerPhase === 'rest'" class="benchmark-step__rest-hint" data-testid="rest-phase">
          Descanso
        </p>
      </div>

      <!-- WOD board con ronda actual resaltada -->
      <div class="benchmark-step__board benchmark-step__board--run" data-testid="wod-board-run">
        <div class="benchmark-step__board-row benchmark-step__board-head">
          <span>Ronda</span>
          <span v-for="ex in payload.exercises" :key="`h-${ex.exerciseId}`">{{
            ex.exerciseName
          }}</span>
        </div>
        <div
          v-for="round in matrix"
          :key="round.roundNumber"
          class="benchmark-step__board-row"
          :class="{ 'is-current': round.roundNumber === displayedRound }"
        >
          <span>
            {{ round.roundNumber }}
            <q-icon
              v-if="loggedRounds.includes(round.roundNumber)"
              name="check_circle"
              color="positive"
              size="16px"
              class="benchmark-step__round-check"
            />
          </span>
          <span v-for="ex in round.exercises" :key="`${round.roundNumber}-${ex.exerciseId}`">
            {{ ex.dose }}<small v-if="ex.weight"> · {{ ex.weight }}</small>
          </span>
        </div>
      </div>

      <div class="player-step__actions">
        <button
          class="btn-mobile btn-mobile--ghost"
          :disabled="logging"
          data-testid="btn-log-round"
          @click="openLogDialog"
        >
          Registrar ronda ✓
        </button>
        <button
          class="btn-mobile btn-mobile--primary"
          :disabled="logging"
          data-testid="btn-finish-wod"
          @click="confirmFinish"
        >
          Terminar
        </button>
      </div>

      <!-- Diálogo de registro de ronda -->
      <q-dialog v-model="logDialogOpen" data-testid="dialog-log-round">
        <q-card class="benchmark-step__dialog">
          <q-card-section>
            <h3 class="benchmark-step__dialog-title">Ronda {{ displayedRound }}</h3>
            <div
              v-for="(field, index) in logFields"
              :key="field.exerciseId"
              class="benchmark-step__log-field"
            >
              <p class="benchmark-step__log-name">{{ field.exerciseName }}</p>
              <div class="benchmark-step__log-inputs">
                <q-input
                  v-model.number="logDraft[index].repsCompleted"
                  type="number"
                  :label="field.doseType === 'reps' ? 'Reps' : `Cantidad (${field.dose})`"
                  dense
                  outlined
                  data-testid="input-reps"
                />
                <q-input
                  v-if="field.hasWeight"
                  v-model="logDraft[index].weightUsed"
                  :label="'Carga usada'"
                  dense
                  outlined
                  placeholder="p. ej. 30 kg"
                  data-testid="input-weight"
                />
              </div>
            </div>
          </q-card-section>
          <q-card-actions align="right">
            <button
              class="btn-mobile btn-mobile--ghost"
              data-testid="btn-cancel-round"
              @click="logDialogOpen = false"
            >
              Cancelar
            </button>
            <button
              class="btn-mobile btn-mobile--primary"
              :disabled="logging"
              data-testid="btn-confirm-round"
              @click="confirmLogRound"
            >
              Guardar ronda
            </button>
          </q-card-actions>
        </q-card>
      </q-dialog>
    </template>

    <!-- FINISH -->
    <template v-else-if="phase === 'finish'">
      <h2 class="player-step__name">Resultado</h2>
      <p class="player-step__meta">{{ payload.name }} · {{ formatLabel }}</p>

      <!-- for_time / chipper / ladder: tiempo total -->
      <div v-if="isTimeScore" class="benchmark-step__field">
        <p class="benchmark-step__label">Tiempo total (segundos)</p>
        <q-input
          v-model.number="finishForm.totalTimeSeconds"
          type="number"
          dense
          outlined
          data-testid="input-total-time"
        />
        <p class="benchmark-step__hint">
          Equivale a {{ formatTime(finishForm.totalTimeSeconds ?? 0) }}
        </p>
      </div>

      <!-- amrap: rondas + reps -->
      <div v-else-if="isAmrapScore" class="benchmark-step__field">
        <p class="benchmark-step__label">Rondas completadas</p>
        <q-input
          v-model.number="finishForm.roundsCompleted"
          type="number"
          dense
          outlined
          data-testid="input-amrap-rounds"
        />
        <p class="benchmark-step__label">Reps extra</p>
        <q-input
          v-model.number="finishForm.repsExtra"
          type="number"
          dense
          outlined
          data-testid="input-amrap-reps"
        />
      </div>

      <!-- emom/tabata/interval: rondas completadas -->
      <div v-else class="benchmark-step__field">
        <p class="benchmark-step__label">Rondas completadas</p>
        <q-input
          v-model.number="finishForm.roundsCompleted"
          type="number"
          dense
          outlined
          data-testid="input-rounds-completed"
        />
      </div>

      <div class="benchmark-step__chips benchmark-step__chips--status">
        <button
          type="button"
          class="benchmark-step__chip benchmark-step__chip--radio"
          :class="{ 'is-active': finishForm.completed }"
          data-testid="toggle-completed"
          @click="finishForm.completed = true"
        >
          Completado
        </button>
        <button
          type="button"
          class="benchmark-step__chip benchmark-step__chip--radio"
          :class="{ 'is-active': !finishForm.completed }"
          data-testid="toggle-dnf"
          @click="finishForm.completed = false"
        >
          DNF
        </button>
      </div>

      <q-input
        v-model="finishForm.notes"
        type="textarea"
        label="Notas (opcional)"
        dense
        outlined
        class="benchmark-step__notes"
      />

      <div class="player-step__actions">
        <button
          class="btn-mobile btn-mobile--primary"
          :disabled="saving"
          data-testid="btn-save-result"
          @click="saveResult"
        >
          {{ saving ? 'Guardando…' : 'Guardar resultado' }}
        </button>
      </div>
    </template>

    <!-- RESUMEN -->
    <template v-else>
      <q-icon name="emoji_events" size="64px" color="primary" />
      <h2 class="player-step__name">¡WOD registrado!</h2>
      <p class="player-step__meta">{{ payload.name }} · {{ formatLabel }}</p>
      <p v-if="summaryDisplay" class="benchmark-step__summary-score" data-testid="summary-score">
        {{ summaryDisplay }}
      </p>
      <p v-if="summaryStatus === 'dnf'" class="benchmark-step__summary-dnf">No completado (DNF)</p>
      <div class="player-step__actions">
        <button
          class="btn-mobile btn-mobile--primary"
          data-testid="btn-continue"
          @click="continueStep"
        >
          Continuar
        </button>
      </div>
    </template>
  </div>
</template>

<script setup>
import { computed, onMounted, onUnmounted, reactive, ref } from 'vue'
import { useQuasar } from 'quasar'
import ProgressRing from '@/components/mobile/ProgressRing.vue'
import { useWorkoutTimer } from '@/composables/useWorkoutTimer'
import { buildRoundMatrix } from '@/utils/repsPattern'
import { benchmarkAttemptsService } from '@/services/benchmarkAttempts'
import { useTrainingSessionStore } from '@/stores/trainingSession'

const props = defineProps({
  step: { type: Object, required: true },
})

const $q = useQuasar()
const store = useTrainingSessionStore()

const payload = computed(() => props.step.payload ?? {})
const matrix = computed(() => buildRoundMatrix(payload.value))

const FORMAT_LABELS = {
  for_time: 'For Time',
  amrap: 'AMRAP',
  emom: 'EMOM',
  tabata: 'Tabata',
  chipper: 'Chipper',
  ladder: 'Ladder',
  interval_stations: 'Intervalos',
}
const formatLabel = computed(() => FORMAT_LABELS[payload.value.format] ?? 'WOD')

const SCALING_OPTIONS = [
  { value: 'rx', label: 'RX' },
  { value: 'scaled', label: 'Scaled' },
  { value: 'beginner', label: 'Beginner' },
]

// --- Fases: setup | run | finish | summary ---
const phase = ref('setup')
const scaling = ref(null)
const attempt = ref(null)
const pendingAttempt = ref(null)
const starting = ref(false)
const logging = ref(false)
const saving = ref(false)
const loggedRounds = ref([])
const manualRound = ref(1)
const summaryDisplay = ref(null)
const summaryStatus = ref(null)

const formatTime = (seconds) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

// --- Modo del timer según formato/config ---
const timerMode = computed(() => {
  const format = payload.value.format
  if (format === 'amrap') return 'countdown'
  if (payload.value.timerConfig) return 'intervals'
  return 'countup'
})

const timer = useWorkoutTimer({
  mode: timerMode.value,
  timeCapSeconds: payload.value.timeCapSeconds,
  timerConfig: payload.value.timerConfig,
  rounds: payload.value.rounds ?? matrix.value.length,
  stations: payload.value.exercises?.length ?? 1,
  onDone: () => {
    if (phase.value === 'run') goFinish(true)
  },
})

const isRunning = timer.isRunning
const timerPhase = timer.phase

const toggleTimer = () => {
  if (timer.isRunning.value) timer.pause()
  else timer.resume()
}

// En intervalos la ronda la marca el timer; en countup, un contador manual
const displayedRound = computed(() =>
  timerMode.value === 'intervals' ? timer.currentRound.value : manualRound.value,
)

const timerDisplay = computed(() => {
  if (timerMode.value === 'countup') return formatTime(timer.elapsedSeconds.value)
  if (timer.phase.value === 'done') return formatTime(timer.elapsedSeconds.value)
  return formatTime(timer.remainingSeconds.value)
})

const timerSubtext = computed(() => {
  if (timerPhase.value === 'rest') return 'descanso'
  if (timerMode.value === 'countup') return 'tiempo'
  return timerMode.value === 'countdown' ? 'restante' : `ronda ${displayedRound.value}`
})

// Progreso global del timer (0..1) pintado en el anillo
const timerProgress = computed(() => timer.progress.value)

// --- Setup: intento previo sin cerrar ---
const resumeElapsedSeconds = computed(() => {
  const startedAt = pendingAttempt.value?.startedAt
  if (!startedAt) return 0
  return Math.max(0, Math.floor((Date.now() - new Date(startedAt).getTime()) / 1000))
})

const normalizeAttempts = (data) => {
  if (Array.isArray(data)) return data
  return data?.attempts ?? data?.['hydra:member'] ?? []
}

onMounted(async () => {
  try {
    const data = await benchmarkAttemptsService.getAttempts(
      payload.value.benchmarkId,
      'in_progress',
    )
    const attempts = normalizeAttempts(data)
    if (attempts.length > 0) pendingAttempt.value = attempts[0]
  } catch {
    // No es bloqueante: se puede iniciar un intento nuevo igualmente
  }
})

const startWod = async () => {
  starting.value = true
  try {
    const data = await benchmarkAttemptsService.startAttempt(
      payload.value.benchmarkId,
      scaling.value,
    )
    attempt.value = data.attempt ?? data
    beginRun()
  } catch {
    $q.notify({ type: 'negative', message: 'No se pudo iniciar el WOD', position: 'top' })
  } finally {
    starting.value = false
  }
}

const resumeAttempt = () => {
  attempt.value = pendingAttempt.value
  pendingAttempt.value = null
  beginRun()
}

const discardAttempt = async () => {
  try {
    await benchmarkAttemptsService.deleteAttempt(pendingAttempt.value.id)
    pendingAttempt.value = null
  } catch {
    $q.notify({ type: 'negative', message: 'No se pudo descartar el intento', position: 'top' })
  }
}

const beginRun = () => {
  phase.value = 'run'
  timer.start()
}

// --- Registro de rondas ---
const logDialogOpen = ref(false)
const logFields = ref([])
const logDraft = reactive([])

const openLogDialog = () => {
  const round = matrix.value[displayedRound.value - 1] ?? matrix.value[0]
  logFields.value = round.exercises.map((ex) => ({
    ...ex,
    hasWeight: !!payload.value.exercises?.find((e) => e.exerciseId === ex.exerciseId)?.rxWeightMale,
  }))
  logDraft.splice(
    0,
    logDraft.length,
    ...round.exercises.map((ex) => ({
      repsCompleted: ex.doseType === 'reps' ? ex.reps : null,
      weightUsed: '',
    })),
  )
  logDialogOpen.value = true
}

const confirmLogRound = async () => {
  const roundNumber = displayedRound.value
  logging.value = true
  try {
    const round = matrix.value[roundNumber - 1]
    await Promise.all(
      round.exercises.map((ex, index) => {
        const dto = {
          benchmarkExerciseId: ex.benchmarkExerciseId ?? ex.exerciseId,
          roundNumber,
          repsCompleted: logDraft[index].repsCompleted,
        }
        if (logDraft[index].weightUsed) dto.weightUsed = logDraft[index].weightUsed
        return benchmarkAttemptsService.logExercise(attempt.value.id, dto)
      }),
    )
    if (!loggedRounds.value.includes(roundNumber)) loggedRounds.value.push(roundNumber)
    if (timerMode.value !== 'intervals' && roundNumber < matrix.value.length) {
      manualRound.value = roundNumber + 1
    }
    logDialogOpen.value = false
  } catch {
    $q.notify({ type: 'negative', message: 'No se pudo registrar la ronda', position: 'top' })
  } finally {
    logging.value = false
  }
}

// --- Terminar / resultado ---
const isTimeScore = computed(() => ['for_time', 'chipper', 'ladder'].includes(payload.value.format))
const isAmrapScore = computed(() => payload.value.format === 'amrap')

const finishForm = reactive({
  totalTimeSeconds: null,
  roundsCompleted: null,
  repsExtra: null,
  completed: true,
  notes: '',
})

const goFinish = (fromTimerDone = false) => {
  timer.stop()
  if (isTimeScore.value) {
    const cap = payload.value.timeCapSeconds
    finishForm.totalTimeSeconds =
      fromTimerDone && cap ? cap : Math.max(1, Math.round(timer.elapsedSeconds.value))
  } else if (isAmrapScore.value) {
    finishForm.roundsCompleted = timerMode.value === 'countdown' ? 0 : timer.currentRound.value - 1
    finishForm.repsExtra = 0
  } else {
    finishForm.roundsCompleted = Math.max(
      0,
      timer.currentRound.value - (timerPhase.value === 'done' ? 0 : 1),
    )
  }
  phase.value = 'finish'
}

const confirmFinish = () => {
  const pending = matrix.value.length - loggedRounds.value.length
  const message =
    pending > 0
      ? `Quedan ${pending} rondas sin registrar. ¿Terminar de todos modos?`
      : '¿Terminar el WOD?'
  $q.dialog({
    title: 'Terminar WOD',
    message,
    cancel: true,
    persistent: false,
  }).onOk(() => goFinish(false))
}

const saveResult = async () => {
  saving.value = true
  const dto = { notes: finishForm.notes || undefined }
  if (finishForm.completed) {
    dto.status = 'completed'
    if (isTimeScore.value) {
      dto.totalTimeSeconds = finishForm.totalTimeSeconds
      dto.scoreDisplay = formatTime(finishForm.totalTimeSeconds ?? 0)
    } else if (isAmrapScore.value) {
      const r = finishForm.roundsCompleted ?? 0
      const reps = finishForm.repsExtra ?? 0
      dto.scoreValue = `${r}+${reps}`
      dto.scoreDisplay = `${r}+${reps} reps`
    } else {
      dto.scoreValue = finishForm.roundsCompleted ?? 0
    }
  } else {
    dto.status = 'dnf'
    if (isTimeScore.value && finishForm.totalTimeSeconds) {
      dto.totalTimeSeconds = finishForm.totalTimeSeconds
    }
  }

  try {
    const data = await benchmarkAttemptsService.finishAttempt(attempt.value.id, dto)
    const finished = data.attempt ?? data
    summaryStatus.value = finished?.status ?? dto.status
    summaryDisplay.value =
      finished?.scoreDisplay ??
      (dto.scoreDisplay || (dto.totalTimeSeconds != null ? formatTime(dto.totalTimeSeconds) : null))
    phase.value = 'summary'
  } catch {
    $q.notify({ type: 'negative', message: 'No se pudo guardar el resultado', position: 'top' })
  } finally {
    saving.value = false
  }
}

const continueStep = async () => {
  try {
    await store.completeCurrentStep()
  } catch {
    $q.notify({ type: 'negative', message: 'No se pudo avanzar el paso', position: 'top' })
  }
}

// Abandono: si se sale del paso con el intento a medias, cerrarlo como DNF
// en segundo plano para no dejar intentos in_progress huérfanos.
onUnmounted(() => {
  if (phase.value === 'run' && attempt.value?.id) {
    benchmarkAttemptsService.finishAttempt(attempt.value.id, { status: 'dnf' }).catch(() => {})
  }
  timer.stop()
})
</script>

<style scoped>
.benchmark-step {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  text-align: center;
}

.benchmark-step__chips {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--space-2);
}

.benchmark-step__chip {
  display: inline-flex;
  align-items: center;
  background: var(--surface-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-full, 999px);
  padding: var(--space-1) var(--space-3);
  font-size: var(--font-xs);
  font-weight: var(--font-bold);
  color: var(--text-secondary);
}

.benchmark-step__chip--radio {
  cursor: pointer;
  font-family: inherit;
}

.benchmark-step__chip--radio.is-active {
  color: var(--color-primary);
  border-color: var(--color-primary);
}

.benchmark-step__label {
  margin: 0;
  font-size: var(--font-sm);
  font-weight: var(--font-semibold);
  color: var(--text-primary);
}

.benchmark-step__board {
  width: 100%;
  max-width: 420px;
  overflow-x: auto;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-secondary);
  font-size: var(--font-xs);
}

.benchmark-step__board-row {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: 1fr;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border-top: 1px solid var(--border-subtle);
  color: var(--text-primary);
}

.benchmark-step__board-row:first-child {
  border-top: none;
}

.benchmark-step__board-head {
  font-weight: var(--font-bold);
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.benchmark-step__board-row.is-current {
  background: rgba(255, 143, 56, 0.08);
  color: var(--color-primary);
  font-weight: var(--font-bold);
}

.benchmark-step__board-row small {
  color: var(--text-muted);
}

.benchmark-step__round-check {
  vertical-align: middle;
}

.benchmark-step__scaling-help {
  width: 100%;
  max-width: 420px;
  background: var(--surface-secondary);
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
}

.benchmark-step__scaling-text {
  margin: 0;
  padding: 0 var(--space-3) var(--space-3);
  font-size: var(--font-xs);
  color: var(--text-secondary);
  text-align: left;
  white-space: pre-line;
}

.benchmark-step__resume {
  width: 100%;
  max-width: 420px;
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-md);
  padding: var(--space-3);
  font-size: var(--font-sm);
  color: var(--text-primary);
}

.benchmark-step__resume p {
  margin: 0 0 var(--space-3);
}

.benchmark-step__resume-actions {
  display: flex;
  gap: var(--space-2);
}

.benchmark-step__rest-hint {
  margin: 0;
  font-size: var(--font-sm);
  font-weight: var(--font-bold);
  color: var(--color-accent, var(--color-primary));
  text-transform: uppercase;
}

.benchmark-step__dialog {
  width: 100%;
  max-width: 420px;
  background: var(--surface-primary);
}

.benchmark-step__dialog-title {
  margin: 0 0 var(--space-3);
  font-size: var(--font-lg);
  font-weight: var(--font-bold);
  color: var(--text-primary);
}

.benchmark-step__log-field {
  margin-bottom: var(--space-3);
  text-align: left;
}

.benchmark-step__log-name {
  margin: 0 0 var(--space-1);
  font-size: var(--font-sm);
  font-weight: var(--font-semibold);
  color: var(--text-primary);
}

.benchmark-step__log-inputs {
  display: flex;
  gap: var(--space-2);
}

.benchmark-step__field {
  width: 100%;
  max-width: 320px;
  text-align: left;
}

.benchmark-step__hint {
  margin: var(--space-1) 0 0;
  font-size: var(--font-xs);
  color: var(--text-muted);
}

.benchmark-step__notes {
  width: 100%;
  max-width: 320px;
}

.benchmark-step__summary-score {
  margin: 0;
  font-size: 40px;
  font-weight: var(--font-bold);
  color: var(--color-primary);
  font-variant-numeric: tabular-nums;
}

.benchmark-step__summary-dnf {
  margin: 0;
  font-size: var(--font-sm);
  color: var(--text-muted);
}
</style>
