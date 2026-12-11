<script setup>
import { ref, watch, computed } from 'vue'
import { useRoute } from 'vue-router'
import YouTubePlayer from './components/player/YouTubePlayer.vue'
import PulseIcon from './components/layout/PulseIcon.vue'
import { useCollectionStore } from './stores/collection.store'
import { usePlaylistStore } from './stores/playlist.store'
import { usePlayerStore } from './stores/player.store'
import './assets/styles/music-filters.css'
import './assets/styles/settings.css'
import './assets/styles/redesign.css'
import './assets/styles/polish.css'

const collection = useCollectionStore()
const playlists = usePlaylistStore()
const player = usePlayerStore()
const route = useRoute()
const expanded = ref(false)
const mobileMore = ref(false)
const items = [
    { to: '/', label: 'Главная', short: 'Главная', icon: 'home' },
    { to: '/search', label: 'Поиск', short: 'Поиск', icon: 'search' },
    { to: '/wave', label: 'Моя волна', short: 'Волна', icon: 'wave' },
    { to: '/collection', label: 'Коллекция', short: 'Музыка', icon: 'heart' },
    { to: '/playlists', label: 'Плейлисты', short: 'Плейлисты', icon: 'list' },
    { to: '/history', label: 'История', short: 'История', icon: 'history' },
    { to: '/settings', label: 'Настройки', short: 'Настройки', icon: 'settings' }
]
const pageName = computed(() => items.find(i => i.to === route.path)?.label || 'Pulse')
function browse() { expanded.value = false; mobileMore.value = false }
function openPlayer() { if (player.currentTrack) { expanded.value = true; mobileMore.value = false } }
watch(() => route.path, browse)
// Новая очередь открывает центральный экран. Следующие песни его не перехватывают.
watch(() => player.queueSession, openPlayer)
</script>
<template>
    <div class="pulse-shell" :class="{ 'now-open': expanded }">
        <aside class="pulse-sidebar">
            <RouterLink to="/" class="pulse-logo" @click="browse"><span class="pulse-mark" aria-hidden="true">✦</span><span>Pulse<span class="logo-period">.</span></span></RouterLink>
            <div class="nav-caption">Библиотека</div>
            <nav class="pulse-navigation" aria-label="Разделы">
                <RouterLink v-for="item in items" :key="item.to" :to="item.to" :class="{ 'nav-current': !expanded && route.path === item.to }" @click="browse">
                    <PulseIcon :name="item.icon" :size="21" /><span>{{ item.label }}</span>
                    <span v-if="item.to === '/collection' && collection.count" class="pulse-nav-count">{{ collection.count }}</span>
                    <span v-if="item.to === '/playlists' && playlists.count" class="pulse-nav-count">{{ playlists.count }}</span>
                </RouterLink>
            </nav>
            <button v-if="player.currentTrack" class="sidebar-now" :class="{ 'nav-current': expanded }" @click="openPlayer"><PulseIcon name="music" /><span>Сейчас играет</span></button>
            <div class="pulse-sidebar-foot"><span class="mini-mark">✦</span><div>Pulse Music<small>Твоя музыка · v0.95</small></div></div>
        </aside>
        <div class="pulse-workspace">
            <header class="pulse-topbar">
                <RouterLink to="/" class="pulse-logo mobile-logo" @click="browse"><span class="pulse-mark" aria-hidden="true">✦</span>Pulse.</RouterLink>
                <span class="pulse-breadcrumb">{{ expanded ? 'Сейчас играет' : pageName }}</span>
                <span class="topbar-spacer"></span>
                <RouterLink to="/search" class="topbar-action" aria-label="Поиск" title="Поиск" @click="browse"><PulseIcon name="search" /></RouterLink>
                <RouterLink to="/settings" class="topbar-action" aria-label="Настройки" title="Настройки" @click="browse"><PulseIcon name="settings" /></RouterLink>
            </header>
            <main v-show="!expanded" class="main-content pulse-content">
                <div v-if="collection.error" class="error-message" role="alert">{{ collection.error }}</div>
                <div v-if="playlists.error" class="error-message" role="alert">{{ playlists.error }}</div>
                <RouterView />
            </main>
            <YouTubePlayer :expanded="expanded" @open="openPlayer" @close="browse" />
        </div>
        <nav class="pulse-mobile-nav" aria-label="Мобильная навигация">
            <div v-if="mobileMore" class="mobile-extra">
                <RouterLink v-for="item in items.slice(4)" :key="item.to" :to="item.to" :class="{ 'nav-current': !expanded && route.path === item.to }" @click="browse"><PulseIcon :name="item.icon" :size="20" /><span>{{ item.label }}</span></RouterLink>
            </div>
            <div class="mobile-nav-row">
                <RouterLink v-for="item in items.slice(0,4)" :key="item.to" :to="item.to" :class="{ 'nav-current': !expanded && route.path === item.to }" @click="browse"><PulseIcon :name="item.icon" :size="23" /><span>{{ item.short }}</span></RouterLink>
                <button :class="{ 'nav-current': mobileMore || (!expanded && items.slice(4).some(i => i.to === route.path)) }" :aria-expanded="mobileMore" aria-label="Другие разделы" @click="mobileMore = !mobileMore"><PulseIcon name="more" :size="24" /><span>Ещё</span></button>
            </div>
        </nav>
    </div>
</template>
