<script setup>
import { ref, watch, nextTick, onMounted, onBeforeUnmount, computed } from 'vue'
import { usePlayerStore } from '../../stores/player.store'
import { useWaveStore } from '../../stores/wave.store'
import { useCollectionStore } from '../../stores/collection.store'
import { useHistoryStore } from '../../stores/history.store'
import { loadYouTubeAPI } from '../../services/youtube-player.service'
import { getWatchUrl } from '../../services/youtube.service'
import { formatTime } from '../../utils/formatTime'
import PlaylistPicker from '../tracks/PlaylistPicker.vue'
import PulseIcon from '../layout/PulseIcon.vue'

const props = defineProps({ expanded: { type: Boolean, default: false } })
const emit = defineEmits(['open', 'close'])
const player = usePlayerStore()
const wave = useWaveStore()
const collection = useCollectionStore()
const history = useHistoryStore()
const playerHost = ref(null)
const panel = ref(null)
const ready = ref(false)
const minimized = ref(false)
const queueOpen = ref(false)
const videoShown = computed(() => props.expanded || !minimized.value)
const canNext = computed(() => player.hasNext || (wave.active && !wave.exhausted && !wave.loading))
let youtubePlayer = null
let initialization = null
let progressTimer = null
let readyTimer = null
let visibilityObserver = null
let disposed = false
let lastHistoryRequest = -1
let generation = 0
let loadedRequest = -1

