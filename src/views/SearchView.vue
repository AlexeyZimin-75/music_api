<script setup>
import { ref, computed, watch } from 'vue'
import { readPreferences, savePreferences } from '../services/settings.service'
import { useSearchStore } from '../stores/search.store'
import { isRegularTrack } from '../utils/musicFilters'
import TrackCard from '../components/tracks/TrackCard.vue'

const searchStore = useSearchStore()
const query = ref(searchStore.query)
const onlySongs = ref(readPreferences().searchOnlySongs)
watch(onlySongs, value => {
    try { savePreferences({ searchOnlySongs: value }) }
    catch (error) { console.warn('Pulse: не удалось сохранить фильтр', error) }
})
const filteredTracks = computed(() => onlySongs.value
    ? searchStore.tracks.filter(isRegularTrack) : searchStore.tracks)

async function submitSearch() {
    await searchStore.search(query.value)
}
function searchExample(value) {
    query.value = value
    submitSearch()
}
</script>

<template>
    <section class="search-page">
        <header class="page-header">
            <span class="hero-label">DISCOVER MUSIC</span>
            <h1>Поиск музыки</h1>
            <p>Найди любимую песню или исполнителя.</p>
        </header>
        <form class="search-form" @submit.prevent="submitSearch">
            <input v-model="query" class="search-input" type="search" placeholder="Песня, исполнитель..." aria-label="Поиск музыки">
            <button class="primary-button" type="submit" :disabled="searchStore.loading || !query.trim()">Найти</button>
        </form>
        <div class="music-filters">
            <label class="music-filter">
                <input v-model="onlySongs" type="checkbox">
                <span>Только видео от 1 до 10 минут</span>
            </label>
            <p>Фильтр Pulse скрывает короткие ролики, трансляции и длинные видео. Он не меняет порядок остальных результатов.</p>
        </div>
        <div v-if="!searchStore.hasSearched" class="search-suggestions">
            <h2>Попробуй найти</h2>
            <div class="suggestion-list">
                <button v-for="artist in ['Linkin Park', 'Eminem', 'Кино', 'Nirvana', 'Arctic Monkeys', 'The Weeknd']"
                    :key="artist" class="suggestion-button" :disabled="searchStore.loading" @click="searchExample(artist)">{{ artist }}</button>
            </div>
        </div>
        <div v-if="searchStore.error" class="error-message" role="alert">{{ searchStore.error }}</div>
        <div v-if="searchStore.tracks.length || searchStore.nextPageToken">
            <div class="results-header">
                <h2>Результаты поиска</h2>
                <span>Показано: {{ filteredTracks.length }} из {{ searchStore.tracks.length }}</span>
            </div>
            <p class="search-source">Источник результатов: <a href="https://www.youtube.com" target="_blank" rel="noopener noreferrer">YouTube</a></p>
            <div v-if="!filteredTracks.length && !searchStore.loading" class="empty-state">
                <p>На загруженных страницах нет подходящих видео.</p>
                <p>Отключи фильтр или загрузи ещё результаты.</p>
            </div>
            <div class="track-list">
                <TrackCard v-for="track in filteredTracks" :key="track.id" :track="track" :tracks="filteredTracks" />
            </div>
            <button v-if="searchStore.nextPageToken" class="secondary-button load-more" :disabled="searchStore.loading" @click="searchStore.loadMore()">Загрузить ещё</button>
        </div>
        <div v-if="searchStore.loading" class="loading-state" role="status">
            <div class="spinner"></div><p>Загружаем музыку...</p>
        </div>
        <div v-else-if="searchStore.hasSearched && !searchStore.tracks.length && !searchStore.nextPageToken && !searchStore.error" class="empty-state">
            <h2>Ничего не найдено</h2><p>Попробуй изменить поисковый запрос.</p>
        </div>
    </section>
</template>
