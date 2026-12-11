<script setup>
import { demoTracks } from '../data/demoTracks'
import TrackCard from '../components/tracks/TrackCard.vue'
import PulseIcon from '../components/layout/PulseIcon.vue'
import { useCollectionStore } from '../stores/collection.store'
import { usePlaylistStore } from '../stores/playlist.store'
const collection = useCollectionStore()
const playlists = usePlaylistStore()
</script>
<template>
    <section class="home-page pulse-home">
        <header class="page-header home-intro"><span class="hero-label">YOUR SOUND · YOUR SPACE</span><h1>Твой ритм<span>.</span></h1><p>Место для музыки, которая остаётся с тобой.</p></header>
        <div class="home-feature">
            <div class="feature-orb" aria-hidden="true"><div class="orb-ring"></div><div class="orb-ring"></div><div class="orb-ring"></div><div class="orb-core">✦</div></div>
            <div class="feature-content"><span class="glass-tag"><PulseIcon name="wave" :size="16" /> Рекомендации</span><h2>Моя волна</h2><p>Новые треки в твоём ритме.</p><RouterLink to="/wave" class="primary-button"><PulseIcon name="play" :size="18" /> Открыть волну</RouterLink></div>
        </div>
        <div class="home-shortcuts">
            <RouterLink to="/collection" class="shortcut-card"><span class="shortcut-icon warm"><PulseIcon name="heart" :size="25" /></span><span><strong>Коллекция</strong><small>{{ collection.count }} композиций</small></span><PulseIcon name="external" :size="16" /></RouterLink>
            <RouterLink to="/playlists" class="shortcut-card"><span class="shortcut-icon cool"><PulseIcon name="list" :size="25" /></span><span><strong>Плейлисты</strong><small>{{ playlists.count }} подборок</small></span><PulseIcon name="external" :size="16" /></RouterLink>
        </div>
        <div class="home-section-heading"><h2>Рекомендуем послушать</h2><RouterLink to="/search">Найти ещё <PulseIcon name="external" :size="15" /></RouterLink></div>
        <div class="track-list home-track-grid"><TrackCard v-for="track in demoTracks" :key="track.id" :track="track" :tracks="demoTracks" /></div>
        <div class="home-section-heading"><h2>Открывай музыку</h2></div>
        <div class="home-discover"><RouterLink to="/search" class="discover-card"><PulseIcon name="search" :size="26" /><strong>Найти любимого исполнителя</strong><span>Поиск в каталоге YouTube</span></RouterLink><RouterLink to="/history" class="discover-card"><PulseIcon name="history" :size="26" /><strong>Недавно прослушанное</strong><span>Вернись к знакомым трекам</span></RouterLink></div>
    </section>
</template>
