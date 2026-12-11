<script setup>
import { usePlayerStore } from '../../stores/player.store'
import { useCollectionStore } from '../../stores/collection.store'
import { getThumbnailUrl, getWatchUrl } from '../../services/youtube.service'
import { formatTime } from '../../utils/formatTime'
import PlaylistPicker from './PlaylistPicker.vue'
import PulseIcon from '../layout/PulseIcon.vue'
const props = defineProps({ track: { type: Object, required: true }, tracks: { type: Array, default: () => [] } })
const player = usePlayerStore()
const collection = useCollectionStore()
function playTrack() { player.selectTrack(props.track, props.tracks.length ? props.tracks : [props.track]) }
</script>
<template>
    <article class="track-card pulse-track" :class="{ active: player.currentTrack?.id === track.id }">
        <img class="pulse-track-art" :src="track.thumbnail || getThumbnailUrl(track.id)" :alt="track.title" loading="lazy">
        <div class="track-information">
            <button class="track-title-button" @click="playTrack">{{ track.title }}</button>
            <p>{{ track.channelTitle ? `Канал: ${track.channelTitle}` : track.artist }}</p>
            <span v-if="collection.getGenre(track.id) || track.genre" class="pulse-genre-label">{{ collection.getGenre(track.id) || track.genre }}</span>
            <a class="track-source" :href="getWatchUrl(track.id)" target="_blank" rel="noopener noreferrer">YouTube</a>
        </div>
        <span v-if="track.duration > 0" class="track-duration">{{ formatTime(track.duration) }}</span>
        <div class="track-actions">
            <PlaylistPicker :track="track" />
            <button class="favorite-button" :class="{ liked: collection.isFavorite(track.id) }" :aria-pressed="collection.isFavorite(track.id)" :aria-label="collection.isFavorite(track.id) ? 'Удалить из коллекции Pulse' : 'Добавить в коллекцию Pulse'" :title="collection.isFavorite(track.id) ? 'Удалить из коллекции Pulse' : 'Добавить в коллекцию Pulse'" :disabled="!collection.ready || collection.busy" @click="collection.toggleFavorite(track)"><PulseIcon name="heart" :size="22" /></button>
            <button class="icon-button pulse-track-play" title="Воспроизвести" aria-label="Воспроизвести" @click="playTrack"><PulseIcon name="play" :size="20" /></button>
        </div>
    </article>
</template>
