<template>
  <div class="program-card" :class="{ inactive: !program.isActive }" @click="$emit('view')">
    <div class="card-gradient" :style="{ background: gradient }">
      <img v-if="programImage" :src="programImage" alt="" class="card-image" />
      <h3 class="program-name">
        {{ program.name }}
        <q-badge
          v-if="versionBadge"
          :color="versionBadge.color"
          class="version-badge"
          outline
          dense
        >
          {{ versionBadge.label }}
        </q-badge>
      </h3>
      <div class="card-actions">
        <q-btn
          flat
          round
          dense
          icon="visibility"
          color="white"
          size="sm"
          @click.stop="$emit('view')"
        >
          <q-tooltip>Ver detalles</q-tooltip>
        </q-btn>
        <q-btn flat round dense icon="edit" color="white" size="sm" @click.stop="$emit('edit')">
          <q-tooltip>Editar</q-tooltip>
        </q-btn>
        <q-btn
          flat
          round
          dense
          icon="content_copy"
          color="white"
          size="sm"
          @click.stop="$emit('duplicate')"
        >
          <q-tooltip>Duplicar</q-tooltip>
        </q-btn>
      </div>
    </div>
    <div class="card-content">
      <p class="program-description">{{ truncateText(program.description, 100) }}</p>

      <div class="program-meta">
        <span class="meta-item">
          <q-icon name="stairs" size="14px" />
          {{ program.totalLevels }} niveles
        </span>
        <span v-if="isV3" class="meta-item">
          <q-icon name="schedule" size="14px" />
          Ciclos ilimitados
        </span>
      </div>

      <div class="card-footer">
        <div class="users-count">
          <q-icon name="people" size="14px" />
          <span>{{ program.usersCount || 0 }} usuarios</span>
        </div>
        <q-toggle
          :model-value="program.isActive"
          color="positive"
          dense
          @update:model-value="$emit('toggle-status')"
        />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { getProgramImage } from '@/utils/programImages'

const props = defineProps({
  program: {
    type: Object,
    required: true,
  },
})

defineEmits(['view', 'edit', 'duplicate', 'toggle-status'])

const disciplineGradients = {
  calisthenics: 'linear-gradient(135deg, #ff8f38 0%, #ff6b6b 100%)',
  crossfit: 'linear-gradient(135deg, #38b2ac 0%, #4299e1 100%)',
  fitness: 'linear-gradient(135deg, #9f7aea 0%, #ed64a6 100%)',
  powerlifting: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
}

const gradient = computed(
  () => disciplineGradients[props.program.discipline] || disciplineGradients.fitness,
)

const programImage = computed(() => getProgramImage(props.program.slug))

const versionBadge = computed(() => {
  const slug = props.program.slug || ''
  const name = props.program.name || ''
  if (slug.endsWith('-v3') || name.includes('v3')) {
    return { label: 'v3', color: 'white' }
  }
  if (slug.endsWith('-v2') || name.includes('v2')) {
    return { label: 'v2', color: 'white' }
  }
  if (slug === 'calisthenia-master') {
    return { label: 'v1', color: 'white' }
  }
  return null
})

const isV3 = computed(() => {
  const slug = props.program.slug || ''
  const name = props.program.name || ''
  return slug.endsWith('-v3') || name.includes('v3')
})

const truncateText = (text, length) => {
  if (!text) return ''
  return text.length > length ? text.substring(0, length) + '...' : text
}
</script>

<style scoped>
.program-card {
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 20px;
  overflow: hidden;
  transition: all 0.3s ease;
  position: relative;
}

.program-card:hover {
  transform: translateY(-4px);
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.3);
  border-color: rgba(255, 143, 56, 0.3);
  cursor: pointer;
}

.program-card.inactive {
  opacity: 0.7;
}

.program-card.inactive .card-gradient {
  filter: grayscale(0.5);
}

.card-gradient {
  min-height: 90px;
  position: relative;
  display: flex;
  align-items: flex-end;
  padding: 16px 20px;
}

/* Imagen de portada del programa: cubre la banda; el gradiente queda debajo como fallback */
.card-image {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  z-index: 0;
}

.card-gradient .program-name {
  position: relative;
  z-index: 1;
}

.card-gradient .card-actions {
  z-index: 1;
}

.card-content {
  padding: 16px 20px 20px;
}

.card-actions {
  position: absolute;
  top: 8px;
  right: 8px;
  display: flex;
  gap: 4px;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.program-card:hover .card-actions {
  opacity: 1;
}

.program-name {
  font-size: 1.25rem;
  font-weight: 700;
  color: #ffffff;
  margin: 0;
  line-height: 1.3;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.25);
}

.version-badge {
  font-size: 0.7rem;
  font-weight: 600;
  margin-left: 6px;
  vertical-align: middle;
}

.program-description {
  font-size: 0.9rem;
  color: #8b949e;
  margin: 0 0 16px 0;
  line-height: 1.5;
}

.program-meta {
  display: flex;
  gap: 16px;
  margin-bottom: 16px;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  color: #c9d1d9;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-top: 16px;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.users-count {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.9rem;
  color: #8b949e;
}
</style>
