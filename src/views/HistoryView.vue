
<script setup>
import {
  ref,
  computed,
  watch,
  onMounted,
  onBeforeUnmount
} from 'vue'

import { useHistoryStore } from '../stores/history.store'
import { usePlayerStore } from '../stores/player.store'

import { getTracksByIds } from '../services/youtube.service'

import TrackCard from '../components/tracks/TrackCard.vue'

const history = useHistoryStore()
const player = usePlayerStore()

const tracks = ref([])
const loading = ref(false)
const error = ref(null)

let loadVersion = 0


// Загружаем метаданные композиций

async function loadTracks() {
  const version = ++loadVersion

  loading.value = history.ids.length > 0
  error.value = null

  if (!history.ids.length) {
    tracks.value = []
    return
  }

  try {
    const result = await getTracksByIds(history.ids)

    if (version === loadVersion) {
      tracks.value = result
    }

  } catch (err) {
    if (version === loadVersion) {
      error.value = err.message
    }

  } finally {
    if (version === loadVersion) {
      loading.value = false
    }
  }
}


// Объединяем историю и данные YouTube

const historyTracks = computed(() => {
  const trackMap = new Map(
      tracks.value.map(track => [
        track.id,
        track
      ])
  )

  return history.entries.map(entry => ({

    ...(
        trackMap.get(entry.id) || {
          id: entry.id,
          title: 'Недоступная композиция',
          artist: '',
          available: false,
          source: 'youtube'
        }
    ),

    playedAt: entry.playedAt

  }))
})


// Доступные композиции

const playableTracks = computed(() =>
    historyTracks.value.filter(
        track => track.available
    )
)


// Форматируем дату

function getDateLabel(timestamp) {
  const date = new Date(timestamp)

  const today = new Date()

  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)

  if (date.toDateString() === today.toDateString()) {
    return 'Сегодня'
  }

  if (date.toDateString() === yesterday.toDateString()) {
    return 'Вчера'
  }

  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  })
}


// Форматируем время

function getTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString(
      'ru-RU',
      {
        hour: '2-digit',
        minute: '2-digit'
      }
  )
}


// Группируем композиции по датам

const groupedTracks = computed(() => {
  const groups = new Map()

  for (const track of historyTracks.value) {
    const label = getDateLabel(track.playedAt)

    if (!groups.has(label)) {
      groups.set(label, [])
    }

    groups.get(label).push(track)
  }

  return [...groups.entries()].map(
      ([date, tracks]) => ({
        date,
        tracks
      })
  )
})


// Воспроизводим историю

function playAll() {
  const queue = playableTracks.value

  if (!queue.length) return

  player.selectTrack(queue[0], queue)
}


// Очистка истории

async function clearAll() {
  const confirmed = window.confirm(
      'Очистить всю историю прослушиваний Pulse?'
  )

  if (!confirmed) return

  await history.clearAll()
}


// Следим за изменениями списка ID

watch(
    () => [...history.ids].sort().join(','),
    loadTracks,
    { immediate: true }
)

onMounted(() => {
  history.refresh()
})

onBeforeUnmount(() => {
  loadVersion++
})
</script>

<template>

  <section class="history-page">

    <header class="page-header">

            <span class="hero-label">
                RECENTLY PLAYED
            </span>

      <h1>История прослушиваний</h1>

      <p>
        Возвращайся к музыке,
        которую недавно слушал.
      </p>

    </header>


    <!-- Настройка истории -->

    <div class="history-settings">

      <label class="history-toggle">

        <input
            type="checkbox"
            :checked="history.enabled"
            :disabled="!history.ready"
            @change="history.setEnabled(
                        $event.target.checked
                    )"
        >

        <span>Сохранять историю прослушиваний</span>

      </label>

      <p>
        История хранится только в этом браузере.
        Сохраняются ID видео и время воспроизведения
        за последние 30 дней, до 200 композиций.
        Это не история аккаунта YouTube.
      </p>

    </div>


    <!-- Ошибки базы данных -->

    <div
        v-if="history.error"
        class="error-message"
    >
      {{ history.error }}
    </div>


    <!-- Управление -->

    <div class="history-toolbar">

      <button
          class="primary-button"
          :disabled="
                    !playableTracks.length ||
                    loading ||
                    !!error
                "
          @click="playAll"
      >
        ▶ Слушать всё
      </button>

      <button
          class="danger-button"
          :disabled="!history.count"
          @click="clearAll"
      >
        Очистить историю
      </button>

    </div>


    <!-- Загрузка -->

    <div
        v-if="loading"
        class="loading-state"
    >

      <div class="spinner"></div>

      <p>Загружаем историю...</p>

    </div>


    <!-- Ошибка API -->

    <div
        v-else-if="error"
        class="error-message"
    >

      <p>{{ error }}</p>

      <button
          class="secondary-button"
          @click="loadTracks"
      >
        Попробовать снова
      </button>

    </div>


    <!-- Пустая история -->

    <div
        v-else-if="!history.count"
        class="empty-state"
    >

      <div class="collection-empty-icon">
        ♫
      </div>

      <h2>История пока пуста</h2>

      <p>
        {{
          history.enabled
              ? 'Запусти любую композицию.'
              : 'Включи сохранение истории.'
        }}
      </p>

      <RouterLink
          to="/search"
          class="primary-button"
      >
        Найти музыку
      </RouterLink>

    </div>


    <!-- Список композиций -->

    <template v-else>

      <section
          v-for="group in groupedTracks"
          :key="group.date"
          class="history-group"
      >

        <h2>{{ group.date }}</h2>

        <div class="track-list">

          <div
              v-for="track in group.tracks"
              :key="track.id"
              class="history-track"
          >

            <TrackCard
                v-if="track.available"
                :track="track"
                :tracks="playableTracks"
            />

            <div
                v-else
                class="track-card unavailable-track"
            >

              {{ track.title }}

            </div>

            <div class="history-track-footer">

                            <span>
                                {{ getTime(track.playedAt) }}
                            </span>

              <button
                  class="remove-from-history"
                  @click="history.removeTrack(track.id)"
              >
                Удалить из истории
              </button>

            </div>

          </div>

        </div>

      </section>

    </template>

  </section>

</template>