// Учитываем не только окно, но и прокручиваемую область плеера.
function isPlayerVisible() {
    if (document.hidden || !videoShown.value || !playerHost.value || !panel.value) return false
    const r = playerHost.value.getBoundingClientRect()
    const p = panel.value.getBoundingClientRect()
    if (r.width < 200 || r.height < 200) return false
    const w = Math.max(0, Math.min(r.right, p.right, window.innerWidth) - Math.max(r.left, p.left, 0))
    const h = Math.max(0, Math.min(r.bottom, p.bottom, window.innerHeight) - Math.max(r.top, p.top, 0))
    return w * h > r.width * r.height * .5
}
function actualId(target = youtubePlayer) {
    try { return new URL(target.getVideoUrl()).searchParams.get('v') }
    catch { return null }
}
function stopIfHidden() {
    if (!ready.value || !youtubePlayer || isPlayerVisible()) return
    const state = youtubePlayer.getPlayerState()
    if (state === window.YT.PlayerState.PLAYING || state === window.YT.PlayerState.BUFFERING) youtubePlayer.pauseVideo()
}
function setError(message) {
    player.error = message
    player.isPlaying = false
    player.status = 'error'
}
function loadCurrentTrack() {
    if (!ready.value || !player.currentTrack || loadedRequest === player.requestId) return
    loadedRequest = player.requestId
    if (isPlayerVisible()) youtubePlayer.loadVideoById(player.currentTrack.id)
    else { youtubePlayer.cueVideoById(player.currentTrack.id); player.status = 'paused' }
}
async function initializePlayer() {
    if (youtubePlayer || disposed) return
    if (initialization) return initialization
    const instance = ++generation
    initialization = (async () => {
        const YT = await loadYouTubeAPI()
        if (disposed || instance !== generation || !playerHost.value) return
        const node = document.createElement('div')
        playerHost.value.replaceChildren(node)
        youtubePlayer = new YT.Player(node, {
            width: '100%', height: '100%',
          playerVars: {
            autoplay: 0,
            controls: 0,
            playsinline: 1,
            rel: 0,
            origin: window.location.origin
          },
          events: {
                onReady: event => {
                    if (disposed || instance !== generation) return
                    clearTimeout(readyTimer)
                    youtubePlayer = event.target
                    ready.value = true
                    youtubePlayer.setVolume(player.volume)
                    loadCurrentTrack()
                },
                onStateChange: event => { if (!disposed && instance === generation) handleStateChange(event) },
                onError: event => { if (!disposed && instance === generation) handleError(event) },
                onAutoplayBlocked: () => { if (!disposed && instance === generation) { player.status = 'paused'; player.isPlaying = false } }
            }
        })
        readyTimer = setTimeout(() => {
            if (instance === generation && !ready.value) setError('Плеер не ответил. Проверь доступ к YouTube и попробуй снова.')
        }, 18000)
    })()
    try { await initialization }
    catch (error) { if (!disposed && instance === generation) setError(error.message) }
    finally { if (instance === generation) initialization = null }
}
async function retry() {
    generation++
    clearTimeout(readyTimer)
    youtubePlayer?.destroy()
    youtubePlayer = null
    initialization = null
    ready.value = false
    loadedRequest = -1
    player.error = null
    player.status = 'loading'
    minimized.value = false
    emit('open')
    await nextTick()
    await initializePlayer()
}
function handleError(event) {
    const messages = { 2: 'Некорректный ID видео', 5: 'Ошибка HTML5-плеера', 100: 'Видео удалено или недоступно', 101: 'Автор запретил встраивание видео', 150: 'Видео нельзя воспроизводить на сторонних сайтах', 153: 'YouTube не получил информацию об источнике запроса' }
    setError(messages[event.data] || `Ошибка YouTube: ${event.data}`)
}
async function handleStateChange(event) {
    const state = event.data
    const YT = window.YT.PlayerState
    if (!player.currentTrack) return
    if ([YT.PLAYING, YT.ENDED].includes(state) && actualId(event.target) !== player.currentTrack.id) return
    player.isPlaying = state === YT.PLAYING
    if (state === YT.PLAYING) {
        if (!isPlayerVisible()) { event.target.pauseVideo(); player.isPlaying = false; player.status = 'paused'; return }
        player.error = null
        player.status = 'playing'
        if (history.enabled && lastHistoryRequest !== player.requestId) {
            lastHistoryRequest = player.requestId
            history.recordTrack(player.currentTrack.id)
        }
        maybeFill()
    }
    if (state === YT.PAUSED || state === YT.CUED) player.status = 'paused'
    if (state === YT.BUFFERING) player.status = 'loading'
    if (state === YT.ENDED) {
        player.status = 'ended'
        player.currentTime = player.duration
        const request = player.requestId
        if (!player.hasNext && wave.active && isPlayerVisible()) await wave.ensureMore()
        if (!disposed && request === player.requestId && player.status === 'ended' && player.hasNext && isPlayerVisible()) player.nextTrack()
    }
}
function maybeFill() {
    if (wave.active && !wave.loading && !wave.exhausted && player.upcomingTracks.length <= 2 && isPlayerVisible()) wave.ensureMore()
}
async function togglePlayback() {
    if (!ready.value || !player.currentTrack || player.error) return
    if (player.isPlaying) { youtubePlayer.pauseVideo(); return }
    if (!isPlayerVisible()) {
        minimized.value = false
        emit('open')
        await nextTick()
        if (panel.value) panel.value.scrollTop = 0
    }
    if (isPlayerVisible()) youtubePlayer.playVideo()
}
function minimizeVideo() {
    if (ready.value) youtubePlayer.pauseVideo()
    player.isPlaying = false
    if (!player.error) player.status = 'paused'
    minimized.value = true
}
function openFull() { minimized.value = false; emit('open') }
async function next() {
    if (player.hasNext) { player.nextTrack(); return }
    if (!wave.active || wave.exhausted) return
    const request = player.requestId
    await wave.ensureMore()
    if (request === player.requestId && player.hasNext) player.nextTrack()
}
function seek(event) {
    if (!ready.value || !player.duration) return
    const time = Number(event.target.value)
    youtubePlayer.seekTo(time, true)
    player.currentTime = time
}
function changeVolume(event) {
    const volume = Number(event.target.value)
    player.volume = volume
    if (!ready.value) return
    youtubePlayer.setVolume(volume)
    if (volume > 0 && youtubePlayer.isMuted()) youtubePlayer.unMute()
}
function updateProgress() {
    if (!ready.value || !youtubePlayer) return
    stopIfHidden()
    if (actualId() !== player.currentTrack?.id) return
    player.currentTime = youtubePlayer.getCurrentTime() || 0
    player.duration = youtubePlayer.getDuration() || 0
    player.volume = youtubePlayer.isMuted() ? 0 : youtubePlayer.getVolume()
}
watch(() => player.requestId, async () => {
    if (!player.currentTrack) return
    await nextTick()
    if (props.expanded && panel.value) panel.value.scrollTop = 0
    if (ready.value) loadCurrentTrack()
    else await initializePlayer()
    maybeFill()
}, { flush: 'post' })
watch(() => props.expanded, async value => {
    if (value) minimized.value = false
    await nextTick()
    if (panel.value) panel.value.scrollTop = 0
    stopIfHidden()
})
onMounted(() => {
    progressTimer = setInterval(updateProgress, 500)
    document.addEventListener('visibilitychange', stopIfHidden)
    window.addEventListener('resize', stopIfHidden)
    visibilityObserver = new IntersectionObserver(stopIfHidden, { threshold: [0, .5, 1] })
    if (playerHost.value) visibilityObserver.observe(playerHost.value)
    if (player.currentTrack) initializePlayer()
})
onBeforeUnmount(() => {
    disposed = true; generation++
    clearTimeout(readyTimer); clearInterval(progressTimer)
    visibilityObserver?.disconnect()
    document.removeEventListener('visibilitychange', stopIfHidden)
    window.removeEventListener('resize', stopIfHidden)
    youtubePlayer?.destroy()
})
</script>
<template>
    <section v-show="player.currentTrack" ref="panel" class="pulse-player player-panel" :class="{ 'player-expanded': expanded, 'player-docked': !expanded, 'video-minimized': !videoShown }" aria-label="Музыкальный плеер" @scroll.passive="stopIfHidden">
        <header v-if="expanded" class="now-header">
            <button class="glass-icon" aria-label="Вернуться к разделу" title="Свернуть плеер" @click="emit('close')"><PulseIcon name="down" /></button>
            <div class="now-kicker"><span class="playing-dot" :class="{ lit: player.isPlaying }"></span>{{ wave.active ? 'Моя волна' : 'Сейчас играет' }}</div>
            <button class="glass-icon" aria-label="Очередь" :aria-expanded="queueOpen" title="Очередь" @click="queueOpen = !queueOpen"><PulseIcon name="list" /></button>
        </header>
        <!-- Стабильный DOM-узел: при раскрытии и сворачивании iframe не пересоздаётся. -->
        <div v-show="videoShown" class="video-stage"><div ref="playerHost" class="youtube-host"></div><a v-if="expanded && player.currentTrack" class="video-source" :href="getWatchUrl(player.currentTrack.id)" target="_blank" rel="noopener noreferrer">YouTube <PulseIcon name="external" :size="14" /></a></div>
        <div v-if="player.currentTrack" class="now-body">
            <div class="now-info">
                <button v-if="!expanded" class="dock-title" @click="openFull"><strong>{{ player.currentTrack.title }}</strong><span>{{ player.currentTrack.channelTitle || player.currentTrack.artist }}</span></button>
                <div v-else class="now-title"><h1>{{ player.currentTrack.title }}</h1><p>{{ player.currentTrack.channelTitle ? `Канал: ${player.currentTrack.channelTitle}` : player.currentTrack.artist }}</p></div>
                <div class="now-playing-actions"><button class="favorite-button" :class="{ liked: collection.isFavorite(player.currentTrack.id) }" :disabled="!collection.ready || collection.busy" :aria-pressed="collection.isFavorite(player.currentTrack.id)" :aria-label="collection.isFavorite(player.currentTrack.id) ? 'Удалить из коллекции' : 'Добавить в коллекцию'" @click="collection.toggleFavorite(player.currentTrack)"><PulseIcon name="heart" :size="24" /></button><PlaylistPicker v-if="expanded" :track="player.currentTrack" /></div>
                <button v-if="!expanded" class="glass-icon dock-expand" aria-label="Развернуть плеер" title="Развернуть" @click="openFull"><PulseIcon name="expand" :size="19" /></button>
            </div>
            <div v-if="player.error" class="error-message now-error"><span>{{ player.error }}</span><button class="secondary-button" @click="retry">Повторить</button></div>
            <p v-else-if="player.status === 'loading'" class="player-status" role="status">Загрузка композиции…</p>
            <div class="playback-progress"><input class="range-input" type="range" min="0" :max="player.duration || 1" :value="player.currentTime" :disabled="!ready || !player.duration" aria-label="Позиция воспроизведения" @input="seek"><div class="time-labels"><span>{{ formatTime(player.currentTime) }}</span><span>{{ formatTime(player.duration) }}</span></div></div>
            <div class="playback-controls">
                <button class="control-button" aria-label="Предыдущая композиция" :disabled="!player.hasPrevious" @click="player.previousTrack()"><PulseIcon name="prev" :size="23" /></button>
                <button class="main-play-button" :aria-label="player.isPlaying ? 'Пауза' : 'Воспроизвести'" :disabled="!ready || !!player.error" @click="togglePlayback"><PulseIcon :name="player.isPlaying ? 'pause' : 'play'" :size="30" /></button>
                <button class="control-button" aria-label="Следующая композиция" :disabled="!canNext" @click="next"><PulseIcon name="next" :size="23" /></button>
            </div>
            <div class="volume-control" v-if="expanded"><PulseIcon name="volume" :size="19" /><input class="range-input" type="range" min="0" max="100" :value="player.volume" aria-label="Громкость" @input="changeVolume"><span>{{ player.volume }}%</span></div>
            <a v-if="!expanded" class="dock-source" :href="getWatchUrl(player.currentTrack.id)" target="_blank" rel="noopener noreferrer">YouTube</a>
            <button v-if="!expanded && videoShown" class="dock-minimize" @click="minimizeVideo">Свернуть видео · пауза</button>
            <p v-if="!videoShown" class="dock-paused">Видео свёрнуто. Воспроизведение на паузе.</p>
        </div>
        <section v-if="expanded && player.currentTrack" class="queue-section now-queue">
            <button class="queue-toggle" :aria-expanded="queueOpen" @click="queueOpen = !queueOpen"><PulseIcon name="list" /><span>Далее <small>{{ player.upcomingTracks.length }} в очереди</small></span><PulseIcon :name="queueOpen ? 'up' : 'down'" /></button>
            <div v-if="queueOpen" class="queue-contents">
                <p v-if="wave.active && wave.loading" class="player-status">Подбираем следующую музыку…</p>
                <div v-if="wave.active && wave.error" class="error-message">{{ wave.error }}</div>
                <p v-if="wave.active && wave.exhausted" class="queue-empty">Все доступные страницы загружены.</p>
                <button v-if="wave.active && !wave.exhausted" class="secondary-button wave-more" :disabled="wave.loading" @click="wave.ensureMore()">Загрузить ещё</button>
                <p v-if="!player.upcomingTracks.length" class="queue-empty">В очереди больше нет композиций</p>
                <button v-for="(track, index) in player.upcomingTracks" :key="track.id" class="queue-track" @click="player.playFromQueue(player.currentIndex + index + 1)"><span class="queue-track-number">{{ index + 1 }}</span><span class="queue-track-information"><strong>{{ track.title }}</strong><span>{{ track.artist }} · YouTube</span></span><PulseIcon name="play" :size="17" /></button>
            </div>
        </section>
    </section>
</template>
