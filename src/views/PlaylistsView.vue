
<script setup>
import {
  ref,
  computed,
  watch,
  onBeforeUnmount
} from 'vue'

import { usePlaylistStore } from '../stores/playlist.store'

import { usePlayerStore } from '../stores/player.store'

import { getTracksByIds } from '../services/youtube.service'

import TrackCard from '../components/tracks/TrackCard.vue'

const playlists = usePlaylistStore()

const player = usePlayerStore()

const newName = ref('')

const selectedId = ref(null)

const tracks = ref([])

const loading = ref(false)

const error = ref(null)

let loadVersion = 0


// Выбранный плейлист

const selectedPlaylist = computed(() =>

    playlists.getById(selectedId.value)

)


// Создание плейлиста

async function createPlaylist() {

  const id = await playlists.createPlaylist(
      newName.value
  )

  if (id) {

    newName.value = ''

    selectedId.value = id

  }

}


// Переименование

async function renamePlaylist() {

  if (!selectedPlaylist.value) return

  const name = window.prompt(

      'Новое название плейлиста',

      selectedPlaylist.value.name

  )

  if (name === null) return

  if (!name.trim() || name.trim().length > 60) {

    window.alert(
        'Название должно содержать от 1 до 60 символов'
    )

    return

  }

  await playlists.renamePlaylist(
      selectedId.value,
      name
  )

}


// Удаление плейлиста

async function deleteSelectedPlaylist() {

  if (!selectedPlaylist.value) return

  const id = selectedId.value

  const confirmed = window.confirm(

      `Удалить плейлист «${selectedPlaylist.value.name}»?`

  )

  if (!confirmed) return

  const removed = await playlists.removePlaylist(id)

  if (removed && selectedId.value === id) {

    selectedId.value = null

  }

}


// Загрузка композиций

async function loadTracks() {

  const version = ++loadVersion

  const ids = [
    ...(selectedPlaylist.value?.trackIds || [])
  ]

  tracks.value = []

  error.value = null

  loading.value = ids.length > 0

  if (!ids.length) return

  try {

    const result = await getTracksByIds(ids)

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


// Сохраняем исходный порядок композиций

const playlistTracks = computed(() => {

  const trackMap = new Map(

      tracks.value.map(track => [
        track.id,
        track
      ])

  )

  return (selectedPlaylist.value?.trackIds || [])

      .map(id => {

        return trackMap.get(id) || {

          id,

          title: 'Недоступная композиция',

          artist: '',

          source: 'youtube',

          available: false

        }

      })

})


// Доступные композиции

const playableTracks = computed(() =>

    playlistTracks.value.filter(
        track => track.available
    )

)


// Воспроизведение плейлиста

function playAll() {

  const queue = playableTracks.value

  if (!queue.length) return

  player.selectTrack(queue[0], queue)

}


// Перемешивание

function shuffleAll() {

  const queue = [...playableTracks.value]

  if (!queue.length) return

  for (let i = queue.length - 1; i > 0; i--) {

    const j = Math.floor(
            Math.random() * (i + 1)
        )

    ;[queue[i], queue[j]] = [queue[j], queue[i]]

  }

  player.selectTrack(queue[0], queue)

}


// Следим за изменениями плейлиста

const playlistKey = computed(() =>

    JSON.stringify([

      selectedId.value,

      ...(selectedPlaylist.value?.trackIds || [])

    ])

)

watch(
    playlistKey,
    loadTracks,
    { immediate: true }
)

onBeforeUnmount(() => {

  loadVersion++

})
</script>

<template>

  <section class="playlists-page">

    <header class="page-header">

            <span class="hero-label">
                YOUR PLAYLISTS
            </span>

      <h1>Мои плейлисты</h1>

      <p>
        Создавай музыкальные подборки
        под любое настроение.
      </p>

    </header>


    <!-- Создание плейлиста -->

    <form
        class="search-form"
        @submit.prevent="createPlaylist"
    >

      <input
          v-model="newName"
          class="search-input"
          placeholder="Название нового плейлиста"
          aria-label="Название плейлиста"
          maxlength="60"
          required
      >

      <button
          class="primary-button"
          :disabled="
                    !newName.trim() ||
                    !playlists.ready ||
                    playlists.busy
                "
      >
        + Создать
      </button>

    </form>


    <!-- Пустой список -->

    <div
        v-if="!playlists.count"
        class="empty-state"
    >

      <div class="collection-empty-icon">
        ♫
      </div>

      <h2>Создай первый плейлист</h2>

      <p>
        После этого ты сможешь добавлять
        в него любимую музыку.
      </p>

    </div>


    <!-- Список плейлистов -->

    <div
        v-else
        class="playlist-grid"
    >

      <button
          v-for="playlist in playlists.playlists"
          :key="playlist.id"
          class="playlist-card"
          :class="{
                    selected: selectedId === playlist.id
                }"
          @click="selectedId = playlist.id"
      >

        <div class="playlist-cover">
          ♫
        </div>

        <div class="playlist-card-info">

          <h3>{{ playlist.name }}</h3>

          <p>
            Композиций:
            {{ playlist.trackIds.length }}
          </p>

        </div>

      </button>

    </div>


    <!-- Выбранный плейлист -->

    <section
        v-if="selectedPlaylist"
        class="playlist-details"
    >

      <div class="playlist-details-header">

        <div>

                    <span class="hero-label">
                        PLAYLIST
                    </span>

          <h2>{{ selectedPlaylist.name }}</h2>

          <p>
            Композиций:
            {{ selectedPlaylist.trackIds.length }}
          </p>

        </div>

        <div class="playlist-management">

          <button
              class="secondary-button"
              :disabled="playlists.busy"
              @click="renamePlaylist"
          >
            Переименовать
          </button>

          <button
              class="danger-button"
              :disabled="playlists.busy"
              @click="deleteSelectedPlaylist"
          >
            Удалить
          </button>

        </div>

      </div>


      <!-- Управление воспроизведением -->

      <div class="collection-buttons">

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
            class="secondary-button"
            :disabled="
                        !playableTracks.length ||
                        loading ||
                        !!error
                    "
            @click="shuffleAll"
        >
          Перемешать
        </button>

      </div>


      <!-- Загрузка -->

      <div
          v-if="loading"
          class="loading-state"
      >

        <div class="spinner"></div>

        <p>Загружаем композиции...</p>

      </div>


      <!-- Ошибки -->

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


      <!-- Пустой плейлист -->

      <div
          v-else-if="!selectedPlaylist.trackIds.length"
          class="empty-state"
      >

        <h2>Плейлист пока пуст</h2>

        <p>
          Найди музыку и добавь её
          в этот плейлист.
        </p>

        <RouterLink
            to="/search"
            class="primary-button"
        >
          Найти музыку
        </RouterLink>

      </div>


      <!-- Композиции -->

      <div
          v-else
          class="track-list playlist-tracks"
      >

        <div
            v-for="track in playlistTracks"
            :key="track.id"
            class="playlist-track-wrapper"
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

            <div class="track-information">

              <h3>{{ track.title }}</h3>

              <p>
                Видео недоступно
                для воспроизведения
              </p>

            </div>

          </div>

          <button
              class="remove-from-playlist"
              :disabled="playlists.busy"
              @click="playlists.removeTrack(
                            selectedId,
                            track.id
                        )"
          >
            Удалить из плейлиста
          </button>

        </div>

      </div>

    </section>

  </section>

</template>
