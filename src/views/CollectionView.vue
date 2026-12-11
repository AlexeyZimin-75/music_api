<script setup>
import { ref, computed, watch, onBeforeUnmount } from 'vue'
import { useCollectionStore } from '../stores/collection.store'
import { usePlayerStore } from '../stores/player.store'
import { getTracksByIds } from '../services/youtube.service'
import { genres } from '../data/genres'
import PulseSelect from '../components/layout/PulseSelect.vue'
import TrackCard from '../components/tracks/TrackCard.vue'

const genreOptions = [{ value: '', label: 'Не указан' }, ...genres.map(genre => ({ value: genre, label: genre }))]

const collection = useCollectionStore()
const player = usePlayerStore()
const tracks = ref([])
const query = ref('')
const selectedGenre = ref('all')
const loading = ref(false)
const error = ref(null)
let loadVersion = 0

async function loadTracks() {
    const version = ++loadVersion
    const ids = [...collection.ids]
    loading.value = ids.length > 0
    error.value = null
    if (!ids.length) {
        tracks.value = []
        return
    }
    try {
        const result = await getTracksByIds(ids)
        if (version === loadVersion) tracks.value = result
    } catch (err) {
        if (version === loadVersion) error.value = err.message
    } finally {
        if (version === loadVersion) loading.value = false
    }
}

const collectionTracks = computed(() => {
    const trackMap = new Map(tracks.value.map(track => [track.id, track]))
    return collection.entries.map(entry => {
        const track = trackMap.get(entry.id)
        return {
            ...entry,
            title: track?.title || 'Недоступная композиция',
            artist: track?.artist || '',
            thumbnail: track?.thumbnail,
            channelTitle: track?.channelTitle,
            duration: track?.duration ?? null,
            isLive: track?.isLive ?? false,
            madeForKids: track?.madeForKids ?? null,
            available: track?.available === true
        }
    })
})

const availableGenres = computed(() => [...new Set(
    collection.entries.map(entry => entry.genre).filter(Boolean)
)].sort())

const filteredTracks = computed(() => {
    const value = query.value.trim().toLowerCase()
    return collectionTracks.value.filter(track => {
        const matchesQuery = track.title.toLowerCase().includes(value) ||
            track.artist.toLowerCase().includes(value)
        const matchesGenre = selectedGenre.value === 'all' || track.genre === selectedGenre.value
        return matchesQuery && matchesGenre
    })
})
const playableTracks = computed(() => filteredTracks.value.filter(track => track.available))

function playAll() {
    const queue = playableTracks.value
    if (queue.length) player.selectTrack(queue[0], queue)
}
function shuffleAll() {
    const queue = [...playableTracks.value]
    if (!queue.length) return
    for (let i = queue.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[queue[i], queue[j]] = [queue[j], queue[i]]
    }
    player.selectTrack(queue[0], queue)
}
async function clearAll() {
    if (!window.confirm('Удалить все песни из локальной коллекции Pulse? Это не изменит данные на YouTube.')) return
    await collection.clearAll()
    selectedGenre.value = 'all'
    query.value = ''
}
watch(() => collection.ids.join(','), loadTracks, { immediate: true })
watch(availableGenres, value => {
    if (selectedGenre.value !== 'all' && !value.includes(selectedGenre.value)) selectedGenre.value = 'all'
})
onBeforeUnmount(() => { loadVersion++ })
</script>

<template>
    <section class="collection-page">
        <div class="hero collection-hero">
            <span class="hero-label">YOUR MUSIC</span>
            <div class="collection-hero-icon">♥</div>
            <h1>Моя коллекция</h1>
            <p>Сохранено композиций: {{ collection.count }}</p>
            <div class="collection-buttons">
                <button class="primary-button" :disabled="!playableTracks.length || loading || !!error" @click="playAll">▶ Слушать всё</button>
                <button class="secondary-button" :disabled="!playableTracks.length || loading || !!error" @click="shuffleAll">Перемешать</button>
            </div>
        </div>
        <div v-if="error" class="error-message">
            <p>{{ error }}</p>
            <button class="secondary-button" @click="loadTracks">Попробовать снова</button>
        </div>
        <div v-if="loading" class="loading-state">
            <div class="spinner"></div><p>Загружаем коллекцию...</p>
        </div>
        <div v-else-if="!collection.count" class="empty-state collection-empty">
            <div class="collection-empty-icon">♡</div>
            <h2>Здесь пока нет музыки</h2>
            <p>Добавляй любимые композиции с помощью сердечка.</p>
            <RouterLink to="/search" class="primary-button">Найти музыку</RouterLink>
        </div>
        <template v-else-if="!error">
            <div class="collection-toolbar">
                <input v-model="query" class="search-input" type="search" placeholder="Поиск в коллекции..." aria-label="Поиск в коллекции">
            </div>
            <div class="genre-filters">
                <button class="genre-button" :class="{ active: selectedGenre === 'all' }" @click="selectedGenre = 'all'">Все</button>
                <button v-for="genre in availableGenres" :key="genre" class="genre-button" :class="{ active: selectedGenre === genre }" @click="selectedGenre = genre">{{ genre }}</button>
            </div>
            <div class="results-header"><h2>Композиции</h2><span>Найдено: {{ filteredTracks.length }}</span></div>
            <div class="track-list">
                <div v-for="track in filteredTracks" :key="track.id" class="collection-track">
                    <TrackCard v-if="track.available" :track="track" :tracks="playableTracks" />
                    <div v-else class="track-card unavailable-track">
                        <div class="track-information"><h3>{{ track.title }}</h3><p>Видео недоступно для воспроизведения</p></div>
                        <button class="favorite-button liked" title="Удалить из коллекции" aria-label="Удалить из коллекции" :disabled="collection.busy" @click="collection.toggleFavorite(track)">♥</button>
                    </div>
                    <div class="track-genre">
                        <label :for="`genre-${track.id}`">Жанр Pulse:</label>
                        <PulseSelect :id="`genre-${track.id}`" :model-value="track.genre || ''" :options="genreOptions" label="Жанр Pulse" :disabled="collection.busy" @update:model-value="collection.setGenre(track.id, $event)" />
                    </div>
                </div>
            </div>
            <div v-if="!filteredTracks.length" class="empty-state"><h2>Ничего не найдено</h2><p>Измени поисковый запрос или жанр.</p></div>
        </template>
        <div v-if="collection.count" class="collection-footer">
            <p>Коллекция хранится в этом браузере. Музыка предоставляется YouTube.</p>
            <button class="danger-button" :disabled="collection.busy" @click="clearAll">Очистить коллекцию</button>
        </div>
    </section>
</template>
