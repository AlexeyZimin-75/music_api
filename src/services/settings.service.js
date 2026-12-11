import { watch } from 'vue'
import { usePlayerStore } from '../stores/player.store'
import { useWaveStore } from '../stores/wave.store'
import { genres } from '../data/genres'

const KEY = 'pulse-preferences-v1'
export const defaults = Object.freeze({ volume: 70, selectedGenre: '', onlySongs: true, skipRecent: false, searchOnlySongs: false })

export function readPreferences() {
    try {
        const raw = JSON.parse(localStorage.getItem(KEY) || '{}') || {}
        return {
            volume: typeof raw.volume === 'number' && Number.isFinite(raw.volume)
                ? Math.min(100, Math.max(0, Math.round(raw.volume))) : defaults.volume,
            selectedGenre: genres.includes(raw.selectedGenre) ? raw.selectedGenre : '',
            onlySongs: typeof raw.onlySongs === 'boolean' ? raw.onlySongs : defaults.onlySongs,
            skipRecent: typeof raw.skipRecent === 'boolean' ? raw.skipRecent : defaults.skipRecent,
            searchOnlySongs: typeof raw.searchOnlySongs === 'boolean' ? raw.searchOnlySongs : defaults.searchOnlySongs
        }
    } catch { return { ...defaults } }
}

export function savePreferences(changes) {
    localStorage.setItem(KEY, JSON.stringify({ ...readPreferences(), ...changes }))
}

export function initializePreferences(pinia) {
    const player = usePlayerStore(pinia)
    const wave = useWaveStore(pinia)
    const prefs = readPreferences()
    player.volume = prefs.volume
    wave.selectedGenre = prefs.selectedGenre
    wave.onlySongs = prefs.onlySongs
    wave.skipRecent = prefs.skipRecent
    // Не записываем прогресс воспроизведения каждые 500 мс.
    watch(() => [player.volume, wave.selectedGenre, wave.onlySongs, wave.skipRecent],
        ([volume, selectedGenre, onlySongs, skipRecent]) => {
            try { savePreferences({ volume, selectedGenre, onlySongs, skipRecent }) }
            catch (error) { console.warn('Pulse: не удалось сохранить настройки', error) }
        }, { flush: 'sync' })
}
