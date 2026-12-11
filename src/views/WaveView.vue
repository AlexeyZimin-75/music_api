<script setup>
import { useWaveStore } from '../stores/wave.store'
import { usePlayerStore } from '../stores/player.store'
import { genres } from '../data/genres'
import PulseSelect from '../components/layout/PulseSelect.vue'

const genreOptions = [{ value: '', label: 'По моим предпочтениям' }, ...genres.map(genre => ({ value: genre, label: genre }))]

const wave = useWaveStore()
const player = usePlayerStore()
</script>

<template>
    <section class="wave-page">
        <div class="wave-hero">
            <span class="hero-label">PULSE DISCOVERY</span>
            <div class="wave-art" :class="{ animated: wave.active && player.isPlaying }">
                <div class="wave-ring ring-one"></div>
                <div class="wave-ring ring-two"></div>
                <div class="wave-ring ring-three"></div>
                <div class="wave-ring ring-four"></div>
                <div class="wave-center">♫</div>
            </div>
            <h1>Моя волна</h1>
            <p>Открывай новую музыку на основе своих жанровых предпочтений.</p>
            <div class="wave-actions">
                <PulseSelect v-model="wave.selectedGenre" :options="genreOptions" label="Жанр моей волны" :disabled="wave.loading" />
                <div class="wave-filter-settings">
                    <label class="music-filter">
                        <input v-model="wave.onlySongs" type="checkbox" :disabled="wave.loading">
                        <span>Только видео от 1 до 10 минут</span>
                    </label>
                    <label class="music-filter">
                        <input v-model="wave.skipRecent" type="checkbox" :disabled="wave.loading">
                        <span>Не повторять недавно прослушанное</span>
                    </label>
                    <p>Фильтры Pulse применяются при запуске новой волны. Исключение недавних песен работает, если включена локальная история.</p>
                </div>
                <button class="primary-button wave-start" :disabled="wave.loading" @click="wave.start()">
                    {{ wave.loading ? 'Подбираем музыку...' : wave.active ? '↻ Перезапустить волну' : '▶ Запустить мою волну' }}
                </button>
                <button v-if="wave.active" class="secondary-button" @click="wave.stop()">Отключить рекомендации</button>
            </div>
        </div>
        <div v-if="wave.error" class="error-message wave-error">{{ wave.error }}</div>
        <section v-if="wave.active" class="wave-status-panel">
            <div>
                <span class="wave-status-label">● Волна активна</span>
                <h3>Текущая подборка</h3>
                <p>Последний выбранный жанр: {{ wave.currentGenre || 'Не указан' }}</p>
            </div>
            <div class="wave-stats">
                <div><strong>{{ player.queue.length }}</strong><span>Загружено</span></div>
                <div><strong>{{ player.upcomingTracks.length }}</strong><span>В очереди</span></div>
            </div>
            <p class="wave-disclaimer">Жанры подборок определяются запросами Pulse. Музыка предоставляется YouTube.</p>
        </section>
        <section class="preferences-section">
            <h2>Твои музыкальные предпочтения</h2>
            <p class="preferences-description">Pulse анализирует жанровые метки, которые ты указал в своей коллекции.</p>
            <div v-if="!wave.preferences.length" class="preferences-empty">
                <div class="collection-empty-icon">♫</div>
                <h3>Пока недостаточно информации</h3>
                <p>Назначь жанры нескольким любимым песням или выбери жанр вручную.</p>
                <RouterLink to="/collection" class="secondary-button">Перейти в коллекцию</RouterLink>
            </div>
            <div v-else class="preferences-list">
                <div v-for="item in wave.preferences" :key="item.genre" class="preference-item">
                    <div class="preference-header"><strong>{{ item.genre }}</strong><span>{{ item.count }} · {{ Math.round(item.weight * 100) }}%</span></div>
                    <div class="preference-progress"><div class="preference-fill" :style="{ width: `${item.weight * 100}%` }"></div></div>
                </div>
            </div>
        </section>
        <section class="wave-genres-section">
            <h2>Волна по жанрам</h2>
            <div class="wave-genres-grid">
                <button v-for="genre in genres" :key="genre" class="wave-genre-card" :disabled="wave.loading" @click="wave.selectedGenre = genre; wave.start()">
                    <span>♫</span><strong>{{ genre }}</strong><small>Запустить волну</small>
                </button>
            </div>
        </section>
    </section>
</template>
