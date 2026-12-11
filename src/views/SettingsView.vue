<script setup>
import { ref, computed } from 'vue'
import { useCollectionStore } from '../stores/collection.store'
import { usePlaylistStore } from '../stores/playlist.store'
import { useHistoryStore } from '../stores/history.store'
import { useWaveStore } from '../stores/wave.store'
import { readPreferences, savePreferences, defaults } from '../services/settings.service'
import { exportBackup, importBackup, validateBackup, MAX_BACKUP_BYTES } from '../services/backup.service'

const collection = useCollectionStore()
const playlists = usePlaylistStore()
const history = useHistoryStore()
const wave = useWaveStore()
const busy = ref(false)
const error = ref('')
const message = ref('')
const fileInput = ref(null)
const searchOnlySongs = ref(readPreferences().searchOnlySongs)
const canTransfer = computed(() => collection.ready && playlists.ready && !collection.busy && !playlists.busy && !busy.value)

function updateSearch(value) {
    try {
        savePreferences({ searchOnlySongs: value })
        searchOnlySongs.value = value
        error.value = ''
    } catch (err) { error.value = err.message }
}

async function download() {
    if (!canTransfer.value) return
    busy.value = true
    error.value = ''
    message.value = ''
    try {
        const data = await exportBackup()
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
        if (blob.size > MAX_BACKUP_BYTES) throw new Error('Копия превышает поддерживаемый размер 10 МБ')
        const url = URL.createObjectURL(blob)
        const link = document.createElement('a')
        link.href = url
        link.download = `pulse-backup-${new Date().toISOString().slice(0, 10)}.json`
        document.body.appendChild(link)
        link.click()
        link.remove()
        setTimeout(() => URL.revokeObjectURL(url), 1000)
        message.value = 'Резервная копия подготовлена к скачиванию.'
    } catch (err) { error.value = err.message }
    finally { busy.value = false }
}

async function restore(event) {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || !canTransfer.value) return
    busy.value = true
    error.value = ''
    message.value = ''
    let locked = false
    try {
        if (file.size > MAX_BACKUP_BYTES) throw new Error('Файл превышает 10 МБ')
        let data
        try { data = JSON.parse(await file.text()) }
        catch { throw new Error('Не удалось прочитать JSON-файл') }
        const checked = validateBackup(data)
        if (!window.confirm(`Импортировать ${checked.collection.length} закладок и ${checked.playlists.length} плейлистов? Текущие данные сохранятся.`)) return
        if (collection.busy || playlists.busy) throw new Error('Дождись завершения текущей операции и повтори импорт')
        collection.busy = true
        playlists.busy = true
        locked = true
        const stats = await importBackup(data)
        await Promise.all([collection.initialize(), playlists.initialize()])
        if (collection.error || playlists.error) throw new Error('Данные записаны, но интерфейс не обновился. Перезагрузи страницу.')
        message.value = `Импорт выполнен: новых песен ${stats.favorites}, новых плейлистов ${stats.playlists}, дополненных плейлистов ${stats.merged}.`
    } catch (err) { error.value = err.message }
    finally {
        if (locked) { collection.busy = false; playlists.busy = false }
        busy.value = false
    }
}

async function clearHistory() {
    if (!history.ready || !window.confirm('Удалить всю локальную историю Pulse?')) return
    await history.clearAll()
}

function resetFilters() {
    updateSearch(defaults.searchOnlySongs)
    wave.onlySongs = defaults.onlySongs
    wave.skipRecent = defaults.skipRecent
    wave.selectedGenre = defaults.selectedGenre
}
</script>

<template>
    <section class="settings-page">
        <header class="page-header">
            <span class="hero-label">YOUR PULSE</span>
            <h1>Настройки</h1>
            <p>Управление предпочтениями и локальными данными.</p>
        </header>
        <div v-if="error" class="error-message" role="alert">{{ error }}</div>
        <p v-if="message" class="settings-message" role="status">{{ message }}</p>
        <section class="settings-card">
            <h2>Воспроизведение и поиск</h2>
            <p>Громкость плеера сохраняется автоматически при изменении. Фильтры волны применяются при следующем запуске.</p>
            <label class="music-filter"><input type="checkbox" :checked="searchOnlySongs" @change="updateSearch($event.target.checked)">Фильтровать поиск по длительности</label>
            <label class="music-filter"><input v-model="wave.onlySongs" type="checkbox" :disabled="wave.loading">В волне — только видео от 1 до 10 минут</label>
            <label class="music-filter"><input v-model="wave.skipRecent" type="checkbox" :disabled="wave.loading">Не повторять недавние прослушивания (если включена история)</label>
            <button class="secondary-button" :disabled="wave.loading" @click="resetFilters">Сбросить фильтры</button>
        </section>
        <section class="settings-card">
            <h2>Резервное копирование</h2>
            <p>Сохранено песен: {{ collection.count }} · Плейлистов: {{ playlists.count }}</p>
            <p>JSON-копия содержит только закладки, жанровые метки и состав плейлистов. Музыка, обложки, история и API-ключ в неё не входят.</p>
            <div class="settings-actions">
                <button class="primary-button" :disabled="!canTransfer" @click="download">Экспорт JSON</button>
                <button class="secondary-button" :disabled="!canTransfer" @click="fileInput?.click()">Импорт JSON</button>
                <input ref="fileInput" type="file" accept=".json,application/json" hidden @change="restore">
            </div>
            <p>Импорт объединяет данные с текущими, не удаляя существующие записи. При совпадении ID сохраняется текущее название плейлиста. Максимальный размер файла — 10 МБ.</p>
        </section>
        <section class="settings-card">
            <h2>История и приватность</h2>
            <label class="music-filter"><input type="checkbox" :checked="history.enabled" :disabled="!history.ready" @change="history.setEnabled($event.target.checked)">Сохранять локальную историю</label>
            <p>История содержит до 200 уникальных видео за последние 30 дней. Отключение записи не удаляет прошлые записи.</p>
            <div v-if="history.error" class="error-message" role="alert">{{ history.error }}</div>
            <div class="settings-actions"><RouterLink to="/history" class="secondary-button">Открыть историю</RouterLink><button class="danger-button" :disabled="!history.ready || !history.count" @click="clearHistory">Очистить историю</button></div>
            <p>Коллекцию можно очистить в <RouterLink to="/collection">разделе коллекции</RouterLink>, плейлисты — в <RouterLink to="/playlists">разделе плейлистов</RouterLink>. Эти действия не меняют данные аккаунта YouTube.</p>
        </section>
        <section class="settings-card">
            <h2>О приложении</h2>
            <p>Pulse Music v0.95 — локальное веб-приложение. Видео и результаты поиска предоставляются YouTube. Настройки и закладки хранятся в браузере и не синхронизируются автоматически.</p>
            <p>Запросы к YouTube и встроенный плеер взаимодействуют с сервисами Google. Подробнее: <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener noreferrer">условия YouTube</a> и <a href="https://policies.google.com/privacy" target="_blank" rel="noopener noreferrer">политика конфиденциальности Google</a>.</p>
        </section>
    </section>
</template>
